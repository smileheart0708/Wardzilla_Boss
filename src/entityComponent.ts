import { Entity, EntityComponentTypes } from "@minecraft/server";
import type {
  EntityComponentReturnType,
  EntityHealthComponent,
  EntityProjectileComponent,
} from "@minecraft/server";

/**
 * 安全获取实体组件，读取失败时返回 undefined
 */
export function getEntityComponent<T extends string>(
  entity: Entity,
  componentId: T,
): EntityComponentReturnType<T> | undefined {
  try {
    return entity.getComponent(componentId);
  } catch {
    return undefined;
  }
}

/**
 * 获取血量组件
 */
export function getHealthComponent(
  entity: Entity,
): EntityHealthComponent | undefined {
  return getEntityComponent(entity, EntityComponentTypes.Health);
}

/**
 * 获取投射物组件
 */
export function getProjectileComponent(
  entity: Entity,
): EntityProjectileComponent | undefined {
  return getEntityComponent(entity, EntityComponentTypes.Projectile);
}

/**
 * 读取当前血量；组件不存在时返回 fallback（默认 undefined）
 */
export function readHealthCurrentValue(entity: Entity): number | undefined;
export function readHealthCurrentValue(entity: Entity, fallback: number): number;
export function readHealthCurrentValue(
  entity: Entity,
  fallback?: number,
): number | undefined {
  const healthComponent = getHealthComponent(entity);
  if (!healthComponent) {
    return fallback;
  }
  return healthComponent.currentValue;
}

/**
 * 在投射物组件存在时执行回调
 */
export function withProjectileComponent(
  entity: Entity,
  callback: (projectileComponent: EntityProjectileComponent) => void,
): boolean {
  const projectileComponent = getProjectileComponent(entity);
  if (!projectileComponent) {
    return false;
  }

  callback(projectileComponent);
  return true;
}

/**
 * 在血量组件存在时执行回调
 */
export function withHealthComponent(
  entity: Entity,
  callback: (healthComponent: EntityHealthComponent) => void,
): boolean {
  const healthComponent = getHealthComponent(entity);
  if (!healthComponent) {
    return false;
  }

  callback(healthComponent);
  return true;
}
