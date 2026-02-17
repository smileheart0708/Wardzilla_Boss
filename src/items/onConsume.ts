/**
 * Wardzilla Boss - 自定义物品消耗效果
 * 
 * 职责：
 * 处理自定义物品被玩家食用后的效果
 * 
 * 当前实现：
 * - ptd:wardzilla_heart：击杀 Boss 后掉落的奖励物品
 *   食用后获得增益效果（8000 tick ≈ 6.7 分钟）
 */

import { ItemStack, Player } from "@minecraft/server";

/**
 * 物品消耗效果处理
 * 
 * 当玩家食用 ptd:wardzilla_heart 时，获得多项增益效果
 * 
 * 增益列表：
 * - 伤害吸收（Absorption II）：额外生命值护盾
 * - 生命恢复（Regeneration III）：持续恢复生命
 * - 抗性提升（Resistance III）：减少受到的伤害
 * - 力量（Strength IV）：增加近战伤害
 * - 防火（Fire Resistance）：免疫火焰伤害
 * - 夜视（Night Vision）：黑暗中可视
 * - 生命提升（Health Boost IV）：增加最大生命值
 * - 速度（Speed V）：增加移动速度
 * 
 * @param user - 使用物品的玩家
 * @param item - 被使用的物品堆
 */
export function onConsume(user: Player, item: ItemStack): void {
  const itemName = item.typeId;

  if (itemName === "ptd:wardzilla_heart") {
    user.addEffect("absorption", 8000, { amplifier: 1, showParticles: false });
    user.addEffect("regeneration", 8000, { amplifier: 2, showParticles: false });
    user.addEffect("resistance", 8000, { amplifier: 2, showParticles: false });
    user.addEffect("strength", 8000, { amplifier: 3, showParticles: false });
    user.addEffect("fire_resistance", 8000, { amplifier: 0, showParticles: false });
    user.addEffect("night_vision", 8000, { amplifier: 0, showParticles: false });
    user.addEffect("health_boost", 8000, { amplifier: 3, showParticles: false });
    user.addEffect("speed", 8000, { amplifier: 4, showParticles: false });
  }
  return;
}
