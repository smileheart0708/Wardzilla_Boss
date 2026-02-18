import { Entity } from "@minecraft/server";
import type {
  NonBasicBossAttack,
  SelectableBossAttack,
} from "./attacks/bossAttackTypes";

interface BossAttackRuntimeState {
  activeAttack: SelectableBossAttack | undefined;
  lastAttackTimer: number;
  cooldowns: Record<NonBasicBossAttack, number>;
}

export const NON_BASIC_ATTACK_COOLDOWNS: Record<NonBasicBossAttack, number> = {
  idle: 40,
  tailwhipslam: 140,
  atomicbreath: 140,
  soulsrelease: 220,
  chargeshot: 100,
  warcry: 120,
  sonicboom: 110,
  invulnerable: 260,
};

const attackStateMap = new Map<string, BossAttackRuntimeState>();

function createInitialCooldowns(): Record<NonBasicBossAttack, number> {
  return {
    idle: 0,
    tailwhipslam: 0,
    atomicbreath: 0,
    soulsrelease: 0,
    chargeshot: 0,
    warcry: 0,
    sonicboom: 0,
    invulnerable: 0,
  };
}

function getOrCreateState(wardzilla: Entity): BossAttackRuntimeState {
  const entityId = wardzilla.id;
  const cachedState = attackStateMap.get(entityId);
  if (cachedState) {
    return cachedState;
  }

  const newState: BossAttackRuntimeState = {
    activeAttack: undefined,
    lastAttackTimer: 0,
    cooldowns: createInitialCooldowns(),
  };
  attackStateMap.set(entityId, newState);
  return newState;
}

function isNonBasicAttack(attack: SelectableBossAttack): attack is NonBasicBossAttack {
  return Object.prototype.hasOwnProperty.call(NON_BASIC_ATTACK_COOLDOWNS, attack);
}

export function tickBossAttackCooldowns(wardzilla: Entity): void {
  const state = getOrCreateState(wardzilla);
  const cooldowns = state.cooldowns;

  for (const attackId of Object.keys(
    cooldowns,
  ) as NonBasicBossAttack[]) {
    const currentCooldown = cooldowns[attackId];
    if (currentCooldown <= 0) {
      continue;
    }
    cooldowns[attackId] = currentCooldown - 1;
  }
}

export function isBossAttackOnCooldown(
  wardzilla: Entity,
  attack: SelectableBossAttack,
): boolean {
  if (!isNonBasicAttack(attack)) {
    return false;
  }

  const state = getOrCreateState(wardzilla);
  return state.cooldowns[attack] > 0;
}

export function markBossAttackStarted(
  wardzilla: Entity,
  attack: SelectableBossAttack,
): void {
  const state = getOrCreateState(wardzilla);
  state.activeAttack = attack;
}

export function hasPendingBossAttack(wardzilla: Entity): boolean {
  const state = getOrCreateState(wardzilla);
  return state.activeAttack !== undefined;
}

export function settleBossAttackLifecycle(
  wardzilla: Entity,
  currentAttackTimer: number,
): void {
  const state = getOrCreateState(wardzilla);

  // 技能计时器从 >0 回到 0，视为一次释放结束，结算技能冷却
  if (
    state.activeAttack !== undefined &&
    state.lastAttackTimer > 0 &&
    currentAttackTimer === 0
  ) {
    const completedAttack = state.activeAttack;
    if (isNonBasicAttack(completedAttack)) {
      state.cooldowns[completedAttack] = NON_BASIC_ATTACK_COOLDOWNS[completedAttack];
    }
    state.activeAttack = undefined;
  }

  state.lastAttackTimer = currentAttackTimer;
}

export function clearPendingBossAttack(wardzilla: Entity): void {
  const state = getOrCreateState(wardzilla);
  state.activeAttack = undefined;
  state.lastAttackTimer = 0;
}

export function clearBossAttackRuntimeState(wardzilla: Entity): void {
  attackStateMap.delete(wardzilla.id);
}
