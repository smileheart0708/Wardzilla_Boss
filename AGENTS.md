# Wardzilla Boss - Minecraft Bedrock Addon

Minecraft Bedrock Edition Boss Addon, featuring "Wardzilla" - a custom boss entity.

## Project Structure

```
Wardzilla_Boss_v1.0.1/
├── src/                          # TypeScript source files
│   ├── main.ts                   # Entry point, event subscriptions
│   ├── boss_phase/               # Boss mechanics
│   │   └── boss.ts               # Wardzilla main attack patterns
│   ├── tail_phase/               # Phase 1 (tail) mechanics
│   │   └── tail.ts               # Wardzilla Tail entity logic
│   ├── projectiles/              # Projectile systems
│   │   ├── soulProjectile.ts     # Soul tracking projectile
│   │   ├── sonicBoom.ts          # Sonic boom attack
│   │   └── chargedShot.ts        # Charged shot explosion
│   └── items/                    # Custom items
│       └── onConsume.ts          # Item consumption effects
├── Wardzilla Boss_bp/            # Behavior Pack
│   ├── scripts/ptd/wardzilla/    # Compiled JavaScript (output)
│   ├── entities/                 # Entity definitions (.e.bp.json)
│   ├── animations/               # Animation files
│   ├── animation_controllers/    # Animation controllers
│   ├── loot_tables/              # Loot tables
│   └── manifest.json             # Pack manifest
├── Wardzilla Boss_rp/            # Resource Pack
│   ├── entity/                   # Client entity definitions
│   ├── models/                   # Geo models
│   ├── textures/                 # Textures
│   ├── particles/                # Particle effects
│   ├── sounds/                   # Sound definitions
│   └── manifest.json             # Pack manifest
├── package.json
├── tsconfig.json
└── bun.lock
```

## Build Commands

```bash
# Type checking only (no emit)
bun run typecheck
# or
npx tsc --noEmit

# Build/bundle (if configured via @minecraft/core-build-tasks)
# bun run build
```

Note: This project uses `tsconfig.json` with `"noEmit": true`. The actual bundling is handled separately. Check for additional build scripts or use `@minecraft/core-build-tasks` for packaging.

## Dependencies

| Package | Purpose |
|---------|---------|
| `@minecraft/server` | Core Bedrock scripting API |
| `@minecraft/server-ui` | UI forms API |
| `@minecraft/server-gametest` | GameTest framework |
| `@minecraft/core-build-tasks` | Build tooling |
| `typescript` | TypeScript compiler |

## Code Style Guidelines

### Imports

```typescript
// Named imports from @minecraft/server
import {
  system,
  world,
  EntityComponentTypes,
  EntityDamageCause,
  GameMode,
  ItemStack,
} from "@minecraft/server";

// Internal imports - use relative paths
import { calculateDistance } from "../boss_phase/boss";
import { wardzillaMechanics } from "./boss_phase/boss";
```

### Naming Conventions

| Type | Convention | Example |
|------|------------|---------|
| Functions | camelCase | `wardzillaMechanics`, `calculateDistance` |
| Variables | camelCase | `attackTimer`, `wardzillaLocation` |
| Entity Type IDs | namespace:name | `ptd:wardzilla`, `ptd:soul` |
| Properties | namespace:name | `ptd:attack_timer`, `ptd:dead` |
| Events | namespace:event_name | `ptd:on_spawn_end` |
| Files | camelCase.ts | `soulProjectile.ts` |

### TypeScript Configuration

```json
{
  "strict": true,
  "noUncheckedIndexedAccess": true,
  "noImplicitOverride": true,
  "noFallthroughCasesInSwitch": true,
  "target": "ESNext",
  "module": "Preserve",
  "moduleResolution": "bundler"
}
```

### Function Patterns

```typescript
// Export functions for use in main.ts
export function entityMechanics(entity: Entity): void {
  const location = entity.location;
  const health = entity.getComponent(EntityComponentTypes.Health)?.currentValue;
  
  if (health !== undefined && health <= 100) {
    entity.triggerEvent("ptd:dead");
  }
}

// Helper functions can be file-scoped
function calculateDistance(locA: Vector3, locB: Vector3): number {
  const dx = locA.x - locB.x;
  const dy = locA.y - locB.y;
  const dz = locA.z - locB.z;
  return Math.sqrt(dx ** 2 + dy ** 2 + dz ** 2);
}
```

### Event Subscription Pattern

```typescript
// Subscribe to world events in main.ts
world.afterEvents.entitySpawn.subscribe((data) => {
  const entity = data.entity;
  if (entity.typeId === "ptd:custom_entity") {
    handleCustomEntity(entity);
  }
});

// Use system.runInterval for tick-based logic
system.runInterval(() => {
  world.getDimension("overworld")
    .getEntities()
    .forEach((entity) => processEntity(entity));
});
```

### Entity Property Access

```typescript
// Read entity properties
const attackTimer = entity.getProperty("ptd:attack_timer") as number;
const isDead = entity.getProperty("ptd:dead") as boolean;

// Set entity properties
entity.setProperty("ptd:attack_timer", 0);
entity.setProperty("ptd:switch_attack", true);

// Trigger entity events
entity.triggerEvent("ptd:melee");
entity.triggerEvent("ptd:ranged");
```

### Dimension and Entity Queries

```typescript
// Get nearby players
const nearbyPlayers = entity.dimension.getPlayers({
  location: entityLocation,
  maxDistance: 48,
  closest: 1,
  excludeGameModes: [GameMode.creative, GameMode.spectator],
});

// Get nearby entities with filters
const nearbyEntities = entity.dimension.getEntities({
  location: entityLocation,
  maxDistance: 16,
  excludeFamilies: ["wardzilla", "inanimate", "projectile"],
  excludeTypes: [
    "minecraft:arrow",
    "minecraft:xp_orb",
    "minecraft:item",
  ],
});
```

### Error Handling

```typescript
// Use optional chaining for entity operations
entity?.applyDamage(10, { cause: EntityDamageCause.entityAttack });
entity?.isValid() && entity.remove();

// Try-catch for potentially failing operations
try {
  nearbyEntities.forEach((entity) => {
    if (entity?.isValid()) {
      processEntity(entity);
    }
  });
} catch (error) {
  // Handle error silently or log
}
```

### Projectile System

```typescript
// Spawn and shoot projectiles
const projectile = entity.dimension.spawnEntity("ptd:projectile", location);
const projectileComp = projectile.getComponent(EntityComponentTypes.Projectile);
projectileComp?.shoot(velocity);

// Track projectiles with Map
const trackingMap = new Map<number, number>();
trackingMap.set(entity.id, trackingTime);
```

## Entity Definition Files

Entity definitions use JSON format with specific structure:

```json
{
  "format_version": "1.20.41",
  "minecraft:entity": {
    "description": {
      "identifier": "ptd:wardzilla",
      "is_spawnable": true,
      "is_summonable": true,
      "properties": { ... },
      "animations": { ... }
    },
    "component_groups": { ... },
    "events": { ... },
    "components": { ... }
  }
}
```

## Important Notes

1. **Namespace**: All custom identifiers use `ptd:` prefix (Peach Tree Development)
2. **Phase System**: Boss has two phases - Tail phase (`ptd:wardzilla_tail`) and Main phase (`ptd:wardzilla`)
3. **Property-based State**: Entity state managed via properties, not scoreboards
4. **Client Sync**: Properties with `client_sync: true` animate on client side
5. **No Explicit Types**: Current codebase lacks type annotations - add them when modifying
