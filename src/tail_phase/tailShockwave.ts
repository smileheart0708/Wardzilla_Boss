import { Entity, EntityDamageCause } from "@minecraft/server";
import type { Vector3 } from "@minecraft/server";
import {
  COMMON_EXCLUDE_TYPES,
  HEAVY_ENTITY_SHOCKWAVE_DAMAGE,
  HEAVY_SHOCKWAVE_TARGET_TYPES,
  HORIZONTAL_STRENGTH_MAX,
  HORIZONTAL_STRENGTH_MIN,
  RANDOM_OFFSET_MAX,
  RANDOM_OFFSET_MIN,
  SHAKE_RADIUS,
  SHAKE_STRENGTH_MAX,
  SHAKE_STRENGTH_MIN,
  SHOCKWAVE_EXCLUDE_FAMILIES,
  SHOCKWAVE_QUERY_RADIUS,
  SHOCKWAVE_RADIUS,
  VERTICAL_STRENGTH_MAX,
  VERTICAL_STRENGTH_MIN,
} from "./tailConstants";

export function executeShockwave(
  source: Entity,
  shockwaveLocation: Vector3,
): void {
  source.dimension
    .getEntities({
      location: shockwaveLocation,
      maxDistance: SHOCKWAVE_QUERY_RADIUS,
      excludeFamilies: SHOCKWAVE_EXCLUDE_FAMILIES,
      excludeTypes: COMMON_EXCLUDE_TYPES,
    })
    .forEach((entity) => {
      const entityType = entity.typeId;
      const entityLocation = entity.location;

      const dx = entityLocation.x - shockwaveLocation.x;
      const dy = entityLocation.y - shockwaveLocation.y;
      const dz = entityLocation.z - shockwaveLocation.z;
      const distance = Math.sqrt(dx * dx + dz * dz);

      const horizontalStrength =
        ((SHOCKWAVE_RADIUS - distance) / SHOCKWAVE_RADIUS) *
          (HORIZONTAL_STRENGTH_MAX - HORIZONTAL_STRENGTH_MIN) +
        HORIZONTAL_STRENGTH_MIN;
      const verticalStrength =
        ((SHOCKWAVE_RADIUS - distance) / SHOCKWAVE_RADIUS) *
          (VERTICAL_STRENGTH_MAX - VERTICAL_STRENGTH_MIN) +
        VERTICAL_STRENGTH_MIN;

      const randomOffset =
        Math.random() * (RANDOM_OFFSET_MAX - RANDOM_OFFSET_MIN) +
        RANDOM_OFFSET_MIN;

      const impulse = {
        x: (dx / distance) * horizontalStrength + randomOffset,
        y: (dy / distance) * verticalStrength + randomOffset,
        z: (dz / distance) * horizontalStrength + randomOffset,
      };

      if (entityType === "minecraft:player") {
        const shakeStrength =
          ((SHAKE_RADIUS - distance) / SHAKE_RADIUS) *
            (SHAKE_STRENGTH_MAX - SHAKE_STRENGTH_MIN) +
          SHAKE_STRENGTH_MIN;
        entity.runCommand(`camerashake add @s ${shakeStrength} 1 rotational`);
      } else if (
        HEAVY_SHOCKWAVE_TARGET_TYPES.includes(entityType) &&
        distance <= SHOCKWAVE_RADIUS
      ) {
        entity.applyImpulse(impulse);
        entity.applyDamage(HEAVY_ENTITY_SHOCKWAVE_DAMAGE, {
          damagingEntity: source,
          cause: EntityDamageCause.entityAttack,
        });
      }
    });
}
