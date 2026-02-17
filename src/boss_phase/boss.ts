import {
  Entity,
  EntityComponentTypes,
  EntityDamageCause,
  GameMode,
  ItemStack,
  Player,
  system,
} from "@minecraft/server";
import type { Vector3 } from "@minecraft/server";

/**
 * Wardzilla Boss 主逻辑函数
 * 每个游戏tick由外部调用，负责状态检查、目标选择和攻击触发
 * @param wardzilla - Wardzilla实体实例
 */
export function wardzillaMechanics(wardzilla: Entity): void {
  // 从实体属性中读取计时器状态，用于控制攻击动画帧和死亡序列
  let attackTimer = wardzilla.getProperty("ptd:attack_timer") as number;
  let deathTimer = wardzilla.getProperty("ptd:death_timer") as number;
  const health = wardzilla.getComponent(
    EntityComponentTypes.Health,
  )?.currentValue ?? 0;
  const isSpawning = wardzilla.getProperty("ptd:spawning") as boolean;
  const isDead = wardzilla.getProperty("ptd:dead") as boolean;
  const wardzillaLocation = wardzilla.location;

  // 生命值低于100时触发死亡事件（由实体定义文件处理状态转换）
  if (health <= 100) wardzilla.triggerEvent("ptd:dead");
  if (!isDead) {
    // attackTimer === 0 表示当前没有攻击正在进行
    // isSpawning 检查确保生成动画完成后才开始攻击逻辑
    if (attackTimer === 0 && !isSpawning) {
      const attack = wardzilla.getProperty("ptd:attack");
      const attackType = wardzilla.getProperty("ptd:attack_type");
      // switchAttack 为 true 时允许选择新的攻击范围（防止攻击动画中途切换）
      const switchAttack = wardzilla.getProperty("ptd:switch_attack") as boolean;

      // 优先目标：48格内最近的非创造/旁观模式玩家
      const targetPlayer = wardzilla.dimension.getPlayers({
        location: wardzillaLocation,
        maxDistance: 48,
        closest: 1,
        excludeGameModes: [GameMode.Creative, GameMode.Spectator],
      })[0];

      // 次要目标：排除玩家、投掷物、经验球等无关实体
      const targetOther = wardzilla.dimension.getEntities({
        location: wardzillaLocation,
        maxDistance: 48,
        closest: 1,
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
      const otherType = targetOther?.typeId;
      if (targetPlayer) {
        const targetLocation = targetPlayer.location;
        const distance = calculateDistance(wardzillaLocation, targetLocation);

        // 根据目标距离触发不同的攻击范围事件，由实体定义文件决定具体攻击类型
        // 这种设计允许实体定义文件(如动画控制器)根据范围选择合适的攻击动画
        if (distance <= 4 && switchAttack === true) {
          wardzilla.triggerEvent("ptd:melee_range");
          wardzilla.setProperty("ptd:switch_attack", false);
        }
        if (distance >= 4 && distance <= 12 && switchAttack === true) {
          wardzilla.triggerEvent("ptd:medium_range");
          wardzilla.setProperty("ptd:switch_attack", false);
        }
        if (distance >= 12 && switchAttack === true) {
          wardzilla.triggerEvent("ptd:long_range");
          wardzilla.setProperty("ptd:switch_attack", false);
        }
        attackTypeHandler(wardzilla, targetPlayer, attack);
      } else if (
        targetOther &&
        (otherType === "minecraft:iron_golem" ||
          otherType === "minecraft:snow_golem")
      ) {
        const targetLocation = targetOther.location;
        const distance = calculateDistance(wardzillaLocation, targetLocation);
        if (distance <= 4 && switchAttack === true) {
          wardzilla.triggerEvent("ptd:melee_range");
          wardzilla.setProperty("ptd:switch_attack", false);
        }
        if (distance >= 4 && distance <= 12 && switchAttack === true) {
          wardzilla.triggerEvent("ptd:medium_range");
          wardzilla.setProperty("ptd:switch_attack", false);
        }
        if (distance >= 12 && switchAttack === true) {
          wardzilla.triggerEvent("ptd:long_range");
          wardzilla.setProperty("ptd:switch_attack", false);
        }
        attackTypeHandler(wardzilla, targetOther, attack);
      } else if (
        targetOther &&
        otherType !== "minecraft:iron_golem" &&
        otherType !== "minecraft:snow_golem"
      ) {
        const targetLocation = targetOther.location;
        const distance = calculateDistance(wardzillaLocation, targetLocation);
        if (distance <= 4 && switchAttack === true) {
          wardzilla.triggerEvent("ptd:melee_range");
          wardzilla.setProperty("ptd:switch_attack", false);
        }
        if (distance >= 4 && distance <= 12 && switchAttack === true) {
          wardzilla.triggerEvent("ptd:medium_range");
          wardzilla.setProperty("ptd:switch_attack", false);
        }
        if (distance >= 12 && switchAttack === true) {
          wardzilla.triggerEvent("ptd:long_range");
          wardzilla.setProperty("ptd:switch_attack", false);
        }
        attackTypeHandler(wardzilla, targetOther, attack);
      } else {
        if (attackTimer != 0) wardzilla.setProperty("ptd:attack_timer", 0);
        if (!switchAttack) wardzilla.setProperty("ptd:switch_attack", true);
        if (attackType === "ranged") wardzilla.triggerEvent("ptd:melee");
      }
    }
  } else {
    // === 死亡序列处理 ===
    // deathTimer 递增到最大值380后Boss被移除
    deathTimer = Math.min(deathTimer + 1, 380);
    wardzilla.setProperty("ptd:death_timer", deathTimer);
    const player = wardzilla.dimension.getPlayers({
      location: wardzillaLocation,
      maxDistance: 128,
      closest: 1,
    })[0];

    // deathTimer < 295 期间持续生成经验球和稀有物品
    if (deathTimer < 295) {
      wardzilla.dimension.spawnEntity("minecraft:xp_orb", {
        x: wardzillaLocation.x,
        y: wardzillaLocation.y + 4.25,
        z: wardzillaLocation.z,
      });
      wardzilla.dimension.spawnEntity("minecraft:xp_orb", {
        x: wardzillaLocation.x,
        y: wardzillaLocation.y + 4.25,
        z: wardzillaLocation.z,
      });
      wardzilla.dimension.spawnEntity("minecraft:xp_orb", {
        x: wardzillaLocation.x,
        y: wardzillaLocation.y + 4.25,
        z: wardzillaLocation.z,
      });
      wardzilla.dimension.spawnEntity("minecraft:xp_orb", {
        x: wardzillaLocation.x,
        y: wardzillaLocation.y + 4.25,
        z: wardzillaLocation.z,
      });
      wardzilla.dimension.spawnItem(
        new ItemStack("minecraft:netherite_scrap", 1),
        {
          x: wardzillaLocation.x,
          y: wardzillaLocation.y + 4.25,
          z: wardzillaLocation.z,
        },
      );
      wardzilla.dimension.spawnItem(new ItemStack("minecraft:echo_shard", 1), {
        x: wardzillaLocation.x,
        y: wardzillaLocation.y + 4.25,
        z: wardzillaLocation.z,
      });
    }
    switch (deathTimer) {
      case 30:
        // 死亡30tick后清除所有召唤的小兵
        wardzilla.dimension
          .getEntities({
            location: wardzillaLocation,
            maxDistance: 128,
            families: ["wardzilla_minion"],
          })
          .forEach((entity: Entity) => {
            entity?.applyDamage(9999, {
              damagingEntity: player,
              cause: EntityDamageCause.entityAttack,
            });
          });
        break;
      case 360:
        // 死亡360tick后掉落主要战利品
        wardzilla.dimension.spawnItem(
          new ItemStack("minecraft:sculk_catalyst", 8),
          wardzillaLocation,
        );
        wardzilla.dimension.spawnItem(
          new ItemStack("ptd:wardzilla_heart", 1),
          wardzillaLocation,
        );
        break;
      case 380:
        // 完全移除实体
        wardzilla.remove();
        break;
    }
  }
  return;
}
function attackTypeHandler(wardzilla: Entity, target: Entity, attack: string | number | boolean | undefined): void {
  let attackTimer = wardzilla.getProperty("ptd:attack_timer") as number;
  if (
    wardzilla?.isValid &&
    target != undefined
  ) {
    // === 近战挥击攻击 ===
    // swiperight/swipeleft 是单手挥击，持续22tick
    // 使用 system.runInterval 创建每tick执行的回调来精确控制攻击动画帧
    if (attack === "swiperight" || attack === "swipeleft") {
      let swipe = system.runInterval(() => {
        // 计时器递增但不超过最大值，确保动画有明确终点
        attackTimer = Math.min(attackTimer + 1, 22);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);

        // 攻击完成：重置状态并清理定时器
        if (attackTimer === 22) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system.clearRun(swipe); // 清理定时器防止内存泄漏
        }
        if (
          wardzilla?.isValid &&
          target != undefined
        ) {
          const wardzillaLocation = wardzilla.location;
          const targetLocation = target.location;
          const distance = calculateDistance(wardzillaLocation, targetLocation);
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:melee");
              wardzilla.setProperty("ptd:attack", "none");
              break;
            case 9:
              // 攻击判定帧：只有距离<=4时才造成伤害
              // 这是典型的动作游戏设计——攻击有判定帧窗口
              if (distance <= 4) {
                target.applyDamage(16, {
                  damagingEntity: wardzilla,
                  cause: EntityDamageCause.entityAttack,
                });
                wardzilla.triggerEvent("ptd:melee");
                wardzilla.setProperty("ptd:attack", "none");
                target.dimension.spawnParticle("ptd:slash", {
                  x: targetLocation.x + 1,
                  y: targetLocation.y + 0.5,
                  z: targetLocation.z,
                });
                target.dimension.playSound(
                  "mob.wardzilla.slash",
                  targetLocation,
                );
                // AOE溅射伤害：对周围1-5格内的其他实体造成6点伤害
                target.dimension
                  .getEntities({
                    location: wardzillaLocation,
                    minDistance: 1,
                    maxDistance: 5,
                    excludeFamilies: ["wardzilla", "inanimate"],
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
                     entity.applyDamage(6, {
                      damagingEntity: wardzilla,
                      cause: EntityDamageCause.entityAttack,
                    });
                  });
              }
              break;
          }
        }
      });
    } else if (attack === "swipeboth") {
      let swipe = system.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 30);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 30) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system.clearRun(swipe);
        }
        if (
          wardzilla?.isValid &&
          target != undefined
        ) {
          const wardzillaLocation = wardzilla.location;
          const targetLocation = target.location;
          const distance = calculateDistance(wardzillaLocation, targetLocation);
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:melee");
              wardzilla.setProperty("ptd:attack", "none");
              break;
            case 14:
              if (distance <= 4) {
                target.applyDamage(20, {
                  damagingEntity: wardzilla,
                  cause: EntityDamageCause.entityAttack,
                });
                wardzilla.triggerEvent("ptd:melee");
                wardzilla.setProperty("ptd:attack", "none");
                target.dimension.spawnParticle("ptd:slash", {
                  x: targetLocation.x + 1,
                  y: targetLocation.y + 0.5,
                  z: targetLocation.z,
                });
                target.dimension.playSound(
                  "mob.wardzilla.slash",
                  targetLocation,
                );
                target.dimension
                  .getEntities({
                    location: wardzillaLocation,
                    minDistance: 1,
                    maxDistance: 5,
                    excludeFamilies: ["wardzilla", "inanimate"],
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
                     entity.applyDamage(6, {
                      damagingEntity: wardzilla,
                      cause: EntityDamageCause.entityAttack,
                    });
                  });
              }
              break;
          }
        }
      });
    } else if (attack === "tailwhipslam") {
      // === 尾巴猛击攻击 ===
      // 持续105tick，在31tick时产生冲击波
      let tailWhipSlam = system.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 105);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 105) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system.clearRun(tailWhipSlam);
        }
        if (
          wardzilla?.isValid &&
          target != undefined
        ) {
          const wardzillaLocation = wardzilla.location;

          // 计算冲击波生成位置：沿Boss视线方向偏移9格
          const direction = wardzilla.getViewDirection();
          const offset = 9;
          const offsetX = direction.x * offset;
          const offsetY = direction.y * offset;
          const offsetZ = direction.z * offset;
          const shockwaveLocation = {
            x: wardzillaLocation.x + offsetX,
            y: wardzillaLocation.y + offsetY,
            z: wardzillaLocation.z + offsetZ,
          };
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:ranged");
              wardzilla.setProperty("ptd:attack", "none");
              break;
            case 31:
              // 生成击退区域实体
              wardzilla.dimension.spawnEntity(
                "ptd:tailwhip_knockback",
                shockwaveLocation,
              );
              const shakeRadius = 28;
              const shockwaveRadius = 16;
              wardzilla.dimension
                .getEntities({
                  location: wardzillaLocation,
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

                   // 计算从Boss到实体的向量分量
                   const dx = entityLocation.x - wardzillaLocation.x;
                  const dy = entityLocation.y - wardzillaLocation.y;
                  const dz = entityLocation.z - wardzillaLocation.z;

                  // 只计算水平距离用于冲击波（忽略Y轴差异）
                  const distance = Math.sqrt(dx * dx + dz * dz);

                  // === 冲击波力度衰减公式 ===
                  // 力度随距离线性衰减：距离越近力度越大
                  // 公式: strength = ((radius - distance) / radius) * (max - min) + min
                  // 这确保在冲击波边缘力度为最小值，中心为最大值
                  const horizontalStrength =
                    ((shockwaveRadius - distance) / shockwaveRadius) * (5 - 1) +
                    1;
                  const verticalStrength =
                    ((shockwaveRadius - distance) / shockwaveRadius) * (5 - 2) +
                    2;

                  // 添加随机偏移使击退效果更自然
                  const randomOffset = Math.random() * (1 - 0.1) + 0.1;

                  // 构建击退冲量向量：(方向向量 / 距离) * 力度 + 随机偏移
                  const impulse = {
                    x: (dx / distance) * horizontalStrength + randomOffset,
                    y: (dy / distance) * verticalStrength + randomOffset,
                    z: (dz / distance) * horizontalStrength + randomOffset,
                  };
                  if (entityType === "minecraft:player") {
                    // 玩家特殊处理：触发相机震动效果
                    // 震动强度同样随距离衰减
                    const shakeStrength =
                      ((shakeRadius - distance) / shakeRadius) * (0.1 - 0.05) +
                      0.05;
                    entity.runCommand(
                      `camerashake add @s ${shakeStrength} 1 rotational`,
                    );
                  } else if (
                    // 大型生物（铁傀儡、劫掠兽、监守者、末影龙）需要特殊处理
                    // 这些生物对普通击退免疫，使用applyImpulse替代applyKnockback
                    (entityType === "minecraft:iron_golem" ||
                      entityType === "minecraft:ravager" ||
                      entityType === "minecraft:warden" ||
                      entityType === "minecraft:ender_dragon") &&
                    distance <= 16
                  ) {
                    entity?.applyImpulse(impulse);
                    entity?.applyDamage(40, {
                      damagingEntity: wardzilla,
                      cause: EntityDamageCause.entityAttack,
                    });
                  }
                });
              break;
          }
        }
      });
    } else if (attack === "atomicbreath") {
      // === 原子吐息攻击 ===
      // 持续100tick，54-85tick期间持续造成火焰伤害
      let atomicBreath = system.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 100);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 100) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system.clearRun(atomicBreath);
        }
        if (
          wardzilla?.isValid &&
          target != undefined
        ) {
          const wardzillaLocation = wardzilla.location;
          const targetLocation = target.location;
          const distance = calculateDistance(wardzillaLocation, targetLocation);

          // 吐息持续伤害阶段：每tick对12格内实体造成18点伤害+点燃
          if (attackTimer >= 54 && attackTimer <= 85) {
            wardzilla.dimension
              .getEntities({
                location: wardzillaLocation,
                minDistance: 1,
                maxDistance: 12,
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
              })
              .forEach((entity) => {
                entity?.setOnFire(12, true);
                entity?.applyDamage(18, {
                  damagingEntity: wardzilla,
                  cause: EntityDamageCause.entityAttack,
                });
              });
            wardzilla.dimension
              .getPlayers({
                location: wardzillaLocation,
                maxDistance: 12,
                excludeGameModes: [GameMode.Creative, GameMode.Spectator],
              })
              .forEach((player: Player) => {
                player?.setOnFire(12, true);
                player?.applyDamage(18, {
                  damagingEntity: wardzilla,
                  cause: EntityDamageCause.entityAttack,
                });
              });
          }
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:ranged");
              wardzilla.setProperty("ptd:attack", "none");
              break;
            case 53:
              if (distance <= 12) {
                const shockwaveRadius = 12;
                wardzilla.dimension
                  .getEntities({
                    location: wardzillaLocation,
                    maxDistance: 12,
                    excludeFamilies: ["wardzilla", "inanimate"],
                    excludeTypes: [
                      "minecraft:player",
                      "minecraft:arrow",
                      "minecraft:xp_orb",
                      "minecraft:item",
                      "minecraft:thrown_trident",
                      "minecraft:breeze_wind_charge_projectile",
                      "minecraft:splash_potion",
                    ],
                  })
                  .forEach((entity) => {
                    const entityType = entity.typeId;
                    const entityLocation = entity.location;
                    const dx = entityLocation.x - wardzillaLocation.x;
                    const dy = entityLocation.y - wardzillaLocation.y;
                    const dz = entityLocation.z - wardzillaLocation.z;
                    const distance = Math.sqrt(dx * dx + dz * dz);
                    const impulseHorizontalStrength =
                      ((shockwaveRadius - distance) / shockwaveRadius) *
                        (5 - 1) +
                      1;
                    const impulseVerticalStrength =
                      ((shockwaveRadius - distance) / shockwaveRadius) *
                        (5 - 2) +
                      2;
                    const randomOffset = Math.random() * (1 - 0.1) + 0.1;
                    const impulse = {
                      x:
                        (dx / distance) * impulseVerticalStrength +
                        randomOffset,
                      y:
                        (dy / distance) * impulseHorizontalStrength +
                        randomOffset,
                      z:
                        (dz / distance) * impulseHorizontalStrength +
                        randomOffset,
                    };
                    const nx = dx / distance;
                    const nz = dz / distance;
                    const knockbackhorizontalStrength =
                      ((shockwaveRadius - distance) / shockwaveRadius) *
                        (12 - 4) +
                      4;
                    const knockbackVerticalStrength =
                      ((shockwaveRadius - distance) / shockwaveRadius) *
                        (2 - 1) +
                      1;
                    if (
                      (entityType === "minecraft:iron_golem" ||
                        entityType === "minecraft:ravager" ||
                        entityType === "minecraft:warden" ||
                        entityType === "minecraft:ender_dragon") &&
                      distance <= 16
                    ) {
                      entity.applyImpulse(impulse);
                      if (entityType === "minecraft:warden")
                        entity?.applyDamage(150, {
                          damagingEntity: wardzilla,
                          cause: EntityDamageCause.entityAttack,
                        });
                      else
                        entity?.applyDamage(40, {
                          damagingEntity: wardzilla,
                          cause: EntityDamageCause.entityAttack,
                        });
                    } else {
                      entity.applyKnockback(
                        { x: nx, z: nz },
                        knockbackhorizontalStrength,
                      );
                      entity.setOnFire(5, true);
                    }
                  });
                wardzilla.dimension
                  .getPlayers({
                    location: wardzillaLocation,
                    maxDistance: 12,
                    excludeGameModes: [GameMode.Creative, GameMode.Spectator],
                  })
                  .forEach((player) => {
                    const playerLocation = player.location;
                    const dx = playerLocation.x - wardzillaLocation.x;
                    const dz = playerLocation.z - wardzillaLocation.z;
                    const distance = Math.sqrt(dx * dx + dz * dz);
                    const nx = dx / distance;
                    const nz = dz / distance;
                    const horizontalStrength =
                      ((shockwaveRadius - distance) / shockwaveRadius) *
                        (12 - 4) +
                      4;
                    const verticalStrength =
                      ((shockwaveRadius - distance) / shockwaveRadius) *
                        (2 - 1) +
                      1;
                    player.applyKnockback(
                      { x: nx, z: nz },
                      horizontalStrength,
                    );
                    player.setOnFire(5, true);
                  });
              }
              break;
          }
        }
      });
    } else if (attack === "chargeshot") {
      // === 蓄力射击攻击 ===
      // 持续50tick，33tick时生成投射物，34tick时发射
      let chargeShot = system.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 50);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 50) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system.clearRun(chargeShot);
        }
        if (
          wardzilla?.isValid &&
          target != undefined
        ) {
          const wardzillaLocation = wardzilla.location;
          const targetLocation = target.location;
          const distance = calculateDistance(wardzillaLocation, targetLocation);

          // 查找刚生成的charged shot投射物实体
          const chargedShot = wardzilla.dimension.getEntities({
            type: "ptd:chargeshot",
            location: wardzillaLocation,
            closest: 1,
          })[0];
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:ranged");
              wardzilla.setProperty("ptd:attack", "none");
              break;
            case 33:
              // 触发生成投射物的实体事件
              if (distance <= 48) {
                wardzilla.triggerEvent("ptd:shoot_chargeshot");
              }
              break;
            case 34:
              if (chargedShot) {
                const projectile = chargedShot?.getComponent(
                  EntityComponentTypes.Projectile,
                );
                const projectileLocation = chargedShot.location;
                const speed = 1.3;

                // === 投射物弹道计算 ===
                // 计算从投射物到目标的方向向量
                const direction = {
                  x: targetLocation.x - projectileLocation.x,
                  y: targetLocation.y + 0.5 - projectileLocation.y, // 瞄准玩家腰部高度
                  z: targetLocation.z - projectileLocation.z,
                };

                // 归一化：将方向向量转换为单位向量（长度为1）
                const magnitude = calculateDistance(
                  projectileLocation,
                  targetLocation,
                );
                const unitVector = {
                  x: direction.x / magnitude,
                  y: direction.y / magnitude,
                  z: direction.z / magnitude,
                };

                // 速度 = 单位向量 * 速度标量
                const velocity = {
                  x: unitVector.x * speed,
                  y: unitVector.y * speed,
                  z: unitVector.z * speed,
                };
                projectile?.shoot(velocity);

                // === 投射物朝向计算 ===
                // 需要计算yaw和pitch让投射物模型朝向正确
                const playerLocation = target.location;
                const deltaX = playerLocation.x - projectileLocation.x;
                const deltaY = playerLocation.y - projectileLocation.y;
                const deltaZ = playerLocation.z - projectileLocation.z;
                const horizontalDistance = Math.sqrt(
                  deltaX * deltaX + deltaZ * deltaZ,
                );

                // yaw: 水平旋转角度（使用atan2计算反正切）
                // -90度偏移是因为Minecraft的坐标系差异
                const yaw = Math.atan2(deltaZ, deltaX) * (180 / Math.PI) - 90;

                // pitch: 垂直旋转角度（负值因为Minecraft坐标系Y轴向上为正）
                const pitch =
                  Math.atan2(deltaY, horizontalDistance) * (-180 / Math.PI);
                const newRotation = { x: pitch, y: yaw };

                // 通过实体属性同步旋转给客户端
                chargedShot?.setProperty("ptd:rotation_x", pitch);
                chargedShot?.setProperty("ptd:rotation_y", yaw);

                // 延迟1tick设置旋转，确保实体状态同步
                const setRot = system.runTimeout(() => {
                  chargedShot.setRotation(newRotation);
                  system.clearRun(setRot);
                }, 1);
              }
              break;
          }
        }
      });
    } else if (attack === "soulsrelease") {
      let soulsRelease = system.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 170);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 170) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system.clearRun(soulsRelease);
        }
        if (
          wardzilla?.isValid &&
          target != undefined
        ) {
          if (
            attackTimer === 50 ||
            attackTimer === 73 ||
            attackTimer === 95 ||
            attackTimer === 118 ||
            attackTimer === 140
          ) {
            wardzilla.triggerEvent("ptd:shoot_soul");
          }
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:ranged");
              wardzilla.setProperty("ptd:attack", "none");
              break;
          }
        }
      });
    } else if (attack === "warcry") {
      let warcry = system.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 80);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 80) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system.clearRun(warcry);
        }
        if (
          wardzilla?.isValid &&
          target != undefined
        ) {
          const wardzillaLocation = wardzilla.location;
          const nearbyEntities = wardzilla.dimension.getEntities({
            location: wardzillaLocation,
            minDistance: 1,
            maxDistance: 28,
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
          });
          const nearbyPlayers = wardzilla.dimension.getPlayers({
            location: wardzillaLocation,
            minDistance: 1,
            maxDistance: 28,
            excludeGameModes: [GameMode.Creative, GameMode.Spectator],
          });
          if (nearbyPlayers.length > 0) {
            for (const player of nearbyPlayers) {
              if (player?.isValid) {
                const targetLocation = player?.location;
                const speed = 1.4;
                if (attackTimer >= 30 && attackTimer <= 70) {
                  const direction = {
                    x: targetLocation.x - wardzillaLocation.x,
                    y: targetLocation.y + 0.5 - wardzillaLocation.y,
                    z: targetLocation.z - wardzillaLocation.z,
                  };
                  const magnitude = calculateDistance(
                    wardzillaLocation,
                    targetLocation,
                  );
                  const unitVector = {
                    x: direction.x / magnitude,
                    y: direction.y / magnitude,
                    z: direction.z / magnitude,
                  };
                  const velocity = {
                    x: unitVector.x * speed,
                    y: unitVector.y * speed,
                    z: unitVector.z * speed,
                  };
                  player?.applyKnockback({ x: -velocity.x, z: -velocity.z }, 0.7);
                  player?.applyDamage(3, {
                    damagingEntity: wardzilla,
                    cause: EntityDamageCause.entityAttack,
                  });
                  player?.addEffect("darkness", 60, {
                    amplifier: 0,
                    showParticles: true,
                  });
                }
              } else continue;
            }
            if (nearbyEntities.length > 0) {
              for (const entity of nearbyEntities) {
                if (entity?.isValid) {
                  const targetLocation = entity.location;
                  const speed = 1.4;
                  if (attackTimer >= 30 && attackTimer <= 70) {
                    const direction = {
                      x: targetLocation.x - wardzillaLocation.x,
                      y: targetLocation.y + 0.5 - wardzillaLocation.y,
                      z: targetLocation.z - wardzillaLocation.z,
                    };
                    const magnitude = calculateDistance(
                      wardzillaLocation,
                      targetLocation,
                    );
                    const unitVector = {
                      x: direction.x / magnitude,
                      y: direction.y / magnitude,
                      z: direction.z / magnitude,
                    };
                    const velocity = {
                      x: unitVector.x * speed,
                      y: unitVector.y * speed,
                      z: unitVector.z * speed,
                    };
                    entity?.applyKnockback({ x: -velocity.x, z: -velocity.z }, 0.7);
                    entity?.applyDamage(3, {
                      damagingEntity: wardzilla,
                      cause: EntityDamageCause.entityAttack,
                    });
                    entity?.addEffect("darkness", 60, {
                      amplifier: 0,
                      showParticles: true,
                    });
                  }
                } else continue;
              }
            }
          } else if (nearbyEntities.length > 0) {
            for (const entity of nearbyEntities) {
              if (entity?.isValid) {
                const entityType = entity.typeId;
                const targetLocation = entity.location;
                const knockbackSpeed = 1.4;
                const impulseSpeed = 0.1;
                if (attackTimer >= 30 && attackTimer <= 70) {
                  const direction = {
                    x: targetLocation.x - wardzillaLocation.x,
                    y: targetLocation.y + 0.5 - wardzillaLocation.y,
                    z: targetLocation.z - wardzillaLocation.z,
                  };
                  const magnitude = calculateDistance(
                    wardzillaLocation,
                    targetLocation,
                  );
                  const unitVector = {
                    x: direction.x / magnitude,
                    y: direction.y / magnitude,
                    z: direction.z / magnitude,
                  };
                  const velocity = {
                    x: unitVector.x * knockbackSpeed,
                    y: unitVector.y * knockbackSpeed,
                    z: unitVector.z * knockbackSpeed,
                  };
                  const impulse = {
                    x: -unitVector.x * impulseSpeed,
                    y: -unitVector.y * impulseSpeed,
                    z: -unitVector.z * impulseSpeed,
                  };
                  if (
                    entityType === "minecraft:iron_golem" ||
                    entityType === "minecraft:ravager" ||
                    entityType === "minecraft:warden" ||
                    entityType === "minecraft:ender_dragon"
                  )
                    entity?.applyImpulse(impulse);
                  else
                    entity?.applyKnockback({ x: -velocity.x, z: -velocity.z }, 0.7);
                  entity?.applyDamage(3, {
                    damagingEntity: wardzilla,
                    cause: EntityDamageCause.entityAttack,
                  });
                  entity?.addEffect("darkness", 60, {
                    amplifier: 0,
                    showParticles: true,
                  });
                }
              } else continue;
            }
          }
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:ranged");
              wardzilla.setProperty("ptd:attack", "none");
              break;
          }
        }
      });
    } else if (attack === "sonicboom") {
      let sonicAttack = system.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 60);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 60) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system.clearRun(sonicAttack);
        }
        if (
          wardzilla?.isValid &&
          target != undefined
        ) {
          const wardzillaLocation = wardzilla.location;
          const targetLocation = target.location;
          const distance = calculateDistance(wardzillaLocation, targetLocation);
          const sonicBoom = wardzilla.dimension.getEntities({
            type: "ptd:sonic_boom",
            location: wardzillaLocation,
            closest: 1,
          })[0];
          switch (attackTimer) {
            case 1:
              wardzilla.triggerEvent("ptd:ranged");
              wardzilla.setProperty("ptd:attack", "none");
              break;
            case 34:
              if (distance <= 48) {
                wardzilla.triggerEvent("ptd:sonic_boom");
              }
              break;
            case 35:
              if (sonicBoom) {
                const projectile = sonicBoom?.getComponent(
                  EntityComponentTypes.Projectile,
                );
                const projectileLocation = sonicBoom.location;
                const speed = 2;
                const direction = {
                  x: targetLocation.x - projectileLocation.x,
                  y: targetLocation.y + 0.5 - projectileLocation.y,
                  z: targetLocation.z - projectileLocation.z,
                };
                const distance = calculateDistance(
                  projectileLocation,
                  targetLocation,
                );
                const unitVector = {
                  x: direction.x / distance,
                  y: direction.y / distance,
                  z: direction.z / distance,
                };
                const velocity = {
                  x: unitVector.x * speed,
                  y: unitVector.y * speed,
                  z: unitVector.z * speed,
                };
                projectile?.shoot(velocity);
              }
              break;
          }
        }
      });
    } else if (attack === "invulnerable") {
      // === 无敌召唤攻击 ===
      // 持续90tick，期间Boss进入无敌状态并召唤小兵回血
      let invulnerable = system.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 90);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 90) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system.clearRun(invulnerable);
        }
        if (
          wardzilla?.isValid &&
          target != undefined
        ) {
          const wardzillaLocation = wardzilla.location;
          const wardzillaHealth = wardzilla.getComponent(
            EntityComponentTypes.Health,
          )?.currentValue ?? 0;
          switch (attackTimer) {
            case 1:
              // 同时触发远程动画和无敌状态
              wardzilla.triggerEvent("ptd:ranged");
              wardzilla.triggerEvent("ptd:invulnerable");
              wardzilla.setProperty("ptd:attack", "none");
              break;
            case 20:
            case 25:
            case 30:
            case 35:
            case 40:
            case 45:
            case 50:
            case 55:
            case 60:
              // 每隔5tick召唤一个小兵并恢复15点生命值
              summonMinion(wardzilla, wardzillaLocation);
              wardzilla
                .getComponent(EntityComponentTypes.Health)
                ?.setCurrentValue(wardzillaHealth + 15);
              break;
            case 65:
              // 移除无敌状态
              wardzilla.triggerEvent("ptd:remove_invulnerable");
              break;
          }
        }
      });

      /**
       * 召唤小兵函数
       * 在Boss周围随机生成一个可用位置召唤wardzilla_minion实体
       * @param wardzilla - Boss实体
       * @param wardzillaLocation - Boss位置
       */
      function summonMinion(wardzilla: Entity, wardzillaLocation: Vector3): void {
        // 生成随机XZ偏移：3-7格范围内，随机正负方向
        const randomXZOffset = () => {
          const baseOffset = 3;
          const additionalOffset = Math.random() * 4;
          return Math.random() < 0.5
            ? -(baseOffset + additionalOffset)
            : baseOffset + additionalOffset;
        };
        const randomYOffset = () => Math.random() * 2;
        const generateRandomLocation = () => ({
          x: wardzillaLocation.x + randomXZOffset(),
          y: wardzillaLocation.y + randomYOffset(),
          z: wardzillaLocation.z + randomXZOffset(),
        });

        // 检查位置是否为空气方块（可生成）
        const isAirBlock = (location: Vector3): boolean => {
          const block = wardzilla.dimension.getBlock(location);
          return block?.permutation.type.id === "minecraft:air";
        };

        // 最多尝试20次寻找有效生成位置
        let randomLocation = generateRandomLocation();
        let attempts = 0;
        while (!isAirBlock(randomLocation) && attempts < 20) {
          randomLocation = generateRandomLocation();
          attempts++;
        }
        if (attempts < 20) {
          wardzilla.dimension.spawnEntity(
            "ptd:wardzilla_minion",
            randomLocation,
          );
          wardzilla.dimension.spawnParticle(
            "minecraft:death_explosion_emitter",
            randomLocation,
          );
          wardzilla.dimension.spawnParticle(
            "ptd:soul_explosion",
            randomLocation,
          );
          wardzilla.dimension.playSound(
            "mob.wardzilla.summon_minion",
            randomLocation,
          );
        }
      }
    } else if (attack === "idle") {
      let idle = system.runInterval(() => {
        attackTimer = Math.min(attackTimer + 1, 20);
        wardzilla.setProperty("ptd:attack_timer", attackTimer);
        if (attackTimer === 20) {
          wardzilla.setProperty("ptd:attack_timer", 0);
          wardzilla.setProperty("ptd:switch_attack", true);
          wardzilla.triggerEvent("ptd:melee");
          attackTimer = 0;
          system.clearRun(idle);
        }
        if (
          wardzilla?.isValid &&
          target != undefined
        ) {
          switch (attackTimer) {
            case 1:
              wardzilla.setProperty("ptd:switch_attack", true);
              wardzilla.triggerEvent("ptd:melee");
              wardzilla.setProperty("ptd:attack", "none");
              break;
          }
        }
      });
    } else {
      if (attackTimer != 0) wardzilla.setProperty("ptd:attack_timer", 0);
      wardzilla.setProperty("ptd:switch_attack", true);
      wardzilla.triggerEvent("ptd:melee");
    }
  } else {
    if (attackTimer != 0) wardzilla.setProperty("ptd:attack_timer", 0);
    wardzilla.setProperty("ptd:switch_attack", true);
    wardzilla.triggerEvent("ptd:melee");
  }
  return;
}
/**
 * 计算3D空间中两点之间的欧几里得距离
 * @param wardzillaLocation - 起点坐标
 * @param targetLocation - 终点坐标
 * @returns 两点之间的直线距离
 */
export function calculateDistance(wardzillaLocation: Vector3, targetLocation: Vector3): number {
  const deltaX = wardzillaLocation.x - targetLocation.x;
  const deltaY = wardzillaLocation.y - targetLocation.y;
  const deltaZ = wardzillaLocation.z - targetLocation.z;
  const distance = Math.sqrt(deltaX ** 2 + deltaY ** 2 + deltaZ ** 2);
  return distance;
}
