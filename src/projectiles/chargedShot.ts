/**
 * Wardzilla Boss - 充能射击投射物
 * 
 * 职责：
 * 处理 ptd:chargeshot 投射物命中时的爆炸效果
 * 
 * 注意：
 * 此文件定义的 projectileHit 与 soulProjectile.ts 中的同名函数
 * 在同一作用域下会产生冲突。实际使用时应合并或重命名。
 */

import { Entity } from "@minecraft/server";

/**
 * 充能射击命中效果
 * 
 * 当 ptd:chargeshot 击中目标时创建大范围爆炸
 * 
 * 爆炸参数：
 * - 半径：7 格（比 soulProjectile 中的 4 格更大）
 * - 不破坏方块
 * - 不造成火焰
 * 
 * @param source - 发射投射物的实体
 * @param projectile - 投射物实体
 * @param target - 被击中的目标
 */
export function projectileHit(
  source: Entity,
  projectile: Entity | undefined,
  target: Entity
): void {
  const projectileType = projectile?.typeId;
  const targetLocation = target?.location;

  if (projectileType === "ptd:chargeshot") {
    target.dimension.createExplosion(targetLocation, 7, {
      allowUnderwater: false,
      breaksBlocks: false,
      causesFire: false,
      source: source,
    });
  }
  return;
}
