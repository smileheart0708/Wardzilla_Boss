import {
  Entity,
  EntityComponentTypes,
  EntityDamageCause,
  Player,
  system,
} from "@minecraft/server";
import {
  COMMON_EXCLUDE_TYPES,
  LARGE_KNOCKBACK_IMMUNE_TYPES,
  PLAYER_EXCLUDE_GAMEMODES,
  TARGET_EXCLUDE_TYPES,
} from "../bossConstants";
import { calculateDistance } from "../bossUtils";
import type { BossAttackProperty } from "./bossAttackTypes";

export function handleRangedAttackCategory(
  wardzilla: Entity,
  target: Entity,
  attack: BossAttackProperty,
): boolean {
  let attackTimer = wardzilla.getProperty("ptd:attack_timer") as number;
    if (attack === "tailwhipslam") {
      // === 尾巴猛击攻击 ===
      // 持续105tick，在31tick时产生冲击波
      let tailWhipSlam = system.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 105);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 105) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system.clearRun(tailWhipSlam);
        }
        if (
          wardzilla?.isValid &&
          target != undefined
        ) {
          const wardzillaLocation = wardzilla.location;

          // 计算冲击波生成位置：沿Boss视线方向偏移9格
          const direction = wardzilla.getViewDirection();
          const offset = 9;
          const offsetX = direction.x * offset;
          const offsetY = direction.y * offset;
          const offsetZ = direction.z * offset;
          const shockwaveLocation = {
            x: wardzillaLocation.x + offsetX,
            y: wardzillaLocation.y + offsetY,
            z: wardzillaLocation.z + offsetZ,
          };
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:ranged");
              wardzilla.setProperty("ptd:attack", "none");
              break;
            case 31:
              // 生成击退区域实体
              wardzilla.dimension.spawnEntity(
                "ptd:tailwhip_knockback",
                shockwaveLocation,
              );
              const shakeRadius = 28;
              const shockwaveRadius = 16;
              wardzilla.dimension
                .getEntities({
                  location: wardzillaLocation,
                  maxDistance: 28,
                  excludeFamilies: ["wardzilla", "inanimate", "projectile"],
                  excludeTypes: COMMON_EXCLUDE_TYPES,
                })
.forEach((entity: Entity) => {
                   const entityType = entity.typeId;
                   const entityLocation = entity.location;

                   // 计算从Boss到实体的向量分量
                   const dx = entityLocation.x - wardzillaLocation.x;
                  const dy = entityLocation.y - wardzillaLocation.y;
                  const dz = entityLocation.z - wardzillaLocation.z;

                  // 只计算水平距离用于冲击波（忽略Y轴差异）
                  const distance = Math.sqrt(dx * dx + dz * dz);

                  // === 冲击波力度衰减公式 ===
                  // 力度随距离线性衰减：距离越近力度越大
                  // 公式: strength = ((radius - distance) / radius) * (max - min) + min
                  // 这确保在冲击波边缘力度为最小值，中心为最大值
                  const horizontalStrength =
                    ((shockwaveRadius - distance) / shockwaveRadius) * (5 - 1) +
                    1;
                  const verticalStrength =
                    ((shockwaveRadius - distance) / shockwaveRadius) * (5 - 2) +
                    2;

                  // 添加随机偏移使击退效果更自然
                  const randomOffset = Math.random() * (1 - 0.1) + 0.1;

                  // 构建击退冲量向量：(方向向量 / 距离) * 力度 + 随机偏移
                  const impulse = {
                    x: (dx / distance) * horizontalStrength + randomOffset,
                    y: (dy / distance) * verticalStrength + randomOffset,
                    z: (dz / distance) * horizontalStrength + randomOffset,
                  };
                  if (entityType === "minecraft:player") {
                    // 玩家特殊处理：触发相机震动效果
                    // 震动强度同样随距离衰减
                    const shakeStrength =
                      ((shakeRadius - distance) / shakeRadius) * (0.1 - 0.05) +
                      0.05;
                    entity.runCommand(
                      `camerashake add @s ${shakeStrength} 1 rotational`,
                    );
                  } else if (
                    // 大型生物（铁傀儡、劫掠兽、监守者、末影龙）需要特殊处理
                    // 这些生物对普通击退免疫，使用applyImpulse替代applyKnockback
                    LARGE_KNOCKBACK_IMMUNE_TYPES.includes(entityType) &&
                    distance <= 16
                  ) {
                    entity?.applyImpulse(impulse);
                    entity?.applyDamage(40, {
                      damagingEntity: wardzilla,
                      cause: EntityDamageCause.entityAttack,
                    });
                  }
                });
              break;
          }
        }
      });
    } else if (attack === "atomicbreath") {
      // === 原子吐息攻击 ===
      // 持续100tick，54-85tick期间持续造成火焰伤害
      let atomicBreath = system.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 100);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 100) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system.clearRun(atomicBreath);
        }
        if (
          wardzilla?.isValid &&
          target != undefined
        ) {
          const wardzillaLocation = wardzilla.location;
          const targetLocation = target.location;
          const distance = calculateDistance(wardzillaLocation, targetLocation);

          // 吐息持续伤害阶段：每tick对12格内实体造成18点伤害+点燃
          if (attackTimer >= 54 && attackTimer <= 85) {
            wardzilla.dimension
              .getEntities({
                location: wardzillaLocation,
                minDistance: 1,
                maxDistance: 12,
                excludeFamilies: ["wardzilla", "inanimate", "projectile"],
                excludeTypes: TARGET_EXCLUDE_TYPES,
              })
              .forEach((entity) => {
                entity?.setOnFire(12, true);
                entity?.applyDamage(18, {
                  damagingEntity: wardzilla,
                  cause: EntityDamageCause.entityAttack,
                });
              });
            wardzilla.dimension
              .getPlayers({
                location: wardzillaLocation,
                maxDistance: 12,
                excludeGameModes: PLAYER_EXCLUDE_GAMEMODES,
              })
              .forEach((player: Player) => {
                player?.setOnFire(12, true);
                player?.applyDamage(18, {
                  damagingEntity: wardzilla,
                  cause: EntityDamageCause.entityAttack,
                });
              });
          }
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:ranged");
              wardzilla.setProperty("ptd:attack", "none");
              break;
            case 53:
              if (distance <= 12) {
                const shockwaveRadius = 12;
                wardzilla.dimension
                  .getEntities({
                    location: wardzillaLocation,
                    maxDistance: 12,
                    excludeFamilies: ["wardzilla", "inanimate"],
                    excludeTypes: TARGET_EXCLUDE_TYPES,
                  })
                  .forEach((entity) => {
                    const entityType = entity.typeId;
                    const entityLocation = entity.location;
                    const dx = entityLocation.x - wardzillaLocation.x;
                    const dy = entityLocation.y - wardzillaLocation.y;
                    const dz = entityLocation.z - wardzillaLocation.z;
                    const distance = Math.sqrt(dx * dx + dz * dz);
                    const impulseHorizontalStrength =
                      ((shockwaveRadius - distance) / shockwaveRadius) *
                        (5 - 1) +
                      1;
                    const impulseVerticalStrength =
                      ((shockwaveRadius - distance) / shockwaveRadius) *
                        (5 - 2) +
                      2;
                    const randomOffset = Math.random() * (1 - 0.1) + 0.1;
                    const impulse = {
                      x:
                        (dx / distance) * impulseVerticalStrength +
                        randomOffset,
                      y:
                        (dy / distance) * impulseHorizontalStrength +
                        randomOffset,
                      z:
                        (dz / distance) * impulseHorizontalStrength +
                        randomOffset,
                    };
                    const nx = dx / distance;
                    const nz = dz / distance;
                    const knockbackhorizontalStrength =
                      ((shockwaveRadius - distance) / shockwaveRadius) *
                        (12 - 4) +
                      4;
                    const knockbackVerticalStrength =
                      ((shockwaveRadius - distance) / shockwaveRadius) *
                        (2 - 1) +
                      1;
                    if (
                      LARGE_KNOCKBACK_IMMUNE_TYPES.includes(entityType) &&
                      distance <= 16
                    ) {
                      entity.applyImpulse(impulse);
                      if (entityType === "minecraft:warden")
                        entity?.applyDamage(150, {
                          damagingEntity: wardzilla,
                          cause: EntityDamageCause.entityAttack,
                        });
                      else
                        entity?.applyDamage(40, {
                          damagingEntity: wardzilla,
                          cause: EntityDamageCause.entityAttack,
                        });
                    } else {
                      entity.applyKnockback(
                        { x: nx, z: nz },
                        knockbackhorizontalStrength,
                      );
                      entity.setOnFire(5, true);
                    }
                  });
                wardzilla.dimension
                  .getPlayers({
                    location: wardzillaLocation,
                    maxDistance: 12,
                    excludeGameModes: PLAYER_EXCLUDE_GAMEMODES,
                  })
                  .forEach((player) => {
                    const playerLocation = player.location;
                    const dx = playerLocation.x - wardzillaLocation.x;
                    const dz = playerLocation.z - wardzillaLocation.z;
                    const distance = Math.sqrt(dx * dx + dz * dz);
                    const nx = dx / distance;
                    const nz = dz / distance;
                    const horizontalStrength =
                      ((shockwaveRadius - distance) / shockwaveRadius) *
                        (12 - 4) +
                      4;
                    const verticalStrength =
                      ((shockwaveRadius - distance) / shockwaveRadius) *
                        (2 - 1) +
                      1;
                    player.applyKnockback(
                      { x: nx, z: nz },
                      horizontalStrength,
                    );
                    player.setOnFire(5, true);
                  });
              }
              break;
          }
        }
      });
    } else if (attack === "chargeshot") {
      // === 蓄力射击攻击 ===
      // 持续50tick，33tick时生成投射物，34tick时发射
      let chargeShot = system.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 50);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 50) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system.clearRun(chargeShot);
        }
        if (
          wardzilla?.isValid &&
          target != undefined
        ) {
          const wardzillaLocation = wardzilla.location;
          const targetLocation = target.location;
          const distance = calculateDistance(wardzillaLocation, targetLocation);

          // 查找刚生成的charged shot投射物实体
          const chargedShot = wardzilla.dimension.getEntities({
            type: "ptd:chargeshot",
            location: wardzillaLocation,
            closest: 1,
          })[0];
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:ranged");
              wardzilla.setProperty("ptd:attack", "none");
              break;
            case 33:
              // 触发生成投射物的实体事件
              if (distance <= 48) {
                wardzilla.triggerEvent("ptd:shoot_chargeshot");
              }
              break;
            case 34:
              if (chargedShot) {
                const projectile = chargedShot?.getComponent(
                  EntityComponentTypes.Projectile,
                );
                const projectileLocation = chargedShot.location;
                const speed = 1.3;

                // === 投射物弹道计算 ===
                // 计算从投射物到目标的方向向量
                const direction = {
                  x: targetLocation.x - projectileLocation.x,
                  y: targetLocation.y + 0.5 - projectileLocation.y, // 瞄准玩家腰部高度
                  z: targetLocation.z - projectileLocation.z,
                };

                // 归一化：将方向向量转换为单位向量（长度为1）
                const magnitude = calculateDistance(
                  projectileLocation,
                  targetLocation,
                );
                const unitVector = {
                  x: direction.x / magnitude,
                  y: direction.y / magnitude,
                  z: direction.z / magnitude,
                };

                // 速度 = 单位向量 * 速度标量
                const velocity = {
                  x: unitVector.x * speed,
                  y: unitVector.y * speed,
                  z: unitVector.z * speed,
                };
                projectile?.shoot(velocity);

                // === 投射物朝向计算 ===
                // 需要计算yaw和pitch让投射物模型朝向正确
                const playerLocation = target.location;
                const deltaX = playerLocation.x - projectileLocation.x;
                const deltaY = playerLocation.y - projectileLocation.y;
                const deltaZ = playerLocation.z - projectileLocation.z;
                const horizontalDistance = Math.sqrt(
                  deltaX * deltaX + deltaZ * deltaZ,
                );

                // yaw: 水平旋转角度（使用atan2计算反正切）
                // -90度偏移是因为Minecraft的坐标系差异
                const yaw = Math.atan2(deltaZ, deltaX) * (180 / Math.PI) - 90;

                // pitch: 垂直旋转角度（负值因为Minecraft坐标系Y轴向上为正）
                const pitch =
                  Math.atan2(deltaY, horizontalDistance) * (-180 / Math.PI);
                const newRotation = { x: pitch, y: yaw };

                // 通过实体属性同步旋转给客户端
                chargedShot?.setProperty("ptd:rotation_x", pitch);
                chargedShot?.setProperty("ptd:rotation_y", yaw);

                // 延迟1tick设置旋转，确保实体状态同步
                const setRot = system.runTimeout(() => {
                  chargedShot.setRotation(newRotation);
                  system.clearRun(setRot);
                }, 1);
              }
              break;
          }
        }
      });
    } else if (attack === "soulsrelease") {
      let soulsRelease = system.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 170);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 170) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system.clearRun(soulsRelease);
        }
        if (
          wardzilla?.isValid &&
          target != undefined
        ) {
          if (
            attackTimer === 50 ||
            attackTimer === 73 ||
            attackTimer === 95 ||
            attackTimer === 118 ||
            attackTimer === 140
          ) {
            wardzilla.triggerEvent("ptd:shoot_soul");
          }
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:ranged");
              wardzilla.setProperty("ptd:attack", "none");
              break;
          }
        }
      });
    } else if (attack === "sonicboom") {
      let sonicAttack = system.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 60);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 60) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system.clearRun(sonicAttack);
        }
        if (
          wardzilla?.isValid &&
          target != undefined
        ) {
          const wardzillaLocation = wardzilla.location;
          const targetLocation = target.location;
          const distance = calculateDistance(wardzillaLocation, targetLocation);
          const sonicBoom = wardzilla.dimension.getEntities({
            type: "ptd:sonic_boom",
            location: wardzillaLocation,
            closest: 1,
          })[0];
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:ranged");
              wardzilla.setProperty("ptd:attack", "none");
              break;
            case 34:
              if (distance <= 48) {
                wardzilla.triggerEvent("ptd:sonic_boom");
              }
              break;
            case 35:
              if (sonicBoom) {
                const projectile = sonicBoom?.getComponent(
                  EntityComponentTypes.Projectile,
                );
                const projectileLocation = sonicBoom.location;
                const speed = 2;
                const direction = {
                  x: targetLocation.x - projectileLocation.x,
                  y: targetLocation.y + 0.5 - projectileLocation.y,
                  z: targetLocation.z - projectileLocation.z,
                };
                const distance = calculateDistance(
                  projectileLocation,
                  targetLocation,
                );
                const unitVector = {
                  x: direction.x / distance,
                  y: direction.y / distance,
                  z: direction.z / distance,
                };
                const velocity = {
                  x: unitVector.x * speed,
                  y: unitVector.y * speed,
                  z: unitVector.z * speed,
                };
                projectile?.shoot(velocity);
              }
              break;
          }
        }
      });
    } else {
      return false;
    }
  return true;
}
