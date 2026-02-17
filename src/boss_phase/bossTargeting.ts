import { Entity } from "@minecraft/server";
import type { Vector3 } from "@minecraft/server";
import {
  PLAYER_EXCLUDE_GAMEMODES,
  TARGET_EXCLUDE_TYPES,
} from "./bossConstants";

export function selectBossTarget(
  wardzilla: Entity,
  wardzillaLocation: Vector3,
): Entity | undefined {
  const targetPlayer = wardzilla.dimension.getPlayers({
    location: wardzillaLocation,
    maxDistance: 48,
    closest: 1,
    excludeGameModes: PLAYER_EXCLUDE_GAMEMODES,
  })[0];

  if (targetPlayer) {
    return targetPlayer;
  }

  return wardzilla.dimension.getEntities({
    location: wardzillaLocation,
    maxDistance: 48,
    closest: 1,
    excludeFamilies: ["wardzilla", "inanimate", "projectile"],
    excludeTypes: TARGET_EXCLUDE_TYPES,
  })[0];
}

export function applyAttackRangeSelection(
  wardzilla: Entity,
  distanceSquared: number,
  switchAttack: boolean,
): void {
  if (distanceSquared <= 16 && switchAttack === true) {
    wardzilla.triggerEvent("ptd:melee_range");
    wardzilla.setProperty("ptd:switch_attack", false);
  }

  if (
    distanceSquared >= 16 &&
    distanceSquared <= 144 &&
    switchAttack === true
  ) {
    wardzilla.triggerEvent("ptd:medium_range");
    wardzilla.setProperty("ptd:switch_attack", false);
  }

  if (distanceSquared >= 144 && switchAttack === true) {
    wardzilla.triggerEvent("ptd:long_range");
    wardzilla.setProperty("ptd:switch_attack", false);
  }
}
