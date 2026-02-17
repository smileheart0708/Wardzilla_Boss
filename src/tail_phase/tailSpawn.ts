import { Entity, system } from "@minecraft/server";
import {
  TAIL_DARKNESS_AMPLIFIER,
  TAIL_DARKNESS_DURATION,
  TAIL_DARKNESS_RADIUS,
  TAIL_DESPAWN_DELAY,
  TAIL_SPAWN_CHANCE_PERCENT,
} from "./tailConstants";

export function handleWardenSpawnReplacement(warden: Entity): void {
  const location = warden.location;
  const spawnChance = Math.floor(Math.random() * 100) + 1;

  if (spawnChance > TAIL_SPAWN_CHANCE_PERCENT) {
    return;
  }

  warden.dimension.spawnEntity("ptd:wardzilla_tail", location);

  const players = warden.dimension.getPlayers({
    location,
    maxDistance: TAIL_DARKNESS_RADIUS,
  });
  players.forEach((player) => {
    player.addEffect("darkness", TAIL_DARKNESS_DURATION, {
      amplifier: TAIL_DARKNESS_AMPLIFIER,
      showParticles: false,
    });
  });

  const despawnRunId = system.runTimeout(() => {
    warden.remove();
    system.clearRun(despawnRunId);
  }, TAIL_DESPAWN_DELAY);
}

