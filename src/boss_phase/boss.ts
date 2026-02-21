/**
 * Wardzilla Boss 主逻辑模块
 *
 * 本模块是 Boss 战斗行为的核心控制器，实现了状态机驱动的技能循环：
 *
 * 状态机流程：
 * ┌─────────────────────────────────────────────────────────────┐
 * │  每帧主循环 (wardzillaMechanics)                             │
 * │  ┌───────────────────────────────────────────────────────┐  │
 * │  │ 1. 读取实体状态属性                                     │  │
 * │  │    - attackTimer: 技能计时器                           │  │
 * │  │    - deathTimer: 死亡序列计时器                        │  │
 * │  │    - isSpawning: 生成动画中                            │  │
 * │  │    - isDead: 已死亡                                    │  │
 * │  │    - health: 当前血量                                  │  │
 * │  └───────────────────────────────────────────────────────┘  │
 * │                          ↓                                   │
 * │  ┌───────────────────────────────────────────────────────┐  │
 * │  │ 2. 死亡检测与处理                                       │  │
 * │  │    - health <= 100: 触发 ptd:dead 事件                 │  │
 * │  │    - isDead: 执行死亡序列，清理冷却状态                 │  │
 * │  └───────────────────────────────────────────────────────┘  │
 * │                          ↓                                   │
 * │  ┌───────────────────────────────────────────────────────┐  │
 * │  │ 3. 冷却系统更新                                         │  │
 * │  │    - tickBossAttackCooldowns: 递减冷却计数器           │  │
 * │  │    - settleBossAttackLifecycle: 检测技能结束，结算冷却  │  │
 * │  └───────────────────────────────────────────────────────┘  │
 * │                          ↓                                   │
 * │  ┌───────────────────────────────────────────────────────┐  │
 * │  │ 4. 执行保护检查                                         │  │
 * │  │    - hasPendingBossAttack: 技能刚启动，等待计时器推进  │  │
 * │  │    - attackTimer !== 0: 技能执行中                     │  │
 * │  │    - isSpawning: 生成动画中                            │  │
 * │  └───────────────────────────────────────────────────────┘  │
 * │                          ↓                                   │
 * │  ┌──────────────────────────────────────────────────────────┐  │
 * │  │ 5. 目标选择                                             │  │
 * │  │    - 优先选择最近玩家                                   │  │
 * │  │    - 无玩家时选择最近敌对生物                           │  │
 * │  │    - 无目标时重置状态等待                               │  │
 * │  └───────────────────────────────────────────────────────┘  │
 * │                          ↓                                   │
 * │  ┌───────────────────────────────────────────────────────┐  │
 * │  │ 6. 技能选择                                             │  │
 * │  │    - switchAttack=true: 从池中选择新技能               │  │
 * │  │    - 根据距离和血量加权随机选择                         │  │
 * │  └───────────────────────────────────────────────────────┘  │
 * │                          ↓                                   │
 * │  ┌───────────────────────────────────────────────────────┐  │
 * │  │ 7. 启动技能                                             │  │
 * │  │    - attackTypeHandler: 分发到对应技能处理器            │  │
 * │  │    - markBossAttackStarted: 标记技能已启动             │  │
 * │  └───────────────────────────────────────────────────────┘  │
 * └─────────────────────────────────────────────────────────────┘
 */

import { Entity } from "@minecraft/server";
import { readHealthCurrentValue } from "../entityComponent";
import { readBooleanProperty, readNumberProperty } from "../entityProperty";
import {
  isSelectableBossAttack,
  type SelectableBossAttack,
} from "./attacks/bossAttackTypes";
import { attackTypeHandler } from "./bossAttackHandler";
import { BOSS_DEATH_HEALTH_THRESHOLD } from "./bossConstants";
import {
  clearBossAttackRuntimeState,
  clearPendingBossAttack,
  hasPendingBossAttack,
  markBossAttackStarted,
  settleBossAttackLifecycle,
  tickBossAttackCooldowns,
} from "./bossAttackCooldown";
import { handleBossDeathSequence } from "./bossDeathPhase";
import { selectBossAttackFromPool } from "./bossAttackSelection";
import { selectBossTarget } from "./bossTargeting";
import { calculateDistanceSquared } from "./bossUtils";

export { calculateDistance } from "./bossUtils";

/**
 * 启动技能执行
 *
 * 职责：
 * 1. 调用攻击处理器启动技能
 * 2. 若启动成功，标记技能已开始（用于后续冷却结算）
 * 3. 若启动失败，清理待处理状态，允许重新选择
 *
 * @param wardzilla - Boss 实体
 * @param target - 目标实体
 * @param attack - 要执行的技能
 */
function startAttack(
  wardzilla: Entity,
  target: Entity,
  attack: SelectableBossAttack,
): void {
  const isAttackStarted = attackTypeHandler(wardzilla, target, attack);
  if (isAttackStarted) {
    markBossAttackStarted(wardzilla, attack);
    return;
  }

  clearPendingBossAttack(wardzilla);
  wardzilla.setProperty("ptd:switch_attack", true);
}

/**
 * Wardzilla 主循环逻辑
 *
 * 每帧调用一次，驱动 Boss 的全部行为
 *
 * 执行顺序说明：
 * 1. 死亡状态优先检查：死亡后不再执行任何战斗逻辑
 * 2. 冷却系统更新：必须在技能选择前更新
 * 3. 保护检查：防止重复启动技能
 * 4. 战斗逻辑：目标选择 -> 技能选择 -> 技能启动
 *
 * @param wardzilla - Boss 实体
 */
export function wardzillaMechanics(wardzilla: Entity): void {
  // ========== 阶段 1：读取状态属性 ==========
  const attackTimer = readNumberProperty(wardzilla, "ptd:attack_timer");
  const deathTimer = readNumberProperty(wardzilla, "ptd:death_timer");
  const isSpawning = readBooleanProperty(wardzilla, "ptd:spawning");
  const isDead = readBooleanProperty(wardzilla, "ptd:dead");
  const health = readHealthCurrentValue(wardzilla, 0);
  const wardzillaLocation = wardzilla.location;

  // ========== 阶段 2：死亡检测 ==========
  // 血量低于阈值时触发死亡事件（实体定义中配置转换为死亡状态）
  if (health <= BOSS_DEATH_HEALTH_THRESHOLD) {
    wardzilla.triggerEvent("ptd:dead");
  }

  // 死亡状态：执行死亡序列，清理运行时状态
  if (isDead) {
    clearBossAttackRuntimeState(wardzilla);
    handleBossDeathSequence(wardzilla, deathTimer, wardzillaLocation);
    return;
  }

  // ========== 阶段 3：冷却系统更新 ==========
  // 每帧递减冷却计数器
  tickBossAttackCooldowns(wardzilla);
  // 检测技能是否结束，若结束则结算冷却
  settleBossAttackLifecycle(wardzilla, attackTimer);

  // ========== 阶段 4：执行保护检查 ==========
  // 保护：技能已启动但计时器尚未推进到 >0 的这 1tick，避免重复创建 interval
  // 时序问题详见 bossAttackCooldown.ts 中 hasPendingBossAttack 的注释
  if (hasPendingBossAttack(wardzilla)) {
    return;
  }

  // 技能执行中或生成动画中，跳过本次循环
  if (attackTimer !== 0 || isSpawning) {
    return;
  }

  // ========== 阶段 5：目标选择 ==========
  const attackType = wardzilla.getProperty("ptd:attack_type");
  const switchAttack = readBooleanProperty(wardzilla, "ptd:switch_attack");

  const target = selectBossTarget(wardzilla, wardzillaLocation);

  // 无目标时重置状态，等待新目标出现
  if (!target) {
    if (attackTimer !== 0) {
      wardzilla.setProperty("ptd:attack_timer", 0);
    }

    if (!switchAttack) {
      wardzilla.setProperty("ptd:switch_attack", true);
    }

    // 重置攻击类型为近战（默认状态）
    if (attackType === "ranged") {
      wardzilla.triggerEvent("ptd:melee");
    }

    return;
  }

  // ========== 阶段 6：技能选择 ==========
  const distanceSquared = calculateDistanceSquared(
    wardzillaLocation,
    target.location,
  );

  // switchAttack=true 表示可以切换到新技能
  if (switchAttack) {
    const selectedAttack = selectBossAttackFromPool(
      wardzilla,
      distanceSquared,
      health,
    );
    wardzilla.setProperty("ptd:attack", selectedAttack);
    wardzilla.setProperty("ptd:switch_attack", false);
  }

  // ========== 阶段 7：启动技能 ==========
  const attack = wardzilla.getProperty("ptd:attack");
  if (!isSelectableBossAttack(attack)) {
    wardzilla.setProperty("ptd:switch_attack", true);
    return;
  }

  startAttack(wardzilla, target, attack);
}
