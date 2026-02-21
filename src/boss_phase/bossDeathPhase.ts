/**
 * Boss 死亡序列模块
 *
 * 处理 Boss 死亡后的动画、战利品掉落和实体清理
 *
 * 死亡序列时间线：
 * ┌────────────────────────────────────────────────────────────┐
 * │ 0-260 tick (0-13秒): 持续掉落经验和随机战利品              │
 * │   - 每帧生成 4 个经验球                                    │
 * │   - 每帧有概率掉落回响碎片(10%)、潜声(25%)、催发体(5%)     │
 * │     骨头(15%)、骨粉(2%)                                   │
 * │   - 每帧一定掉落腐肉                                       │
 * ├────────────────────────────────────────────────────────────┤
 * │ 30 tick (1.5秒): 清除所有小兵                              │
 * │   - Boss 死亡时，周围的小兵一同消亡                        │
 * │   - 玩家获得击杀奖励（经验掉落）                           │
 * ├────────────────────────────────────────────────────────────┤
 * │ 400 tick (20秒): 最终奖励和实体移除                        │
 * │   - 掉落幽匿催发体 x4-8                                    │
 * │   - 掉落骨头 x1-19                                         │
 * │   - 50% 概率掉落 Wardzilla Tail x1                         │
 * │   - 掉落 Wardzilla 心脏（稀有掉落）                        │
 * │   - 移除 Boss 实体                                         │
 * └────────────────────────────────────────────────────────────┘
 */

import { Entity, EntityDamageCause, ItemStack } from "@minecraft/server";
import type { Vector3 } from "@minecraft/server";

/**
 * 生成指定范围内的随机整数
 *
 * @param min - 最小值（包含）
 * @param max - 最大值（包含）
 * @returns [min, max] 范围内的随机整数
 */
function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * 持续掉落随机战利品
 *
 * 每次调用生成一组随机物品，概率分布：
 * - 回响碎片：10%
 * - 潜声：25%
 * - 幽匿催发体：5%
 * - 骨头：15%
 * - 骨粉：2%
 * - 腐肉：100%（必定掉落）
 *
 * @param wardzilla - Boss 实体（用于获取维度）
 * @param dropLocation - 掉落位置
 */
function dropContinuousLoot(wardzilla: Entity, dropLocation: Vector3): void {
  if (Math.random() < 0.1) {
    wardzilla.dimension.spawnItem(
      new ItemStack("minecraft:echo_shard", 1),
      dropLocation,
    );
  }

  if (Math.random() < 0.25) {
    wardzilla.dimension.spawnItem(new ItemStack("minecraft:sculk", 1), dropLocation);
  }

  if (Math.random() < 0.05) {
    wardzilla.dimension.spawnItem(
      new ItemStack("minecraft:sculk_catalyst", 1),
      dropLocation,
    );
  }

  if (Math.random() < 0.15) {
    wardzilla.dimension.spawnItem(new ItemStack("minecraft:bone", 1), dropLocation);
  }

  if (Math.random() < 0.02) {
    wardzilla.dimension.spawnItem(
      new ItemStack("minecraft:bone_meal", 1),
      dropLocation,
    );
  }

  wardzilla.dimension.spawnItem(
    new ItemStack("minecraft:rotten_flesh", 1),
    dropLocation,
  );
}

/**
 * 处理 Boss 死亡序列
 *
 * 每帧调用一次，递增死亡计时器并触发对应阶段的事件
 *
 * @param wardzilla - Boss 实体
 * @param currentDeathTimer - 当前死亡计时器值
 * @param wardzillaLocation - Boss 位置
 */
export function handleBossDeathSequence(
  wardzilla: Entity,
  currentDeathTimer: number,
  wardzillaLocation: Vector3,
): void {
  // 递增计时器，上限 400 tick（20秒）
  const deathTimer = Math.min(currentDeathTimer + 1, 400);
  wardzilla.setProperty("ptd:death_timer", deathTimer);

  // 阶段 1：持续掉落战利品（0-260 tick）
  if (deathTimer < 260) {
    // 掉落位置：Boss 上方 4.25 格（避免被 Boss 模型遮挡）
    const rewardDropLocation = {
      x: wardzillaLocation.x,
      y: wardzillaLocation.y + 4.25,
      z: wardzillaLocation.z,
    };

    // 每帧生成 4 个经验球
    for (let i = 0; i < 4; i++) {
      wardzilla.dimension.spawnEntity("minecraft:xp_orb", rewardDropLocation);
    }

    // 随机战利品掉落
    dropContinuousLoot(wardzilla, rewardDropLocation);
  }

  // 阶段 2：清除小兵（30 tick）
  // Boss 死亡时，召唤的小兵一同消亡
  if (deathTimer === 30) {
    const player = wardzilla.dimension.getPlayers({
      location: wardzillaLocation,
      maxDistance: 128,
      closest: 1,
    })[0];

    wardzilla.dimension
      .getEntities({
        location: wardzillaLocation,
        maxDistance: 128,
        families: ["wardzilla_minion"],
      })
      .forEach((entity: Entity) => {
        if (player !== undefined) {
          entity.applyDamage(9999, {
            damagingEntity: player,
            cause: EntityDamageCause.entityAttack,
          });
          return;
        }

        entity.applyDamage(9999, {
          cause: EntityDamageCause.entityAttack,
        });
      });
  }

  // 阶段 3：最终奖励和实体移除（400 tick）
  if (deathTimer === 400) {
    // 掉落幽匿催发体：4-8 个随机数量
    wardzilla.dimension.spawnItem(
      new ItemStack("minecraft:sculk_catalyst", randomInt(4, 8)),
      wardzillaLocation,
    );
    // 掉落骨头：1-19 个随机数量
    wardzilla.dimension.spawnItem(
      new ItemStack("minecraft:bone", randomInt(1, 19)),
      wardzillaLocation,
    );
    // 50% 概率掉落 Wardzilla Tail
    if (Math.random() < 0.5) {
      wardzilla.dimension.spawnItem(
        new ItemStack("ptd:wardzilla_tail", 1),
        wardzillaLocation,
      );
    }
    // 掉落 Wardzilla 心脏（稀有物品）
    wardzilla.dimension.spawnItem(
      new ItemStack("ptd:wardzilla_heart", 1),
      wardzillaLocation,
    );
    // 移除实体
    wardzilla.remove();
  }
}
