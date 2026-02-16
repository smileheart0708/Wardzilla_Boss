export function projectileHit(source, projectile, target) {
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
