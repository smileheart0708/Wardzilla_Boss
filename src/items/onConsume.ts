/**
 * Wardzilla Boss - 自定义物品消耗效果
 * 
 * 职责：
 * 处理自定义物品被玩家食用后的效果
 * 
 * 当前实现：
 * - ptd:wardzilla_heart：击杀 Boss 后掉落的奖励物品
 *   食用后获得永久性增益效果（99999 tick ≈ 83 分钟）
 */

import { ItemStack, Player } from "@minecraft/server";

/**
 * 物品消耗效果处理
 * 
 * 当玩家食用 ptd:wardzilla_heart 时，获得多项永久增益效果
 * 
 * 增益列表：
 * - 伤害吸收（Absorption IV）：额外生命值护盾
 * - 生命恢复（Regeneration IV）：持续恢复生命
 * - 抗性提升（Resistance IV）：减少受到的伤害
 * - 力量（Strength IV）：增加近战伤害
 * - 防火（Fire Resistance）：免疫火焰伤害
 * - 水下呼吸（Water Breathing）：水下不消耗氧气
 * - 夜视（Night Vision）：黑暗中可视
 * - 生命提升（Health Boost IV）：增加最大生命值
 * - 跳跃提升（Jump Boost II）：增加跳跃高度
 * - 速度（Speed III）：增加移动速度
 * - 饱和（Saturation IV）：持续恢复饥饿值
 * 
 * @param user - 使用物品的玩家
 * @param item - 被使用的物品堆
 */
export function onConsume(user: Player, item: ItemStack): void {
  const itemName = item.typeId;

  if (itemName === "ptd:wardzilla_heart") {
    // 伤害吸收 IV - 额外生命值护盾
    user.addEffect("absorption", 99999, { amplifier: 3, showParticles: false });

    // 生命恢复 IV - 持续恢复生命
    user.addEffect("regeneration", 99999, { amplifier: 3, showParticles: false });

    // 抗性提升 IV - 减少受到的伤害
    user.addEffect("resistance", 99999, { amplifier: 3, showParticles: false });

    // 力量 IV - 增加近战伤害
    user.addEffect("strength", 99999, { amplifier: 3, showParticles: false });

    // 防火 - 免疫火焰伤害
    user.addEffect("fire_resistance", 99999, { amplifier: 3, showParticles: false });

    // 水下呼吸 - 水下不消耗氧气
    user.addEffect("water_breathing", 99999, { amplifier: 3, showParticles: false });

    // 夜视 - 黑暗中可视
    user.addEffect("night_vision", 99999, { amplifier: 3, showParticles: false });

    // 生命提升 IV - 增加最大生命值
    user.addEffect("health_boost", 99999, { amplifier: 3, showParticles: false });

    // 跳跃提升 II - 增加跳跃高度
    user.addEffect("jump_boost", 99999, { amplifier: 1, showParticles: false });

    // 速度 III - 增加移动速度
    user.addEffect("speed", 99999, { amplifier: 2, showParticles: false });

    // 饱和 IV - 持续恢复饥饿值
    user.addEffect("saturation", 99999, { amplifier: 3, showParticles: false });
  }
  return;
}
