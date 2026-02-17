/**
 * Wardzilla Boss - 第一阶段（尾巴）逻辑
 * 
 * 职责：
 * 1. spawningMechanics: Warden 生成时以 25% 概率替换为 Wardzilla Tail
 * 2. wardzillaTailMechanics: Tail 的攻击逻辑，包括尾鞭冲击波和相位转换
 */

import {
  Entity,
  EntityComponentTypes,
  EntityDamageCause,
  GameMode,
  Player,
  system,
} from "@minecraft/server";

/**
 * Warden 生成替换机制
 * 
 * 当 Warden 从地下钻出时（spawn_emerging 事件），有 25% 概率
 * 将其替换为 Wardzilla Tail（Boss 第一阶段）
 * 
 * @param warden - 触发生成事件的 Warden 实体
 */
export function spawningMechanics(warden: Entity): void {
  const location = warden.location;
  const spawnChance = Math.floor(Math.random() * 100) + 1;

  if (spawnChance <= 25) {
    // 生成 Wardzilla Tail 替代 Warden
    warden.dimension.spawnEntity("ptd:wardzilla_tail", location);

    // 为附近玩家添加黑暗效果（营造氛围）
    const players = warden.dimension.getPlayers({
      location: location,
      maxDistance: 32,
    });
    players.forEach((player: Player) => {
      player.addEffect("darkness", 100, { amplifier: 2, showParticles: false });
    });

    // 延迟 1 tick 后移除原 Warden（确保 Tail 已生成）
    let delayDespawn = system.runTimeout(() => {
      warden.remove();
      system.clearRun(delayDespawn);
    }, 1);
  }
  return;
}

/**
 * Wardzilla Tail 核心攻击逻辑
 * 
 * 目标优先级：玩家 > 敌对生物 > 其他生物
 * 攻击方式：尾鞭冲击波（产生击退效果和范围伤害）
 * 
 * 关键机制：
 * - tail_whip_timing: 尾鞭攻击蓄力时间（24 tick）
 * - cooldown: 攻击冷却时间（130 tick）
 * - 生命值低于 100 时触发第二阶段转换
 * 
 * @param wardzillaTail - Wardzilla Tail 实体
 */
export function wardzillaTailMechanics(wardzillaTail: Entity): void {
  let cooldown = wardzillaTail.getProperty("ptd:cooldown") as number;
  let tail_whip_timing = wardzillaTail.getProperty("ptd:tail_whip_timing") as number;
  const tailLocation = wardzillaTail.location;
  const isSpawning = wardzillaTail.getProperty("ptd:spawning") as boolean;
  const isAttacking = wardzillaTail.getProperty("ptd:attacking") as boolean;
  const isDead = wardzillaTail.getProperty("ptd:dead") as boolean;
  const health = wardzillaTail.getComponent(EntityComponentTypes.Health)?.currentValue ?? 0;

  // 获取最近的非创造/观察模式玩家（优先目标）
  const nearbyPlayer = wardzillaTail.dimension.getPlayers({
    location: tailLocation,
    excludeGameModes: [GameMode.Creative, GameMode.Spectator],
    maxDistance: 12,
    closest: 1,
  })[0];

  // 获取最近的敌对生物（次要目标）
  const targetHostile = wardzillaTail.dimension.getEntities({
    location: tailLocation,
    maxDistance: 12,
    closest: 1,
    families: ["monster"],
    excludeFamilies: ["wardzilla"],
  })[0];

  // 获取其他可攻击目标（第三优先级）
  const targetOther = wardzillaTail.dimension.getEntities({
    location: tailLocation,
    maxDistance: 12,
    closest: 1,
    excludeFamilies: [
      "player",
      "monster",
      "wardzilla",
      "inanimate",
      "projectile",
    ],
    excludeTypes: [
      "minecraft:arrow",
      "minecraft:xp_orb",
      "minecraft:item",
      "minecraft:thrown_trident",
      "minecraft:breeze_wind_charge_projectile",
      "minecraft:splash_potion",
    ],
  })[0];

  // 主逻辑：仅在非生成状态时执行
  if (!isSpawning) {
    // ===== 目标：玩家 =====
    if (nearbyPlayer && health > 100) {
      executeTailWhipAttack(wardzillaTail, nearbyPlayer.location, tailLocation);
      cooldown = handleCooldownAndTiming(wardzillaTail, cooldown, tail_whip_timing, isAttacking, nearbyPlayer.location, tailLocation);
    }
    // ===== 目标：敌对生物 =====
    else if (targetHostile && health > 100) {
      executeTailWhipAttack(wardzillaTail, targetHostile.location, tailLocation);
      cooldown = handleCooldownAndTiming(wardzillaTail, cooldown, tail_whip_timing, isAttacking, targetHostile.location, tailLocation);
    }
    // ===== 目标：其他生物 =====
    else if (targetOther && health > 100) {
      executeTailWhipAttack(wardzillaTail, targetOther.location, tailLocation);
      cooldown = handleCooldownAndTiming(wardzillaTail, cooldown, tail_whip_timing, isAttacking, targetOther.location, tailLocation);
    }
    // ===== 无目标但正在攻击：重置状态 =====
    else if (isAttacking && health > 100) {
      wardzillaTail.setProperty("ptd:attacking", false);
      cooldown = 130;
      wardzillaTail.setProperty("ptd:cooldown", cooldown);
      tail_whip_timing = 0;
      wardzillaTail.setProperty("ptd:tail_whip_timing", tail_whip_timing);
    }
    // ===== 生命值低于阈值：触发第二阶段 =====
    else if (health <= 100) {
      if (!isDead) {
        wardzillaTail.triggerEvent("ptd:phase2");
        // 延迟 66 tick 后生成 Wardzilla 本体并移除 Tail
        let summonWardzilla = system.runTimeout(() => {
          wardzillaTail.dimension.spawnEntity("ptd:wardzilla", tailLocation);
          wardzillaTail.remove();
          system.clearRun(summonWardzilla);
        }, 66);
      }
    }

    // 冷却时间递减
    cooldown = Math.max(cooldown - 1, 0);
    wardzillaTail.setProperty("ptd:cooldown", cooldown);
  }
  return;
}

/**
 * 计算并设置实体朝向目标的旋转角度
 * 
 * Yaw（偏航角）计算公式：
 * yaw = atan2(deltaY, deltaX) * (180 / PI) - 90
 * 
 * 其中 atan2 返回弧度值，乘以 (180/PI) 转换为角度
 * 减去 90 是因为 Minecraft 的坐标系中，0度指向正Z方向
 * 
 * @param entity - 需要旋转的实体
 * @param targetLocation - 目标位置
 * @param entityLocation - 实体当前位置
 */
function executeTailWhipAttack(
  entity: Entity,
  targetLocation: { x: number; y: number; z: number },
  entityLocation: { x: number; y: number; z: number }
): void {
  const deltaX = targetLocation.x - entityLocation.x;
  const deltaY = targetLocation.y - entityLocation.y;
  // Yaw 计算：atan2(y, x) 返回从 x 轴正方向到点 (x, y) 的角度
  const yaw = Math.atan2(deltaY, deltaX) * (180 / Math.PI) - 90;
  const pitch = entity.getRotation().x;
  const newRotation = { x: pitch, y: yaw };
  entity.setRotation(newRotation);
}

/**
 * 处理攻击冷却和尾鞭蓄力时序
 * 
 * 攻击流程：
 * 1. 蓄力阶段（0-23 tick）：设置 attacking 为 true，递增 timing
 * 2. 释放阶段（24 tick）：触发冲击波，重置状态，开始冷却
 * 
 * @returns 更新后的冷却时间
 */
function handleCooldownAndTiming(
  entity: Entity,
  cooldown: number,
  tail_whip_timing: number,
  isAttacking: boolean,
  targetLocation: { x: number; y: number; z: number },
  entityLocation: { x: number; y: number; z: number }
): number {
  if (cooldown === 0) {
    // 蓄力阶段：递增计时器
    if (tail_whip_timing < 24) {
      tail_whip_timing++;
      entity.setProperty("ptd:tail_whip_timing", tail_whip_timing);
    }
    if (!isAttacking) entity.setProperty("ptd:attacking", true);

    // 释放阶段：执行冲击波攻击
    if (tail_whip_timing === 24) {
      if (isAttacking) entity.setProperty("ptd:attacking", false);

      // 计算冲击波生成位置（目标前方偏移）
      const targetDirection = { x: 0, y: 0, z: 0 }; // 简化处理
      const shockwaveLocation = {
        x: targetLocation.x,
        y: targetLocation.y,
        z: targetLocation.z,
      };

      // 生成击退实体和播放音效
      entity.dimension.spawnEntity("ptd:tailwhip_knockback", shockwaveLocation);
      entity.dimension.playSound("mob.wither.break_block", shockwaveLocation);

      // 执行冲击波效果
      executeShockwave(entity, shockwaveLocation);

      // 重置状态
      cooldown = 130;
      entity.setProperty("ptd:cooldown", cooldown);
      tail_whip_timing = 0;
      entity.setProperty("ptd:tail_whip_timing", tail_whip_timing);
    }
  }
  return cooldown;
}

/**
 * 执行冲击波效果
 * 
 * 对范围内实体应用：
 * - 玩家：相机震动效果
 * - 强力生物（铁傀儡、劫掠兽、监守者、末影龙）：击退 + 高额伤害
 * - 其他实体：仅受击退影响
 * 
 * 冲击波强度计算（线性插值）：
 * strength = ((radius - distance) / radius) * (maxStrength - minStrength) + minStrength
 * 距离越近，强度越大
 */
function executeShockwave(
  source: Entity,
  shockwaveLocation: { x: number; y: number; z: number }
): void {
  const shakeRadius = 28;
  const shockwaveRadius = 16;

  source.dimension
    .getEntities({
      location: shockwaveLocation,
      maxDistance: 28,
      excludeFamilies: ["wardzilla", "inanimate", "projectile"],
      excludeTypes: [
        "minecraft:arrow",
        "minecraft:xp_orb",
        "minecraft:item",
        "minecraft:thrown_trident",
        "minecraft:breeze_wind_charge_projectile",
        "minecraft:splash_potion",
      ],
    })
    .forEach((entity: Entity) => {
      const entityType = entity.typeId;
      const entityLocation = entity.location;

      // 计算到冲击波中心的距离向量
      const dx = entityLocation.x - shockwaveLocation.x;
      const dy = entityLocation.y - shockwaveLocation.y;
      const dz = entityLocation.z - shockwaveLocation.z;
      const distance = Math.sqrt(dx * dx + dz * dz);

      // 线性插值计算冲击强度
      // 公式：强度 = (1 - distance/radius) * 强度范围 + 最小强度
      const horizontalStrength =
        ((shockwaveRadius - distance) / shockwaveRadius) * (5 - 1) + 1;
      const verticalStrength =
        ((shockwaveRadius - distance) / shockwaveRadius) * (5 - 2) + 2;

      // 添加随机偏移避免效果过于机械
      const randomOffset = Math.random() * (1 - 0.1) + 0.1;

      // 计算冲量向量（方向 * 强度 + 随机偏移）
      const impulse = {
        x: (dx / distance) * horizontalStrength + randomOffset,
        y: (dy / distance) * verticalStrength + randomOffset,
        z: (dz / distance) * horizontalStrength + randomOffset,
      };

      if (entityType === "minecraft:player") {
        // 玩家：应用相机震动
        const shakeStrength =
          ((shakeRadius - distance) / shakeRadius) * (0.1 - 0.05) + 0.05;
        entity.runCommand(`camerashake add @s ${shakeStrength} 1 rotational`);
      } else if (
        (entityType === "minecraft:iron_golem" ||
          entityType === "minecraft:ravager" ||
          entityType === "minecraft:warden" ||
          entityType === "minecraft:ender_dragon") &&
        distance <= 16
      ) {
        // 强力生物：应用击退和伤害
        entity?.applyImpulse(impulse);
        entity?.applyDamage(40, {
          damagingEntity: source,
          cause: EntityDamageCause.entityAttack,
        });
      }
    });
}
