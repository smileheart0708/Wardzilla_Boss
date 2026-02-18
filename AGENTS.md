# Wardzilla Boss - Minecraft Bedrock Addon

Minecraft Bedrock Edition Boss Addon, featuring "Wardzilla" - a custom boss entity.

## Project Structure

```
Wardzilla_Boss/
├── src/                              # TypeScript source files
│   ├── main.ts                       # Entry point, event subscriptions
│   ├── boss_phase/                   # Boss main phase mechanics
│   │   ├── boss.ts                   # Wardzilla main logic entry
│   │   ├── bossAttackHandler.ts      # Attack type dispatcher
│   │   ├── bossAttackSelection.ts    # Weighted attack pool selection
│   │   ├── bossAttackCooldown.ts     # Attack cooldown state management
│   │   ├── bossConstants.ts          # Shared constants
│   │   ├── bossUtils.ts              # Utility functions (distance calc)
│   │   ├── bossTargeting.ts          # Target selection logic
│   │   ├── bossDeathPhase.ts         # Death sequence handler
│   │   ├── bossLifecycleGuard.ts     # Death/phase transition guards
│   │   └── attacks/                  # Attack implementations
│   │       ├── bossAttackTypes.ts    # Type definitions (as const pattern)
│   │       ├── meleeAttacks.ts       # Melee attack patterns
│   │       ├── rangedAttacks.ts      # Ranged attack patterns
│   │       └── utilityAttacks.ts     # Utility attack patterns
│   ├── tail_phase/                   # Phase 1 (tail) mechanics
│   │   ├── tail.ts                   # Wardzilla Tail entity logic
│   │   ├── tailSpawn.ts              # Warden replacement handler
│   │   ├── tailTargeting.ts          # Target selection logic
│   │   ├── tailAttackCycle.ts        # Attack timing and execution
│   │   ├── tailShockwave.ts          # Shockwave damage/knockback
│   │   ├── tailConstants.ts          # Tail-specific constants
│   │   └── tailLifecycleGuard.ts     # Phase transition guards
│   ├── projectiles/                  # Projectile systems
│   │   ├── soulProjectile.ts         # Soul tracking projectile
│   │   ├── sonicBoom.ts              # Sonic boom attack
│   │   └── chargedShot.ts            # Charged shot explosion
│   └── items/                        # Custom items
│       └── onConsume.ts              # Item consumption effects
├── Wardzilla Boss_bp/                # Behavior Pack
│   ├── scripts/ptd/wardzilla/        # Compiled JavaScript (output)
│   ├── entities/                     # Entity definitions
│   ├── animations/                   # Animation files
│   ├── animation_controllers/        # Animation controllers
│   └── manifest.json                 # Pack manifest
├── Wardzilla Boss_rp/                # Resource Pack
│   ├── entity/                       # Client entity definitions
│   ├── textures/                     # Textures
│   ├── particles/                    # Particle effects
│   └── manifest.json                 # Pack manifest
├── package.json
├── tsconfig.json
└── bun.lock
```

## Build Commands

```bash
# Type checking (no emit)
bun run typecheck

# Production build (removes console/debugger)
bun run build

# Development build (keeps console logs)
bun run build:dev

# Clean output directory
bun run clean

# Clean and rebuild
bun run rebuild
```

## Dependencies

| Package | Purpose |
|---------|---------|
| `@minecraft/server` | Core Bedrock scripting API |
| `@minecraft/server-ui` | UI forms API |
| `@minecraft/server-gametest` | GameTest framework |
| `@minecraft/core-build-tasks` | Build tooling |
| `json5` | JSON5 parsing |

## Code Style Guidelines

### Imports

```typescript
// Named imports from @minecraft/server
import {
  Entity,
  system,
  world,
  EntityComponentTypes,
  EntityDamageCause,
  GameMode,
} from "@minecraft/server";

// Type-only imports - use `import type`
import type { Vector3 } from "@minecraft/server";
import type { BossAttackProperty } from "./attacks/bossAttackTypes";

// Internal imports - use relative paths
import { calculateDistance } from "../bossUtils";
import { COMMON_EXCLUDE_TYPES } from "../bossConstants";
```

### Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Functions | camelCase | `wardzillaMechanics`, `handleMeleeAttackCategory` |
| Variables | camelCase | `attackTimer`, `wardzillaLocation` |
| Constants | UPPER_SNAKE_CASE | `COMMON_EXCLUDE_TYPES`, `PLAYER_EXCLUDE_GAMEMODES` |
| Entity Type IDs | namespace:name | `ptd:wardzilla`, `ptd:soul` |
| Properties | namespace:name | `ptd:attack_timer`, `ptd:dead` |
| Events | namespace:event_name | `ptd:on_spawn_end` |
| Files | camelCase.ts | `bossAttackHandler.ts` |
| Types | PascalCase | `BossAttackProperty` |

### TypeScript Configuration

```json
{
  "strict": true,
  "noUncheckedIndexedAccess": true,
  "noImplicitOverride": true,
  "noFallthroughCasesInSwitch": true,
  "noUnusedLocals": true,
  "noUnusedParameters": true,
  "verbatimModuleSyntax": true,
  "target": "ESNext",
  "module": "Preserve",
  "moduleResolution": "bundler"
}
```

### Type-Safe Enum Pattern (bossAttackTypes.ts)

```typescript
// Use `as const` to create immutable tuple with literal types
export const BOSS_ATTACK_IDS = [
  "none",
  "idle",
  "swiperight",
  // ...
] as const;

// Extract union type from array
export type BossAttackId = (typeof BOSS_ATTACK_IDS)[number];

// Derive subtypes with Exclude utility
export type BasicBossAttack = "swiperight" | "swipeleft" | "swipeboth";
export type NonBasicBossAttack = Exclude<BossAttackId, "none" | BasicBossAttack>;

// Type guard for runtime type narrowing
export function isSelectableBossAttack(
  attack: BossAttackProperty,
): attack is SelectableBossAttack {
  return attack !== undefined && attack !== "none";
}
```

### Function Patterns

```typescript
// Export functions with explicit return types
export function calculateDistance(from: Vector3, to: Vector3): number {
  const dx = from.x - to.x;
  const dy = from.y - to.y;
  const dz = from.z - to.z;
  return Math.sqrt(dx ** 2 + dy ** 2 + dz ** 2);
}

// Use type-only imports for type parameters
export function handleMeleeAttackCategory(
  wardzilla: Entity,
  target: Entity,
  attack: BossAttackProperty,
): boolean {
  // Implementation
}
```

### Entity Property Access

```typescript
// Read entity properties with type assertion
const attackTimer = wardzilla.getProperty("ptd:attack_timer") as number;
const isDead = wardzilla.getProperty("ptd:dead") as boolean;

// Set entity properties
wardzilla.setProperty("ptd:attack_timer", 0);
wardzilla.setProperty("ptd:switch_attack", true);

// Trigger entity events
wardzilla.triggerEvent("ptd:melee");
```

### Constants Pattern

```typescript
// Group related constants in dedicated files
// bossConstants.ts / tailConstants.ts
export const PLAYER_EXCLUDE_GAMEMODES: GameMode[] = [
  GameMode.Creative,
  GameMode.Spectator,
];

export const COMMON_EXCLUDE_TYPES: string[] = [
  "minecraft:arrow",
  "minecraft:xp_orb",
  "minecraft:item",
];
```

### Error Handling

```typescript
// Use optional chaining for entity operations
entity?.applyDamage(10, { cause: EntityDamageCause.entityAttack });
if (entity?.isValid()) {
  entity.remove();
}

// Use nullish coalescing for fallback values
const health = wardzilla.getComponent(EntityComponentTypes.Health)?.currentValue ?? 0;

// Clear intervals to prevent memory leaks
let interval = system.runInterval(() => {
  if (condition) {
    system.clearRun(interval);
  }
});

// Wrap risky operations in try-catch for lifecycle guards
try {
  healthComponent.setCurrentValue(floor);
} catch {
  // Ignore errors to avoid breaking main event chain
}
```

### Runtime State Management (bossAttackCooldown.ts)

```typescript
// Use Map for entity-scoped runtime state
const attackStateMap = new Map<string, BossAttackRuntimeState>();

// Always clean up state on entity removal
export function clearBossAttackRuntimeState(wardzilla: Entity): void {
  attackStateMap.delete(wardzilla.id);
}

// Lifecycle: tick -> check -> settle -> clear
export function tickBossAttackCooldowns(wardzilla: Entity): void;
export function settleBossAttackLifecycle(wardzilla: Entity, timer: number): void;
```

### Dimension and Entity Queries

```typescript
// Get nearby players with filters
const nearbyPlayers = entity.dimension.getPlayers({
  location: entityLocation,
  maxDistance: 48,
  closest: 1,
  excludeGameModes: PLAYER_EXCLUDE_GAMEMODES,
});

// Get nearby entities with filters
const nearbyEntities = entity.dimension.getEntities({
  location: entityLocation,
  maxDistance: 16,
  excludeFamilies: ["wardzilla", "inanimate", "projectile"],
  excludeTypes: COMMON_EXCLUDE_TYPES,
});
```

### Attack Pattern (meleeAttacks.ts)

```typescript
// Standard attack interval pattern
let attackInterval = system.runInterval(() => {
  // Clamp timer to prevent overflow
  attackTimer = Math.min(attackTimer + 1, MAX_TICKS);
  wardzilla.setProperty("ptd:attack_timer", attackTimer);

  // Cleanup on completion
  if (attackTimer === MAX_TICKS) {
    wardzilla.setProperty("ptd:attack_timer", 0);
    wardzilla.setProperty("ptd:switch_attack", true);
    wardzilla.triggerEvent("ptd:melee");
    system.clearRun(attackInterval); // Prevent memory leak
  }

  // Attack frame logic
  switch (attackTimer) {
    case DAMAGE_FRAME:
      // Apply damage only within range
      break;
  }
});
```

### Vector Mathematics

```typescript
// Direction vector: from source to target
const direction = {
  x: target.x - source.x,
  y: target.y - source.y,
  z: target.z - source.z,
};

// Unit vector (normalize): direction / magnitude
const magnitude = Math.sqrt(dx ** 2 + dy ** 2 + dz ** 2);
const unitVector = { x: dx / magnitude, y: dy / magnitude, z: dz / magnitude };

// Velocity: unit vector * speed
const velocity = {
  x: unitVector.x * speed,
  y: unitVector.y * speed,
  z: unitVector.z * speed,
};

// Rotation angles
const yaw = Math.atan2(dz, dx) * (180 / Math.PI) - 90;
const pitch = Math.atan2(dy, Math.sqrt(dx ** 2 + dz ** 2)) * (-180 / Math.PI);
```

## Important Notes

1. **Namespace**: All custom identifiers use `ptd:` prefix (Peach Tree Development)
2. **Phase System**: Boss has two phases - Tail (`ptd:wardzilla_tail`) and Main (`ptd:wardzilla`)
3. **Property-based State**: Entity state managed via properties, not scoreboards
4. **Attack Selection**: Weighted random selection from pools based on distance and health
5. **Cooldown System**: Non-basic attacks have cooldowns managed via Map, basic attacks have none
6. **Lifecycle Guards**: Prevent race conditions during phase transitions and death sequences
7. **Interval Cleanup**: ALWAYS use `system.clearRun()` to prevent memory leaks
8. **Chinese Comments**: Code comments are written in Chinese
