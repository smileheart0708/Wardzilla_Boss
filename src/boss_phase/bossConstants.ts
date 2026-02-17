import { GameMode } from "@minecraft/server";

export const PLAYER_EXCLUDE_GAMEMODES: GameMode[] = [
  GameMode.Creative,
  GameMode.Spectator,
];

export const COMMON_EXCLUDE_TYPES: string[] = [
  "minecraft:arrow",
  "minecraft:xp_orb",
  "minecraft:item",
  "minecraft:thrown_trident",
  "minecraft:breeze_wind_charge_projectile",
  "minecraft:splash_potion",
];

export const TARGET_EXCLUDE_TYPES: string[] = [
  "minecraft:player",
  ...COMMON_EXCLUDE_TYPES,
];

export const LARGE_KNOCKBACK_IMMUNE_TYPES: string[] = [
  "minecraft:iron_golem",
  "minecraft:ravager",
  "minecraft:warden",
  "minecraft:ender_dragon",
];

export const BOSS_DEATH_HEALTH_THRESHOLD = 100;

export const MINION_SPAWN_MAX_DISTANCE = 32;
export const MINION_SPAWN_MAX_COUNT = 16;
export const MINION_SPAWN_HEAL_AMOUNT = 10;
