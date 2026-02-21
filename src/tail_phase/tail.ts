import { Entity } from "@minecraft/server";
import { readHealthCurrentValue } from "../entityComponent";
import { readBooleanProperty, readNumberProperty } from "../entityProperty";
import {
  executeTailWhipAttack,
  handleCooldownAndTiming,
  resetTailAttackState,
} from "./tailAttackCycle";
import { TAIL_PHASE2_HEALTH_THRESHOLD } from "./tailConstants";
import { triggerTailPhaseTransition } from "./tailLifecycleGuard";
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
  const isSpawning = readBooleanProperty(wardzillaTail, "ptd:spawning");
  if (isSpawning) {
    return;
  }

  let cooldown = readNumberProperty(wardzillaTail, "ptd:cooldown");
  const tailWhipTiming = readNumberProperty(wardzillaTail, "ptd:tail_whip_timing");
  const isAttacking = readBooleanProperty(wardzillaTail, "ptd:attacking");
  const health = readHealthCurrentValue(wardzillaTail, 0);
  const tailLocation = wardzillaTail.location;

  if (health <= TAIL_PHASE2_HEALTH_THRESHOLD) {
    triggerTailPhaseTransition(wardzillaTail);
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
