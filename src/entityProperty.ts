import type { Entity } from "@minecraft/server";

/**
 * 读取数值型实体属性，类型不匹配时返回回退值
 */
export function readNumberProperty(
  entity: Entity,
  propertyId: string,
  fallback = 0,
): number {
  const value = entity.getProperty(propertyId);
  return typeof value === "number" ? value : fallback;
}

/**
 * 读取布尔型实体属性，类型不匹配时返回回退值
 */
export function readBooleanProperty(
  entity: Entity,
  propertyId: string,
  fallback = false,
): boolean {
  const value = entity.getProperty(propertyId);
  return typeof value === "boolean" ? value : fallback;
}
