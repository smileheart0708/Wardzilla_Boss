import { Entity, system, world } from "@minecraft/server";
 import {
  spawningMechanics,
  wardzillaTailMechanics,
} from "./tail_phase/tail"; 
import { wardzillaMechanics } from "./boss_phase/boss"; 
import {
  projectileExplosion,
  projectileHit,
  soulsTracking,
  soulTracking,
} from "./projectiles/soulProjectile"; 
import { sonicBoom } from "./projectiles/sonicBoom";
import { onConsume } from "./items/onConsume"; 
world.afterEvents.entitySpawn.subscribe((data) => {
  const entity = data.entity;
   const entityType = entity.typeId; 
  const entityId = entity.id; 
if (entityType === "ptd:soul")
     
    soulsTracking.set(entityId, 10);
});
world.afterEvents.entityLoad.subscribe((data) => {
  
   const entity = data.entity;
  const entityType = entity.typeId; 
  if (entityType === "ptd:wardzilla") {
    entity.setProperty("ptd:attack_timer", 0);
    entity.setProperty("ptd:switch_attack", true); 
     entity.triggerEvent(
      "ptd:remove_invulnerable",
    );
  } 
});
world.afterEvents.explosion.subscribe((data) => {
  
  const source = data.source;
   if (source) projectileExplosion(source);
  
}); 
world.afterEvents.entityHurt.subscribe((data) => {
  const projectile = data.damageSource.damagingProjectile;
  const source =
    data.damageSource.damagingEntity;
   const entityHit = data.hurtEntity;
   if (source && entityHit) projectileHit(
    source,
    projectile,
    entityHit,
  ); 
}); 
world.afterEvents.itemCompleteUse.subscribe((data) => {
  
  const player = data.source;
  const item = data.itemStack;
  onConsume(player, item);
  
});
world.afterEvents.dataDrivenEntityTrigger.subscribe((data) => {
  const entity = data.entity;
   const eventId = data.eventId;
  if (eventId === "minecraft:spawn_emerging") {
     spawningMechanics(
      entity,
    ); 
  }
});
system.runTimeout(() => {
  system.runInterval(() => {
     world
      .getDimension("overworld")
      .getEntities()
      .forEach((entity) => {
        
         entityFeatures(
          entity,
          entity.typeId,
        ); 
        
      }); 
    world
      .getDimension("nether")
      .getEntities()
      .forEach((entity) => {
         entityFeatures(
          entity,
          entity.typeId,
        );
        
      }); 
    world
      .getDimension("the_end")
      .getEntities()
      .forEach((entity) => {
        
         entityFeatures(entity, entity.typeId); 
      });
  });
}, 200);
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
 
