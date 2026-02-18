import { Entity, EntityComponentTypes } from "@minecraft/server";
import type { BossAttackProperty } from "./attacks/bossAttackTypes";
import { attackTypeHandler } from "./bossAttackHandler";
import {
  BOSS_DEATH_HEALTH_THRESHOLD,
  MINION_SPAWN_MAX_COUNT,
  MINION_SPAWN_MAX_DISTANCE,
} from "./bossConstants";
import { handleBossDeathSequence } from "./bossDeathPhase";
import { applyAttackRangeSelection, selectBossTarget } from "./bossTargeting";
import { calculateDistanceSquared } from "./bossUtils";

export { calculateDistance } from "./bossUtils";

const ATTACK_REROLL_MAX_ATTEMPTS = 6;
const MELEE_RANGE_MAX_DISTANCE_SQUARED = 16;
const MEDIUM_RANGE_MAX_DISTANCE_SQUARED = 144;

function getRangeEventId(distanceSquared: number): string {
  if (distanceSquared <= MELEE_RANGE_MAX_DISTANCE_SQUARED) {
    return "ptd:melee_range";
  }
  if (distanceSquared <= MEDIUM_RANGE_MAX_DISTANCE_SQUARED) {
    return "ptd:medium_range";
  }
  return "ptd:long_range";
}

function canUseInvulnerableAttack(wardzilla: Entity): boolean {
  const nearbyMinionCount = wardzilla.dimension.getEntities({
    location: wardzilla.location,
    maxDistance: MINION_SPAWN_MAX_DISTANCE,
    type: "ptd:wardzilla_minion",
  }).length;

  return nearbyMinionCount < MINION_SPAWN_MAX_COUNT;
}

function getFallbackAttackByDistance(distanceSquared: number): string {
  if (distanceSquared <= MELEE_RANGE_MAX_DISTANCE_SQUARED) {
    return "tailwhipslam";
  }
  if (distanceSquared <= MEDIUM_RANGE_MAX_DISTANCE_SQUARED) {
    return "warcry";
  }
  return "soulsrelease";
}

function rerollAttackWithoutInvulnerable(
  wardzilla: Entity,
  distanceSquared: number,
): BossAttackProperty {
  const rangeEventId = getRangeEventId(distanceSquared);

  for (let attempt = 0; attempt < ATTACK_REROLL_MAX_ATTEMPTS; attempt++) {
    wardzilla.triggerEvent(rangeEventId);
    const rerolledAttack = wardzilla.getProperty("ptd:attack") as BossAttackProperty;
    if (rerolledAttack !== "invulnerable") {
      return rerolledAttack;
    }
  }

  const fallbackAttack = getFallbackAttackByDistance(distanceSquared);
  wardzilla.setProperty("ptd:attack", fallbackAttack);
  return fallbackAttack;
}

export function wardzillaMechanics(wardzilla: Entity): void {
  const attackTimer = wardzilla.getProperty("ptd:attack_timer") as number;
  const deathTimer = wardzilla.getProperty("ptd:death_timer") as number;
  const isSpawning = wardzilla.getProperty("ptd:spawning") as boolean;
  const isDead = wardzilla.getProperty("ptd:dead") as boolean;
  const health =
    wardzilla.getComponent(EntityComponentTypes.Health)?.currentValue ?? 0;
  const wardzillaLocation = wardzilla.location;

  if (health <= BOSS_DEATH_HEALTH_THRESHOLD) {
    wardzilla.triggerEvent("ptd:dead");
  }

  if (isDead) {
    handleBossDeathSequence(wardzilla, deathTimer, wardzillaLocation);
    return;
  }

  if (attackTimer !== 0 || isSpawning) {
    return;
  }

  const attackType = wardzilla.getProperty("ptd:attack_type");
  const switchAttack = wardzilla.getProperty("ptd:switch_attack") as boolean;

  const target = selectBossTarget(wardzilla, wardzillaLocation);

  if (!target) {
    if (attackTimer != 0) {
      wardzilla.setProperty("ptd:attack_timer", 0);
    }

    if (!switchAttack) {
      wardzilla.setProperty("ptd:switch_attack", true);
    }

    if (attackType === "ranged") {
      wardzilla.triggerEvent("ptd:melee");
    }

    return;
  }

  const distanceSquared = calculateDistanceSquared(
    wardzillaLocation,
    target.location,
  );
  applyAttackRangeSelection(wardzilla, distanceSquared, switchAttack);

  let attack = wardzilla.getProperty("ptd:attack") as BossAttackProperty;
  if (attack === "invulnerable" && !canUseInvulnerableAttack(wardzilla)) {
    attack = rerollAttackWithoutInvulnerable(wardzilla, distanceSquared);
  }

  attackTypeHandler(wardzilla, target, attack);
}
