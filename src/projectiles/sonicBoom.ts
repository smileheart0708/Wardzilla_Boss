/**
 * Wardzilla Boss - 音爆攻击系统
 *
 * 职责：
 * 当 ptd:sonic_boom 实体存在时，对周围实体造成音爆伤害
 *
 * 音爆效果：
 * - 生成视觉粒子效果
 * - 对不同类型实体造成不同伤害
 * - 清除附近掉落物
 */

import { Entity, EntityDamageCause } from "@minecraft/server";

/**
 * 音爆攻击效果处理
 *
 * 攻击逻辑：
 * 1. 生成音爆粒子效果
 * 2. 获取附近实体和掉落物
 * 3. 找到最近的 Wardzilla 本体作为伤害来源
 * 4. 对范围内实体造成差异化伤害
 *
 * 伤害分级：
 * - 监守者（Warden）：150 伤害 + 击退
 * - 铁傀儡/劫掠兽/末影龙：50 伤害 + 击退
 * - 其他实体：20 伤害 + 击退
 *
 * @param sonicBoom - 音爆投射物实体
 */
export function sonicBoom(sonicBoom: Entity): void {
  const sonicBoomLocation = sonicBoom.location;

  // 生成音爆粒子效果
  sonicBoom.dimension.spawnParticle(
    "ptd:wardzilla_sonicboom",
    sonicBoomLocation,
  );
  sonicBoom.dimension.spawnParticle("ptd:sonicboom_soul", sonicBoomLocation);

  // 获取范围内受影响的实体（排除 Wardzilla 和非活动实体）
  const nearbyEntities = sonicBoom.dimension.getEntities({
    location: sonicBoomLocation,
    maxDistance: 5,
    excludeFamilies: ["wardzilla", "inanimate"],
    excludeTypes: [
      "minecraft:arrow",
      "minecraft:xp_orb",
      "minecraft:item",
      "minecraft:thrown_trident",
      "minecraft:breeze_wind_charge_projectile",
      "minecraft:splash_potion",
    ],
  });

  // 获取附近掉落物（用于清除）
  const nearbyItems = sonicBoom.dimension.getEntities({
    location: sonicBoomLocation,
    maxDistance: 3.5,
    type: "minecraft:item",
  });

  // 找到最近的 Wardzilla 本体作为伤害来源
  const wardzilla = sonicBoom.dimension.getEntities({
    location: sonicBoomLocation,
    closest: 1,
    type: "ptd:wardzilla",
  })[0];

  if (!wardzilla) {
    return;
  }
  const wardzillaLocation = wardzilla.location;

  /**
   * 三重循环执行伤害逻辑
   *
   * 注意：当前实现中循环变量 dx/dy/dz 未在内部使用
   * 实际效果等效于执行一次 forEach
   * 这可能是为了确保效果在多 tick 内持续，或保留扩展空间
   */
  for (let dx = -2; dx <= 2; dx++) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dz = -2; dz <= 2; dz++) {
        try {
          // 遍历所有受影响的实体
          nearbyEntities.forEach((entity: Entity) => {
            if (entity.isValid) {
              const entityType = entity.typeId;
              const entityLocation = entity.location;

              // 计算从 Wardzilla 到实体的方向向量
              const dx = entityLocation.x - wardzillaLocation.x;
              const dy = entityLocation.y - wardzillaLocation.y;
              const dz = entityLocation.z - wardzillaLocation.z;
              const distance = Math.sqrt(dx * dx + dz * dz);

              // 计算击退冲量（基于方向）
              const impulse = {
                x: dx > 0 ? 0.06 : 0,
                y: dy > 0 ? 0.06 : 0,
                z: dz > 0 ? 0.06 : 0,
              };

              // 归一化水平方向向量（用于击退）
              const nx = dx / distance;
              const nz = dz / distance;

              // 根据实体类型应用不同伤害
              if (entityType === "minecraft:warden") {
                // 监守者：最高伤害（Boss 级对抗）
                entity.applyImpulse(impulse);
                entity.applyDamage(150, {
                  cause: EntityDamageCause.sonicBoom,
                  damagingProjectile: sonicBoom,
                  damagingEntity: wardzilla,
                });
              } else if (
                entityType === "minecraft:iron_golem" ||
                entityType === "minecraft:ravager" ||
                entityType === "minecraft:ender_dragon"
              ) {
                // 强力生物：中等伤害
                entity.applyImpulse(impulse);
                entity.applyDamage(50, {
                  cause: EntityDamageCause.sonicBoom,
                  damagingProjectile: sonicBoom,
                  damagingEntity: wardzilla,
                });
              } else {
                // 普通实体：基础伤害 + 击退
                entity.applyKnockback({ x: nx, z: nz }, 2);
                entity.applyDamage(20, {
                  cause: EntityDamageCause.sonicBoom,
                  damagingProjectile: sonicBoom,
                  damagingEntity: wardzilla,
                });
              }
            }
          });

          // 清除附近掉落物
          nearbyItems.forEach((item: Entity) => {
            if (item.isValid) {
              item.remove();
            }
          });
        } catch (error) {
          // 静默处理错误，避免中断执行
        }
      }
    }
  }
}
