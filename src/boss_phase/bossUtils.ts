import type { Vector3 } from "@minecraft/server";

export function calculateDistance(from: Vector3, to: Vector3): number {
  const dx = from.x - to.x;
  const dy = from.y - to.y;
  const dz = from.z - to.z;
  return Math.sqrt(dx ** 2 + dy ** 2 + dz ** 2);
}

export function calculateDistanceSquared(from: Vector3, to: Vector3): number {
  const dx = from.x - to.x;
  const dy = from.y - to.y;
  const dz = from.z - to.z;
  return dx ** 2 + dy ** 2 + dz ** 2;
}
