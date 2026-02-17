import { Entity, EntityComponentTypes, system } from "@minecraft/server";
import {
  executeTailWhipAttack,
  handleCooldownAndTiming,
  resetTailAttackState,
} from "./tailAttackCycle";
import {
  TAIL_PHASE2_HEALTH_THRESHOLD,
  TAIL_PHASE2_SUMMON_DELAY,
} from "./tailConstants";
import { handleWardenSpawnReplacement } from "./tailSpawn";
import { selectTailTarget } from "./tailTargeting";

/**
 * Warden 生成替换机制
 */
export function spawningMechanics(warden: Entity): void {
  handleWardenSpawnReplacement(warden);
}

/**
 * Wardzilla Tail 核心攻击逻辑
 */
export function wardzillaTailMechanics(wardzillaTail: Entity): void {
  const isSpawning = wardzillaTail.getProperty("ptd:spawning") as boolean;
  if (isSpawning) {
    return;
  }

  let cooldown = wardzillaTail.getProperty("ptd:cooldown") as number;
  const tailWhipTiming = wardzillaTail.getProperty(
    "ptd:tail_whip_timing",
  ) as number;
  const isAttacking = wardzillaTail.getProperty("ptd:attacking") as boolean;
  const isDead = wardzillaTail.getProperty("ptd:dead") as boolean;
  const health =
    wardzillaTail.getComponent(EntityComponentTypes.Health)?.currentValue ?? 0;
  const tailLocation = wardzillaTail.location;

  if (health <= TAIL_PHASE2_HEALTH_THRESHOLD) {
    if (!isDead) {
      wardzillaTail.triggerEvent("ptd:phase2");

      const summonWardzilla = system.runTimeout(() => {
        wardzillaTail.dimension.spawnEntity("ptd:wardzilla", tailLocation);
        wardzillaTail.remove();
        system.clearRun(summonWardzilla);
      }, TAIL_PHASE2_SUMMON_DELAY);
    }
  } else {
    const target = selectTailTarget(wardzillaTail, tailLocation);

    if (target) {
      executeTailWhipAttack(wardzillaTail, target.location, tailLocation);
      cooldown = handleCooldownAndTiming(
        wardzillaTail,
        cooldown,
        tailWhipTiming,
        isAttacking,
        target.location,
      );
    } else if (isAttacking) {
      cooldown = resetTailAttackState(wardzillaTail);
    }
  }

  cooldown = Math.max(cooldown - 1, 0);
  wardzillaTail.setProperty("ptd:cooldown", cooldown);
}
