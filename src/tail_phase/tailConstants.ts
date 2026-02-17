import { GameMode } from "@minecraft/server";

export const TAIL_SPAWN_CHANCE_PERCENT = 25;
export const TAIL_DARKNESS_RADIUS = 32;
export const TAIL_DARKNESS_DURATION = 100;
export const TAIL_DARKNESS_AMPLIFIER = 2;
export const TAIL_DESPAWN_DELAY = 1;

export const TAIL_TARGET_MAX_DISTANCE = 12;
export const TAIL_COOLDOWN_MAX = 130;
export const TAIL_WHIP_TIMING_MAX = 24;
export const TAIL_PHASE2_HEALTH_THRESHOLD = 100;
export const TAIL_PHASE2_SUMMON_DELAY = 66;

export const SHOCKWAVE_QUERY_RADIUS = 28;
export const SHOCKWAVE_RADIUS = 16;
export const SHAKE_RADIUS = 28;

export const HORIZONTAL_STRENGTH_MIN = 1;
export const HORIZONTAL_STRENGTH_MAX = 5;
export const VERTICAL_STRENGTH_MIN = 2;
export const VERTICAL_STRENGTH_MAX = 5;

export const RANDOM_OFFSET_MIN = 0.1;
export const RANDOM_OFFSET_MAX = 1;
export const SHAKE_STRENGTH_MIN = 0.05;
export const SHAKE_STRENGTH_MAX = 0.1;
export const HEAVY_ENTITY_SHOCKWAVE_DAMAGE = 40;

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

export const TARGET_OTHER_EXCLUDE_FAMILIES: string[] = [
  "player",
  "monster",
  "wardzilla",
  "inanimate",
  "projectile",
];

export const SHOCKWAVE_EXCLUDE_FAMILIES: string[] = [
  "wardzilla",
  "inanimate",
  "projectile",
];

export const HEAVY_SHOCKWAVE_TARGET_TYPES: string[] = [
  "minecraft:iron_golem",
  "minecraft:ravager",
  "minecraft:warden",
  "minecraft:ender_dragon",
];

