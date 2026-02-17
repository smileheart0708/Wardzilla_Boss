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
│   │   ├── bossConstants.ts          # Shared constants (exclude types, etc.)
│   │   ├── bossUtils.ts              # Utility functions (distance calc)
│   │   ├── bossTargeting.ts          # Target selection logic
│   │   ├── bossDeathPhase.ts         # Death sequence handler
│   │   └── attacks/                  # Attack implementations
│   │       ├── bossAttackTypes.ts    # Type definitions
│   │       ├── meleeAttacks.ts       # Melee attack patterns
│   │       ├── rangedAttacks.ts      # Ranged attack patterns
│   │       └── utilityAttacks.ts     # Utility attack patterns
│   ├── tail_phase/                   # Phase 1 (tail) mechanics
│   │   └── tail.ts                   # Wardzilla Tail entity logic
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

# Build with esbuild (bundle + minify)
bun run build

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
  "verbatimModuleSyntax": true,
  "target": "ESNext",
  "module": "Preserve",
  "moduleResolution": "bundler"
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
// Group related constants in bossConstants.ts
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

## Important Notes

1. **Namespace**: All custom identifiers use `ptd:` prefix (Peach Tree Development)
2. **Phase System**: Boss has two phases - Tail phase (`ptd:wardzilla_tail`) and Main phase (`ptd:wardzilla`)
3. **Property-based State**: Entity state managed via properties, not scoreboards
4. **Attack Handler Pattern**: Attacks are dispatched via `attackTypeHandler()` to category handlers
5. **Interval Cleanup**: Always use `system.clearRun()` to prevent memory leaks
6. **Chinese Comments**: Code comments are written in Chinese
