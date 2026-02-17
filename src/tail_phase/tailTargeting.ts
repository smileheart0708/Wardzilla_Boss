import { Entity } from "@minecraft/server";
import type { Vector3 } from "@minecraft/server";
import {
  COMMON_EXCLUDE_TYPES,
  PLAYER_EXCLUDE_GAMEMODES,
  TARGET_OTHER_EXCLUDE_FAMILIES,
  TAIL_TARGET_MAX_DISTANCE,
} from "./tailConstants";

export function selectTailTarget(
  wardzillaTail: Entity,
  tailLocation: Vector3,
): Entity | undefined {
  const nearbyPlayer = wardzillaTail.dimension.getPlayers({
    location: tailLocation,
    excludeGameModes: PLAYER_EXCLUDE_GAMEMODES,
    maxDistance: TAIL_TARGET_MAX_DISTANCE,
    closest: 1,
  })[0];

  if (nearbyPlayer) {
    return nearbyPlayer;
  }

  const targetHostile = wardzillaTail.dimension.getEntities({
    location: tailLocation,
    maxDistance: TAIL_TARGET_MAX_DISTANCE,
    closest: 1,
    families: ["monster"],
    excludeFamilies: ["wardzilla"],
  })[0];

  if (targetHostile) {
    return targetHostile;
  }

  return wardzillaTail.dimension.getEntities({
    location: tailLocation,
    maxDistance: TAIL_TARGET_MAX_DISTANCE,
    closest: 1,
    excludeFamilies: TARGET_OTHER_EXCLUDE_FAMILIES,
    excludeTypes: COMMON_EXCLUDE_TYPES,
  })[0];
}

