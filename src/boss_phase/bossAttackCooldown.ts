/**
 * Boss 技能冷却管理系统
 *
 * 本模块实现了基于内存的技能冷却机制，核心设计思路：
 *
 * 1. 状态存储策略：
 *    - 使用 Map<entityId, state> 存储每个 Boss 实体的运行时状态
 *    - 不使用 Minecraft 实体属性（Entity Property），因为冷却计数器每 tick 都需要更新
 *    - 避免频繁的属性同步带来的性能开销和网络带宽占用
 *
 * 2. 技能生命周期追踪：
 *    - 通过对比 lastAttackTimer 和 currentAttackTimer 检测技能结束时机
 *    - 仅当计时器从 >0 变为 0 时，才结算冷却（避免重复触发）
 *
 * 3. 内存管理：
 *    - Boss 死亡或重新加载时，必须调用 clearBossAttackRuntimeState 清理状态
 *    - 防止 Map 无限增长导致内存泄漏
 */

import { Entity } from "@minecraft/server";
import type {
  NonBasicBossAttack,
  SelectableBossAttack,
} from "./attacks/bossAttackTypes";

/**
 * Boss 攻击运行时状态接口
 *
 * 每个 Boss 实体维护一个独立的状态对象，包含：
 * - activeAttack: 当前正在执行的技能（用于检测技能结束）
 * - lastAttackTimer: 上一帧的技能计时器值（用于边沿检测）
 * - cooldowns: 各技能的剩余冷却时间（tick）
 */
interface BossAttackRuntimeState {
  activeAttack: SelectableBossAttack | undefined;
  lastAttackTimer: number;
  cooldowns: Record<NonBasicBossAttack, number>;
}

/**
 * 非基础技能冷却时间配置（单位：tick）
 *
 * 冷却时间从技能结束时开始计算，包含技能本身的持续时间
 * 设计考虑：冷却 = 技能持续 + 技能间隔，确保玩家有喘息时间
 *
 * 例如：tailwhipslam 持续 105 tick，冷却 140 tick
 * 实际间隔 = 140 - 105 = 35 tick（约 1.75 秒）
 */
export const NON_BASIC_ATTACK_COOLDOWNS: Record<NonBasicBossAttack, number> = {
  idle: 40, // 待机：2秒，最短冷却
  tailwhipslam: 140, // 尾巴猛击：7秒
  atomicbreath: 140, // 原子吐息：7秒
  soulsrelease: 220, // 灵魂释放：11秒，最长冷却
  chargeshot: 100, // 蓄力射击：5秒
  warcry: 120, // 战吼：6秒
  sonicboom: 110, // 声波攻击：5.5秒
  invulnerable: 260, // 无敌召唤：13秒，战略技能
};

const NON_BASIC_ATTACK_IDS = [
  "idle",
  "tailwhipslam",
  "atomicbreath",
  "soulsrelease",
  "chargeshot",
  "warcry",
  "sonicboom",
  "invulnerable",
] as const satisfies readonly NonBasicBossAttack[];

/**
 * 实体状态存储 Map
 *
 * 使用实体 ID 作为键，而非实体引用，原因：
 * - 实体引用可能在实体卸载后失效
 * - 字符串 ID 在实体重新加载后保持不变
 *
 * 注意：Boss 死亡或卸载后必须删除对应条目，否则会内存泄漏
 */
const attackStateMap = new Map<string, BossAttackRuntimeState>();

/**
 * 创建初始冷却状态对象
 *
 * 所有技能冷却初始化为 0（立即可用）
 * Boss 刚生成时可以立即释放任何技能
 */
function createInitialCooldowns(): Record<NonBasicBossAttack, number> {
  return {
    idle: 0,
    tailwhipslam: 0,
    atomicbreath: 0,
    soulsrelease: 0,
    chargeshot: 0,
    warcry: 0,
    sonicboom: 0,
    invulnerable: 0,
  };
}

/**
 * 获取或创建实体状态
 *
 * 懒加载模式：首次访问时创建状态，后续访问直接返回缓存
 *
 * @param wardzilla - Boss 实体
 * @returns 该实体的运行时状态对象
 */
function getOrCreateState(wardzilla: Entity): BossAttackRuntimeState {
  const entityId = wardzilla.id;
  const cachedState = attackStateMap.get(entityId);
  if (cachedState) {
    return cachedState;
  }

  const newState: BossAttackRuntimeState = {
    activeAttack: undefined,
    lastAttackTimer: 0,
    cooldowns: createInitialCooldowns(),
  };
  attackStateMap.set(entityId, newState);
  return newState;
}

/**
 * 类型守卫：判断技能是否为非基础技能
 *
 * 只有非基础技能才有冷却机制
 * 基础近战攻击（swiperight/swipeleft/swipeboth）无冷却
 *
 * @param attack - 技能 ID
 * @returns 是否为非基础技能
 */
function isNonBasicAttack(attack: SelectableBossAttack): attack is NonBasicBossAttack {
  return Object.prototype.hasOwnProperty.call(NON_BASIC_ATTACK_COOLDOWNS, attack);
}

/**
 * 每帧更新冷却计数器
 *
 * 在主循环中每 tick 调用一次，递减所有正值的冷却计数器
 * 冷却为 0 或负值时跳过（已就绪状态）
 *
 * @param wardzilla - Boss 实体
 */
export function tickBossAttackCooldowns(wardzilla: Entity): void {
  const state = getOrCreateState(wardzilla);
  const cooldowns = state.cooldowns;

  for (const attackId of NON_BASIC_ATTACK_IDS) {
    const currentCooldown = cooldowns[attackId];
    if (currentCooldown <= 0) {
      continue;
    }
    cooldowns[attackId] = currentCooldown - 1;
  }
}

/**
 * 检查技能是否在冷却中
 *
 * @param wardzilla - Boss 实体
 * @param attack - 要检查的技能
 * @returns true 表示技能在冷却中，不可使用
 *
 * 基础技能永远返回 false（无冷却）
 */
export function isBossAttackOnCooldown(
  wardzilla: Entity,
  attack: SelectableBossAttack,
): boolean {
  if (!isNonBasicAttack(attack)) {
    return false;
  }

  const state = getOrCreateState(wardzilla);
  return state.cooldowns[attack] > 0;
}

/**
 * 标记技能已开始执行
 *
 * 在技能成功启动后调用，记录当前活跃的技能
 * 用于后续检测技能何时结束，以便结算冷却
 *
 * @param wardzilla - Boss 实体
 * @param attack - 已启动的技能
 */
export function markBossAttackStarted(
  wardzilla: Entity,
  attack: SelectableBossAttack,
): void {
  const state = getOrCreateState(wardzilla);
  state.activeAttack = attack;
}

/**
 * 检查是否有待处理的活跃技能
 *
 * 用于保护机制：技能刚启动但计时器尚未推进时，避免重复创建 interval
 *
 * 时序问题说明：
 * tick N:   设置 ptd:attack = "tailwhipslam"，调用 startAttack
 * tick N:   attackTypeHandler 创建 interval，markBossAttackStarted 设置 activeAttack
 * tick N+1: 主循环再次执行，attackTimer 仍为 0（interval 第一帧还未执行）
 * tick N+1: 若无此检查，会再次创建 interval，导致重复执行
 *
 * @param wardzilla - Boss 实体
 * @returns 是否有待处理的活跃技能
 */
export function hasPendingBossAttack(wardzilla: Entity): boolean {
  const state = getOrCreateState(wardzilla);
  return state.activeAttack !== undefined;
}

/**
 * 结算技能生命周期
 *
 * 核心逻辑：检测技能计时器从 >0 变为 0 的边沿，触发冷却结算
 *
 * 边沿检测原理：
 * - lastAttackTimer 记录上一帧的计时器值
 * - currentAttackTimer 是当前帧的计时器值
 * - 当 lastAttackTimer > 0 && currentAttackTimer === 0 时，说明技能刚刚结束
 *
 * 为什么不用 attackTimer === maxTimer 判断？
 * - 不同技能的 maxTimer 不同，需要硬编码多个值
 * - 技能可能被中断（如目标死亡），计时器提前归零
 * - 边沿检测更通用，适配所有情况
 *
 * @param wardzilla - Boss 实体
 * @param currentAttackTimer - 当前帧的技能计时器值
 */
export function settleBossAttackLifecycle(
  wardzilla: Entity,
  currentAttackTimer: number,
): void {
  const state = getOrCreateState(wardzilla);

  // 检测技能结束：计时器从 >0 变为 0
  if (
    state.activeAttack !== undefined &&
    state.lastAttackTimer > 0 &&
    currentAttackTimer === 0
  ) {
    const completedAttack = state.activeAttack;
    if (isNonBasicAttack(completedAttack)) {
      // 设置冷却时间，从配置中读取
      state.cooldowns[completedAttack] = NON_BASIC_ATTACK_COOLDOWNS[completedAttack];
    }
    // 清除活跃技能标记，允许选择新技能
    state.activeAttack = undefined;
  }

  // 更新上一帧计时器值，为下一帧的边沿检测做准备
  state.lastAttackTimer = currentAttackTimer;
}

/**
 * ��除待处理的技能状态
 *
 * 当技能启动失败时调用，重置状态以允许选择新技能
 */
export function clearPendingBossAttack(wardzilla: Entity): void {
  const state = getOrCreateState(wardzilla);
  state.activeAttack = undefined;
  state.lastAttackTimer = 0;
}

/**
 * 清除实体的所有运行时状态
 *
 * 必须在以下场景调用：
 * 1. Boss 死亡时（entityDie 事件）
 * 2. Boss 从区块加载时（entityLoad 事件，重置状态）
 *
 * 不调用会导致：
 * - Map 无限增长，内存泄漏
 * - 重新加载的 Boss 继承旧的冷却状态
 *
 * @param wardzilla - Boss 实体
 */
export function clearBossAttackRuntimeState(wardzilla: Entity): void {
  attackStateMap.delete(wardzilla.id);
}
