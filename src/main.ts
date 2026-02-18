/**
 * Wardzilla Boss - 主入口文件
 *
 * 职责：
 * 1. 订阅 Minecraft 世界事件（实体生成、伤害、爆炸等）
 * 2. 延迟启动 tick 循环，遍历所有维度的实体并分发到对应处理函数
 * 3. 作为事件与具体逻辑之间的调度中心
 */

import { Entity, system, world } from "@minecraft/server";
import { spawningMechanics, wardzillaTailMechanics } from "./tail_phase/tail";
import { wardzillaMechanics } from "./boss_phase/boss";
import { clearBossAttackRuntimeState } from "./boss_phase/bossAttackCooldown";
import {
  guardBossDeathSequenceOnHurt,
  recoverBossUnexpectedDeath,
} from "./boss_phase/bossLifecycleGuard";
import {
  projectileExplosion,
  projectileHit,
  soulsTracking,
  soulTracking,
} from "./projectiles/soulProjectile";
import { sonicBoom } from "./projectiles/sonicBoom";
import { onConsume } from "./items/onConsume";
import {
  guardTailPhaseTransitionOnHurt,
  recoverTailUnexpectedDeath,
} from "./tail_phase/tailLifecycleGuard";

/**
 * 实体生成事件订阅
 *
 * 当 ptd:soul（灵魂投射物）生成时，将其 ID 注册到追踪 Map 中
 * 初始追踪时间为 10 tick，用于引导投射物追踪目标
 */
world.afterEvents.entitySpawn.subscribe((data) => {
  const entity = data.entity;
  const entityType = entity.typeId;
  const entityId = entity.id;

  if (entityType === "ptd:soul") {
    soulsTracking.set(entityId, 10);
  }
});

/**
 * 实体加载事件订阅
 *
 * 当 ptd:wardzilla 从区块加载时（如玩家靠近），重置其状态：
 * - 攻击计时器归零
 * - 启用攻击切换标志
 * - 移除无敌状态
 */
world.afterEvents.entityLoad.subscribe((data) => {
  const entity = data.entity;
  const entityType = entity.typeId;

  if (entityType === "ptd:wardzilla") {
    clearBossAttackRuntimeState(entity);
    entity.setProperty("ptd:attack_timer", 0);
    entity.setProperty("ptd:switch_attack", true);
    entity.triggerEvent("ptd:remove_invulnerable");
  }
});

/**
 * 爆炸事件订阅
 *
 * 处理投射物爆炸的后续效果（如 Charged Shot 的范围效果）
 */
world.afterEvents.explosion.subscribe((data) => {
  const source = data.source;
  if (source) projectileExplosion(source);
});

/**
 * 实体受伤事件订阅
 *
 * 当投射物击中目标时触发，处理命中效果
 * 参数说明：
 * - source: 发射投射物的实体
 * - projectile: 投射物实体本身
 * - entityHit: 被击中的目标
 */
world.afterEvents.entityHurt.subscribe((data) => {
  const projectile = data.damageSource.damagingProjectile;
  const source = data.damageSource.damagingEntity;
  const entityHit = data.hurtEntity;

  // 高伤边界保护：确保 Tail/Boss 能稳定进入阶段/死亡流程
  guardTailPhaseTransitionOnHurt(entityHit);
  guardBossDeathSequenceOnHurt(entityHit);

  if (source && entityHit) projectileHit(source, projectile, entityHit);
});

/**
 * 实体死亡事件订阅
 *
 * 处理极端边界：若 Tail/Boss 意外直接死亡，执行兜底恢复逻辑
 */
world.afterEvents.entityDie.subscribe((data) => {
  const deadEntity = data.deadEntity;
  if (deadEntity.typeId === "ptd:wardzilla") {
    clearBossAttackRuntimeState(deadEntity);
  }
  recoverTailUnexpectedDeath(deadEntity);
  recoverBossUnexpectedDeath(deadEntity);
});

/**
 * 物品使用完成事件订阅
 *
 * 处理自定义物品（如 Wardzilla Heart）的使用效果
 */
world.afterEvents.itemCompleteUse.subscribe((data) => {
  const player = data.source;
  const item = data.itemStack;
  onConsume(player, item);
});

/**
 * 数据驱动实体事件触发订阅
 *
 * 监听 Warden 的 spawn_emerging 事件（从地下钻出）
 * 以 25% 概率将 Warden 替换为 Wardzilla Tail（Boss 第一阶段）
 */
world.afterEvents.dataDrivenEntityTrigger.subscribe((data) => {
  const entity = data.entity;
  const eventId = data.eventId;

  if (eventId === "minecraft:spawn_emerging") {
    spawningMechanics(entity);
  }
});

/**
 * 延迟启动 tick 循环
 *
 * 延迟 200 tick（10秒）后启动，避免世界加载时的性能问题
 * 每个游戏 tick 遍历三个维度的所有实体，根据类型分发到对应处理函数
 */
system.runTimeout(() => {
  system.runInterval(() => {
    // 遍历主世界所有实体
    world
      .getDimension("overworld")
      .getEntities()
      .forEach((entity) => {
        entityFeatures(entity, entity.typeId);
      });

    // 遍历下界所有实体
    world
      .getDimension("nether")
      .getEntities()
      .forEach((entity) => {
        entityFeatures(entity, entity.typeId);
      });

    // 遍历末地所有实体
    world
      .getDimension("the_end")
      .getEntities()
      .forEach((entity) => {
        entityFeatures(entity, entity.typeId);
      });
  });
}, 200);

/**
 * 实体特性分发函数
 *
 * 根据实体类型 ID 调用对应的处理函数：
 * - ptd:wardzilla_tail: Boss 第一阶段（尾巴）逻辑
 * - ptd:wardzilla: Boss 第二阶段（本体）逻辑
 * - ptd:soul: 灵魂投射物追踪逻辑
 * - ptd:sonic_boom: 音爆投射物效果
 */
function entityFeatures(entity: Entity, typeId: string): void {
  if (typeId === "ptd:wardzilla_tail") {
    wardzillaTailMechanics(entity);
  }
  if (typeId === "ptd:wardzilla") {
    wardzillaMechanics(entity);
  }
  if (typeId === "ptd:soul") {
    soulTracking(entity);
  }
  if (typeId === "ptd:sonic_boom") {
    sonicBoom(entity);
  }
  return;
}
