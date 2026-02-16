import { Entity } from "@minecraft/server";
export function projectileHit(source: Entity, projectile: Entity | undefined, target: Entity): void {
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
