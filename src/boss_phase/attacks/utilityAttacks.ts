import {
  Entity,
  EntityDamageCause,
  system,
} from "@minecraft/server";
import type { Vector3 } from "@minecraft/server";
import { readHealthCurrentValue, withHealthComponent } from "../../entityComponent";
import { readNumberProperty } from "../../entityProperty";
import {
  LARGE_KNOCKBACK_IMMUNE_TYPES,
  MINION_SPAWN_MAX_COUNT,
  MINION_SPAWN_MAX_DISTANCE,
  MINION_SPAWN_HEAL_AMOUNT,
  PLAYER_EXCLUDE_GAMEMODES,
  TARGET_EXCLUDE_TYPES,
} from "../bossConstants";
import { calculateDistance } from "../bossUtils";
import type { SelectableBossAttack } from "./bossAttackTypes";

export function handleUtilityAttackCategory(
  wardzilla: Entity,
  target: Entity,
  attack: SelectableBossAttack,
): boolean {
  let attackTimer = readNumberProperty(wardzilla, "ptd:attack_timer");
  if (attack === "warcry") {
    let warcry = system.runInterval(() => {
      attackTimer = Math.min(attackTimer + 1, 80);
      wardzilla.setProperty("ptd:attack_timer", attackTimer);
      if (attackTimer === 80) {
        wardzilla.setProperty("ptd:attack_timer", 0);
        wardzilla.setProperty("ptd:switch_attack", true);
        wardzilla.triggerEvent("ptd:melee");
        attackTimer = 0;
        system.clearRun(warcry);
      }
      if (wardzilla.isValid && target.isValid) {
        const wardzillaLocation = wardzilla.location;
        const nearbyEntities = wardzilla.dimension.getEntities({
          location: wardzillaLocation,
          minDistance: 1,
          maxDistance: 28,
          excludeFamilies: ["wardzilla", "inanimate", "projectile"],
          excludeTypes: TARGET_EXCLUDE_TYPES,
        });
        const nearbyPlayers = wardzilla.dimension.getPlayers({
          location: wardzillaLocation,
          minDistance: 1,
          maxDistance: 28,
          excludeGameModes: PLAYER_EXCLUDE_GAMEMODES,
        });
        if (nearbyPlayers.length > 0) {
          for (const player of nearbyPlayers) {
            if (player.isValid) {
              const targetLocation = player.location;
              const speed = 1.4;
              if (attackTimer >= 30 && attackTimer <= 70) {
                const direction = {
                  x: targetLocation.x - wardzillaLocation.x,
                  y: targetLocation.y + 0.5 - wardzillaLocation.y,
                  z: targetLocation.z - wardzillaLocation.z,
                };
                const magnitude = calculateDistance(
                  wardzillaLocation,
                  targetLocation,
                );
                const unitVector = {
                  x: direction.x / magnitude,
                  y: direction.y / magnitude,
                  z: direction.z / magnitude,
                };
                const velocity = {
                  x: unitVector.x * speed,
                  y: unitVector.y * speed,
                  z: unitVector.z * speed,
                };
                player.applyKnockback({ x: -velocity.x, z: -velocity.z }, 0.7);
                player.applyDamage(3, {
                  damagingEntity: wardzilla,
                  cause: EntityDamageCause.entityAttack,
                });
                player.addEffect("darkness", 60, {
                  amplifier: 0,
                  showParticles: true,
                });
              }
            } else continue;
          }
          if (nearbyEntities.length > 0) {
            for (const entity of nearbyEntities) {
              if (entity.isValid) {
                const targetLocation = entity.location;
                const speed = 1.4;
                if (attackTimer >= 30 && attackTimer <= 70) {
                  const direction = {
                    x: targetLocation.x - wardzillaLocation.x,
                    y: targetLocation.y + 0.5 - wardzillaLocation.y,
                    z: targetLocation.z - wardzillaLocation.z,
                  };
                  const magnitude = calculateDistance(
                    wardzillaLocation,
                    targetLocation,
                  );
                  const unitVector = {
                    x: direction.x / magnitude,
                    y: direction.y / magnitude,
                    z: direction.z / magnitude,
                  };
                  const velocity = {
                    x: unitVector.x * speed,
                    y: unitVector.y * speed,
                    z: unitVector.z * speed,
                  };
                  entity.applyKnockback(
                    { x: -velocity.x, z: -velocity.z },
                    0.7,
                  );
                  entity.applyDamage(3, {
                    damagingEntity: wardzilla,
                    cause: EntityDamageCause.entityAttack,
                  });
                  entity.addEffect("darkness", 60, {
                    amplifier: 0,
                    showParticles: true,
                  });
                }
              } else continue;
            }
          }
        } else if (nearbyEntities.length > 0) {
          for (const entity of nearbyEntities) {
            if (entity.isValid) {
              const entityType = entity.typeId;
              const targetLocation = entity.location;
              const knockbackSpeed = 1.4;
              const impulseSpeed = 0.1;
              if (attackTimer >= 30 && attackTimer <= 70) {
                const direction = {
                  x: targetLocation.x - wardzillaLocation.x,
                  y: targetLocation.y + 0.5 - wardzillaLocation.y,
                  z: targetLocation.z - wardzillaLocation.z,
                };
                const magnitude = calculateDistance(
                  wardzillaLocation,
                  targetLocation,
                );
                const unitVector = {
                  x: direction.x / magnitude,
                  y: direction.y / magnitude,
                  z: direction.z / magnitude,
                };
                const velocity = {
                  x: unitVector.x * knockbackSpeed,
                  y: unitVector.y * knockbackSpeed,
                  z: unitVector.z * knockbackSpeed,
                };
                const impulse = {
                  x: -unitVector.x * impulseSpeed,
                  y: -unitVector.y * impulseSpeed,
                  z: -unitVector.z * impulseSpeed,
                };
                if (LARGE_KNOCKBACK_IMMUNE_TYPES.includes(entityType))
                  entity.applyImpulse(impulse);
                else
                  entity.applyKnockback(
                    { x: -velocity.x, z: -velocity.z },
                    0.7,
                  );
                entity.applyDamage(3, {
                  damagingEntity: wardzilla,
                  cause: EntityDamageCause.entityAttack,
                });
                entity.addEffect("darkness", 60, {
                  amplifier: 0,
                  showParticles: true,
                });
              }
            } else continue;
          }
        }
        switch (attackTimer) {
          case 1:
            wardzilla.triggerEvent("ptd:ranged");
            wardzilla.setProperty("ptd:attack", "none");
            break;
        }
      }
    });
  } else if (attack === "invulnerable") {
    // === 无敌召唤攻击 ===
    // 持续90tick，期间Boss进入无敌状态并召唤小兵回血
    // 前置条件：32格内小怪数量不超过16个

    const nearbyMinionCount = wardzilla.dimension.getEntities({
      location: wardzilla.location,
      maxDistance: MINION_SPAWN_MAX_DISTANCE,
      type: "ptd:wardzilla_minion",
    }).length;

    if (nearbyMinionCount >= MINION_SPAWN_MAX_COUNT) {
      // 小怪达到上限时，强制放弃该技能，避免触发无效的无敌召唤动画
      wardzilla.setProperty("ptd:attack", "idle");
      wardzilla.setProperty("ptd:attack_timer", 0);
      wardzilla.setProperty("ptd:switch_attack", true);
      wardzilla.triggerEvent("ptd:melee");
      return true;
    }

    let invulnerable = system.runInterval(() => {
      attackTimer = Math.min(attackTimer + 1, 90);
      wardzilla.setProperty("ptd:attack_timer", attackTimer);
      if (attackTimer === 90) {
        wardzilla.setProperty("ptd:attack_timer", 0);
        wardzilla.setProperty("ptd:switch_attack", true);
        wardzilla.triggerEvent("ptd:melee");
        attackTimer = 0;
        system.clearRun(invulnerable);
      }
      if (wardzilla.isValid && target.isValid) {
        const wardzillaLocation = wardzilla.location;
        const wardzillaHealth = readHealthCurrentValue(wardzilla, 0);
        switch (attackTimer) {
          case 1:
            // 同时触发远程动画和无敌状态
            wardzilla.triggerEvent("ptd:ranged");
            wardzilla.triggerEvent("ptd:invulnerable");
            wardzilla.setProperty("ptd:attack", "none");
            break;
          case 20:
          case 25:
          case 30:
          case 35:
          case 40:
          case 45:
          case 50:
          case 55:
          case 60:
            summonMinion(wardzilla, wardzillaLocation);
            withHealthComponent(wardzilla, (healthComponent) => {
              healthComponent.setCurrentValue(
                wardzillaHealth + MINION_SPAWN_HEAL_AMOUNT,
              );
            });
            break;
          case 65:
            // 移除无敌状态
            wardzilla.triggerEvent("ptd:remove_invulnerable");
            break;
        }
      }
    });

    /**
     * 召唤小兵函数
     * 在Boss周围随机生成一个可用位置召唤wardzilla_minion实体
     * @param wardzilla - Boss实体
     * @param wardzillaLocation - Boss位置
     */
    function summonMinion(wardzilla: Entity, wardzillaLocation: Vector3): void {
      // 生成随机XZ偏移：3-7格范围内，随机正负方向
      const randomXZOffset = () => {
        const baseOffset = 3;
        const additionalOffset = Math.random() * 4;
        return Math.random() < 0.5
          ? -(baseOffset + additionalOffset)
          : baseOffset + additionalOffset;
      };
      const randomYOffset = () => Math.random() * 2;
      const generateRandomLocation = () => ({
        x: wardzillaLocation.x + randomXZOffset(),
        y: wardzillaLocation.y + randomYOffset(),
        z: wardzillaLocation.z + randomXZOffset(),
      });

      // 检查位置是否为空气方块（可生成）
      const isAirBlock = (location: Vector3): boolean => {
        const block = wardzilla.dimension.getBlock(location);
        return block?.permutation.type.id === "minecraft:air";
      };

      // 最多尝试20次寻找有效生成位置
      let randomLocation = generateRandomLocation();
      let attempts = 0;
      while (!isAirBlock(randomLocation) && attempts < 20) {
        randomLocation = generateRandomLocation();
        attempts++;
      }
      if (attempts < 20) {
        wardzilla.dimension.spawnEntity("ptd:wardzilla_minion", randomLocation);
        wardzilla.dimension.spawnParticle(
          "minecraft:death_explosion_emitter",
          randomLocation,
        );
        wardzilla.dimension.spawnParticle("ptd:soul_explosion", randomLocation);
        wardzilla.dimension.playSound(
          "mob.wardzilla.summon_minion",
          randomLocation,
        );
      }
    }
  } else if (attack === "idle") {
    let idle = system.runInterval(() => {
      attackTimer = Math.min(attackTimer + 1, 20);
      wardzilla.setProperty("ptd:attack_timer", attackTimer);
      if (attackTimer === 20) {
        wardzilla.setProperty("ptd:attack_timer", 0);
        wardzilla.setProperty("ptd:switch_attack", true);
        wardzilla.triggerEvent("ptd:melee");
        attackTimer = 0;
        system.clearRun(idle);
      }
      if (wardzilla.isValid && target.isValid) {
        switch (attackTimer) {
          case 1:
            wardzilla.setProperty("ptd:switch_attack", true);
            wardzilla.triggerEvent("ptd:melee");
            wardzilla.setProperty("ptd:attack", "none");
            break;
        }
      }
    });
  } else {
    return false;
  }
  return true;
}
