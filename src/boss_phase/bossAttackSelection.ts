/**
 * Boss 技能选择系统
 *
 * 本模块实现了基于加权随机概率的技能选择机制，核心设计：
 *
 * 1. 多维度决策：
 *    - 距离分类（近战/中距离/远距离）
 *    - 血量分类（高血量/低血量）
 *    - 组合形成 6 种不同的技能池配置
 *
 * 2. 权重系统：
 *    - 每个技能有权重值，表示被选中的相对概率
 *    - 权重越高，被选中概率越大
 *    - 权重为 0 的技能不会被选中
 *
 * 3. 可用性过滤：
 *    - 冷却中的技能被排除
 *    - 条件不满足的技能被排除（如 invulnerable 需要小兵数量 < 16）
 */

import { Entity } from "@minecraft/server";
import type { SelectableBossAttack } from "./attacks/bossAttackTypes";
import {
  MINION_SPAWN_MAX_COUNT,
  MINION_SPAWN_MAX_DISTANCE,
} from "./bossConstants";
import { isBossAttackOnCooldown } from "./bossAttackCooldown";

/**
 * 距离分类类型
 *
 * - melee: 近战距离（<=4格），适合挥砍攻击
 * - medium: 中距离（4-12格），适合远程技能
 * - long: 远距离（>12格），需要等待目标靠近或使用远程攻击
 */
type BossRangeCategory = "melee" | "medium" | "long";

/**
 * 血量分类类型
 *
 * - high: 血量充足（>1000），正常战斗状态
 * - low: 血量较低（<=1000），倾向于使用防御性技能
 */
type BossHealthCategory = "high" | "low";

/**
 * 加权技能条目
 *
 * 权重解释：
 * - 假设池中只有 A(weight=100) 和 B(weight=50)
 * - 总权重 = 150
 * - A 被选中概率 = 100/150 ≈ 66.7%
 * - B 被选中概率 = 50/150 ≈ 33.3%
 */
interface WeightedAttackEntry {
  attack: SelectableBossAttack;
  weight: number;
}

/**
 * 距离判定阈值（平方值）
 *
 * 使用距离平方而非实际距离，避免 sqrt 计算：
 * - sqrt(16) = 4 格（近战范围）
 * - sqrt(144) = 12 格（中距离范围）
 *
 * 性能优化：距离比较时直接比较平方值
 */
const MELEE_RANGE_MAX_DISTANCE_SQUARED = 16; // 4格
const MEDIUM_RANGE_MAX_DISTANCE_SQUARED = 144; // 12格

/**
 * 战吼技能的最大有效距离（平方值）
 *
 * 战吼是 AOE 技能，效果范围 28 格
 * 超出此距离时战吼无效，应排除选择
 */
const LONG_RANGE_WARCRY_MAX_DISTANCE_SQUARED = 784; // 28格

/**
 * 低血量阈值
 *
 * 当 Boss 血量降至 1000 以下时：
 * - 提高 invulnerable 技能权重（更多召唤小兵回血）
 * - 调整其他技能权重以适应防御性策略
 */
const LOW_HEALTH_THRESHOLD = 1000;

/**
 * 技能选择池配置
 *
 * 结构：[距离分类][血量分类] -> 加权技能列表
 *
 * 配置原则：
 * 1. 近战距离：基础挥砍权重最高，确保稳定输出
 * 2. 中距离：idle 权重最高，引导玩家靠近
 * 3. 远距离：idle 权重更高，强调整体移动
 * 4. 低血量：invulnerable 权重提升，增加生存机会
 */
const ATTACK_POOL: Record<
  BossRangeCategory,
  Record<BossHealthCategory, WeightedAttackEntry[]>
> = {
  melee: {
    high: [
      { attack: "swiperight", weight: 100 },
      { attack: "swipeleft", weight: 100 },
      { attack: "swipeboth", weight: 100 },
      { attack: "tailwhipslam", weight: 85 },
      { attack: "atomicbreath", weight: 70 },
      { attack: "invulnerable", weight: 15 },
    ],
    low: [
      { attack: "swiperight", weight: 100 },
      { attack: "swipeleft", weight: 100 },
      { attack: "swipeboth", weight: 100 },
      { attack: "atomicbreath", weight: 85 },
      { attack: "tailwhipslam", weight: 80 },
      { attack: "invulnerable", weight: 30 }, // 低血量时权重翻倍
    ],
  },
  medium: {
    high: [
      { attack: "idle", weight: 300 }, // 高权重，鼓励玩家靠近
      { attack: "tailwhipslam", weight: 100 },
      { attack: "atomicbreath", weight: 80 },
      { attack: "sonicboom", weight: 70 },
      { attack: "chargeshot", weight: 40 },
      { attack: "warcry", weight: 20 },
      { attack: "soulsrelease", weight: 20 },
      { attack: "invulnerable", weight: 10 },
    ],
    low: [
      { attack: "idle", weight: 300 },
      { attack: "tailwhipslam", weight: 100 },
      { attack: "atomicbreath", weight: 80 },
      { attack: "sonicboom", weight: 70 },
      { attack: "chargeshot", weight: 40 },
      { attack: "invulnerable", weight: 40 }, // 低血量时权重 4 倍
      { attack: "warcry", weight: 20 },
      { attack: "soulsrelease", weight: 20 },
    ],
  },
  long: {
    high: [
      { attack: "idle", weight: 350 }, // 远距离更倾向于等待
      { attack: "chargeshot", weight: 30 },
      { attack: "sonicboom", weight: 30 },
      { attack: "warcry", weight: 20 },
      { attack: "soulsrelease", weight: 20 },
      { attack: "invulnerable", weight: 10 },
    ],
    low: [
      { attack: "idle", weight: 350 },
      { attack: "chargeshot", weight: 30 },
      { attack: "sonicboom", weight: 30 },
      { attack: "invulnerable", weight: 30 }, // 低血量时权重 3 倍
      { attack: "warcry", weight: 20 },
      { attack: "soulsrelease", weight: 20 },
    ],
  },
};

/**
 * 兜底技能池
 *
 * 当所有非基础技能都在冷却时使用
 * 仅包含无冷却的基础近战攻击
 */
const BASIC_ATTACK_FALLBACK_POOL: WeightedAttackEntry[] = [
  { attack: "swiperight", weight: 100 },
  { attack: "swipeleft", weight: 100 },
  { attack: "swipeboth", weight: 100 },
];

/**
 * 根据距离平方值判定距离分类
 *
 * @param distanceSquared - 距离的平方值
 * @returns 距离分类
 */
function resolveRangeCategory(distanceSquared: number): BossRangeCategory {
  if (distanceSquared <= MELEE_RANGE_MAX_DISTANCE_SQUARED) {
    return "melee";
  }
  if (distanceSquared <= MEDIUM_RANGE_MAX_DISTANCE_SQUARED) {
    return "medium";
  }
  return "long";
}

/**
 * 根据血量判定血量分类
 *
 * @param health - 当前血量
 * @returns 血量分类
 */
function resolveHealthCategory(health: number): BossHealthCategory {
  return health <= LOW_HEALTH_THRESHOLD ? "low" : "high";
}

/**
 * 检查是否可以使用无敌召唤技能
 *
 * 前置条件：周围 32 格内的小兵数量 < 16
 * 防止无限召唤导致实体数量爆炸
 *
 * @param wardzilla - Boss 实体
 * @returns 是否满足召唤条件
 */
function canUseInvulnerableAttack(wardzilla: Entity): boolean {
  const nearbyMinionCount = wardzilla.dimension.getEntities({
    location: wardzilla.location,
    maxDistance: MINION_SPAWN_MAX_DISTANCE,
    type: "ptd:wardzilla_minion",
  }).length;

  return nearbyMinionCount < MINION_SPAWN_MAX_COUNT;
}

/**
 * 检查技能是否可用
 *
 * 过滤条件：
 * 1. invulnerable：检查小兵数量限制
 * 2. warcry：检查距离是否在有效范围内
 * 3. 所有非基础技能：检查冷却状态
 *
 * @param wardzilla - Boss 实体
 * @param attack - 要检查的技能
 * @param rangeCategory - 当前距离分类
 * @param distanceSquared - 距离平方值
 * @returns 技能是否可用
 */
function isAttackAvailable(
  wardzilla: Entity,
  attack: SelectableBossAttack,
  rangeCategory: BossRangeCategory,
  distanceSquared: number,
): boolean {
  // 无敌召唤：检查小兵数量限制
  if (attack === "invulnerable" && !canUseInvulnerableAttack(wardzilla)) {
    return false;
  }

  // 战吼：在远距离时检查是否超出有效范围
  if (
    rangeCategory === "long" &&
    attack === "warcry" &&
    distanceSquared > LONG_RANGE_WARCRY_MAX_DISTANCE_SQUARED
  ) {
    return false;
  }

  // 所有非基础技能：检查冷却
  if (isBossAttackOnCooldown(wardzilla, attack)) {
    return false;
  }

  return true;
}

/**
 * 加权随机选择算法
 *
 * 算法原理（累积权重法）：
 * 1. 计算总权重 sum
 * 2. 生成 [0, sum) 范围内的随机数
 * 3. 遍历池，依次减去每个条目的权重
 * 4. 当随机数 < 0 时，当前条目即为选中结��
 *
 * 示例：池 = [{A, 100}, {B, 50}]，总权重 = 150
 * - 随机数 = 120：120 - 100 = 20 >= 0，继续；20 - 50 = -30 < 0，选中 B
 * - 随机数 = 50：50 - 100 = -50 < 0，选中 A
 *
 * @param pool - 加权技能池
 * @returns 选中的技能
 */
function pickWeightedAttack(pool: WeightedAttackEntry[]): SelectableBossAttack {
  // 空池保护：返回默认近战攻击
  if (pool.length === 0) {
    return "swiperight";
  }

  // 计算总权重
  const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
  if (totalWeight <= 0) {
    return pool[0]?.attack ?? "swiperight";
  }

  // 加权随机选择
  let randomWeight = Math.random() * totalWeight;
  for (const item of pool) {
    randomWeight -= item.weight;
    if (randomWeight < 0) {
      return item.attack;
    }
  }

  // 浮点精度兜底：返回最后一个
  return pool[pool.length - 1]?.attack ?? "swiperight";
}

/**
 * 从技能池选择下一个技能
 *
 * 选择流程：
 * 1. 根据距离和血量确定技能池配置
 * 2. 过滤掉不可用的技能（冷却中、条件不满足）
 * 3. 如果过滤后池为空，使用兜底基础技能池
 * 4. 执行加权随机选择
 *
 * @param wardzilla - Boss 实体
 * @param distanceSquared - 与目标的距离平方
 * @param health - 当前血量
 * @returns 选中的技能
 */
export function selectBossAttackFromPool(
  wardzilla: Entity,
  distanceSquared: number,
  health: number,
): SelectableBossAttack {
  // 确定分类
  const rangeCategory = resolveRangeCategory(distanceSquared);
  const healthCategory = resolveHealthCategory(health);

  // 获取配置池
  const configuredPool = ATTACK_POOL[rangeCategory][healthCategory];

  // 过滤可用技能
  const availablePool = configuredPool.filter((entry) =>
    isAttackAvailable(wardzilla, entry.attack, rangeCategory, distanceSquared),
  );

  // 如果没有可用技能，使用兜底池
  if (availablePool.length === 0) {
    return pickWeightedAttack(BASIC_ATTACK_FALLBACK_POOL);
  }

  return pickWeightedAttack(availablePool);
}
