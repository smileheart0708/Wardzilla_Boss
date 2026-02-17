import { Entity, EntityComponentTypes } from "@minecraft/server";
import { TAIL_PHASE2_HEALTH_THRESHOLD } from "./tailConstants";

function readBoolProperty(entity: Entity, propertyId: string): boolean {
  try {
    return (entity.getProperty(propertyId) as boolean) ?? false;
  } catch {
    return false;
  }
}

function getHealthValue(entity: Entity): number | undefined {
  try {
    return entity.getComponent(EntityComponentTypes.Health)?.currentValue;
  } catch {
    return undefined;
  }
}

function applyHealthFloor(entity: Entity, floor: number): void {
  try {
    const healthComponent = entity.getComponent(EntityComponentTypes.Health);
    if (healthComponent && healthComponent.currentValue < floor) {
      healthComponent.setCurrentValue(floor);
    }
  } catch {
    // 忽略血量回拉异常，避免影响主事件链
  }
}

export function guardTailPhaseTransitionOnHurt(hurtEntity: Entity): void {
  if (hurtEntity.typeId !== "ptd:wardzilla_tail" || !hurtEntity.isValid) {
    return;
  }

  const isDead = readBoolProperty(hurtEntity, "ptd:dead");
  const isSpawning = readBoolProperty(hurtEntity, "ptd:spawning");
  if (isDead || isSpawning) {
    return;
  }

  const currentHealth = getHealthValue(hurtEntity);
  if (
    currentHealth === undefined ||
    currentHealth > TAIL_PHASE2_HEALTH_THRESHOLD
  ) {
    return;
  }

  // 仅做血量回拉，phase2 事件与召唤时序仍由 tail.ts 主逻辑接管
  applyHealthFloor(hurtEntity, TAIL_PHASE2_HEALTH_THRESHOLD);
}

export function recoverTailUnexpectedDeath(deadEntity: Entity): void {
  if (deadEntity.typeId !== "ptd:wardzilla_tail") {
    return;
  }

  // 已进入 phase2 的 Tail 由正常流程召唤本体，避免重复召唤
  const isDead = readBoolProperty(deadEntity, "ptd:dead");
  if (isDead) {
    return;
  }

  try {
    deadEntity.dimension.spawnEntity("ptd:wardzilla", deadEntity.location);
  } catch {
    // 忽略兜底流程异常，避免影响其他事件
  }
}
