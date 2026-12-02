# AGENTS.md

Minecraft Bedrock 附加包项目：TypeScript 编写 Boss 脚本，esbuild 打包进行为包。命名空间统一为 `ptd`。

## 项目结构与命令

- 单包 pnpm 仓库，不是 monorepo。`pnpm-workspace.yaml` 只用于允许 esbuild 的构建脚本。
- `Wardzilla Boss_bp` / `Wardzilla Boss_rp` 目录名含空格，shell 命令中必须加引号。
- 脚本入口固定为 `src/main.ts`；新增模块只要被它间接 import 就会被打包。

```powershell
pnpm typecheck   # tsc --noEmit
pnpm build       # typecheck + 打包到 Wardzilla Boss_bp/scripts/ptd/wardzilla/main.js
pnpm build:dev   # 跳过 typecheck，保留 console/debugger
pnpm rebuild     # clean + build
```

- 改完 `src/**` 必须执行 `pnpm build`。游戏实际加载的是 BP 里的 `main.js`，只跑 `typecheck` 不会更新运行时。
- 不要手改 `Wardzilla Boss_bp/scripts/ptd/wardzilla/main.js`；它是生成物，`pnpm clean` 会删除整个 `scripts/ptd/wardzilla` 目录。
- `build` 会 `--drop:console --drop:debugger`，调试日志要用 `build:dev`。
- 构建把 `@minecraft/server`、`@minecraft/server-ui`、`@minecraft/server-gametest` 设为 external，不要把这三个打进 bundle。
- `package.json` 解析 `@minecraft/server` 为 `^2.6.0`，但 BP `manifest.json` 声明的是 `2.5.0`；使用 2.6 新 API 前先对齐版本。
- 仓库没有 test/lint 脚本，验证入口只有 `typecheck` / `build`；运行时行为需在 Minecraft Bedrock 中加载 BP/RP 验证。

## 领域地图

- **Tail / 第一阶段**：`ptd:wardzilla_tail`。Warden 触发 `minecraft:spawn_emerging` 时有 25% 概率替换为 Tail。代码在 `src/tail_phase/`。
- **Main / 第二阶段**：`ptd:wardzilla`。Tail 血量降到阈值后延迟 66 tick 召唤。代码在 `src/boss_phase/`。
- **Boss 主循环**：`src/boss_phase/boss.ts`，每 tick 按“读属性 → 死亡 → 冷却 → 保护检查 → 选目标 → 选技能 → 启动技能”执行。
- **技能选择**：`src/boss_phase/bossAttackSelection.ts` 的距离/血量加权池是唯一生效来源。
- **技能冷却**：`src/boss_phase/bossAttackCooldown.ts`，按实体 ID 存在内存 `Map`，非基础技能才有冷却。
- **技能实现**：`bossAttackHandler.ts` 分发到 `attacks/meleeAttacks.ts`、`rangedAttacks.ts`、`utilityAttacks.ts`。
- **生命周期保护**：`bossLifecycleGuard.ts` / `tailLifecycleGuard.ts` 负责高伤害下的死亡、阶段转换兜底。
- **投射物**：`src/projectiles/soulProjectile.ts` 是 soul 追踪与 chargeshot 命中的实际入口；`sonicBoom.ts` 处理音爆。
- **`chargedShot.ts` 是未接线的重复实现**：它导出的 `projectileHit` 没有被任何文件 import，改它不会生效。
- **BP**：`Wardzilla Boss_bp/`，实体、物品、掉落、文本和生成脚本；`manifest.json` 的 script module entry 指向 `scripts/ptd/wardzilla/main.js`。
- **RP**：`Wardzilla Boss_rp/`，模型、动画、动画控制器、粒子、纹理、声音；RP manifest 依赖 BP 的 UUID 和版本。当前两边版本都是 `1.3.0`，改版本时一起改。

## 脚本与实体 JSON 的契约

- 实体 ID、属性 ID、事件 ID 都是 `ptd:*` 字符串，TypeScript 与 BP JSON 之间没有编译期校验；改任一侧必须同步另一侧。
- 属性值类型必须匹配 `entities/**/*.json` 声明（bool/int/float/enum），且不要超出 `range`。
- `ptd:wardzilla` 关键属性：`ptd:spawning`、`ptd:attack_type`、`ptd:attack`、`ptd:switch_attack`、`ptd:invulnerable`、`ptd:attack_timer`(0-300)、`ptd:death_timer`(0-400)、`ptd:dead`。
- `ptd:wardzilla_tail` 关键属性：`ptd:spawning`、`ptd:attacking`、`ptd:dead`、`ptd:cooldown`(0-130)、`ptd:tail_whip_timing`(0-24)。
- `ptd:attack_cooldown` 只在 JSON 中声明，脚本未使用；真正的技能冷却在 `bossAttackCooldown.ts`。
- 实体事件通过 `entity.triggerEvent("ptd:...")` 触发，事件必须存在于实体 JSON。关键事件：`ptd:dead`、`ptd:phase2`、`ptd:melee`、`ptd:ranged`、`ptd:invulnerable`、`ptd:remove_invulnerable`、`ptd:shoot_soul`、`ptd:shoot_chargeshot`、`ptd:sonic_boom`。
- 实体 JSON 里的 `ptd:melee_range` / `ptd:medium_range` / `ptd:long_range` 是旧数据驱动路径；`applyAttackRangeSelection` 已标记 deprecated 且未被调用。不要靠改这些 JSON 事件调整技能权重。

## 关键运行时不变量

- `src/main.ts` 在启动 200 tick 后才开始全局 tick 循环；进入世界后的前 10 秒不会驱动 Boss。
- 该循环每 tick 遍历主世界、下界、末地的所有实体，性能敏感。新增逐实体逻辑要先按 `typeId` / 属性尽早 return，避免重查询。
- 技能实现必须让 `ptd:attack_timer` 先从 0 递增到该技能最大值，再归零，并触发 `ptd:melee`、把 `ptd:switch_attack` 设为 true。冷却结算依赖 `>0 → 0` 的边沿；计时器从未 `>0` 会导致 `activeAttack` 无法清除并阻塞后续技能。
- 每个 `system.runInterval` 必须在技能结束时 `system.clearRun`，否则计时器泄漏。
- 运行时状态按实体 ID 存在内存 `Map`；Boss 死亡、区块加载时必须在 `main.ts` 的 `entityDie` / `entityLoad` 清理。新增运行时状态也要挂到这两个清理点。
- 死亡和阶段转换不能被高伤害跳过：实体 JSON 的 `damage_sensor` 在血量 `<=100` 时免伤，脚本 guard 先把血量回拉到 100，再触发 `ptd:dead` / `ptd:phase2`。不要移除这些 guard 或 `damage_sensor`，否则会跳过动画、掉落或二阶段召唤。
- Tail 的 active 组件组默认免疫 projectile 伤害和 wardzilla 家族伤害；测试 Tail 时用近战或爆炸等非 projectile 伤害。
- Tail 阶段转换有 `tailPhaseTransitionPending` 防重复；改转换逻辑时必须继续保证只召唤一个 `ptd:wardzilla`。
- `ptd:rotation_x` / `ptd:rotation_y` 是 float 属性，传 number。`soulProjectile.ts` 里现有的 `String(...)` 写法不要照抄。

## 新增或修改 Boss 技能

1. 在 `bossAttackTypes.ts` 的 `BOSS_ATTACK_IDS` 加 ID，并同步实体 JSON 的 `ptd:attack` enum。
2. 非基础技能还要在 `bossAttackCooldown.ts` 的 `NON_BASIC_ATTACK_COOLDOWNS` 和 `NON_BASIC_ATTACK_IDS` 加冷却。
3. 在 `attacks/` 对应分类加分支并返回 `true`；未知技能会被 `bossAttackHandler.ts` 兜底为 melee。
4. 在 `bossAttackSelection.ts` 的 `ATTACK_POOL` 配置距离/血量权重，否则技能不会被选中。
5. 需要动画时同步 RP 动画控制器里的 `q.property('ptd:attack')` 状态；需要粒子/声音时同步 RP 的 `ptd:*` 资源名。

## 代码风格

- 严格 TypeScript：`strict`、`noUncheckedIndexedAccess`、`exactOptionalPropertyTypes`、`noUnusedLocals`、`noUnusedParameters`。数组 `[0]` 视为可能 `undefined`，先判空。
- `verbatimModuleSyntax: true`，类型导入必须用 `import type`。
- 注释和面向玩家的文本用简体中文；标识符、实体 ID、属性/事件名保持英文或 `ptd:*`。
- 数值调参优先放 `bossConstants.ts` / `tailConstants.ts`；技能持续时间和判定帧目前硬编码在 `attacks/*.ts` 内。
