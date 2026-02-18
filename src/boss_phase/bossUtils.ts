/**
 * Boss 工具函数模块
 *
 * 提供距离计算相关的数学工具函数
 */

import type { Vector3 } from "@minecraft/server";

/**
 * 计算两点之间的欧几里得距离
 *
 * 公式：distance = sqrt((x1-x2)^2 + (y1-y2)^2 + (z1-z2)^2)
 *
 * @param from - 起始点
 * @param to - 目标点
 * @returns 两点之间的直线距离
 */
export function calculateDistance(from: Vector3, to: Vector3): number {
  const dx = from.x - to.x;
  const dy = from.y - to.y;
  const dz = from.z - to.z;
  return Math.sqrt(dx ** 2 + dy ** 2 + dz ** 2);
}

/**
 * 计算两点之间距离的平方
 *
 * 公式：distanceSquared = (x1-x2)^2 + (y1-y2)^2 + (z1-z2)^2
 *
 * 性能优化：
 * - 距离比较时无需计算 sqrt，直接比较平方值即可
 * - sqrt 是相对昂贵的运算，在频繁调用的代码中应避免
 *
 * 示例：
 * - 比较 distance <= 4 等价于 distanceSquared <= 16
 * - 比较 distance <= 12 等价于 distanceSquared <= 144
 *
 * @param from - 起始点
 * @param to - 目标点
 * @returns 距离的平方值
 */
export function calculateDistanceSquared(from: Vector3, to: Vector3): number {
  const dx = from.x - to.x;
  const dy = from.y - to.y;
  const dz = from.z - to.z;
  return dx ** 2 + dy ** 2 + dz ** 2;
}
