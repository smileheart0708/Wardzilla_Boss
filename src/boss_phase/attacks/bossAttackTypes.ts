export const BOSS_ATTACK_IDS = [
  "none",
  "idle",
  "swiperight",
  "swipeleft",
  "swipeboth",
  "tailwhipslam",
  "atomicbreath",
  "soulsrelease",
  "chargeshot",
  "warcry",
  "sonicboom",
  "invulnerable",
] as const;

export type BossAttackId = (typeof BOSS_ATTACK_IDS)[number];
export type BossAttackProperty = BossAttackId | undefined;

export type BasicBossAttack = "swiperight" | "swipeleft" | "swipeboth";
export type NonBasicBossAttack = Exclude<BossAttackId, "none" | BasicBossAttack>;
export type SelectableBossAttack = Exclude<BossAttackId, "none">;

export function isSelectableBossAttack(
  attack: BossAttackProperty,
): attack is SelectableBossAttack {
  if (attack === undefined) {
    return false;
  }

  return attack !== "none";
}
