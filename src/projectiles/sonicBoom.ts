import { Entity, EntityDamageCause } from "@minecraft/server";
export function sonicBoom(sonicBoom: Entity): void {
  const sonicBoomLocation = sonicBoom.location;
  sonicBoom.dimension.spawnParticle(
    "ptd:wardzilla_sonicboom",
    sonicBoomLocation,
  );
  sonicBoom.dimension.spawnParticle("ptd:sonicboom_soul", sonicBoomLocation);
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
  const nearbyItems = sonicBoom.dimension.getEntities({
    location: sonicBoomLocation,
    maxDistance: 3.5,
    type: "minecraft:item",
  });
  const wardzilla = sonicBoom.dimension.getEntities({
    location: sonicBoomLocation,
    closest: 1,
    type: "ptd:wardzilla",
  })[0];
  const wardzillaLocation = wardzilla?.location;
  if (!wardzillaLocation) return;
  for (let dx = -2; dx <= 2; dx++) {
    for (let dy = -2; dy <= 2; dy++) {
      for (let dz = -2; dz <= 2; dz++) {
        try {
          nearbyEntities.forEach((entity: Entity) => {
            if (entity?.isValid) {
              const entityType = entity.typeId;
              const entityLocation = entity.location;
              const dx = entityLocation.x - wardzillaLocation.x;
              const dy = entityLocation.y - wardzillaLocation.y;
              const dz = entityLocation.z - wardzillaLocation.z;
              const distance = Math.sqrt(dx * dx + dz * dz);
              const impulse = {
                x: dx > 0 ? 0.06 : 0,
                y: dy > 0 ? 0.06 : 0,
                z: dz > 0 ? 0.06 : 0,
              };
              const nx = dx / distance;
              const nz = dz / distance;
              if (entityType === "minecraft:warden") {
                entity?.applyImpulse(impulse);
                entity?.applyDamage(150, {
                  cause: EntityDamageCause.sonicBoom,
                  damagingProjectile: sonicBoom,
                  damagingEntity: wardzilla,
                });
              } else if (
                entityType === "minecraft:iron_golem" ||
                entityType === "minecraft:ravager" ||
                entityType === "minecraft:ender_dragon"
              ) {
                entity?.applyImpulse(impulse);
                entity?.applyDamage(50, {
                  cause: EntityDamageCause.sonicBoom,
                  damagingProjectile: sonicBoom,
                  damagingEntity: wardzilla,
                });
              } else {
                entity?.applyKnockback({ x: nx, z: nz }, 2);
                entity?.applyDamage(20, {
                  cause: EntityDamageCause.sonicBoom,
                  damagingProjectile: sonicBoom,
                  damagingEntity: wardzilla,
                });
              }
            }
          });
          nearbyItems.forEach((item: Entity) => {
            if (item?.isValid) item?.remove();
          });
        } catch (error) {}
      }
    }
  }
}
