import { Entity } from "@minecraft/server";
import { handleMeleeAttackCategory } from "./attacks/meleeAttacks";
import { handleRangedAttackCategory } from "./attacks/rangedAttacks";
import { handleUtilityAttackCategory } from "./attacks/utilityAttacks";
import type { BossAttackProperty } from "./attacks/bossAttackTypes";

export function attackTypeHandler(
  wardzilla: Entity,
  target: Entity,
  attack: BossAttackProperty,
): void {
  const attackTimer = wardzilla.getProperty("ptd:attack_timer") as number;

  if (wardzilla?.isValid && target != undefined) {
    if (handleMeleeAttackCategory(wardzilla, target, attack)) {
      return;
    }

    if (handleRangedAttackCategory(wardzilla, target, attack)) {
      return;
    }

    if (handleUtilityAttackCategory(wardzilla, target, attack)) {
      return;
    }

    if (attackTimer != 0) {
      wardzilla.setProperty("ptd:attack_timer", 0);
    }
    wardzilla.setProperty("ptd:switch_attack", true);
    wardzilla.triggerEvent("ptd:melee");
    return;
  }

  if (attackTimer != 0) {
    wardzilla.setProperty("ptd:attack_timer", 0);
  }
  wardzilla.setProperty("ptd:switch_attack", true);
  wardzilla.triggerEvent("ptd:melee");
}
