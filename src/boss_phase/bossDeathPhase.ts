import { Entity, EntityDamageCause, ItemStack } from "@minecraft/server";
import type { Vector3 } from "@minecraft/server";

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function dropContinuousLoot(wardzilla: Entity, dropLocation: Vector3): void {
  if (Math.random() < 0.3) {
    wardzilla.dimension.spawnItem(
      new ItemStack("minecraft:echo_shard", 1),
      dropLocation,
    );
  }

  if (Math.random() < 0.5) {
    wardzilla.dimension.spawnItem(new ItemStack("minecraft:bone", 1), dropLocation);
  }

  if (Math.random() < 0.2) {
    wardzilla.dimension.spawnItem(
      new ItemStack("minecraft:bone_meal", 1),
      dropLocation,
    );
  }

  wardzilla.dimension.spawnItem(
    new ItemStack("minecraft:rotten_flesh", 1),
    dropLocation,
  );
}

export function handleBossDeathSequence(
  wardzilla: Entity,
  currentDeathTimer: number,
  wardzillaLocation: Vector3,
): void {
  const deathTimer = Math.min(currentDeathTimer + 1, 380);
  wardzilla.setProperty("ptd:death_timer", deathTimer);

  const player = wardzilla.dimension.getPlayers({
    location: wardzillaLocation,
    maxDistance: 128,
    closest: 1,
  })[0];

  if (deathTimer < 295) {
    const rewardDropLocation = {
      x: wardzillaLocation.x,
      y: wardzillaLocation.y + 4.25,
      z: wardzillaLocation.z,
    };

    for (let i = 0; i < 4; i++) {
      wardzilla.dimension.spawnEntity("minecraft:xp_orb", rewardDropLocation);
    }

    dropContinuousLoot(wardzilla, rewardDropLocation);
  }

  switch (deathTimer) {
    case 30:
      wardzilla.dimension
        .getEntities({
          location: wardzillaLocation,
          maxDistance: 128,
          families: ["wardzilla_minion"],
        })
        .forEach((entity: Entity) => {
          entity.applyDamage(9999, {
            damagingEntity: player,
            cause: EntityDamageCause.entityAttack,
          });
        });
      break;

    case 360:
      wardzilla.dimension.spawnItem(
        new ItemStack("minecraft:sculk_catalyst", randomInt(4, 8)),
        wardzillaLocation,
      );
      wardzilla.dimension.spawnItem(
        new ItemStack("ptd:wardzilla_heart", 1),
        wardzillaLocation,
      );
      break;

    case 380:
      wardzilla.remove();
      break;
  }
}
