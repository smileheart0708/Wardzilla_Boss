import { Entity, EntityComponentTypes, GameMode } from "@minecraft/server";
import { calculateDistance } from "../boss_phase/boss";
export let soulsTracking = new Map<string, number>();
export function projectileHit(source: Entity, projectile: Entity | undefined, target: Entity): void {
  const projectileType = projectile?.typeId;
  const targetLocation = target?.location;
  if (projectileType === "ptd:soul") {
    source.dimension.spawnParticle("ptd:soul_impact", {
      x: targetLocation.x,
      y: targetLocation.y + 1,
      z: targetLocation.z,
    });
  }
  if (projectileType === "ptd:chargeshot") {
    source.dimension.createExplosion(targetLocation, 4, {
      allowUnderwater: false,
      breaksBlocks: false,
      causesFire: false,
      source: source,
    });
    target.addEffect("darkness", 60, { amplifier: 0, showParticles: true });
    source.dimension.spawnParticle("ptd:soul_explosion", targetLocation);
    source.dimension.spawnParticle("ptd:soul_flame_explosion", targetLocation);
  }
  return;
}
export function projectileExplosion(source: Entity): void {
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
        "minecraft:splash_potion",
      ],
    });
    for (const entity of nearbyEntities) {
      if (entity?.isValid) {
        const location = entity?.location;
        entity?.addEffect("darkness", 60, {
          amplifier: 0,
          showParticles: false,
        });
        source.dimension.spawnParticle("ptd:soul_impact", {
          x: location.x,
          y: location.y + 1,
          z: location.z,
        });
      }
    }
  }
}
export function soulTracking(soul: Entity): void {
  const projectile = soul?.getComponent(EntityComponentTypes.Projectile);
  const projectileLocation = soul?.location;
  const soulId = soul.id;
  let trackingTime = soulsTracking.get(soulId) ?? 0;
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
      "minecraft:splash_potion",
    ],
  })[0];
  const targetPlayer = soul.dimension.getPlayers({
    location: projectileLocation,
    closest: 1,
    excludeGameModes: [GameMode.Creative, GameMode.Spectator],
  })[0];
  const speed = 1;
  if (soul && targetPlayer && trackingTime > 0) {
    const targetLocation = targetPlayer?.location;
    const direction = {
      x: targetLocation.x - projectileLocation.x,
      y: targetLocation.y + 0.5 - projectileLocation.y,
      z: targetLocation.z - projectileLocation.z,
    };
    const magnitude = calculateDistance(projectileLocation, targetLocation);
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
    projectile?.shoot(velocity);
    const deltaX = targetLocation.x - projectileLocation.x;
    const deltaY = targetLocation.y - projectileLocation.y;
    const deltaZ = targetLocation.z - projectileLocation.z;
    const horizontalDistance = Math.sqrt(deltaX * deltaX + deltaZ * deltaZ);
    const yaw = Math.atan2(deltaZ, deltaX) * (180 / Math.PI) - 90;
    const pitch = Math.atan2(deltaY, horizontalDistance) * (-180 / Math.PI);
    const newRotation = { x: pitch, y: yaw };
    soul.setRotation(newRotation);
    soul?.setProperty("ptd:rotation_x", String(pitch));
    soul?.setProperty("ptd:rotation_y", String(yaw));
    soulsTracking.set(soulId, Math.max(trackingTime - 1, 0));
  } else if (soul && nearbyEntity && trackingTime > 0) {
    const targetLocation = nearbyEntity?.location;
    const direction = {
      x: targetLocation.x - projectileLocation.x,
      y: targetLocation.y + 0.5 - projectileLocation.y,
      z: targetLocation.z - projectileLocation.z,
    };
    const magnitude = calculateDistance(projectileLocation, targetLocation);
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
    projectile?.shoot(velocity);
    const deltaX = targetLocation.x - projectileLocation.x;
    const deltaY = targetLocation.y - projectileLocation.y;
    const deltaZ = targetLocation.z - projectileLocation.z;
    const horizontalDistance = Math.sqrt(deltaX * deltaX + deltaZ * deltaZ);
    const yaw = Math.atan2(deltaZ, deltaX) * (180 / Math.PI) - 90;
    const pitch = Math.atan2(deltaY, horizontalDistance) * (-180 / Math.PI);
    const newRotation = { x: pitch, y: yaw };
    soul.setRotation(newRotation);
    soul?.setProperty("ptd:rotation_x", String(pitch));
    soul?.setProperty("ptd:rotation_y", String(yaw));
    soulsTracking.set(soulId, Math.max(trackingTime - 1, 0));
  } else {
    soulsTracking?.delete(soulId);
  }
}
