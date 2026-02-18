/**
 * Tail 阶段转换保护模块
 *
 * 核心职责：确保 Wardzilla Tail 正确转换到 Main 阶段
 *
 * 阶段转换流程：
 * 1. Tail 血量低于阈值（100）时触发
 * 2. Tail 触发 phase2 事件，播放消失动画
 * 3. 延迟 66 tick 后召唤 Wardzilla Main
 * 4. 移除 Tail 实体
 *
 * 边界问题：
 * - 高伤害攻击可能在 delay 期间杀死 Tail
 * - Tail 被杀死后无法执行后续召唤逻辑
 * - 需要防止重复触发转换（防止召唤多个 Main）
 *
 * 解决方案：
 * 1. tailPhaseTransitionPending: Set 记录正在转换中的实体
 * 2. guardTailPhaseTransitionOnHurt: 受伤时拦截，确保转换启动
 * 3. recoverTailUnexpectedDeath: 兜底机制，确保 Main 被召唤
 */

import { Entity, EntityComponentTypes, system } from "@minecraft/server";
import {
  TAIL_PHASE2_HEALTH_THRESHOLD,
  TAIL_PHASE2_SUMMON_DELAY,
} from "./tailConstants";

/**
 * 正在转换中的 Tail 实体 ID 集合
 *
 * 用于防止重复触发阶段转换：
 * - Tail 血量首次低于阈值时添加到集合
 * - 召唤 Main 完成后从集合移除
 * - 如果已在集合中，跳过后续转换逻辑
 */
const tailPhaseTransitionPending = new Set<string>();

/**
 * 安全读取布尔型实体属性
 */
function readBoolProperty(entity: Entity, propertyId: string): boolean {
  try {
    return (entity.getProperty(propertyId) as boolean) ?? false;
  } catch {
    return false;
  }
}

/**
 * 安全获取实体 ID
 */
function getEntityId(entity: Entity): string | undefined {
  try {
    return entity.id;
  } catch {
    return undefined;
  }
}

/**
 * 安全检查实体是否有效
 */
function isEntityValid(entity: Entity): boolean {
  try {
    return entity.isValid;
  } catch {
    return false;
  }
}

/**
 * 安全获取实体当前血量
 */
function getHealthValue(entity: Entity): number | undefined {
  try {
    return entity.getComponent(EntityComponentTypes.Health)?.currentValue;
  } catch {
    return undefined;
  }
}

/**
 * 将实体血量设置为最小值（血量回拉）
 *
 * 作用：确保实体存活，以便触发 damage_sensor 事件
 */
function applyHealthFloor(entity: Entity, floor: number): void {
  try {
    const healthComponent = entity.getComponent(EntityComponentTypes.Health);
    if (healthComponent && healthComponent.currentValue < floor) {
      healthComponent.setCurrentValue(floor);
    }
  } catch {
    // 忽略血量回拉异常，避免影响主事件链
  }
}

/**
 * 触发阶段转换：Tail -> Main
 *
 * 工作流程：
 * 1. 检查实体有效性，防止对已销毁实体操作
 * 2. 检查是否已在转换中，防止重复触发
 * 3. 触发 phase2 事件（播放消失动画）
 * 4. 延迟 66 tick 后召唤 Wardzilla Main
 * 5. 移除 Tail 实体
 *
 * 为什么需要延迟？
 * - Tail 有消失动画需要播放
 * - 玩家需要时间反应和准备
 * - 避免 Tail 和 Main 同时存在导致视觉混乱
 *
 * @param tailEntity - Tail 实体
 */
export function triggerTailPhaseTransition(tailEntity: Entity): void {
  if (tailEntity.typeId !== "ptd:wardzilla_tail" || !isEntityValid(tailEntity)) {
    return;
  }

  const tailEntityId = getEntityId(tailEntity);
  // 防止重复触发：如果已在转换中，跳过
  if (tailEntityId && tailPhaseTransitionPending.has(tailEntityId)) {
    return;
  }

  const isDead = readBoolProperty(tailEntity, "ptd:dead");
  if (isDead) {
    return;
  }

  // 标记为转换中
  if (tailEntityId) {
    tailPhaseTransitionPending.add(tailEntityId);
  }

  // 保存位置和维度，因为实体可能在 delay 期间被销毁
  const spawnLocation = {
    x: tailEntity.location.x,
    y: tailEntity.location.y,
    z: tailEntity.location.z,
  };
  const spawnDimension = tailEntity.dimension;

  try {
    tailEntity.triggerEvent("ptd:phase2");
  } catch {
    // 触发事件失败时，清理状态
    if (tailEntityId) {
      tailPhaseTransitionPending.delete(tailEntityId);
    }
    return;
  }

  // 延迟召唤 Main
  const summonWardzilla = system.runTimeout(() => {
    try {
      spawnDimension.spawnEntity("ptd:wardzilla", spawnLocation);
    } catch {
      // 忽略召唤异常，避免阻断尾巴收尾流程
    }

    // 移除 Tail 实体
    try {
      if (isEntityValid(tailEntity)) {
        tailEntity.remove();
      }
    } catch {
      // 忽略移除异常，避免影响后续 tick
    }

    // 清理转换状态
    if (tailEntityId) {
      tailPhaseTransitionPending.delete(tailEntityId);
    }
    system.clearRun(summonWardzilla);
  }, TAIL_PHASE2_SUMMON_DELAY);
}

/**
 * 受伤事件拦截器：确保阶段转换正确触发
 *
 * 调用时机：world.afterEvents.entityHurt
 *
 * 与 Boss 的 guardBossDeathSequenceOnHurt 类似，
 * 但这里的目标是触发阶段转换而非死亡流程
 *
 * @param hurtEntity - 受伤的实体
 */
export function guardTailPhaseTransitionOnHurt(hurtEntity: Entity): void {
  if (hurtEntity.typeId !== "ptd:wardzilla_tail" || !isEntityValid(hurtEntity)) {
    return;
  }

  const isDead = readBoolProperty(hurtEntity, "ptd:dead");
  const isSpawning = readBoolProperty(hurtEntity, "ptd:spawning");
  if (isDead || isSpawning) {
    return;
  }

  const currentHealth = getHealthValue(hurtEntity);
  if (
    currentHealth === undefined ||
    currentHealth > TAIL_PHASE2_HEALTH_THRESHOLD
  ) {
    return;
  }

  // 先做血量回拉，再直接触发 phase2，避免阈值附近因 damage_sensor 导致卡死
  applyHealthFloor(hurtEntity, TAIL_PHASE2_HEALTH_THRESHOLD);
  triggerTailPhaseTransition(hurtEntity);
}

/**
 * 意外死亡恢复：确保 Main 被召唤
 *
 * 调用时机：world.afterEvents.entityDie
 *
 * 兜底场景：
 * 1. Tail 在转换 delay 期间被杀死
 * 2. 正常转换流程被跳过
 * 3. Tail 意外消失
 *
 * 注意：
 * - 已在转换中的 Tail 不执行兜底（由 triggerTailPhaseTransition 处理）
 * - ptd:dead 为 true 的 Tail 不执行兜底（正常死亡流程）
 *
 * @param deadEntity - 死亡的实体
 */
export function recoverTailUnexpectedDeath(deadEntity: Entity): void {
  if (deadEntity.typeId !== "ptd:wardzilla_tail") {
    return;
  }

  const deadEntityId = getEntityId(deadEntity);
  // 已在转换中的 Tail 由 triggerTailPhaseTransition 处理
  if (deadEntityId && tailPhaseTransitionPending.has(deadEntityId)) {
    tailPhaseTransitionPending.delete(deadEntityId);
    return;
  }

  // 已进入 phase2 的 Tail 由正常流程召唤本体，避免重复召唤
  const isDead = readBoolProperty(deadEntity, "ptd:dead");
  if (isDead) {
    return;
  }

  // 兜底召唤 Main
  try {
    deadEntity.dimension.spawnEntity("ptd:wardzilla", deadEntity.location);
  } catch {
    // 忽略兜底流程异常，避免影响其他事件
  }
}
