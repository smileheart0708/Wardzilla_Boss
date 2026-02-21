/**
 * Boss 技能类型定义模块
 *
 * 本模块使用 TypeScript 的高级类型特性，确保技能 ID 的类型安全：
 * 1. 使用 `as const` 创建不可变数组，让 TypeScript 推断出精确的字面量类型
 * 2. 通过 `typeof` + 索引访问提取联合类型
 * 3. 使用 `Exclude` 工具类型派生子类型
 *
 * 类型层级：
 * BossAttackId (所有技能ID)
 *   ├── SelectableBossAttack (可选技能 = 排除 none)
 *   ├── BasicBossAttack (基础近战 = swiperight/swipeleft/swipeboth)
 *   └── NonBasicBossAttack (非基础技能 = 排除 none 和基础近战)
 */

/**
 * 技能 ID 常量数组
 *
 * `as const` 关键字的作用：
 * - 将数组变为只读元组
 * - 让 TypeScript 推断出精确的字面量类型而非 string
 *
 * 例如：不加 `as const` 时，BOSS_ATTACK_IDS 类型为 string[]
 * 加上后，类型为 readonly ["none", "idle", "swiperight", ...]
 */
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

/**
 * 技能 ID 联合类型
 *
 * 通过 `typeof BOSS_ATTACK_IDS[number]` 提取数组元素类型的联合类型
 * 等价于："none" | "idle" | "swiperight" | "swipeleft" | ...
 *
 * 这种方式的优点：
 * - 单一数据源：新增技能只需在 BOSS_ATTACK_IDS 中添加
 * - 类型自动同步：无需手动维护多个类型定义
 */
export type BossAttackId = (typeof BOSS_ATTACK_IDS)[number];

const BOSS_ATTACK_ID_SET: ReadonlySet<string> = new Set(BOSS_ATTACK_IDS);

/**
 * 实体属性中的技能值类型
 *
 * Minecraft 实体属性可能返回 undefined（属性未设置时）
 * 因此需要联合 undefined 类型来处理边界情况
 */
export type BossAttackProperty = BossAttackId | undefined;

/**
 * 基础近战攻击类型
 *
 * 这三个技能无冷却限制，可以连续释放
 * 用于当所有非基础技能都在冷却时的兜底选择
 */
export type BasicBossAttack = "swiperight" | "swipeleft" | "swipeboth";

/**
 * 非基础技能类型
 *
 * 使用 Exclude 工具类型从 BossAttackId 中排除：
 * - "none"：空状态，不是实际技能
 * - BasicBossAttack：基础近战攻击，无冷却
 *
 * 结果：idle | tailwhipslam | atomicbreath | soulsrelease | chargeshot | warcry | sonicboom | invulnerable
 *
 * 这些技能有独立的冷却时间，定义在 bossAttackCooldown.ts 中
 */
export type NonBasicBossAttack = Exclude<BossAttackId, "none" | BasicBossAttack>;

/**
 * 可选择技能类型
 *
 * 排除 "none" 后的所有实际技能
 * 用于技能选择函数的返回值类型
 */
export type SelectableBossAttack = Exclude<BossAttackId, "none">;

/**
 * 类型守卫：判断技能是否为可选择的有效技能
 *
 * @param attack - 从实体属性读取的技能值（可能为 undefined 或 "none"）
 * @returns 是否为有效的可选择技能
 *
 * 类型守卫的作用：
 * - 运行时：检查值是否有效
 * - 编译时：通过类型窄化，让 TypeScript 知道返回 true 时 attack 的类型是 SelectableBossAttack
 *
 * 使用示例：
 * ```ts
 * const attack = wardzilla.getProperty("ptd:attack");
 * if (isSelectableBossAttack(attack)) {
 *   // 此处 attack 类型已窄化为 SelectableBossAttack
 *   startAttack(wardzilla, target, attack);
 * }
 * ```
 */
export function isSelectableBossAttack(
  attack: unknown,
): attack is SelectableBossAttack {
  return (
    typeof attack === "string" &&
    BOSS_ATTACK_ID_SET.has(attack) &&
    attack !== "none"
  );
}
