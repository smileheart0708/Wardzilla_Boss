/**
 * Boss 目标选择模块
 *
 * 实现目标优先级逻辑：
 * 1. 玩家优先：优先选择最近的非创造/旁观模式玩家
 * 2. 生物次之：无玩家时选择最近的敌对生物
 * 3. 无目标：返回 undefined，Boss 进入待机状态
 */

import { Entity } from "@minecraft/server";
import type { Vector3 } from "@minecraft/server";
import {
  PLAYER_EXCLUDE_GAMEMODES,
  TARGET_EXCLUDE_TYPES,
} from "./bossConstants";

/**
 * 选择 Boss 的攻击目标
 *
 * 选择优先级：
 * 1. 最近的有效玩家（排除创造/旁观模式）
 * 2. 最近的有效生物（排除 wardzilla 家族、无生命实体、投射物）
 *
 * @param wardzilla - Boss 实体
 * @param wardzillaLocation - Boss 当前位置
 * @returns 目标实体，无目标时返回 undefined
 */
export function selectBossTarget(
  wardzilla: Entity,
  wardzillaLocation: Vector3,
): Entity | undefined {
  // 优先选择玩家
  const targetPlayer = wardzilla.dimension.getPlayers({
    location: wardzillaLocation,
    maxDistance: 48,
    closest: 1,
    excludeGameModes: PLAYER_EXCLUDE_GAMEMODES,
  })[0];

  if (targetPlayer) {
    return targetPlayer;
  }

  // 无玩家时选择其他生物
  return wardzilla.dimension.getEntities({
    location: wardzillaLocation,
    maxDistance: 48,
    closest: 1,
    excludeFamilies: ["wardzilla", "inanimate", "projectile"],
    excludeTypes: TARGET_EXCLUDE_TYPES,
  })[0];
}

/**
 * 根据距离触发攻击范围事件（已废弃）
 *
 * 此函数保留用于向后兼容，实际功能已被 bossAttackSelection.ts 替代
 * 新的技能选择系统不再依赖实体事件触发攻击类型
 *
 * @deprecated 使用 selectBossAttackFromPool 替代
 */
export function applyAttackRangeSelection(
  wardzilla: Entity,
  distanceSquared: number,
  switchAttack: boolean,
): void {
  if (distanceSquared <= 16 && switchAttack === true) {
    wardzilla.triggerEvent("ptd:melee_range");
    wardzilla.setProperty("ptd:switch_attack", false);
  }

  if (
    distanceSquared >= 16 &&
    distanceSquared <= 144 &&
    switchAttack === true
  ) {
    wardzilla.triggerEvent("ptd:medium_range");
    wardzilla.setProperty("ptd:switch_attack", false);
  }

  if (distanceSquared >= 144 && switchAttack === true) {
    wardzilla.triggerEvent("ptd:long_range");
    wardzilla.setProperty("ptd:switch_attack", false);
  }
}
