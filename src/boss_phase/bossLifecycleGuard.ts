/**
 * Boss 生命周期保护模块
 *
 * 核心职责：处理 Boss 死亡流程的边界情况，防止高伤害攻击导致的异常
 *
 * 设计背景：
 * Minecraft 中的伤害计算可能产生极端值（如创造模式玩家的一击必杀），
 * 这会绕过原本设计的死亡动画流程，导致：
 * 1. Boss 直接消失，无死亡动画
 * 2. 掉落物丢失
 * 3. 第二阶段（Tail）无法正确转换到第三阶段（Main）
 *
 * 解决方案：
 * 1. guardBossDeathSequenceOnHurt: 在受伤时拦截，强制触发死亡流程
 * 2. recoverBossUnexpectedDeath: 兜底机制，确保掉落物生成
 */

import { Entity, EntityComponentTypes, ItemStack } from "@minecraft/server";
import { BOSS_DEATH_HEALTH_THRESHOLD } from "./bossConstants";

/**
 * 生成指定范围内的随机整数
 */
function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

/**
 * 安全读取布尔型实体属性
 *
 * 使用 try-catch 包装，因为：
 * 1. 实体可能在读取时已被销毁
 * 2. 属性可能未定义
 *
 * @param entity - 目标实体
 * @param propertyId - 属性 ID（如 "ptd:dead"）
 * @returns 属性值，失败时返回 false
 */
function readBoolProperty(entity: Entity, propertyId: string): boolean {
  try {
    return (entity.getProperty(propertyId) as boolean) ?? false;
  } catch {
    return false;
  }
}

/**
 * 安全获取实体当前血量
 *
 * @returns 血量值，失败时返回 undefined
 */
function getHealthValue(entity: Entity): number | undefined {
  try {
    return entity.getComponent(EntityComponentTypes.Health)?.currentValue;
  } catch {
    return undefined;
  }
}

/**
 * 将实体血量设置为最小值
 *
 * 用于"血量回拉"机制：在触发死亡事件前，确保血量不低于阈值
 * 这是为了配合 Minecraft 的 damage_sensor 组件，避免血量过低导致检测失败
 *
 * @param entity - 目标实体
 * @param floor - 最小血量值
 */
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

/**
 * 受伤事件拦截器：确保死亡流程正确触发
 *
 * 调用时机：world.afterEvents.entityHurt
 *
 * 工作流程：
 * 1. 检查是否为 Wardzilla 且未处于死亡/生成状态
 * 2. 检测血量是否低于死亡阈值（100）
 * 3. 将血量回拉到阈值（配合 damage_sensor）
 * 4. 触发死亡事件，启动死亡动画流程
 *
 * 为什么需要血量回拉？
 * - damage_sensor 组件需要实体存活才能触发事件
 * - 如果血量直接归零，实体会立即死亡，跳过事件触发
 * - 通过将血量维持在最低存活值，确保事件链正常执行
 *
 * @param hurtEntity - 受伤的实体
 */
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

  // 关键步骤：先回拉血量，再触发死亡事件
  applyHealthFloor(hurtEntity, BOSS_DEATH_HEALTH_THRESHOLD);

  hurtEntity.triggerEvent("ptd:dead");
}

/**
 * 意外死亡恢复：兜底掉落机制
 *
 * 调用时机：world.afterEvents.entityDie
 *
 * 触发条件：
 * 1. 实体类型为 ptd:wardzilla
 * 2. ptd:dead 属性为 false（说明跳过了正常死亡流程）
 *
 * 兜底逻辑：
 * 即使正常死亡流程被跳过，也确保玩家获得应得的掉落物
 * 这处理了以下极端情况：
 * - 创造模式玩家直接杀死 Boss
 * - 命令 /kill 直接移除实体
 * - 其他模组的极端伤害
 *
 * @param deadEntity - 死亡的实体
 */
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

    // 随机掉落物品（概率性）
    if (Math.random() < 0.3) {
      deadEntity.dimension.spawnItem(new ItemStack("minecraft:echo_shard", 1), location);
    }

    if (Math.random() < 0.5) {
      deadEntity.dimension.spawnItem(new ItemStack("minecraft:bone", 1), location);
    }

    if (Math.random() < 0.2) {
      deadEntity.dimension.spawnItem(new ItemStack("minecraft:bone_meal", 1), location);
    }

    // 必定掉落物品
    deadEntity.dimension.spawnItem(new ItemStack("minecraft:rotten_flesh", 1), location);

    deadEntity.dimension.spawnItem(
      new ItemStack("minecraft:sculk_catalyst", randomInt(4, 8)),
      location,
    );

    // 核心掉落：Wardzilla Heart（Boss 击杀奖励）
    deadEntity.dimension.spawnItem(new ItemStack("ptd:wardzilla_heart", 1), location);
  } catch {
    // 忽略兜底流程异常，避免影响其他事件
  }
}
