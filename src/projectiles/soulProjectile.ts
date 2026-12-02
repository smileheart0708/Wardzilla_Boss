/**
 * Wardzilla Boss - 灵魂投射物系统
 *
 * 职责：
 * 1. projectileHit: 处理投射物命中时的效果
 * 2. projectileExplosion: 处理投射物爆炸的连锁效果
 * 3. soulTracking: 灵魂投射物的追踪制导逻辑
 *
 * 投射物类型：
 * - ptd:soul: 追踪型灵魂投射物
 * - ptd:chargeshot: 充能射击投射物（爆炸效果）
 */

import {
  Entity,
  GameMode,
} from "@minecraft/server";
import type { EntityProjectileComponent } from "@minecraft/server";
import { getProjectileComponent } from "../entityComponent";
import { calculateDistance } from "../boss_phase/boss";

/**
 * 灵魂投射物追踪状态存储
 *
 * Key: 实体 ID
 * Value: 剩余追踪时间（tick）
 *
 * 当投射物生成时初始化为 10 tick，每 tick 递减
 * 追踪期间投射物会自动调整方向追踪目标
 */
export let soulsTracking = new Map<string, number>();

/**
 * 投射物命中效果处理
 *
 * 根据投射物类型触发不同的命中效果：
 * - ptd:soul: 生成灵魂命中粒子效果
 * - ptd:chargeshot: 创建爆炸、添加黑暗效果、生成多种粒子
 *
 * @param source - 发射投射物的实体
 * @param projectile - 投射物实体（可能已销毁）
 * @param target - 被击中的目标
 */
export function projectileHit(
  source: Entity,
  projectile: Entity | undefined,
  target: Entity,
): void {
  const projectileType = projectile?.typeId;
  const targetLocation = target.location;

  if (projectileType === "ptd:soul") {
    // 灵魂投射物命中：生成灵魂粒子效果
    source.dimension.spawnParticle("ptd:soul_impact", {
      x: targetLocation.x,
      y: targetLocation.y + 1,
      z: targetLocation.z,
    });
  }

  if (projectileType === "ptd:chargeshot") {
    // 充能射击命中：创建爆炸和视觉效果
    source.dimension.createExplosion(targetLocation, 4, {
      allowUnderwater: false,
      breaksBlocks: false,
      causesFire: false,
      source: source,
    });

    // 对目标施加黑暗效果
    target.addEffect("darkness", 60, { amplifier: 0, showParticles: true });

    // 生成灵魂爆炸粒子效果
    source.dimension.spawnParticle("ptd:soul_explosion", targetLocation);
    source.dimension.spawnParticle("ptd:soul_flame_explosion", targetLocation);
  }
  return;
}

/**
 * 投射物爆炸连锁效果
 *
 * 当 ptd:chargeshot 爆炸时，对范围内的实体施加黑暗效果
 * 并生成灵魂命中粒子
 *
 * @param source - 引发爆炸的实体
 */
export function projectileExplosion(source: Entity): void {
  if (!source.isValid) {
    return;
  }

  const sourceType = source.typeId;

  if (sourceType === "ptd:chargeshot") {
    const sourceLocation = source.location;

    // 获取爆炸范围内的所有实体
    const nearbyEntities = source.dimension.getEntities({
      location: sourceLocation,
      maxDistance: 4,
      excludeFamilies: ["wardzilla", "inanimate"],
      excludeTypes: [
        "minecraft:arrow",
        "minecraft:xp_orb",
        "minecraft:item",
        "minecraft:thrown_trident",
        "minecraft:breeze_wind_charge_projectile",
        "minecraft:splash_potion",
      ],
    });

    for (const entity of nearbyEntities) {
      if (entity.isValid) {
        const location = entity.location;

        // 施加黑暗效果
        entity.addEffect("darkness", 60, {
          amplifier: 0,
          showParticles: false,
        });

        // 生成灵魂粒子效果
        source.dimension.spawnParticle("ptd:soul_impact", {
          x: location.x,
          y: location.y + 1,
          z: location.z,
        });
      }
    }
  }
}

/**
 * 灵魂投射物追踪制导逻辑
 *
 * 核心机制：
 * 1. 获取投射物组件用于射击控制
 * 2. 查找最近的追踪目标（玩家优先，其次其他实体）
 * 3. 计算指向目标的方向向量并归一化
 * 4. 调整投射物飞行方向和旋转角度
 * 5. 递减追踪时间，耗尽后从 Map 中移除
 *
 * 数学原理：
 * - 单位向量 = 方向向量 / 距离（归一化）
 * - 速度向量 = 单位向量 * 速度标量
 * - Yaw（偏航）和 Pitch（俯仰）用于设置实体旋转
 *
 * @param soul - 灵魂投射物实体
 */
export function soulTracking(soul: Entity): void {
  const projectile = getProjectileComponent(soul);
  const projectileLocation = soul.location;
  const soulId = soul.id;
  const trackingTime = soulsTracking.get(soulId) ?? 0;

  if (!projectile) {
    soulsTracking.delete(soulId);
    return;
  }

  // 查找追踪目标：优先非玩家实体
  const nearbyEntity = soul.dimension.getEntities({
    location: projectileLocation,
    minDistance: 1,
    maxDistance: 48,
    excludeFamilies: ["wardzilla", "inanimate", "projectile"],
    excludeTypes: [
      "minecraft:player",
      "minecraft:arrow",
      "minecraft:xp_orb",
      "minecraft:item",
      "minecraft:thrown_trident",
      "minecraft:breeze_wind_charge_projectile",
      "minecraft:splash_potion",
    ],
  })[0];

  // 查找追踪目标：玩家（次要目标）
  const targetPlayer = soul.dimension.getPlayers({
    location: projectileLocation,
    closest: 1,
    excludeGameModes: [GameMode.Creative, GameMode.Spectator],
  })[0];

  const speed = 1;

  // ===== 目标：玩家 =====
  if (targetPlayer && trackingTime > 0) {
    trackTarget(
      soul,
      projectile,
      projectileLocation,
      targetPlayer.location,
      soulId,
      speed,
    );
    soulsTracking.set(soulId, Math.max(trackingTime - 1, 0));
  }
  // ===== 目标：其他实体 =====
  else if (nearbyEntity && trackingTime > 0) {
    trackTarget(
      soul,
      projectile,
      projectileLocation,
      nearbyEntity.location,
      soulId,
      speed,
    );
    soulsTracking.set(soulId, Math.max(trackingTime - 1, 0));
  }
  // ===== 无目标或追踪结束：移除追踪记录 =====
  else {
    soulsTracking.delete(soulId);
  }
}

/**
 * 执行目标追踪逻辑
 *
 * 计算并应用：
 * 1. 方向向量：从投射物指向目标
 * 2. 单位向量：归一化后的方向（长度为1）
 * 3. 速度向量：单位向量 * 速度
 * 4. 旋转角度：Yaw 和 Pitch
 *
 * 旋转角度计算公式：
 * - Yaw = atan2(dz, dx) * (180/PI) - 90
 *   用于水平旋转，-90 是因为 MC 坐标系 0 度指向 Z 正方向
 * - Pitch = atan2(dy, horizontalDistance) * (-180/PI)
 *   用于垂直旋转，负号使正角度表示向上
 *
 * @param soul - 灵魂投射物实体
 * @param projectile - 投射物组件
 * @param projectileLocation - 投射物当前位置
 * @param targetLocation - 目标位置
 * @param soulId - 投射物 ID
 * @param speed - 追踪速度
 */
function trackTarget(
  soul: Entity,
  projectile: EntityProjectileComponent,
  projectileLocation: { x: number; y: number; z: number },
  targetLocation: { x: number; y: number; z: number },
  _soulId: string,
  speed: number,
): void {
  // 计算方向向量（从投射物指向目标）
  const direction = {
    x: targetLocation.x - projectileLocation.x,
    y: targetLocation.y + 0.5 - projectileLocation.y, // y 偏移瞄准身体中心
    z: targetLocation.z - projectileLocation.z,
  };

  // 计算距离（向量的模）
  const magnitude = calculateDistance(projectileLocation, targetLocation);

  // 归一化：得到单位向量（长度为1）
  // 单位向量 = 向量 / 模
  const unitVector = {
    x: direction.x / magnitude,
    y: direction.y / magnitude,
    z: direction.z / magnitude,
  };

  // 计算速度向量 = 单位向量 * 速度
  const velocity = {
    x: unitVector.x * speed,
    y: unitVector.y * speed,
    z: unitVector.z * speed,
  };

  // 发射投射物（更新飞行方向）
  projectile.shoot(velocity);

  // 计算并设置旋转角度
  const deltaX = targetLocation.x - projectileLocation.x;
  const deltaY = targetLocation.y - projectileLocation.y;
  const deltaZ = targetLocation.z - projectileLocation.z;

  // 水平距离（忽略 Y 轴）
  const horizontalDistance = Math.sqrt(deltaX * deltaX + deltaZ * deltaZ);

  // Yaw（偏航角）：水平旋转
  // atan2(z, x) 返回从 x 轴到点 (x, z) 的角度
  const yaw = Math.atan2(deltaZ, deltaX) * (180 / Math.PI) - 90;

  // Pitch（俯仰角）：垂直旋转
  // 负号使角度与 Minecraft 坐标系一致
  const pitch = Math.atan2(deltaY, horizontalDistance) * (-180 / Math.PI);

  const newRotation = { x: pitch, y: yaw };
  soul.setRotation(newRotation);

  // 同步旋转属性到实体（用于客户端动画）
  soul.setProperty("ptd:rotation_x", String(pitch));
  soul.setProperty("ptd:rotation_y", String(yaw));
}
