import { Entity, EntityComponentTypes, system } from "@minecraft/server";
import {
  TAIL_PHASE2_HEALTH_THRESHOLD,
  TAIL_PHASE2_SUMMON_DELAY,
} from "./tailConstants";

const tailPhaseTransitionPending = new Set<string>();

function readBoolProperty(entity: Entity, propertyId: string): boolean {
  try {
    return (entity.getProperty(propertyId) as boolean) ?? false;
  } catch {
    return false;
  }
}

function getEntityId(entity: Entity): string | undefined {
  try {
    return entity.id;
  } catch {
    return undefined;
  }
}

function isEntityValid(entity: Entity): boolean {
  try {
    return entity.isValid;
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

export function triggerTailPhaseTransition(tailEntity: Entity): void {
  if (tailEntity.typeId !== "ptd:wardzilla_tail" || !isEntityValid(tailEntity)) {
    return;
  }

  const tailEntityId = getEntityId(tailEntity);
  if (tailEntityId && tailPhaseTransitionPending.has(tailEntityId)) {
    return;
  }

  const isDead = readBoolProperty(tailEntity, "ptd:dead");
  if (isDead) {
    return;
  }

  if (tailEntityId) {
    tailPhaseTransitionPending.add(tailEntityId);
  }

  const spawnLocation = {
    x: tailEntity.location.x,
    y: tailEntity.location.y,
    z: tailEntity.location.z,
  };
  const spawnDimension = tailEntity.dimension;

  try {
    tailEntity.triggerEvent("ptd:phase2");
  } catch {
    if (tailEntityId) {
      tailPhaseTransitionPending.delete(tailEntityId);
    }
    return;
  }

  const summonWardzilla = system.runTimeout(() => {
    try {
      spawnDimension.spawnEntity("ptd:wardzilla", spawnLocation);
    } catch {
      // 忽略召唤异常，避免阻断尾巴收尾流程
    }

    try {
      if (isEntityValid(tailEntity)) {
        tailEntity.remove();
      }
    } catch {
      // 忽略移除异常，避免影响后续 tick
    }

    if (tailEntityId) {
      tailPhaseTransitionPending.delete(tailEntityId);
    }
    system.clearRun(summonWardzilla);
  }, TAIL_PHASE2_SUMMON_DELAY);
}

export function guardTailPhaseTransitionOnHurt(hurtEntity: Entity): void {
  if (hurtEntity.typeId !== "ptd:wardzilla_tail" || !isEntityValid(hurtEntity)) {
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

  // 先做血量回拉，再直接触发 phase2，避免阈值附近因 damage_sensor 导致卡死
  applyHealthFloor(hurtEntity, TAIL_PHASE2_HEALTH_THRESHOLD);
  triggerTailPhaseTransition(hurtEntity);
}

export function recoverTailUnexpectedDeath(deadEntity: Entity): void {
  if (deadEntity.typeId !== "ptd:wardzilla_tail") {
    return;
  }

  const deadEntityId = getEntityId(deadEntity);
  if (deadEntityId && tailPhaseTransitionPending.has(deadEntityId)) {
    tailPhaseTransitionPending.delete(deadEntityId);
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
