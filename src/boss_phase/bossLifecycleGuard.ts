import { Entity, EntityComponentTypes, ItemStack } from "@minecraft/server";
import { BOSS_DEATH_HEALTH_THRESHOLD } from "./bossConstants";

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

export function guardBossDeathSequenceOnHurt(hurtEntity: Entity): void {
  if (hurtEntity.typeId !== "ptd:wardzilla" || !hurtEntity.isValid) {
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
    currentHealth > BOSS_DEATH_HEALTH_THRESHOLD
  ) {
    return;
  }

  applyHealthFloor(hurtEntity, BOSS_DEATH_HEALTH_THRESHOLD);

  hurtEntity.triggerEvent("ptd:dead");
}

export function recoverBossUnexpectedDeath(deadEntity: Entity): void {
  if (deadEntity.typeId !== "ptd:wardzilla") {
    return;
  }

  // 正常死亡流程已切入时，不执行兜底掉落
  const isDead = readBoolProperty(deadEntity, "ptd:dead");
  if (isDead) {
    return;
  }

  try {
    const location = deadEntity.location;
    deadEntity.dimension.spawnItem(
      new ItemStack("minecraft:netherite_scrap", 1),
      location,
    );
    deadEntity.dimension.spawnItem(new ItemStack("minecraft:echo_shard", 1), location);
    deadEntity.dimension.spawnItem(
      new ItemStack("minecraft:sculk_catalyst", 8),
      location,
    );
    deadEntity.dimension.spawnItem(new ItemStack("ptd:wardzilla_heart", 1), location);
  } catch {
    // 忽略兜底流程异常，避免影响其他事件
  }
}
