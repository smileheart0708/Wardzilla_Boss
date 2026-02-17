import { Entity } from "@minecraft/server";
import type { Vector3 } from "@minecraft/server";
import {
  TAIL_COOLDOWN_MAX,
  TAIL_WHIP_TIMING_MAX,
} from "./tailConstants";
import { executeShockwave } from "./tailShockwave";

export function executeTailWhipAttack(
  entity: Entity,
  targetLocation: Vector3,
  entityLocation: Vector3,
): void {
  const deltaX = targetLocation.x - entityLocation.x;
  const deltaY = targetLocation.y - entityLocation.y;
  const yaw = Math.atan2(deltaY, deltaX) * (180 / Math.PI) - 90;
  const pitch = entity.getRotation().x;
  entity.setRotation({ x: pitch, y: yaw });
}

export function handleCooldownAndTiming(
  entity: Entity,
  cooldown: number,
  tailWhipTiming: number,
  isAttacking: boolean,
  targetLocation: Vector3,
): number {
  if (cooldown !== 0) {
    return cooldown;
  }

  if (tailWhipTiming < TAIL_WHIP_TIMING_MAX) {
    tailWhipTiming++;
    entity.setProperty("ptd:tail_whip_timing", tailWhipTiming);
  }

  if (!isAttacking) {
    entity.setProperty("ptd:attacking", true);
  }

  if (tailWhipTiming !== TAIL_WHIP_TIMING_MAX) {
    return cooldown;
  }

  if (isAttacking) {
    entity.setProperty("ptd:attacking", false);
  }

  const shockwaveLocation = {
    x: targetLocation.x,
    y: targetLocation.y,
    z: targetLocation.z,
  };

  entity.dimension.spawnEntity("ptd:tailwhip_knockback", shockwaveLocation);
  entity.dimension.playSound("mob.wither.break_block", shockwaveLocation);
  executeShockwave(entity, shockwaveLocation);

  cooldown = TAIL_COOLDOWN_MAX;
  entity.setProperty("ptd:cooldown", cooldown);
  tailWhipTiming = 0;
  entity.setProperty("ptd:tail_whip_timing", tailWhipTiming);
  return cooldown;
}

export function resetTailAttackState(entity: Entity): number {
  entity.setProperty("ptd:attacking", false);
  entity.setProperty("ptd:cooldown", TAIL_COOLDOWN_MAX);
  entity.setProperty("ptd:tail_whip_timing", 0);
  return TAIL_COOLDOWN_MAX;
}
