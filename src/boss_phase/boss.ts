import {
  EntityComponentTypes,
  EntityDamageCause,
  GameMode,
  ItemStack,
  system,
} from "@minecraft/server";
export function wardzillaMechanics(wardzilla) {
  let attackTimer = wardzilla.getProperty("ptd:attack_timer");
  let deathTimer = wardzilla.getProperty("ptd:death_timer");
  const health = wardzilla.getComponent(
    EntityComponentTypes.Health,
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
        excludeGameModes: [GameMode.creative, GameMode.spectator],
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
          "minecraft:splash_potion",
        ],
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
      } else if (
        otherType === "minecraft:iron_golem" ||
        otherType === "minecraft:snow_golem"
      ) {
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
      } else if (
        otherType !== "minecraft:iron_golem" &&
        otherType !== "minecraft:snow_golem"
      ) {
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
      closest: 1,
    })[0];
    if (deathTimer < 295) {
      wardzilla.dimension.spawnEntity("minecraft:xp_orb", {
        x: wardzillaLocation.x,
        y: wardzillaLocation.y + 4.25,
        z: wardzillaLocation.z,
      });
      wardzilla.dimension.spawnEntity("minecraft:xp_orb", {
        x: wardzillaLocation.x,
        y: wardzillaLocation.y + 4.25,
        z: wardzillaLocation.z,
      });
      wardzilla.dimension.spawnEntity("minecraft:xp_orb", {
        x: wardzillaLocation.x,
        y: wardzillaLocation.y + 4.25,
        z: wardzillaLocation.z,
      });
      wardzilla.dimension.spawnEntity("minecraft:xp_orb", {
        x: wardzillaLocation.x,
        y: wardzillaLocation.y + 4.25,
        z: wardzillaLocation.z,
      });
      wardzilla.dimension.spawnItem(
        new ItemStack("minecraft:netherite_scrap", 1),
        {
          x: wardzillaLocation.x,
          y: wardzillaLocation.y + 4.25,
          z: wardzillaLocation.z,
        },
      );
      wardzilla.dimension.spawnItem(new ItemStack("minecraft:echo_shard", 1), {
        x: wardzillaLocation.x,
        y: wardzillaLocation.y + 4.25,
        z: wardzillaLocation.z,
      });
    }
    switch (deathTimer) {
      case 30:
        wardzilla.dimension
          .getEntities({
            location: wardzillaLocation,
            maxDistance: 128,
            families: ["wardzilla_minion"],
          })
          .forEach((entity) => {
            entity?.applyDamage(9999, {
              damagingEntity: player,
              cause: EntityDamageCause.entityAttack,
            });
          });
        break;
      case 360:
        wardzilla.dimension.spawnItem(
          new ItemStack("minecraft:sculk_catalyst", 8),
          wardzillaLocation,
        );
        wardzilla.dimension.spawnItem(
          new ItemStack("ptd:wardzilla_heart", 1),
          wardzillaLocation,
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
  if (
    (wardzilla != undefined || wardzilla != null || wardzilla?.isValid()) &&
    target != undefined
  ) {
    if (attack === "swiperight" || attack === "swipeleft") {
      let swipe = system.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 22);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 22) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system.clearRun(swipe);
        }
        if (
          (wardzilla != undefined ||
            wardzilla != null ||
            wardzilla?.isValid()) &&
          target != undefined
        ) {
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
                  cause: EntityDamageCause.entityAttack,
                });
                wardzilla.triggerEvent("ptd:melee");
                wardzilla.setProperty("ptd:attack", "none");
                target.dimension.spawnParticle("ptd:slash", {
                  x: targetLocation.x + 1,
                  y: targetLocation.y + 0.5,
                  z: targetLocation.z,
                });
                target.dimension.playSound(
                  "mob.wardzilla.slash",
                  targetLocation,
                );
                target.dimension
                  .getEntities({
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
                      "minecraft:splash_potion",
                    ],
                  })
                  .forEach((entity) => {
                    entity.applyDamage(6, {
                      damagingEntity: wardzilla,
                      cause: EntityDamageCause.entityAttack,
                    });
                  });
              }
              break;
          }
        }
      });
    } else if (attack === "swipeboth") {
      let swipe = system.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 30);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 30) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system.clearRun(swipe);
        }
        if (
          (wardzilla != undefined ||
            wardzilla != null ||
            wardzilla?.isValid()) &&
          target != undefined
        ) {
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
                  cause: EntityDamageCause.entityAttack,
                });
                wardzilla.triggerEvent("ptd:melee");
                wardzilla.setProperty("ptd:attack", "none");
                target.dimension.spawnParticle("ptd:slash", {
                  x: targetLocation.x + 1,
                  y: targetLocation.y + 0.5,
                  z: targetLocation.z,
                });
                target.dimension.playSound(
                  "mob.wardzilla.slash",
                  targetLocation,
                );
                target.dimension
                  .getEntities({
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
                      "minecraft:splash_potion",
                    ],
                  })
                  .forEach((entity) => {
                    entity.applyDamage(6, {
                      damagingEntity: wardzilla,
                      cause: EntityDamageCause.entityAttack,
                    });
                  });
              }
              break;
          }
        }
      });
    } else if (attack === "tailwhipslam") {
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
          (wardzilla != undefined ||
            wardzilla != null ||
            wardzilla?.isValid()) &&
          target != undefined
        ) {
          const wardzillaLocation = wardzilla.location;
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
                  excludeTypes: [
                    "minecraft:arrow",
                    "minecraft:xp_orb",
                    "minecraft:item",
                    "minecraft:thrown_trident",
                    "minecraft:breeze_wind_charge_projectile",
                    "minecraft:splash_potion",
                  ],
                })
                .forEach((entity) => {
                  const entityType = entity.typeId;
                  const entityLocation = entity.location;
                  const dx = entityLocation.x - wardzillaLocation.x;
                  const dy = entityLocation.y - wardzillaLocation.y;
                  const dz = entityLocation.z - wardzillaLocation.z;
                  const distance = Math.sqrt(dx * dx + dz * dz);
                  const horizontalStrength =
                    ((shockwaveRadius - distance) / shockwaveRadius) * (5 - 1) +
                    1;
                  const verticalStrength =
                    ((shockwaveRadius - distance) / shockwaveRadius) * (5 - 2) +
                    2;
                  const randomOffset = Math.random() * (1 - 0.1) + 0.1;
                  const impulse = {
                    x: (dx / distance) * horizontalStrength + randomOffset,
                    y: (dy / distance) * verticalStrength + randomOffset,
                    z: (dz / distance) * horizontalStrength + randomOffset,
                  };
                  if (entityType === "minecraft:player") {
                    const shakeStrength =
                      ((shakeRadius - distance) / shakeRadius) * (0.1 - 0.05) +
                      0.05;
                    entity.runCommandAsync(
                      `camerashake add @s ${shakeStrength} 1 rotational`,
                    );
                  } else if (
                    (entityType === "minecraft:iron_golem" ||
                      entityType === "minecraft:ravager" ||
                      entityType === "minecraft:warden" ||
                      entityType === "minecraft:ender_dragon") &&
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
          (wardzilla != undefined ||
            wardzilla != null ||
            wardzilla?.isValid()) &&
          target != undefined
        ) {
          const wardzillaLocation = wardzilla.location;
          const targetLocation = target.location;
          const distance = calculateDistance(wardzillaLocation, targetLocation);
          if (attackTimer >= 54 && attackTimer <= 85) {
            wardzilla.dimension
              .getEntities({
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
                  "minecraft:splash_potion",
                ],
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
                excludeGameModes: [GameMode.creative, GameMode.spectator],
              })
              .forEach((player) => {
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
                    excludeTypes: [
                      "minecraft:player",
                      "minecraft:arrow",
                      "minecraft:xp_orb",
                      "minecraft:item",
                      "minecraft:thrown_trident",
                      "minecraft:breeze_wind_charge_projectile",
                      "minecraft:splash_potion",
                    ],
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
                      (entityType === "minecraft:iron_golem" ||
                        entityType === "minecraft:ravager" ||
                        entityType === "minecraft:warden" ||
                        entityType === "minecraft:ender_dragon") &&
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
                        nx,
                        nz,
                        knockbackhorizontalStrength,
                        knockbackVerticalStrength,
                      );
                      entity.setOnFire(5, true);
                    }
                  });
                wardzilla.dimension
                  .getPlayers({
                    location: wardzillaLocation,
                    maxDistance: 12,
                    excludeGameModes: [GameMode.creative, GameMode.spectator],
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
                      nx,
                      nz,
                      horizontalStrength,
                      verticalStrength,
                    );
                    player.setOnFire(5, true);
                  });
              }
              break;
          }
        }
      });
    } else if (attack === "chargeshot") {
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
          (wardzilla != undefined ||
            wardzilla != null ||
            wardzilla?.isValid()) &&
          target != undefined
        ) {
          const wardzillaLocation = wardzilla.location;
          const targetLocation = target.location;
          const distance = calculateDistance(wardzillaLocation, targetLocation);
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
                const direction = {
                  x: targetLocation.x - projectileLocation.x,
                  y: targetLocation.y + 0.5 - projectileLocation.y,
                  z: targetLocation.z - projectileLocation.z,
                };
                const magnitude = calculateDistance(
                  projectileLocation,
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
                projectile.shoot(velocity);
                const playerLocation = target.location;
                const deltaX = playerLocation.x - projectileLocation.x;
                const deltaY = playerLocation.y - projectileLocation.y;
                const deltaZ = playerLocation.z - projectileLocation.z;
                const horizontalDistance = Math.sqrt(
                  deltaX * deltaX + deltaZ * deltaZ,
                );
                const yaw = Math.atan2(deltaZ, deltaX) * (180 / Math.PI) - 90;
                const pitch =
                  Math.atan2(deltaY, horizontalDistance) * (-180 / Math.PI);
                const newRotation = { x: pitch, y: yaw };
                chargedShot?.setProperty("ptd:rotation_x", pitch);
                chargedShot?.setProperty("ptd:rotation_y", yaw);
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
          (wardzilla != undefined ||
            wardzilla != null ||
            wardzilla?.isValid()) &&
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
    } else if (attack === "warcry") {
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
        if (
          (wardzilla != undefined ||
            wardzilla != null ||
            wardzilla?.isValid()) &&
          target != undefined
        ) {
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
              "minecraft:splash_potion",
            ],
          });
          const nearbyPlayers = wardzilla.dimension.getPlayers({
            location: wardzillaLocation,
            minDistance: 1,
            maxDistance: 28,
            excludeGameModes: [GameMode.creative, GameMode.spectator],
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
                  player?.applyKnockback(-velocity.x, -velocity.z, 0.7, -0.2);
                  player?.applyDamage(3, {
                    damagingEntity: wardzilla,
                    cause: EntityDamageCause.entityAttack,
                  });
                  player?.addEffect("darkness", 60, {
                    amplifier: 0,
                    showParticles: true,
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
                    entity?.applyKnockback(-velocity.x, -velocity.z, 0.7, -0.2);
                    entity?.applyDamage(3, {
                      damagingEntity: wardzilla,
                      cause: EntityDamageCause.entityAttack,
                    });
                    entity?.addEffect("darkness", 60, {
                      amplifier: 0,
                      showParticles: true,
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
                  if (
                    entityType === "minecraft:iron_golem" ||
                    entityType === "minecraft:ravager" ||
                    entityType === "minecraft:warden" ||
                    entityType === "minecraft:ender_dragon"
                  )
                    entity?.applyImpulse(impulse);
                  else
                    entity?.applyKnockback(-velocity.x, -velocity.z, 0.7, -0.2);
                  entity?.applyDamage(3, {
                    damagingEntity: wardzilla,
                    cause: EntityDamageCause.entityAttack,
                  });
                  entity?.addEffect("darkness", 60, {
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
          (wardzilla != undefined ||
            wardzilla != null ||
            wardzilla?.isValid()) &&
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
                projectile.shoot(velocity);
              }
              break;
          }
        }
      });
    } else if (attack === "invulnerable") {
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
        if (
          (wardzilla != undefined ||
            wardzilla != null ||
            wardzilla?.isValid()) &&
          target != undefined
        ) {
          const wardzillaLocation = wardzilla.location;
          const wardzillaHealth = wardzilla.getComponent(
            EntityComponentTypes.Health,
          ).currentValue;
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:ranged");
              wardzilla.triggerEvent("ptd:invulnerable");
              wardzilla.setProperty("ptd:attack", "none");
              break;
            case 20:
              summonMinion(wardzilla, wardzillaLocation);
              wardzilla
                .getComponent(EntityComponentTypes.Health)
                .setCurrentValue(wardzillaHealth + 15);
              break;
            case 25:
              summonMinion(wardzilla, wardzillaLocation);
              wardzilla
                .getComponent(EntityComponentTypes.Health)
                .setCurrentValue(wardzillaHealth + 15);
              break;
            case 30:
              summonMinion(wardzilla, wardzillaLocation);
              wardzilla
                .getComponent(EntityComponentTypes.Health)
                .setCurrentValue(wardzillaHealth + 15);
              break;
            case 35:
              summonMinion(wardzilla, wardzillaLocation);
              wardzilla
                .getComponent(EntityComponentTypes.Health)
                .setCurrentValue(wardzillaHealth + 15);
              break;
            case 40:
              summonMinion(wardzilla, wardzillaLocation);
              wardzilla
                .getComponent(EntityComponentTypes.Health)
                .setCurrentValue(wardzillaHealth + 15);
              break;
            case 45:
              summonMinion(wardzilla, wardzillaLocation);
              wardzilla
                .getComponent(EntityComponentTypes.Health)
                .setCurrentValue(wardzillaHealth + 15);
              break;
            case 50:
              summonMinion(wardzilla, wardzillaLocation);
              wardzilla
                .getComponent(EntityComponentTypes.Health)
                .setCurrentValue(wardzillaHealth + 15);
              break;
            case 55:
              summonMinion(wardzilla, wardzillaLocation);
              wardzilla
                .getComponent(EntityComponentTypes.Health)
                .setCurrentValue(wardzillaHealth + 15);
              break;
            case 60:
              summonMinion(wardzilla, wardzillaLocation);
              wardzilla
                .getComponent(EntityComponentTypes.Health)
                .setCurrentValue(wardzillaHealth + 15);
              break;
            case 65:
              wardzilla.triggerEvent("ptd:remove_invulnerable");
              break;
          }
        }
      });
      function summonMinion(wardzilla, wardzillaLocation) {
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
        const isAirBlock = (location) => {
          const block = wardzilla.dimension.getBlock(location);
          return block.permutation.type.id === "minecraft:air";
        };
        let randomLocation = generateRandomLocation();
        let attempts = 0;
        while (!isAirBlock(randomLocation) && attempts < 20) {
          randomLocation = generateRandomLocation();
          attempts++;
        }
        if (attempts < 20) {
          wardzilla.dimension.spawnEntity(
            "ptd:wardzilla_minion",
            randomLocation,
          );
          wardzilla.dimension.spawnParticle(
            "minecraft:death_explosion_emitter",
            randomLocation,
          );
          wardzilla.dimension.spawnParticle(
            "ptd:soul_explosion",
            randomLocation,
          );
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
        if (
          (wardzilla != undefined ||
            wardzilla != null ||
            wardzilla?.isValid()) &&
          target != undefined
        ) {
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
export function calculateDistance(wardzillaLocation, targetLocation) {
  const deltaX = wardzillaLocation.x - targetLocation.x;
  const deltaY = wardzillaLocation.y - targetLocation.y;
  const deltaZ = wardzillaLocation.z - targetLocation.z;
  const distance = Math.sqrt(deltaX ** 2 + deltaY ** 2 + deltaZ ** 2);
  return distance;
}
