import {
  Entity,
  EntityDamageCause,
  system,
} from "@minecraft/server";
import { COMMON_EXCLUDE_TYPES } from "../bossConstants";
import { calculateDistance } from "../bossUtils";
import type { BossAttackProperty } from "./bossAttackTypes";

export function handleMeleeAttackCategory(
  wardzilla: Entity,
  target: Entity,
  attack: BossAttackProperty,
): boolean {
  let attackTimer = wardzilla.getProperty("ptd:attack_timer") as number;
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
                    excludeTypes: COMMON_EXCLUDE_TYPES,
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
                    excludeTypes: COMMON_EXCLUDE_TYPES,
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
    } else {
      return false;
    }
  return true;
}
