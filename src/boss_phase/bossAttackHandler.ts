import { Entity } from "@minecraft/server";
import { readNumberProperty } from "../entityProperty";
import { handleMeleeAttackCategory } from "./attacks/meleeAttacks";
import { handleRangedAttackCategory } from "./attacks/rangedAttacks";
import { handleUtilityAttackCategory } from "./attacks/utilityAttacks";
import type { SelectableBossAttack } from "./attacks/bossAttackTypes";

export function attackTypeHandler(
  wardzilla: Entity,
  target: Entity,
  attack: SelectableBossAttack,
): boolean {
  const attackTimer = readNumberProperty(wardzilla, "ptd:attack_timer");

  if (!wardzilla.isValid || !target.isValid) {
    return false;
  }

  if (handleMeleeAttackCategory(wardzilla, target, attack)) {
    return true;
  }

  if (handleRangedAttackCategory(wardzilla, target, attack)) {
    return true;
  }

  if (handleUtilityAttackCategory(wardzilla, target, attack)) {
    return true;
  }

  if (attackTimer !== 0) {
    wardzilla.setProperty("ptd:attack_timer", 0);
  }
  wardzilla.setProperty("ptd:switch_attack", true);
  wardzilla.triggerEvent("ptd:melee");
  return false;
}
