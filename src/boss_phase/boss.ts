import { Entity, EntityComponentTypes } from "@minecraft/server";
import { attackTypeHandler } from "./bossAttackHandler";
import { BOSS_DEATH_HEALTH_THRESHOLD } from "./bossConstants";
import { handleBossDeathSequence } from "./bossDeathPhase";
import { applyAttackRangeSelection, selectBossTarget } from "./bossTargeting";
import { calculateDistanceSquared } from "./bossUtils";

export { calculateDistance } from "./bossUtils";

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

  const attack = wardzilla.getProperty("ptd:attack");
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
  attackTypeHandler(wardzilla, target, attack);
}
