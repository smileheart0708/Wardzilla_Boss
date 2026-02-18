/**
 * Boss 阶段常量配置模块
 *
 * 集中管理所有可配置的常量，便于数值调整和维护
 */

import { GameMode } from "@minecraft/server";

/**
 * 排除的游戏模式列表
 *
 * 这些模式下的玩家不会被 Boss 视为目标或受到伤害：
 * - Creative: 创造模式，玩家无敌
 * - Spectator: 旁观模式，玩家不可交互
 */
export const PLAYER_EXCLUDE_GAMEMODES: GameMode[] = [
  GameMode.Creative,
  GameMode.Spectator,
];

/**
 * 通用实体排除类型列表
 *
 * 这些实体类型在大多数查询中都应该被排除：
 * - minecraft:arrow: 箭矢投射物
 * - minecraft:xp_orb: 经验球
 * - minecraft:item: 掉落物
 * - minecraft:thrown_trident: 投掷的三叉戟
 * - minecraft:breeze_wind_charge_projectile: Breeze 的风弹
 * - minecraft:splash_potion: 喷溅药水
 *
 * 排除原因：这些实体数量多、无战斗意义、会干扰目标选择
 */
export const COMMON_EXCLUDE_TYPES: string[] = [
  "minecraft:arrow",
  "minecraft:xp_orb",
  "minecraft:item",
  "minecraft:thrown_trident",
  "minecraft:breeze_wind_charge_projectile",
  "minecraft:splash_potion",
];

/**
 * 目标选择排除类型列表
 *
 * 在选择攻击目标时排除的类型：
 * - minecraft:player: 玩家有独立的优先选择逻辑
 * - COMMON_EXCLUDE_TYPES: 继承通用排除列表
 *
 * 注意：此列表用于非玩家目标选择，玩家目标单独处理
 */
export const TARGET_EXCLUDE_TYPES: string[] = [
  "minecraft:player",
  ...COMMON_EXCLUDE_TYPES,
];

/**
 * 大型击退免疫实体类型列表
 *
 * 这些实体对 applyKnockback 方法免疫，需要使用 applyImpulse 替代：
 * - minecraft:iron_golem: 铁傀儡
 * - minecraft:ravager: 劫掠兽
 * - minecraft:warden: 监守者
 * - minecraft:ender_dragon: 末影龙
 *
 * 设计考虑：这些实体体型巨大，普通击退效果不适用
 */
export const LARGE_KNOCKBACK_IMMUNE_TYPES: string[] = [
  "minecraft:iron_golem",
  "minecraft:ravager",
  "minecraft:warden",
  "minecraft:ender_dragon",
];

/**
 * Boss 死亡触发血量阈值
 *
 * 当血量降至此值以下时，触发死亡序列：
 * - 实体不会真正死亡（血量不会归零）
 * - 通过实体事件转换到死亡状态
 * - 执行死亡动画和战利品掉落
 *
 * 值为 100 而非 0 的原因：
 * - 防止意外的一击秒杀
 * - 给死亡序列预留处理时间
 */
export const BOSS_DEATH_HEALTH_THRESHOLD = 100;

/**
 * 小兵生成相关常量
 *
 * 用于 invulnerable（无敌召唤）技能：
 * - MINION_SPAWN_MAX_DISTANCE: 检测小兵数量的最大距离
 * - MINION_SPAWN_MAX_COUNT: 同一时间最多存在的小兵数量
 * - MINION_SPAWN_HEAL_AMOUNT: 每召唤一只小兵回复的血量
 */
export const MINION_SPAWN_MAX_DISTANCE = 32;
export const MINION_SPAWN_MAX_COUNT = 16;
export const MINION_SPAWN_HEAL_AMOUNT = 10;
