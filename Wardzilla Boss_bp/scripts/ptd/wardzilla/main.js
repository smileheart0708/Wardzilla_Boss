// src/main.ts
import { system as system3, world } from "@minecraft/server";

// src/tail_phase/tail.ts
import {
  EntityComponentTypes,
  EntityDamageCause,
  GameMode,
  system
} from "@minecraft/server";
function spawningMechanics(warden) {
  const location = warden.location;
  const spawnChance = Math.floor(Math.random() * 100) + 1;
  if (spawnChance <= 25) {
    warden.dimension.spawnEntity("ptd:wardzilla_tail", location);
    const players = warden.dimension.getPlayers({
      location,
      maxDistance: 32
    });
    players.forEach((player) => {
      player.addEffect("darkness", 100, { amplifier: 2, showParticles: false });
    });
    let delayDespawn = system.runTimeout(() => {
      warden.remove();
      system.clearRun(delayDespawn);
    }, 1);
  }
  return;
}
function wardzillaTailMechanics(wardzillaTail) {
  let cooldown = wardzillaTail.getProperty("ptd:cooldown");
  let tail_whip_timing = wardzillaTail.getProperty("ptd:tail_whip_timing");
  const tailLocation = wardzillaTail.location;
  const isSpawning = wardzillaTail.getProperty("ptd:spawning");
  const isAttacking = wardzillaTail.getProperty("ptd:attacking");
  const isDead = wardzillaTail.getProperty("ptd:dead");
  const health = wardzillaTail.getComponent(
    EntityComponentTypes.Health
  ).currentValue;
  const nearbyPlayer = wardzillaTail.dimension.getPlayers({
    location: tailLocation,
    excludeGameModes: [GameMode.creative, GameMode.spectator],
    maxDistance: 12,
    closest: 1
  })[0];
  const targetHostile = wardzillaTail.dimension.getEntities({
    location: tailLocation,
    maxDistance: 12,
    closest: 1,
    families: ["monster"],
    excludeFamilies: ["wardzilla"]
  })[0];
  const targetOther = wardzillaTail.dimension.getEntities({
    location: tailLocation,
    maxDistance: 12,
    closest: 1,
    excludeFamilies: [
      "player",
      "monster",
      "wardzilla",
      "inanimate",
      "projectile"
    ],
    excludeTypes: [
      "minecraft:arrow",
      "minecraft:xp_orb",
      "minecraft:item",
      "minecraft:thrown_trident",
      "minecraft:breeze_wind_charge_projectile",
      "minecraft:splash_potion"
    ]
  })[0];
  if (!isSpawning) {
    if (nearbyPlayer && health > 100) {
      const playerLocation = nearbyPlayer.location;
      const deltaX = playerLocation.x - tailLocation.x;
      const deltaY = playerLocation.y - tailLocation.y;
      const yaw = Math.atan2(deltaY, deltaX) * (180 / Math.PI) - 90;
      const pitch = wardzillaTail.getRotation().x;
      const newRotation = { x: pitch, y: yaw };
      wardzillaTail.setRotation(newRotation);
      const playerDirection = nearbyPlayer.getViewDirection();
      const offset = 0.5;
      const offsetX = playerDirection.x * offset;
      const offsetY = playerDirection.y * offset;
      const offsetZ = playerDirection.z * offset;
      const shockwaveLocation = {
        x: playerLocation.x + offsetX,
        y: playerLocation.y + offsetY,
        z: playerLocation.z + offsetZ
      };
      if (cooldown === 0) {
        if (tail_whip_timing < 24) {
          tail_whip_timing++;
          wardzillaTail.setProperty("ptd:tail_whip_timing", tail_whip_timing);
        }
        if (!isAttacking) wardzillaTail.setProperty("ptd:attacking", true);
        if (tail_whip_timing === 24) {
          if (isAttacking) wardzillaTail.setProperty("ptd:attacking", false);
          wardzillaTail.dimension.spawnEntity(
            "ptd:tailwhip_knockback",
            shockwaveLocation
          );
          wardzillaTail.dimension.playSound(
            "mob.wither.break_block",
            shockwaveLocation
          );
          const shakeRadius = 28;
          const shockwaveRadius = 16;
          wardzillaTail.dimension.getEntities({
            location: shockwaveLocation,
            maxDistance: 28,
            excludeFamilies: ["wardzilla", "inanimate", "projectile"],
            excludeTypes: [
              "minecraft:arrow",
              "minecraft:xp_orb",
              "minecraft:item",
              "minecraft:thrown_trident",
              "minecraft:breeze_wind_charge_projectile",
              "minecraft:splash_potion"
            ]
          }).forEach((entity) => {
            const entityType = entity.typeId;
            const entityLocation = entity.location;
            const dx = entityLocation.x - shockwaveLocation.x;
            const dy = entityLocation.y - shockwaveLocation.y;
            const dz = entityLocation.z - shockwaveLocation.z;
            const distance = Math.sqrt(dx * dx + dz * dz);
            const horizontalStrength = (shockwaveRadius - distance) / shockwaveRadius * (5 - 1) + 1;
            const verticalStrength = (shockwaveRadius - distance) / shockwaveRadius * (5 - 2) + 2;
            const randomOffset = Math.random() * (1 - 0.1) + 0.1;
            const impulse = {
              x: dx / distance * horizontalStrength + randomOffset,
              y: dy / distance * verticalStrength + randomOffset,
              z: dz / distance * horizontalStrength + randomOffset
            };
            if (entityType === "minecraft:player") {
              const shakeStrength = (shakeRadius - distance) / shakeRadius * (0.1 - 0.05) + 0.05;
              entity.runCommandAsync(
                `camerashake add @s ${shakeStrength} 1 rotational`
              );
            } else if ((entityType === "minecraft:iron_golem" || entityType === "minecraft:ravager" || entityType === "minecraft:warden" || entityType === "minecraft:ender_dragon") && distance <= 16) {
              entity?.applyImpulse(impulse);
              entity?.applyDamage(40, {
                damagingEntity: wardzillaTail,
                cause: EntityDamageCause.entityAttack
              });
            }
          });
          cooldown = 130;
          wardzillaTail.setProperty("ptd:cooldown", cooldown);
          tail_whip_timing = 0;
          wardzillaTail.setProperty("ptd:tail_whip_timing", tail_whip_timing);
        }
      }
    } else if (targetHostile && health > 100) {
      const targetLocation = targetHostile.location;
      const deltaX = targetLocation.x - tailLocation.x;
      const deltaY = targetLocation.y - tailLocation.y;
      const yaw = Math.atan2(deltaY, deltaX) * (180 / Math.PI) - 90;
      const pitch = wardzillaTail.getRotation().x;
      const newRotation = { x: pitch, y: yaw };
      wardzillaTail.setRotation(newRotation);
      const targetDirection = targetHostile.getViewDirection();
      const offset = 0.5;
      const offsetX = targetDirection.x * offset;
      const offsetY = targetDirection.y * offset;
      const offsetZ = targetDirection.z * offset;
      const shockwaveLocation = {
        x: targetLocation.x + offsetX,
        y: targetLocation.y + offsetY,
        z: targetLocation.z + offsetZ
      };
      if (cooldown === 0) {
        if (tail_whip_timing < 24) {
          tail_whip_timing++;
          wardzillaTail.setProperty("ptd:tail_whip_timing", tail_whip_timing);
        }
        if (!isAttacking) wardzillaTail.setProperty("ptd:attacking", true);
        if (tail_whip_timing === 24) {
          if (isAttacking) wardzillaTail.setProperty("ptd:attacking", false);
          wardzillaTail.dimension.spawnEntity(
            "ptd:tailwhip_knockback",
            shockwaveLocation
          );
          wardzillaTail.dimension.playSound(
            "mob.wither.break_block",
            shockwaveLocation
          );
          const shakeRadius = 28;
          const shockwaveRadius = 16;
          wardzillaTail.dimension.getEntities({
            location: shockwaveLocation,
            maxDistance: 28,
            excludeFamilies: ["wardzilla", "inanimate", "projectile"],
            excludeTypes: [
              "minecraft:arrow",
              "minecraft:xp_orb",
              "minecraft:item",
              "minecraft:thrown_trident",
              "minecraft:breeze_wind_charge_projectile",
              "minecraft:splash_potion"
            ]
          }).forEach((entity) => {
            const entityType = entity.typeId;
            const entityLocation = entity.location;
            const dx = entityLocation.x - shockwaveLocation.x;
            const dy = entityLocation.y - shockwaveLocation.y;
            const dz = entityLocation.z - shockwaveLocation.z;
            const distance = Math.sqrt(dx * dx + dz * dz);
            const horizontalStrength = (shockwaveRadius - distance) / shockwaveRadius * (5 - 1) + 1;
            const verticalStrength = (shockwaveRadius - distance) / shockwaveRadius * (5 - 2) + 2;
            const randomOffset = Math.random() * (1 - 0.1) + 0.1;
            const impulse = {
              x: dx / distance * horizontalStrength + randomOffset,
              y: dy / distance * verticalStrength + randomOffset,
              z: dz / distance * horizontalStrength + randomOffset
            };
            if (entityType === "minecraft:player") {
              const shakeStrength = (shakeRadius - distance) / shakeRadius * (0.1 - 0.05) + 0.05;
              entity.runCommandAsync(
                `camerashake add @s ${shakeStrength} 1 rotational`
              );
            } else if ((entityType === "minecraft:iron_golem" || entityType === "minecraft:ravager" || entityType === "minecraft:warden" || entityType === "minecraft:ender_dragon") && distance <= 16) {
              entity?.applyImpulse(impulse);
              entity?.applyDamage(40, {
                damagingEntity: wardzillaTail,
                cause: EntityDamageCause.entityAttack
              });
            }
          });
          cooldown = 130;
          wardzillaTail.setProperty("ptd:cooldown", cooldown);
          tail_whip_timing = 0;
          wardzillaTail.setProperty("ptd:tail_whip_timing", tail_whip_timing);
        }
      }
    } else if (targetOther && health > 100) {
      const targetLocation = targetOther.location;
      const deltaX = targetLocation.x - tailLocation.x;
      const deltaY = targetLocation.y - tailLocation.y;
      const yaw = Math.atan2(deltaY, deltaX) * (180 / Math.PI) - 90;
      const pitch = wardzillaTail.getRotation().x;
      const newRotation = { x: pitch, y: yaw };
      wardzillaTail.setRotation(newRotation);
      const targetDirection = targetOther.getViewDirection();
      const offset = 0.5;
      const offsetX = targetDirection.x * offset;
      const offsetY = targetDirection.y * offset;
      const offsetZ = targetDirection.z * offset;
      const shockwaveLocation = {
        x: targetLocation.x + offsetX,
        y: targetLocation.y + offsetY,
        z: targetLocation.z + offsetZ
      };
      if (cooldown === 0) {
        if (tail_whip_timing < 24) {
          tail_whip_timing++;
          wardzillaTail.setProperty("ptd:tail_whip_timing", tail_whip_timing);
        }
        if (!isAttacking) wardzillaTail.setProperty("ptd:attacking", true);
        if (tail_whip_timing === 24) {
          if (isAttacking) wardzillaTail.setProperty("ptd:attacking", false);
          wardzillaTail.dimension.spawnEntity(
            "ptd:tailwhip_knockback",
            shockwaveLocation
          );
          wardzillaTail.dimension.playSound(
            "mob.wither.break_block",
            shockwaveLocation
          );
          const shakeRadius = 28;
          const shockwaveRadius = 16;
          wardzillaTail.dimension.getEntities({
            location: shockwaveLocation,
            maxDistance: 28,
            excludeFamilies: ["wardzilla", "inanimate", "projectile"],
            excludeTypes: [
              "minecraft:arrow",
              "minecraft:xp_orb",
              "minecraft:item",
              "minecraft:thrown_trident",
              "minecraft:breeze_wind_charge_projectile",
              "minecraft:splash_potion"
            ]
          }).forEach((entity) => {
            const entityType = entity.typeId;
            const entityLocation = entity.location;
            const dx = entityLocation.x - shockwaveLocation.x;
            const dy = entityLocation.y - shockwaveLocation.y;
            const dz = entityLocation.z - shockwaveLocation.z;
            const distance = Math.sqrt(dx * dx + dz * dz);
            const horizontalStrength = (shockwaveRadius - distance) / shockwaveRadius * (5 - 1) + 1;
            const verticalStrength = (shockwaveRadius - distance) / shockwaveRadius * (5 - 2) + 2;
            const randomOffset = Math.random() * (1 - 0.1) + 0.1;
            const impulse = {
              x: dx / distance * horizontalStrength + randomOffset,
              y: dy / distance * verticalStrength + randomOffset,
              z: dz / distance * horizontalStrength + randomOffset
            };
            if (entityType === "minecraft:player") {
              const shakeStrength = (shakeRadius - distance) / shakeRadius * (0.1 - 0.05) + 0.05;
              entity.runCommandAsync(
                `camerashake add @s ${shakeStrength} 1 rotational`
              );
            } else if ((entityType === "minecraft:iron_golem" || entityType === "minecraft:ravager" || entityType === "minecraft:warden" || entityType === "minecraft:ender_dragon") && distance <= 16) {
              entity?.applyImpulse(impulse);
              entity?.applyDamage(40, {
                damagingEntity: wardzillaTail,
                cause: EntityDamageCause.entityAttack
              });
            }
          });
          cooldown = 130;
          wardzillaTail.setProperty("ptd:cooldown", cooldown);
          tail_whip_timing = 0;
          wardzillaTail.setProperty("ptd:tail_whip_timing", tail_whip_timing);
        }
      }
    } else if (isAttacking && health > 100) {
      wardzillaTail.setProperty("ptd:attacking", false);
      cooldown = 130;
      wardzillaTail.setProperty("ptd:cooldown", cooldown);
      tail_whip_timing = 0;
      wardzillaTail.setProperty("ptd:tail_whip_timing", tail_whip_timing);
    } else if (health <= 100) {
      if (!isDead) {
        wardzillaTail.triggerEvent("ptd:phase2");
        let summonWardzilla = system.runTimeout(() => {
          wardzillaTail.dimension.spawnEntity("ptd:wardzilla", tailLocation);
          wardzillaTail.remove();
          system.clearRun(summonWardzilla);
        }, 66);
      }
    }
    cooldown = Math.max(cooldown - 1, 0);
    wardzillaTail.setProperty("ptd:cooldown", cooldown);
  }
  return;
}

// src/boss_phase/boss.ts
import {
  EntityComponentTypes as EntityComponentTypes2,
  EntityDamageCause as EntityDamageCause2,
  GameMode as GameMode2,
  ItemStack,
  system as system2
} from "@minecraft/server";
function wardzillaMechanics(wardzilla) {
  let attackTimer = wardzilla.getProperty("ptd:attack_timer");
  let deathTimer = wardzilla.getProperty("ptd:death_timer");
  const health = wardzilla.getComponent(
    EntityComponentTypes2.Health
  ).currentValue;
  const isSpawning = wardzilla.getProperty("ptd:spawning");
  const isDead = wardzilla.getProperty("ptd:dead");
  const wardzillaLocation = wardzilla.location;
  if (health <= 100) wardzilla.triggerEvent("ptd:dead");
  if (!isDead) {
    if (attackTimer === 0 && !isSpawning) {
      const attack = wardzilla.getProperty("ptd:attack");
      const attackType = wardzilla.getProperty("ptd:attack_type");
      const switchAttack = wardzilla.getProperty("ptd:switch_attack");
      const targetPlayer = wardzilla.dimension.getPlayers({
        location: wardzillaLocation,
        maxDistance: 48,
        closest: 1,
        excludeGameModes: [GameMode2.creative, GameMode2.spectator]
      })[0];
      const targetOther = wardzilla.dimension.getEntities({
        location: wardzillaLocation,
        maxDistance: 48,
        closest: 1,
        excludeFamilies: ["wardzilla", "inanimate", "projectile"],
        excludeTypes: [
          "minecraft:player",
          "minecraft:arrow",
          "minecraft:xp_orb",
          "minecraft:item",
          "minecraft:thrown_trident",
          "minecraft:breeze_wind_charge_projectile",
          "minecraft:splash_potion"
        ]
      })[0];
      const otherType = targetOther?.typeId;
      if (targetPlayer) {
        const targetLocation = targetPlayer.location;
        const distance = calculateDistance(wardzillaLocation, targetLocation);
        if (distance <= 4 && switchAttack === true) {
          wardzilla.triggerEvent("ptd:melee_range");
          wardzilla.setProperty("ptd:switch_attack", false);
        }
        if (distance >= 4 && distance <= 12 && switchAttack === true) {
          wardzilla.triggerEvent("ptd:medium_range");
          wardzilla.setProperty("ptd:switch_attack", false);
        }
        if (distance >= 12 && switchAttack === true) {
          wardzilla.triggerEvent("ptd:long_range");
          wardzilla.setProperty("ptd:switch_attack", false);
        }
        attackTypeHandler(wardzilla, targetPlayer, attack);
      } else if (otherType === "minecraft:iron_golem" || otherType === "minecraft:snow_golem") {
        const targetLocation = targetOther.location;
        const distance = calculateDistance(wardzillaLocation, targetLocation);
        if (distance <= 4 && switchAttack === true) {
          wardzilla.triggerEvent("ptd:melee_range");
          wardzilla.setProperty("ptd:switch_attack", false);
        }
        if (distance >= 4 && distance <= 12 && switchAttack === true) {
          wardzilla.triggerEvent("ptd:medium_range");
          wardzilla.setProperty("ptd:switch_attack", false);
        }
        if (distance >= 12 && switchAttack === true) {
          wardzilla.triggerEvent("ptd:long_range");
          wardzilla.setProperty("ptd:switch_attack", false);
        }
        attackTypeHandler(wardzilla, targetOther, attack);
      } else if (otherType !== "minecraft:iron_golem" && otherType !== "minecraft:snow_golem") {
        const targetLocation = targetOther.location;
        const distance = calculateDistance(wardzillaLocation, targetLocation);
        if (distance <= 4 && switchAttack === true) {
          wardzilla.triggerEvent("ptd:melee_range");
          wardzilla.setProperty("ptd:switch_attack", false);
        }
        if (distance >= 4 && distance <= 12 && switchAttack === true) {
          wardzilla.triggerEvent("ptd:medium_range");
          wardzilla.setProperty("ptd:switch_attack", false);
        }
        if (distance >= 12 && switchAttack === true) {
          wardzilla.triggerEvent("ptd:long_range");
          wardzilla.setProperty("ptd:switch_attack", false);
        }
        attackTypeHandler(wardzilla, targetOther, attack);
      } else {
        if (attackTimer != 0) wardzilla.setProperty("ptd:attack_timer", 0);
        if (!switchAttack) wardzilla.setProperty("ptd:switch_attack", true);
        if (attackType === "ranged") wardzilla.triggerEvent("ptd:melee");
      }
    }
  } else {
    deathTimer = Math.min(deathTimer + 1, 380);
    wardzilla.setProperty("ptd:death_timer", deathTimer);
    const player = wardzilla.dimension.getPlayers({
      location: wardzillaLocation,
      maxDistance: 128,
      closest: 1
    })[0];
    if (deathTimer < 295) {
      wardzilla.dimension.spawnEntity("minecraft:xp_orb", {
        x: wardzillaLocation.x,
        y: wardzillaLocation.y + 4.25,
        z: wardzillaLocation.z
      });
      wardzilla.dimension.spawnEntity("minecraft:xp_orb", {
        x: wardzillaLocation.x,
        y: wardzillaLocation.y + 4.25,
        z: wardzillaLocation.z
      });
      wardzilla.dimension.spawnEntity("minecraft:xp_orb", {
        x: wardzillaLocation.x,
        y: wardzillaLocation.y + 4.25,
        z: wardzillaLocation.z
      });
      wardzilla.dimension.spawnEntity("minecraft:xp_orb", {
        x: wardzillaLocation.x,
        y: wardzillaLocation.y + 4.25,
        z: wardzillaLocation.z
      });
      wardzilla.dimension.spawnItem(
        new ItemStack("minecraft:netherite_scrap", 1),
        {
          x: wardzillaLocation.x,
          y: wardzillaLocation.y + 4.25,
          z: wardzillaLocation.z
        }
      );
      wardzilla.dimension.spawnItem(new ItemStack("minecraft:echo_shard", 1), {
        x: wardzillaLocation.x,
        y: wardzillaLocation.y + 4.25,
        z: wardzillaLocation.z
      });
    }
    switch (deathTimer) {
      case 30:
        wardzilla.dimension.getEntities({
          location: wardzillaLocation,
          maxDistance: 128,
          families: ["wardzilla_minion"]
        }).forEach((entity) => {
          entity?.applyDamage(9999, {
            damagingEntity: player,
            cause: EntityDamageCause2.entityAttack
          });
        });
        break;
      case 360:
        wardzilla.dimension.spawnItem(
          new ItemStack("minecraft:sculk_catalyst", 8),
          wardzillaLocation
        );
        wardzilla.dimension.spawnItem(
          new ItemStack("ptd:wardzilla_heart", 1),
          wardzillaLocation
        );
        break;
      case 380:
        wardzilla.remove();
        break;
    }
  }
  return;
}
function attackTypeHandler(wardzilla, target, attack) {
  let attackTimer = wardzilla.getProperty("ptd:attack_timer");
  if ((wardzilla != void 0 || wardzilla != null || wardzilla?.isValid()) && target != void 0) {
    if (attack === "swiperight" || attack === "swipeleft") {
      let swipe = system2.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 22);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 22) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system2.clearRun(swipe);
        }
        if ((wardzilla != void 0 || wardzilla != null || wardzilla?.isValid()) && target != void 0) {
          const wardzillaLocation = wardzilla.location;
          const targetLocation = target.location;
          const distance = calculateDistance(wardzillaLocation, targetLocation);
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:melee");
              wardzilla.setProperty("ptd:attack", "none");
              break;
            case 9:
              if (distance <= 4) {
                target.applyDamage(16, {
                  damagingEntity: wardzilla,
                  cause: EntityDamageCause2.entityAttack
                });
                wardzilla.triggerEvent("ptd:melee");
                wardzilla.setProperty("ptd:attack", "none");
                target.dimension.spawnParticle("ptd:slash", {
                  x: targetLocation.x + 1,
                  y: targetLocation.y + 0.5,
                  z: targetLocation.z
                });
                target.dimension.playSound(
                  "mob.wardzilla.slash",
                  targetLocation
                );
                target.dimension.getEntities({
                  location: wardzillaLocation,
                  minDistance: 1,
                  maxDistance: 5,
                  excludeFamilies: ["wardzilla", "inanimate"],
                  excludeTypes: [
                    "minecraft:arrow",
                    "minecraft:xp_orb",
                    "minecraft:item",
                    "minecraft:thrown_trident",
                    "minecraft:breeze_wind_charge_projectile",
                    "minecraft:splash_potion"
                  ]
                }).forEach((entity) => {
                  entity.applyDamage(6, {
                    damagingEntity: wardzilla,
                    cause: EntityDamageCause2.entityAttack
                  });
                });
              }
              break;
          }
        }
      });
    } else if (attack === "swipeboth") {
      let swipe = system2.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 30);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 30) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system2.clearRun(swipe);
        }
        if ((wardzilla != void 0 || wardzilla != null || wardzilla?.isValid()) && target != void 0) {
          const wardzillaLocation = wardzilla.location;
          const targetLocation = target.location;
          const distance = calculateDistance(wardzillaLocation, targetLocation);
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:melee");
              wardzilla.setProperty("ptd:attack", "none");
              break;
            case 14:
              if (distance <= 4) {
                target.applyDamage(20, {
                  damagingEntity: wardzilla,
                  cause: EntityDamageCause2.entityAttack
                });
                wardzilla.triggerEvent("ptd:melee");
                wardzilla.setProperty("ptd:attack", "none");
                target.dimension.spawnParticle("ptd:slash", {
                  x: targetLocation.x + 1,
                  y: targetLocation.y + 0.5,
                  z: targetLocation.z
                });
                target.dimension.playSound(
                  "mob.wardzilla.slash",
                  targetLocation
                );
                target.dimension.getEntities({
                  location: wardzillaLocation,
                  minDistance: 1,
                  maxDistance: 5,
                  excludeFamilies: ["wardzilla", "inanimate"],
                  excludeTypes: [
                    "minecraft:arrow",
                    "minecraft:xp_orb",
                    "minecraft:item",
                    "minecraft:thrown_trident",
                    "minecraft:breeze_wind_charge_projectile",
                    "minecraft:splash_potion"
                  ]
                }).forEach((entity) => {
                  entity.applyDamage(6, {
                    damagingEntity: wardzilla,
                    cause: EntityDamageCause2.entityAttack
                  });
                });
              }
              break;
          }
        }
      });
    } else if (attack === "tailwhipslam") {
      let tailWhipSlam = system2.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 105);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 105) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system2.clearRun(tailWhipSlam);
        }
        if ((wardzilla != void 0 || wardzilla != null || wardzilla?.isValid()) && target != void 0) {
          const wardzillaLocation = wardzilla.location;
          const direction = wardzilla.getViewDirection();
          const offset = 9;
          const offsetX = direction.x * offset;
          const offsetY = direction.y * offset;
          const offsetZ = direction.z * offset;
          const shockwaveLocation = {
            x: wardzillaLocation.x + offsetX,
            y: wardzillaLocation.y + offsetY,
            z: wardzillaLocation.z + offsetZ
          };
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:ranged");
              wardzilla.setProperty("ptd:attack", "none");
              break;
            case 31:
              wardzilla.dimension.spawnEntity(
                "ptd:tailwhip_knockback",
                shockwaveLocation
              );
              const shakeRadius = 28;
              const shockwaveRadius = 16;
              wardzilla.dimension.getEntities({
                location: wardzillaLocation,
                maxDistance: 28,
                excludeFamilies: ["wardzilla", "inanimate", "projectile"],
                excludeTypes: [
                  "minecraft:arrow",
                  "minecraft:xp_orb",
                  "minecraft:item",
                  "minecraft:thrown_trident",
                  "minecraft:breeze_wind_charge_projectile",
                  "minecraft:splash_potion"
                ]
              }).forEach((entity) => {
                const entityType = entity.typeId;
                const entityLocation = entity.location;
                const dx = entityLocation.x - wardzillaLocation.x;
                const dy = entityLocation.y - wardzillaLocation.y;
                const dz = entityLocation.z - wardzillaLocation.z;
                const distance = Math.sqrt(dx * dx + dz * dz);
                const horizontalStrength = (shockwaveRadius - distance) / shockwaveRadius * (5 - 1) + 1;
                const verticalStrength = (shockwaveRadius - distance) / shockwaveRadius * (5 - 2) + 2;
                const randomOffset = Math.random() * (1 - 0.1) + 0.1;
                const impulse = {
                  x: dx / distance * horizontalStrength + randomOffset,
                  y: dy / distance * verticalStrength + randomOffset,
                  z: dz / distance * horizontalStrength + randomOffset
                };
                if (entityType === "minecraft:player") {
                  const shakeStrength = (shakeRadius - distance) / shakeRadius * (0.1 - 0.05) + 0.05;
                  entity.runCommandAsync(
                    `camerashake add @s ${shakeStrength} 1 rotational`
                  );
                } else if ((entityType === "minecraft:iron_golem" || entityType === "minecraft:ravager" || entityType === "minecraft:warden" || entityType === "minecraft:ender_dragon") && distance <= 16) {
                  entity?.applyImpulse(impulse);
                  entity?.applyDamage(40, {
                    damagingEntity: wardzilla,
                    cause: EntityDamageCause2.entityAttack
                  });
                }
              });
              break;
          }
        }
      });
    } else if (attack === "atomicbreath") {
      let atomicBreath = system2.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 100);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 100) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system2.clearRun(atomicBreath);
        }
        if ((wardzilla != void 0 || wardzilla != null || wardzilla?.isValid()) && target != void 0) {
          const wardzillaLocation = wardzilla.location;
          const targetLocation = target.location;
          const distance = calculateDistance(wardzillaLocation, targetLocation);
          if (attackTimer >= 54 && attackTimer <= 85) {
            wardzilla.dimension.getEntities({
              location: wardzillaLocation,
              minDistance: 1,
              maxDistance: 12,
              excludeFamilies: ["wardzilla", "inanimate", "projectile"],
              excludeTypes: [
                "minecraft:player",
                "minecraft:arrow",
                "minecraft:xp_orb",
                "minecraft:item",
                "minecraft:thrown_trident",
                "minecraft:breeze_wind_charge_projectile",
                "minecraft:splash_potion"
              ]
            }).forEach((entity) => {
              entity?.setOnFire(12, true);
              entity?.applyDamage(18, {
                damagingEntity: wardzilla,
                cause: EntityDamageCause2.entityAttack
              });
            });
            wardzilla.dimension.getPlayers({
              location: wardzillaLocation,
              maxDistance: 12,
              excludeGameModes: [GameMode2.creative, GameMode2.spectator]
            }).forEach((player) => {
              player?.setOnFire(12, true);
              player?.applyDamage(18, {
                damagingEntity: wardzilla,
                cause: EntityDamageCause2.entityAttack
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
                wardzilla.dimension.getEntities({
                  location: wardzillaLocation,
                  maxDistance: 12,
                  excludeFamilies: ["wardzilla", "inanimate"],
                  excludeTypes: [
                    "minecraft:player",
                    "minecraft:arrow",
                    "minecraft:xp_orb",
                    "minecraft:item",
                    "minecraft:thrown_trident",
                    "minecraft:breeze_wind_charge_projectile",
                    "minecraft:splash_potion"
                  ]
                }).forEach((entity) => {
                  const entityType = entity.typeId;
                  const entityLocation = entity.location;
                  const dx = entityLocation.x - wardzillaLocation.x;
                  const dy = entityLocation.y - wardzillaLocation.y;
                  const dz = entityLocation.z - wardzillaLocation.z;
                  const distance2 = Math.sqrt(dx * dx + dz * dz);
                  const impulseHorizontalStrength = (shockwaveRadius - distance2) / shockwaveRadius * (5 - 1) + 1;
                  const impulseVerticalStrength = (shockwaveRadius - distance2) / shockwaveRadius * (5 - 2) + 2;
                  const randomOffset = Math.random() * (1 - 0.1) + 0.1;
                  const impulse = {
                    x: dx / distance2 * impulseVerticalStrength + randomOffset,
                    y: dy / distance2 * impulseHorizontalStrength + randomOffset,
                    z: dz / distance2 * impulseHorizontalStrength + randomOffset
                  };
                  const nx = dx / distance2;
                  const nz = dz / distance2;
                  const knockbackhorizontalStrength = (shockwaveRadius - distance2) / shockwaveRadius * (12 - 4) + 4;
                  const knockbackVerticalStrength = (shockwaveRadius - distance2) / shockwaveRadius * (2 - 1) + 1;
                  if ((entityType === "minecraft:iron_golem" || entityType === "minecraft:ravager" || entityType === "minecraft:warden" || entityType === "minecraft:ender_dragon") && distance2 <= 16) {
                    entity.applyImpulse(impulse);
                    if (entityType === "minecraft:warden")
                      entity?.applyDamage(150, {
                        damagingEntity: wardzilla,
                        cause: EntityDamageCause2.entityAttack
                      });
                    else
                      entity?.applyDamage(40, {
                        damagingEntity: wardzilla,
                        cause: EntityDamageCause2.entityAttack
                      });
                  } else {
                    entity.applyKnockback(
                      nx,
                      nz,
                      knockbackhorizontalStrength,
                      knockbackVerticalStrength
                    );
                    entity.setOnFire(5, true);
                  }
                });
                wardzilla.dimension.getPlayers({
                  location: wardzillaLocation,
                  maxDistance: 12,
                  excludeGameModes: [GameMode2.creative, GameMode2.spectator]
                }).forEach((player) => {
                  const playerLocation = player.location;
                  const dx = playerLocation.x - wardzillaLocation.x;
                  const dz = playerLocation.z - wardzillaLocation.z;
                  const distance2 = Math.sqrt(dx * dx + dz * dz);
                  const nx = dx / distance2;
                  const nz = dz / distance2;
                  const horizontalStrength = (shockwaveRadius - distance2) / shockwaveRadius * (12 - 4) + 4;
                  const verticalStrength = (shockwaveRadius - distance2) / shockwaveRadius * (2 - 1) + 1;
                  player.applyKnockback(
                    nx,
                    nz,
                    horizontalStrength,
                    verticalStrength
                  );
                  player.setOnFire(5, true);
                });
              }
              break;
          }
        }
      });
    } else if (attack === "chargeshot") {
      let chargeShot = system2.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 50);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 50) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system2.clearRun(chargeShot);
        }
        if ((wardzilla != void 0 || wardzilla != null || wardzilla?.isValid()) && target != void 0) {
          const wardzillaLocation = wardzilla.location;
          const targetLocation = target.location;
          const distance = calculateDistance(wardzillaLocation, targetLocation);
          const chargedShot = wardzilla.dimension.getEntities({
            type: "ptd:chargeshot",
            location: wardzillaLocation,
            closest: 1
          })[0];
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:ranged");
              wardzilla.setProperty("ptd:attack", "none");
              break;
            case 33:
              if (distance <= 48) {
                wardzilla.triggerEvent("ptd:shoot_chargeshot");
              }
              break;
            case 34:
              if (chargedShot) {
                const projectile = chargedShot?.getComponent(
                  EntityComponentTypes2.Projectile
                );
                const projectileLocation = chargedShot.location;
                const speed = 1.3;
                const direction = {
                  x: targetLocation.x - projectileLocation.x,
                  y: targetLocation.y + 0.5 - projectileLocation.y,
                  z: targetLocation.z - projectileLocation.z
                };
                const magnitude = calculateDistance(
                  projectileLocation,
                  targetLocation
                );
                const unitVector = {
                  x: direction.x / magnitude,
                  y: direction.y / magnitude,
                  z: direction.z / magnitude
                };
                const velocity = {
                  x: unitVector.x * speed,
                  y: unitVector.y * speed,
                  z: unitVector.z * speed
                };
                projectile.shoot(velocity);
                const playerLocation = target.location;
                const deltaX = playerLocation.x - projectileLocation.x;
                const deltaY = playerLocation.y - projectileLocation.y;
                const deltaZ = playerLocation.z - projectileLocation.z;
                const horizontalDistance = Math.sqrt(
                  deltaX * deltaX + deltaZ * deltaZ
                );
                const yaw = Math.atan2(deltaZ, deltaX) * (180 / Math.PI) - 90;
                const pitch = Math.atan2(deltaY, horizontalDistance) * (-180 / Math.PI);
                const newRotation = { x: pitch, y: yaw };
                chargedShot?.setProperty("ptd:rotation_x", pitch);
                chargedShot?.setProperty("ptd:rotation_y", yaw);
                const setRot = system2.runTimeout(() => {
                  chargedShot.setRotation(newRotation);
                  system2.clearRun(setRot);
                }, 1);
              }
              break;
          }
        }
      });
    } else if (attack === "soulsrelease") {
      let soulsRelease = system2.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 170);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 170) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system2.clearRun(soulsRelease);
        }
        if ((wardzilla != void 0 || wardzilla != null || wardzilla?.isValid()) && target != void 0) {
          if (attackTimer === 50 || attackTimer === 73 || attackTimer === 95 || attackTimer === 118 || attackTimer === 140) {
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
    } else if (attack === "warcry") {
      let warcry = system2.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 80);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 80) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system2.clearRun(warcry);
        }
        if ((wardzilla != void 0 || wardzilla != null || wardzilla?.isValid()) && target != void 0) {
          const wardzillaLocation = wardzilla.location;
          const nearbyEntities = wardzilla.dimension.getEntities({
            location: wardzillaLocation,
            minDistance: 1,
            maxDistance: 28,
            excludeFamilies: ["wardzilla", "inanimate", "projectile"],
            excludeTypes: [
              "minecraft:player",
              "minecraft:arrow",
              "minecraft:xp_orb",
              "minecraft:item",
              "minecraft:thrown_trident",
              "minecraft:breeze_wind_charge_projectile",
              "minecraft:splash_potion"
            ]
          });
          const nearbyPlayers = wardzilla.dimension.getPlayers({
            location: wardzillaLocation,
            minDistance: 1,
            maxDistance: 28,
            excludeGameModes: [GameMode2.creative, GameMode2.spectator]
          });
          if (nearbyPlayers.length > 0) {
            for (const player of nearbyPlayers) {
              if (player?.isValid()) {
                const targetLocation = player?.location;
                const speed = 1.4;
                if (attackTimer >= 30 && attackTimer <= 70) {
                  const direction = {
                    x: targetLocation.x - wardzillaLocation.x,
                    y: targetLocation.y + 0.5 - wardzillaLocation.y,
                    z: targetLocation.z - wardzillaLocation.z
                  };
                  const magnitude = calculateDistance(
                    wardzillaLocation,
                    targetLocation
                  );
                  const unitVector = {
                    x: direction.x / magnitude,
                    y: direction.y / magnitude,
                    z: direction.z / magnitude
                  };
                  const velocity = {
                    x: unitVector.x * speed,
                    y: unitVector.y * speed,
                    z: unitVector.z * speed
                  };
                  player?.applyKnockback(-velocity.x, -velocity.z, 0.7, -0.2);
                  player?.applyDamage(3, {
                    damagingEntity: wardzilla,
                    cause: EntityDamageCause2.entityAttack
                  });
                  player?.addEffect("darkness", 60, {
                    amplifier: 0,
                    showParticles: true
                  });
                }
              } else continue;
            }
            if (nearbyEntities.length > 0) {
              for (const entity of nearbyEntities) {
                if (entity?.isValid()) {
                  const targetLocation = entity.location;
                  const speed = 1.4;
                  if (attackTimer >= 30 && attackTimer <= 70) {
                    const direction = {
                      x: targetLocation.x - wardzillaLocation.x,
                      y: targetLocation.y + 0.5 - wardzillaLocation.y,
                      z: targetLocation.z - wardzillaLocation.z
                    };
                    const magnitude = calculateDistance(
                      wardzillaLocation,
                      targetLocation
                    );
                    const unitVector = {
                      x: direction.x / magnitude,
                      y: direction.y / magnitude,
                      z: direction.z / magnitude
                    };
                    const velocity = {
                      x: unitVector.x * speed,
                      y: unitVector.y * speed,
                      z: unitVector.z * speed
                    };
                    entity?.applyKnockback(-velocity.x, -velocity.z, 0.7, -0.2);
                    entity?.applyDamage(3, {
                      damagingEntity: wardzilla,
                      cause: EntityDamageCause2.entityAttack
                    });
                    entity?.addEffect("darkness", 60, {
                      amplifier: 0,
                      showParticles: true
                    });
                  }
                } else continue;
              }
            }
          } else if (nearbyEntities.length > 0) {
            for (const entity of nearbyEntities) {
              if (entity?.isValid()) {
                const entityType = entity.typeId;
                const targetLocation = entity.location;
                const knockbackSpeed = 1.4;
                const impulseSpeed = 0.1;
                if (attackTimer >= 30 && attackTimer <= 70) {
                  const direction = {
                    x: targetLocation.x - wardzillaLocation.x,
                    y: targetLocation.y + 0.5 - wardzillaLocation.y,
                    z: targetLocation.z - wardzillaLocation.z
                  };
                  const magnitude = calculateDistance(
                    wardzillaLocation,
                    targetLocation
                  );
                  const unitVector = {
                    x: direction.x / magnitude,
                    y: direction.y / magnitude,
                    z: direction.z / magnitude
                  };
                  const velocity = {
                    x: unitVector.x * knockbackSpeed,
                    y: unitVector.y * knockbackSpeed,
                    z: unitVector.z * knockbackSpeed
                  };
                  const impulse = {
                    x: -unitVector.x * impulseSpeed,
                    y: -unitVector.y * impulseSpeed,
                    z: -unitVector.z * impulseSpeed
                  };
                  if (entityType === "minecraft:iron_golem" || entityType === "minecraft:ravager" || entityType === "minecraft:warden" || entityType === "minecraft:ender_dragon")
                    entity?.applyImpulse(impulse);
                  else
                    entity?.applyKnockback(-velocity.x, -velocity.z, 0.7, -0.2);
                  entity?.applyDamage(3, {
                    damagingEntity: wardzilla,
                    cause: EntityDamageCause2.entityAttack
                  });
                  entity?.addEffect("darkness", 60, {
                    amplifier: 0,
                    showParticles: true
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
    } else if (attack === "sonicboom") {
      let sonicAttack = system2.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 60);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 60) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system2.clearRun(sonicAttack);
        }
        if ((wardzilla != void 0 || wardzilla != null || wardzilla?.isValid()) && target != void 0) {
          const wardzillaLocation = wardzilla.location;
          const targetLocation = target.location;
          const distance = calculateDistance(wardzillaLocation, targetLocation);
          const sonicBoom2 = wardzilla.dimension.getEntities({
            type: "ptd:sonic_boom",
            location: wardzillaLocation,
            closest: 1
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
              if (sonicBoom2) {
                const projectile = sonicBoom2?.getComponent(
                  EntityComponentTypes2.Projectile
                );
                const projectileLocation = sonicBoom2.location;
                const speed = 2;
                const direction = {
                  x: targetLocation.x - projectileLocation.x,
                  y: targetLocation.y + 0.5 - projectileLocation.y,
                  z: targetLocation.z - projectileLocation.z
                };
                const distance2 = calculateDistance(
                  projectileLocation,
                  targetLocation
                );
                const unitVector = {
                  x: direction.x / distance2,
                  y: direction.y / distance2,
                  z: direction.z / distance2
                };
                const velocity = {
                  x: unitVector.x * speed,
                  y: unitVector.y * speed,
                  z: unitVector.z * speed
                };
                projectile.shoot(velocity);
              }
              break;
          }
        }
      });
    } else if (attack === "invulnerable") {
      let summonMinion2 = function(wardzilla2, wardzillaLocation) {
        const randomXZOffset = () => {
          const baseOffset = 3;
          const additionalOffset = Math.random() * 4;
          return Math.random() < 0.5 ? -(baseOffset + additionalOffset) : baseOffset + additionalOffset;
        };
        const randomYOffset = () => Math.random() * 2;
        const generateRandomLocation = () => ({
          x: wardzillaLocation.x + randomXZOffset(),
          y: wardzillaLocation.y + randomYOffset(),
          z: wardzillaLocation.z + randomXZOffset()
        });
        const isAirBlock = (location) => {
          const block = wardzilla2.dimension.getBlock(location);
          return block.permutation.type.id === "minecraft:air";
        };
        let randomLocation = generateRandomLocation();
        let attempts = 0;
        while (!isAirBlock(randomLocation) && attempts < 20) {
          randomLocation = generateRandomLocation();
          attempts++;
        }
        if (attempts < 20) {
          wardzilla2.dimension.spawnEntity(
            "ptd:wardzilla_minion",
            randomLocation
          );
          wardzilla2.dimension.spawnParticle(
            "minecraft:death_explosion_emitter",
            randomLocation
          );
          wardzilla2.dimension.spawnParticle(
            "ptd:soul_explosion",
            randomLocation
          );
          wardzilla2.dimension.playSound(
            "mob.wardzilla.summon_minion",
            randomLocation
          );
        }
      };
      var summonMinion = summonMinion2;
      let invulnerable = system2.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 90);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 90) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system2.clearRun(invulnerable);
        }
        if ((wardzilla != void 0 || wardzilla != null || wardzilla?.isValid()) && target != void 0) {
          const wardzillaLocation = wardzilla.location;
          const wardzillaHealth = wardzilla.getComponent(
            EntityComponentTypes2.Health
          ).currentValue;
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:ranged");
              wardzilla.triggerEvent("ptd:invulnerable");
              wardzilla.setProperty("ptd:attack", "none");
              break;
            case 20:
              summonMinion2(wardzilla, wardzillaLocation);
              wardzilla.getComponent(EntityComponentTypes2.Health).setCurrentValue(wardzillaHealth + 15);
              break;
            case 25:
              summonMinion2(wardzilla, wardzillaLocation);
              wardzilla.getComponent(EntityComponentTypes2.Health).setCurrentValue(wardzillaHealth + 15);
              break;
            case 30:
              summonMinion2(wardzilla, wardzillaLocation);
              wardzilla.getComponent(EntityComponentTypes2.Health).setCurrentValue(wardzillaHealth + 15);
              break;
            case 35:
              summonMinion2(wardzilla, wardzillaLocation);
              wardzilla.getComponent(EntityComponentTypes2.Health).setCurrentValue(wardzillaHealth + 15);
              break;
            case 40:
              summonMinion2(wardzilla, wardzillaLocation);
              wardzilla.getComponent(EntityComponentTypes2.Health).setCurrentValue(wardzillaHealth + 15);
              break;
            case 45:
              summonMinion2(wardzilla, wardzillaLocation);
              wardzilla.getComponent(EntityComponentTypes2.Health).setCurrentValue(wardzillaHealth + 15);
              break;
            case 50:
              summonMinion2(wardzilla, wardzillaLocation);
              wardzilla.getComponent(EntityComponentTypes2.Health).setCurrentValue(wardzillaHealth + 15);
              break;
            case 55:
              summonMinion2(wardzilla, wardzillaLocation);
              wardzilla.getComponent(EntityComponentTypes2.Health).setCurrentValue(wardzillaHealth + 15);
              break;
            case 60:
              summonMinion2(wardzilla, wardzillaLocation);
              wardzilla.getComponent(EntityComponentTypes2.Health).setCurrentValue(wardzillaHealth + 15);
              break;
            case 65:
              wardzilla.triggerEvent("ptd:remove_invulnerable");
              break;
          }
        }
      });
    } else if (attack === "idle") {
      let idle = system2.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 20);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 20) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system2.clearRun(idle);
        }
        if ((wardzilla != void 0 || wardzilla != null || wardzilla?.isValid()) && target != void 0) {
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
      if (attackTimer != 0) wardzilla.setProperty("ptd:attack_timer", 0);
      wardzilla.setProperty("ptd:switch_attack", true);
      wardzilla.triggerEvent("ptd:melee");
    }
  } else {
    if (attackTimer != 0) wardzilla.setProperty("ptd:attack_timer", 0);
    wardzilla.setProperty("ptd:switch_attack", true);
    wardzilla.triggerEvent("ptd:melee");
  }
  return;
}
function calculateDistance(wardzillaLocation, targetLocation) {
  const deltaX = wardzillaLocation.x - targetLocation.x;
  const deltaY = wardzillaLocation.y - targetLocation.y;
  const deltaZ = wardzillaLocation.z - targetLocation.z;
  const distance = Math.sqrt(deltaX ** 2 + deltaY ** 2 + deltaZ ** 2);
  return distance;
}

// src/projectiles/soulProjectile.ts
import { EntityComponentTypes as EntityComponentTypes3, GameMode as GameMode3 } from "@minecraft/server";
var soulsTracking = /* @__PURE__ */ new Map();
function projectileHit(source, projectile, target) {
  const projectileType = projectile?.typeId;
  const targetLocation = target?.location;
  if (projectileType === "ptd:soul") {
    source.dimension.spawnParticle("ptd:soul_impact", {
      x: targetLocation.x,
      y: targetLocation.y + 1,
      z: targetLocation.z
    });
  }
  if (projectileType === "ptd:chargeshot") {
    source.dimension.createExplosion(targetLocation, 4, {
      allowUnderwater: false,
      breaksBlocks: false,
      causesFire: false,
      source
    });
    target.addEffect("darkness", 60, { amplifier: 0, showParticles: true });
    source.dimension.spawnParticle("ptd:soul_explosion", targetLocation);
    source.dimension.spawnParticle("ptd:soul_flame_explosion", targetLocation);
  }
  return;
}
function projectileExplosion(source) {
  const sourceLocation = source.location;
  const sourceType = source.typeId;
  if (sourceType === "ptd:chargeshot") {
    const nearbyEntities = source.dimension.getEntities({
      location: sourceLocation,
      maxDistance: 4,
      excludeFamilies: ["wardzilla", "inanimate"],
      excludeTypes: [
        "minecraft:arrow",
        "minecraft:xp_orb",
        "minecraft:item",
        "minecraft:thrown_trident",
        "minecraft:breeze_wind_charge_projectile",
        "minecraft:splash_potion"
      ]
    });
    for (const entity of nearbyEntities) {
      if (entity?.isValid()) {
        const location = entity?.location;
        entity?.addEffect("darkness", 60, {
          amplifier: 0,
          showParticles: false
        });
        source.dimension.spawnParticle("ptd:soul_impact", {
          x: location.x,
          y: location.y + 1,
          z: location.z
        });
      }
    }
  }
}
function soulTracking(soul) {
  const projectile = soul?.getComponent(EntityComponentTypes3.Projectile);
  const projectileLocation = soul?.location;
  const soulId = soul.id;
  let trackingTime = soulsTracking.get(soulId);
  const nearbyEntity = soul.dimension.getEntities({
    location: projectileLocation,
    minDistance: 1,
    maxDistance: 48,
    excludeFamilies: ["wardzilla", "inanimate", "projectile"],
    excludeTypes: [
      "minecraft:player",
      "minecraft:arrow",
      "minecraft:xp_orb",
      "minecraft:item",
      "minecraft:thrown_trident",
      "minecraft:breeze_wind_charge_projectile",
      "minecraft:splash_potion"
    ]
  })[0];
  const targetPlayer = soul.dimension.getPlayers({
    location: projectileLocation,
    closest: 1,
    excludeGameModes: [GameMode3.creative, GameMode3.spectator]
  })[0];
  const speed = 1;
  if (soul && targetPlayer && trackingTime > 0) {
    const targetLocation = targetPlayer?.location;
    const direction = {
      x: targetLocation.x - projectileLocation.x,
      y: targetLocation.y + 0.5 - projectileLocation.y,
      z: targetLocation.z - projectileLocation.z
    };
    const magnitude = calculateDistance(projectileLocation, targetLocation);
    const unitVector = {
      x: direction.x / magnitude,
      y: direction.y / magnitude,
      z: direction.z / magnitude
    };
    const velocity = {
      x: unitVector.x * speed,
      y: unitVector.y * speed,
      z: unitVector.z * speed
    };
    projectile.shoot(velocity);
    const deltaX = targetLocation.x - projectileLocation.x;
    const deltaY = targetLocation.y - projectileLocation.y;
    const deltaZ = targetLocation.z - projectileLocation.z;
    const horizontalDistance = Math.sqrt(deltaX * deltaX + deltaZ * deltaZ);
    const yaw = Math.atan2(deltaZ, deltaX) * (180 / Math.PI) - 90;
    const pitch = Math.atan2(deltaY, horizontalDistance) * (-180 / Math.PI);
    const newRotation = { x: pitch, y: yaw };
    soul.setRotation(newRotation);
    soul?.setProperty("ptd:rotation_x", pitch);
    soul?.setProperty("ptd:rotation_y", yaw);
    soulsTracking.set(soulId, Math.max(trackingTime - 1, 0));
  } else if (soul && nearbyEntity && trackingTime > 0) {
    const targetLocation = nearbyEntity?.location;
    const direction = {
      x: targetLocation.x - projectileLocation.x,
      y: targetLocation.y + 0.5 - projectileLocation.y,
      z: targetLocation.z - projectileLocation.z
    };
    const magnitude = calculateDistance(projectileLocation, targetLocation);
    const unitVector = {
      x: direction.x / magnitude,
      y: direction.y / magnitude,
      z: direction.z / magnitude
    };
    const velocity = {
      x: unitVector.x * speed,
      y: unitVector.y * speed,
      z: unitVector.z * speed
    };
    projectile.shoot(velocity);
    const deltaX = targetLocation.x - projectileLocation.x;
    const deltaY = targetLocation.y - projectileLocation.y;
    const deltaZ = targetLocation.z - projectileLocation.z;
    const horizontalDistance = Math.sqrt(deltaX * deltaX + deltaZ * deltaZ);
    const yaw = Math.atan2(deltaZ, deltaX) * (180 / Math.PI) - 90;
    const pitch = Math.atan2(deltaY, horizontalDistance) * (-180 / Math.PI);
    const newRotation = { x: pitch, y: yaw };
    soul.setRotation(newRotation);
    soul?.setProperty("ptd:rotation_x", pitch);
    soul?.setProperty("ptd:rotation_y", yaw);
    soulsTracking.set(soulId, Math.max(trackingTime - 1, 0));
  } else {
    soulsTracking?.delete(soulId);
  }
}

// src/projectiles/sonicBoom.ts
import { EntityDamageCause as EntityDamageCause3 } from "@minecraft/server";
function sonicBoom(sonicBoom2) {
  const sonicBoomLocation = sonicBoom2.location;
  sonicBoom2.dimension.spawnParticle(
    "ptd:wardzilla_sonicboom",
    sonicBoomLocation
  );
  sonicBoom2.dimension.spawnParticle("ptd:sonicboom_soul", sonicBoomLocation);
  const nearbyEntities = sonicBoom2.dimension.getEntities({
    location: sonicBoomLocation,
    maxDistance: 5,
    excludeFamilies: ["wardzilla", "inanimate"],
    excludeTypes: [
      "minecraft:arrow",
      "minecraft:xp_orb",
      "minecraft:item",
      "minecraft:thrown_trident",
      "minecraft:breeze_wind_charge_projectile",
      "minecraft:splash_potion"
    ]
  });
  const nearbyItems = sonicBoom2.dimension.getEntities({
    location: sonicBoomLocation,
    maxDistance: 3.5,
    type: "minecraft:item"
  });
  const wardzilla = sonicBoom2.dimension.getEntities({
    location: sonicBoomLocation,
    closest: 1,
    type: "ptd:wardzilla"
  })[0];
  const wardzillaLocation = wardzilla?.location;
  for (let dx = -2; dx <= 2; dx++) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dz = -2; dz <= 2; dz++) {
        try {
          nearbyEntities.forEach((entity) => {
            if (entity?.isValid()) {
              const entityType = entity.typeId;
              const entityLocation = entity.location;
              const dx2 = entityLocation.x - wardzillaLocation.x;
              const dy2 = entityLocation.y - wardzillaLocation.y;
              const dz2 = entityLocation.z - wardzillaLocation.z;
              const distance = Math.sqrt(dx2 * dx2 + dz2 * dz2);
              const impulse = {
                x: dx2 > 0 ? 0.06 : 0,
                y: dy2 > 0 ? 0.06 : 0,
                z: dz2 > 0 ? 0.06 : 0
              };
              const nx = dx2 / distance;
              const nz = dz2 / distance;
              if (entityType === "minecraft:warden") {
                entity?.applyImpulse(impulse);
                entity?.applyDamage(150, {
                  cause: EntityDamageCause3.sonicBoom,
                  damagingProjectile: sonicBoom2,
                  damagingEntity: wardzilla
                });
              } else if (entityType === "minecraft:iron_golem" || entityType === "minecraft:ravager" || entityType === "minecraft:ender_dragon") {
                entity?.applyImpulse(impulse);
                entity?.applyDamage(50, {
                  cause: EntityDamageCause3.sonicBoom,
                  damagingProjectile: sonicBoom2,
                  damagingEntity: wardzilla
                });
              } else {
                entity?.applyKnockback(nx, nz, 2, 0.5);
                entity?.applyDamage(20, {
                  cause: EntityDamageCause3.sonicBoom,
                  damagingProjectile: sonicBoom2,
                  damagingEntity: wardzilla
                });
              }
            }
          });
          nearbyItems.forEach((item) => {
            if (item?.isValid()) item?.remove();
          });
        } catch (error) {
        }
      }
    }
  }
}

// src/items/onConsume.ts
function onConsume(user, item) {
  const itemName = item.typeId;
  if (itemName === "ptd:wardzilla_heart") {
    user.addEffect("absorption", 99999, { amplifier: 3, showParticles: false });
    user.addEffect("regeneration", 99999, { amplifier: 3, showParticles: false });
    user.addEffect("resistance", 99999, { amplifier: 3, showParticles: false });
    user.addEffect("strength", 99999, { amplifier: 3, showParticles: false });
    user.addEffect("fire_resistance", 99999, { amplifier: 3, showParticles: false });
    user.addEffect("water_breathing", 99999, { amplifier: 3, showParticles: false });
    user.addEffect("night_vision", 99999, { amplifier: 3, showParticles: false });
    user.addEffect("health_boost", 99999, { amplifier: 3, showParticles: false });
    user.addEffect("jump_boost", 99999, { amplifier: 1, showParticles: false });
    user.addEffect("speed", 99999, { amplifier: 2, showParticles: false });
    user.addEffect("saturation", 99999, { amplifier: 3, showParticles: false });
  }
  return;
}

// src/main.ts
world.afterEvents.entitySpawn.subscribe((data) => {
  const entity = data.entity;
  const entityType = entity.typeId;
  const entityId = entity.id;
  if (entityType === "ptd:soul")
    soulsTracking.set(entityId, 10);
});
world.afterEvents.entityLoad.subscribe((data) => {
  const entity = data.entity;
  const entityType = entity.typeId;
  if (entityType === "ptd:wardzilla") {
    entity.setProperty("ptd:attack_timer", 0);
    entity.setProperty("ptd:switch_attack", true);
    entity.triggerEvent(
      "ptd:remove_invulnerable"
    );
  }
});
world.afterEvents.explosion.subscribe((data) => {
  const source = data.source;
  projectileExplosion(source);
});
world.afterEvents.entityHurt.subscribe((data) => {
  const projectile = data.damageSource.damagingProjectile;
  const source = data.damageSource.damagingEntity;
  const entityHit = data.hurtEntity;
  projectileHit(
    source,
    projectile,
    entityHit
  );
});
world.afterEvents.itemCompleteUse.subscribe((data) => {
  const player = data.source;
  const item = data.itemStack;
  onConsume(player, item);
});
world.afterEvents.dataDrivenEntityTrigger.subscribe((data) => {
  const entity = data.entity;
  const eventId = data.eventId;
  if (eventId === "minecraft:spawn_emerging") {
    spawningMechanics(
      entity
    );
  }
});
system3.runTimeout(() => {
  system3.runInterval(() => {
    world.getDimension("overworld").getEntities().forEach((entity) => {
      entityFeatures(
        entity,
        entity.typeId
      );
    });
    world.getDimension("nether").getEntities().forEach((entity) => {
      entityFeatures(
        entity,
        entity.typeId
      );
    });
    world.getDimension("the_end").getEntities().forEach((entity) => {
      entityFeatures(entity, entity.typeId);
    });
  });
}, 200);
function entityFeatures(entity, typeId) {
  if (typeId === "ptd:wardzilla_tail") {
    wardzillaTailMechanics(entity);
  }
  if (typeId === "ptd:wardzilla") {
    wardzillaMechanics(entity);
  }
  if (typeId === "ptd:soul") {
    soulTracking(entity);
  }
  if (typeId === "ptd:sonic_boom") {
    sonicBoom(entity);
  }
  return;
}
