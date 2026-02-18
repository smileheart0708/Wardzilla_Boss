import { Entity } from "@minecraft/server";
import type { SelectableBossAttack } from "./attacks/bossAttackTypes";
import {
  MINION_SPAWN_MAX_COUNT,
  MINION_SPAWN_MAX_DISTANCE,
} from "./bossConstants";
import { isBossAttackOnCooldown } from "./bossAttackCooldown";

type BossRangeCategory = "melee" | "medium" | "long";
type BossHealthCategory = "high" | "low";

interface WeightedAttackEntry {
  attack: SelectableBossAttack;
  weight: number;
}

const MELEE_RANGE_MAX_DISTANCE_SQUARED = 16;
const MEDIUM_RANGE_MAX_DISTANCE_SQUARED = 144;
const LONG_RANGE_WARCRY_MAX_DISTANCE_SQUARED = 784;
const LOW_HEALTH_THRESHOLD = 1000;

const ATTACK_POOL: Record<
  BossRangeCategory,
  Record<BossHealthCategory, WeightedAttackEntry[]>
> = {
  melee: {
    high: [
      { attack: "swiperight", weight: 100 },
      { attack: "swipeleft", weight: 100 },
      { attack: "swipeboth", weight: 100 },
      { attack: "tailwhipslam", weight: 85 },
      { attack: "atomicbreath", weight: 70 },
      { attack: "invulnerable", weight: 15 },
    ],
    low: [
      { attack: "swiperight", weight: 100 },
      { attack: "swipeleft", weight: 100 },
      { attack: "swipeboth", weight: 100 },
      { attack: "atomicbreath", weight: 85 },
      { attack: "tailwhipslam", weight: 80 },
      { attack: "invulnerable", weight: 30 },
    ],
  },
  medium: {
    high: [
      { attack: "idle", weight: 300 },
      { attack: "tailwhipslam", weight: 100 },
      { attack: "atomicbreath", weight: 80 },
      { attack: "sonicboom", weight: 70 },
      { attack: "chargeshot", weight: 40 },
      { attack: "warcry", weight: 20 },
      { attack: "soulsrelease", weight: 20 },
      { attack: "invulnerable", weight: 10 },
    ],
    low: [
      { attack: "idle", weight: 300 },
      { attack: "tailwhipslam", weight: 100 },
      { attack: "atomicbreath", weight: 80 },
      { attack: "sonicboom", weight: 70 },
      { attack: "chargeshot", weight: 40 },
      { attack: "invulnerable", weight: 40 },
      { attack: "warcry", weight: 20 },
      { attack: "soulsrelease", weight: 20 },
    ],
  },
  long: {
    high: [
      { attack: "idle", weight: 350 },
      { attack: "chargeshot", weight: 30 },
      { attack: "sonicboom", weight: 30 },
      { attack: "warcry", weight: 20 },
      { attack: "soulsrelease", weight: 20 },
      { attack: "invulnerable", weight: 10 },
    ],
    low: [
      { attack: "idle", weight: 350 },
      { attack: "chargeshot", weight: 30 },
      { attack: "sonicboom", weight: 30 },
      { attack: "invulnerable", weight: 30 },
      { attack: "warcry", weight: 20 },
      { attack: "soulsrelease", weight: 20 },
    ],
  },
};

const BASIC_ATTACK_FALLBACK_POOL: WeightedAttackEntry[] = [
  { attack: "swiperight", weight: 100 },
  { attack: "swipeleft", weight: 100 },
  { attack: "swipeboth", weight: 100 },
];

function resolveRangeCategory(distanceSquared: number): BossRangeCategory {
  if (distanceSquared <= MELEE_RANGE_MAX_DISTANCE_SQUARED) {
    return "melee";
  }
  if (distanceSquared <= MEDIUM_RANGE_MAX_DISTANCE_SQUARED) {
    return "medium";
  }
  return "long";
}

function resolveHealthCategory(health: number): BossHealthCategory {
  return health <= LOW_HEALTH_THRESHOLD ? "low" : "high";
}

function canUseInvulnerableAttack(wardzilla: Entity): boolean {
  const nearbyMinionCount = wardzilla.dimension.getEntities({
    location: wardzilla.location,
    maxDistance: MINION_SPAWN_MAX_DISTANCE,
    type: "ptd:wardzilla_minion",
  }).length;

  return nearbyMinionCount < MINION_SPAWN_MAX_COUNT;
}

function isAttackAvailable(
  wardzilla: Entity,
  attack: SelectableBossAttack,
  rangeCategory: BossRangeCategory,
  distanceSquared: number,
): boolean {
  if (attack === "invulnerable" && !canUseInvulnerableAttack(wardzilla)) {
    return false;
  }

  if (
    rangeCategory === "long" &&
    attack === "warcry" &&
    distanceSquared > LONG_RANGE_WARCRY_MAX_DISTANCE_SQUARED
  ) {
    return false;
  }

  if (isBossAttackOnCooldown(wardzilla, attack)) {
    return false;
  }

  return true;
}

function pickWeightedAttack(pool: WeightedAttackEntry[]): SelectableBossAttack {
  if (pool.length === 0) {
    return "swiperight";
  }

  const totalWeight = pool.reduce((sum, item) => sum + item.weight, 0);
  if (totalWeight <= 0) {
    return pool[0]?.attack ?? "swiperight";
  }

  let randomWeight = Math.random() * totalWeight;
  for (const item of pool) {
    randomWeight -= item.weight;
    if (randomWeight < 0) {
      return item.attack;
    }
  }

  return pool[pool.length - 1]?.attack ?? "swiperight";
}

export function selectBossAttackFromPool(
  wardzilla: Entity,
  distanceSquared: number,
  health: number,
): SelectableBossAttack {
  const rangeCategory = resolveRangeCategory(distanceSquared);
  const healthCategory = resolveHealthCategory(health);
  const configuredPool = ATTACK_POOL[rangeCategory][healthCategory];
  const availablePool = configuredPool.filter((entry) =>
    isAttackAvailable(wardzilla, entry.attack, rangeCategory, distanceSquared),
  );

  if (availablePool.length === 0) {
    return pickWeightedAttack(BASIC_ATTACK_FALLBACK_POOL);
  }

  return pickWeightedAttack(availablePool);
}
