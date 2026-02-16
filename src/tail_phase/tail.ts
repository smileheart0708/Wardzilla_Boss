import {
  Entity,
  EntityComponentTypes,
  EntityDamageCause,
  GameMode,
  Player,
  system,
} from "@minecraft/server";
export function spawningMechanics(warden: Entity): void {
  const location = warden.location;
  const spawnChance = Math.floor(Math.random() * 100) + 1;
  if (spawnChance <= 25) {
    warden.dimension.spawnEntity("ptd:wardzilla_tail", location);
    const players = warden.dimension.getPlayers({
      location: location,
      maxDistance: 32,
    });
    players.forEach((player: Player) => {
      player.addEffect("darkness", 100, { amplifier: 2, showParticles: false });
    });
    let delayDespawn = system.runTimeout(() => {
      warden.remove();
      system.clearRun(delayDespawn);
    }, 1);
  }
  return;
}
export function wardzillaTailMechanics(wardzillaTail: Entity): void {
  let cooldown = wardzillaTail.getProperty("ptd:cooldown") as number;
  let tail_whip_timing = wardzillaTail.getProperty("ptd:tail_whip_timing") as number;
  const tailLocation = wardzillaTail.location;
  const isSpawning = wardzillaTail.getProperty("ptd:spawning") as boolean;
  const isAttacking = wardzillaTail.getProperty("ptd:attacking") as boolean;
  const isDead = wardzillaTail.getProperty("ptd:dead") as boolean;
  const health = wardzillaTail.getComponent(
    EntityComponentTypes.Health,
  )?.currentValue ?? 0;
  const nearbyPlayer = wardzillaTail.dimension.getPlayers({
    location: tailLocation,
    excludeGameModes: [GameMode.Creative, GameMode.Spectator],
    maxDistance: 12,
    closest: 1,
  })[0];
  const targetHostile = wardzillaTail.dimension.getEntities({
    location: tailLocation,
    maxDistance: 12,
    closest: 1,
    families: ["monster"],
    excludeFamilies: ["wardzilla"],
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
      "projectile",
    ],
    excludeTypes: [
      "minecraft:arrow",
      "minecraft:xp_orb",
      "minecraft:item",
      "minecraft:thrown_trident",
      "minecraft:breeze_wind_charge_projectile",
      "minecraft:splash_potion",
    ],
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
        z: playerLocation.z + offsetZ,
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
            shockwaveLocation,
          );
          wardzillaTail.dimension.playSound(
            "mob.wither.break_block",
            shockwaveLocation,
          );
          const shakeRadius = 28;
          const shockwaveRadius = 16;
          wardzillaTail.dimension
            .getEntities({
              location: shockwaveLocation,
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
.forEach((entity: Entity) => {
               const entityType = entity.typeId;
              const entityLocation = entity.location;
              const dx = entityLocation.x - shockwaveLocation.x;
              const dy = entityLocation.y - shockwaveLocation.y;
              const dz = entityLocation.z - shockwaveLocation.z;
              const distance = Math.sqrt(dx * dx + dz * dz);
              const horizontalStrength =
                ((shockwaveRadius - distance) / shockwaveRadius) * (5 - 1) + 1;
              const verticalStrength =
                ((shockwaveRadius - distance) / shockwaveRadius) * (5 - 2) + 2;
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
                entity.runCommand(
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
                  damagingEntity: wardzillaTail,
                  cause: EntityDamageCause.entityAttack,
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
        z: targetLocation.z + offsetZ,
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
            shockwaveLocation,
          );
          wardzillaTail.dimension.playSound(
            "mob.wither.break_block",
            shockwaveLocation,
          );
          const shakeRadius = 28;
          const shockwaveRadius = 16;
          wardzillaTail.dimension
            .getEntities({
              location: shockwaveLocation,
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
.forEach((entity: Entity) => {
               const entityType = entity.typeId;
              const entityLocation = entity.location;
              const dx = entityLocation.x - shockwaveLocation.x;
              const dy = entityLocation.y - shockwaveLocation.y;
              const dz = entityLocation.z - shockwaveLocation.z;
              const distance = Math.sqrt(dx * dx + dz * dz);
              const horizontalStrength =
                ((shockwaveRadius - distance) / shockwaveRadius) * (5 - 1) + 1;
              const verticalStrength =
                ((shockwaveRadius - distance) / shockwaveRadius) * (5 - 2) + 2;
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
                entity.runCommand(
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
                  damagingEntity: wardzillaTail,
                  cause: EntityDamageCause.entityAttack,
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
        z: targetLocation.z + offsetZ,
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
            shockwaveLocation,
          );
          wardzillaTail.dimension.playSound(
            "mob.wither.break_block",
            shockwaveLocation,
          );
          const shakeRadius = 28;
          const shockwaveRadius = 16;
          wardzillaTail.dimension
            .getEntities({
              location: shockwaveLocation,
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
.forEach((entity: Entity) => {
               const entityType = entity.typeId;
              const entityLocation = entity.location;
              const dx = entityLocation.x - shockwaveLocation.x;
              const dy = entityLocation.y - shockwaveLocation.y;
              const dz = entityLocation.z - shockwaveLocation.z;
              const distance = Math.sqrt(dx * dx + dz * dz);
              const horizontalStrength =
                ((shockwaveRadius - distance) / shockwaveRadius) * (5 - 1) + 1;
              const verticalStrength =
                ((shockwaveRadius - distance) / shockwaveRadius) * (5 - 2) + 2;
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
                entity.runCommand(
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
                  damagingEntity: wardzillaTail,
                  cause: EntityDamageCause.entityAttack,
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
