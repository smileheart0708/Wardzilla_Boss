import { Entity, EntityComponentTypes } from "@minecraft/server";
import {
  isSelectableBossAttack,
  type BossAttackProperty,
  type SelectableBossAttack,
} from "./attacks/bossAttackTypes";
import { attackTypeHandler } from "./bossAttackHandler";
import { BOSS_DEATH_HEALTH_THRESHOLD } from "./bossConstants";
import {
  clearBossAttackRuntimeState,
  clearPendingBossAttack,
  hasPendingBossAttack,
  markBossAttackStarted,
  settleBossAttackLifecycle,
  tickBossAttackCooldowns,
} from "./bossAttackCooldown";
import { handleBossDeathSequence } from "./bossDeathPhase";
import { selectBossAttackFromPool } from "./bossAttackSelection";
import { selectBossTarget } from "./bossTargeting";
import { calculateDistanceSquared } from "./bossUtils";

export { calculateDistance } from "./bossUtils";

function startAttack(
  wardzilla: Entity,
  target: Entity,
  attack: SelectableBossAttack,
): void {
  const isAttackStarted = attackTypeHandler(wardzilla, target, attack);
  if (isAttackStarted) {
    markBossAttackStarted(wardzilla, attack);
    return;
  }

  clearPendingBossAttack(wardzilla);
  wardzilla.setProperty("ptd:switch_attack", true);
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
    clearBossAttackRuntimeState(wardzilla);
    handleBossDeathSequence(wardzilla, deathTimer, wardzillaLocation);
    return;
  }

  tickBossAttackCooldowns(wardzilla);
  settleBossAttackLifecycle(wardzilla, attackTimer);

  // 保护：技能已启动但计时器尚未推进到 >0 的这 1tick，避免重复创建 interval
  if (hasPendingBossAttack(wardzilla)) {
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

  if (switchAttack) {
    const selectedAttack = selectBossAttackFromPool(
      wardzilla,
      distanceSquared,
      health,
    );
    wardzilla.setProperty("ptd:attack", selectedAttack);
    wardzilla.setProperty("ptd:switch_attack", false);
  }

  const attack = wardzilla.getProperty("ptd:attack") as BossAttackProperty;
  if (!isSelectableBossAttack(attack)) {
    wardzilla.setProperty("ptd:switch_attack", true);
    return;
  }

  startAttack(wardzilla, target, attack);
}
