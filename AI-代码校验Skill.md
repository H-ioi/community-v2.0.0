---
name: code-review-common
description: >-
  全前端代码质量诊断 Checker V2（Vue/React/UniApp/H5/SSR/Electron）。
  上下文驱动 6 阶段审查 + CHK-xxx 补充规则；抽象与诊断并重。
  编码写法见 AI-全局编码规则 / .cursor/rules/global.mdc。
---

# 代码校验 Skill — Checker V2

> **Cursor 入口（用户级）：** `~/.cursor/skills/code-review-common/SKILL.md`（修改本文件后请同步）
> **职责：** **怎么判** — 诊断、违规、修复、输出格式。
> **不职责：** 编码写法、决策阶梯 → 见 **Guide**（`.cursor/rules/global.mdc`）。

**触发：** review / 校验 / 自查 / Finish Check。

---

## 1. 核心目标

审查目标**不是**规则匹配，而是判断：

> **当前实现是否基于项目上下文，在正确性、安全性、可维护性、复杂度和架构边界之间做出合理决策。**

> 规则辅助发现问题，**不限制**问题发现。未命中规则 ≠ 合格。

---

## 2. 审查顺序（6 Phase，必须按序）

```text
Phase 1  理解项目上下文（栈、分层、已有 utils/api/types、Platform Skill）
Phase 2  建立代码结构与依赖关系（全项目，非单文件）
Phase 3  识别问题候选（9 类诊断，主动搜索）
Phase 4  反事实验证（问题是否真实成立）
Phase 5  评估影响与优先级（P0–P4 → Critical/Warning）
Phase 6  CHK-xxx 补充规则 + 质量门禁 + 输出
```

**不得**从单函数/单文件机械套规则。

### Phase 2 结构扫描（必做）

| 关系 | 要求 |
| ---- | ---- |
| 文件 → 导出/内部函数/职责域 | 是否职责膨胀 |
| 函数 → 调用者/被调用者 | import 次数 ≠ 调用次数 |
| 类型 → DTO / enrich / 派生 | 是否类型污染 |
| 业务规则 → 全项目位置 | ID 映射、特殊分支是否重复 |
| env/常量 → 使用与 fallback | 是否静默打生产 |

### Phase 3 须主动搜索的 9 类

正确性 · 错误处理 · 数据契约 · 架构边界 · 业务规则硬编码 · 安全 · 环境与平台 · 抽象（§0）· 维护成本

详见用户级 `reference/diagnostic-categories.md`（CHK-DIAG-01～09）。

### Phase 4 反事实（必答）

- 删除该抽象，是否真有价值？
- 此处失败，调用方能否知道原因？
- 新增业务实体，需改几处？
- snake/camel 兼容是否应收口到 api 层？
- `url.includes(base)` 是否误匹配？

详见用户级 `reference/counterfactual.md`。

### Phase 5 优先级

| 优先级 | 映射 |
| ------ | ---- |
| P0 安全/数据损坏/严重正确性 | Critical |
| P1 核心业务/严重架构 | Critical |
| P2 错误处理/契约/职责膨胀 | Warning |
| P3 抽象/重复/硬编码 | Warning |
| P4 风格 | Suggestion |

**P0/P1/P2 不得被 P3/P4 掩盖。**

---

## 判定等级

| 等级         | 含义             |
| ------------ | ---------------- |
| **Critical** | 必须修复才能合并 |
| **Warning**  | 建议修复         |
| **Pass**     | 合规             |

---

## 0. 全局抽象价值审查（Phase 2/3/4 子项 · 抽象类）

> **核心原则：** 不要只检查「有没有重复代码」，还要检查「抽象本身是否比重复代码更有价值」。
>
> **调用次数 ≥ 2 不是保留条件，只是必要时的参考因素。**
> **调用次数 = 1 不是删除条件，若函数具有独立业务语义或隔离价值仍可保留。**
> **最终判断标准：抽取后是否让代码更容易理解、复用、测试或隔离变化。**

代码校验不得仅对单个文件进行局部判断。涉及函数、hook、utils、constants、组件抽取时，必须优先执行**全局消费者分析**。

### 0.1 全局扫描要求

对当前变更涉及的新增或修改代码，建立以下信息：

| 信息       | 要求                                      |
| ---------- | ----------------------------------------- |
| 定义位置   | 函数 / hook / util / component 定义文件   |
| 消费位置   | 全项目实际 import / 调用位置              |
| 消费次数   | 区分 import 次数与实际调用次数            |
| 函数体复杂度 | 单表达式 / 简单逻辑 / 多步骤逻辑        |
| 业务语义   | 是否存在独立业务概念                      |
| 抽象边界   | 是否存在平台 / 第三方 / 兼容层            |
| 测试价值   | 是否需要独立测试                          |
| 变化隔离   | 是否存在独立变化原因                      |

### 0.2 抽象价值决策顺序

对每个被抽取的函数，按以下顺序判断：

```text
是否有独立业务语义？
  YES → 继续评估，可保留
  NO  → 是否只是简单表达式包装？
          YES → 优先内联（CHK-ABSTRACT-01 / CHK-ABSTRACT-02）
          NO  → 继续评估

是否存在明确平台/第三方适配边界？
  YES → 可保留（CHK-FN-06 例外）
  NO  → 继续评估

是否存在复杂逻辑、错误处理或数据转换？
  YES → 可保留
  NO  → 继续评估

是否存在多个业务上下文稳定复用？
  YES → 评估保留
  NO  → 优先内联

是否仅因为「未来可能复用」而抽取？
  YES → 删除，遵循 YAGNI
```

### 0.3 必须重点扫描的低价值抽象

以下模式必须主动搜索：

- 单表达式函数
- 单正则判断函数
- 单属性读取函数
- 单 API 透传函数
- 单次 `trim` / `String` / `Number` / `Boolean` 转换函数
- 单次 `map` / `filter` / `find` 包装
- 仅为了「语义命名」而抽取的函数
- 仅为了「代码看起来整洁」而抽取的函数
- 仅因为未来可能复用而提前抽取的函数

### 0.4 统一决策模型

```text
              是否值得抽象？
                    │
          ┌─────────┴─────────┐
          │                   │
      有独立业务语义？       没有
          │                   │
         YES                  ▼
          │             是否复杂逻辑？
          │                   │
          │             YES ──┴── NO
          │                   │
          │                   ▼
          │            是否平台/第三方适配？
          │                   │
          │             YES ──┴── NO
          │                   │
          │                   ▼
          │             是否稳定复用？
          │                   │
          │             YES ──┴── NO
          │                   │
          ▼                   ▼
       保留 Pass          优先内联 Warning
```

---

## 0.5 诊断类检查（CHK-DIAG，Phase 3–4 优先）

> **V2 核心盲区修复：** 以下问题**不能**仅靠 CHK-FN/ABSTRACT 发现。

### CHK-DIAG-02 错误吞掉

| 检查 | fail/非 200/parse 错误是否无差别 `resolve(null)` 等，调用方无法区分原因？ |
| ---- | ------------------------------------------------------------------------- |
| YES  | **Warning**（核心流程 → **Critical**）                                    |
| NO   | Pass                                                                      |

### CHK-DIAG-03 数据契约散落

| 检查 | snake/camel 兼容是否散落 ≥2 个 mapper？ |
| ---- | --------------------------------------- |
| YES  | **Warning** — api/DTO 层单点收口        |
| NO   | Pass                                    |

### CHK-DIAG-04 模块职责膨胀

| 检查 | 单文件混合 ≥2 无关适配域？ |
| ---- | -------------------------- |
| YES  | **Warning** — 按域拆分     |
| NO   | Pass                       |

### CHK-DIAG-05 业务规则硬编码

| 检查 | 实体 ID → 文案/行为硬编码（非配置/后端）？ |
| ---- | ------------------------------------------ |
| YES  | **Warning**                                |
| NO   | Pass                                       |

### CHK-DIAG-06 URL / 安全

| 检查 | `url.includes(baseUrl)` 做 bypass/信任，或 WS+HTTP base 混列？ |
| ---- | -------------------------------------------------------------- |
| YES  | **Warning～Critical**                                          |
| NO   | Pass                                                           |

### CHK-DIAG-07 环境隔离

| 检查 | `VITE_* ?? 生产域名` 静默回退？ |
| ---- | ------------------------------- |
| YES  | **Warning**                     |
| NO   | Pass                            |

### CHK-DIAG-08 维护成本

| 检查 | 重复实现已有 utils，或改一规则改 ≥3 处？ |
| ---- | ---------------------------------------- |
| YES  | **Warning**                              |
| NO   | Pass                                     |

---

## 1. 分层检查

### CHK-LAYER-01 绕过 api 层

| 检查 | 页面/views 是否裸拼 URL 或直连第二套 HTTP 客户端？     |
| ---- | ------------------------------------------------------ |
| YES  | **Critical** — 改走 `api/modules` + 项目唯一 `request` |
| NO   | Pass                                                   |

### CHK-LAYER-02 api 写 UI

| 检查 | `api/modules` 是否含 toast、路由、`ElMessage`、`uni.showToast`？ |
| ---- | ---------------------------------------------------------------- |
| YES  | **Critical** — UI 上移到页面；api 只抛错/返回                    |
| NO   | Pass                                                             |

### CHK-LAYER-03 utils 含框架状态

| 检查 | `utils/` 是否 `import 'vue'`/`useState`/store/路由？ |
| ---- | ---------------------------------------------------- |
| YES  | **Critical** — 迁 composable/hook 或内联页面         |
| NO   | Pass                                                 |

### CHK-LAYER-04 utils/api import 组件

| 检查 | `utils/` 或 `api/` 是否 `import` `.vue`/`.tsx`？ |
| ---- | ------------------------------------------------ |
| YES  | **Critical** — 移除反向依赖                      |
| NO   | Pass                                             |

### CHK-LAYER-05 Store 存 UI 态

| 检查 | Store 是否存 Dialog 开关、Tab 索引、未提交临时表单（非跨页草稿）？ |
| ---- | ------------------------------------------------------------------ |
| YES  | **Warning** — 下沉组件 `ref`/`useState`                            |
| NO   | Pass                                                               |

### CHK-LAYER-06 composable/hook 判定

| 检查 | 新建 composable/hook 是否仅 1 页消费且无独立业务语义（薄包装）？ |
| ---- | ---------------------------------------------------------------- |
| YES  | **Warning** — 内联页面；禁止薄包装                               |
| NO   | Pass                                                             |

### CHK-LAYER-07 utils 单消费者

| 检查 | 新建 `utils/*.ts` 是否仅 1 处 import？ |
| ---- | -------------------------------------- |
| YES  | **Warning** — 内联消费文件             |
| NO   | Pass                                   |

---

## 2. 函数与体积检查

### CHK-FN-01 函数超过约 33 行

```
超过 33 行有效逻辑？
  NO → Pass
  YES → 是否单一完整业务动作（如完整 handleSubmit）？
    YES → Pass
    NO → 是否仅为凑行数拆/合？
      YES → Critical：合并或按业务动作拆分
      NO → Warning：评估拆分
```

### CHK-FN-02 单处消费与无价值抽取

| 检查 | 函数是否**仅 1 处消费**（含作 `.map(fn)` / `.filter(fn)` / `.forEach(fn)` 回调），且**不具备**独立业务语义、复杂逻辑或隔离价值？ |
| ---- | -------------------------------------------------------------------------------------------------------------------------------- |
| YES  | **Warning** — 优先内联到唯一消费处（如 `.map((entry) => …)`）                                                                    |
| NO   | Pass                                                                                                                             |

**「单处消费」本身不是违规原因。** 需继续判断该函数是否具有以下任一价值：

- 独立完整的业务动作
- 明确的领域语义（须看函数体，不能仅凭命名）
- 多步骤数据处理
- 复杂分支 / 循环 / 校验
- 独立错误处理
- 平台抽象 / 第三方库适配
- Mock / 测试替身
- 稳定的变化隔离边界

**禁止仅通过函数命名豁免。** 以下命名**不能**自动视为具有业务语义：

`normalizeXxx`、`formatXxx`、`parseXxx`、`convertXxx`、`getXxx`、`isXxx`、`hasXxx`、`checkXxx`

必须根据函数体实际逻辑判断其抽取价值（见 **CHK-ABSTRACT-01**）。

**典型应内联（Warning）：**

```ts
function normalizeRegulationUrlCandidate(value?: string | null): string {
  const trimmed = value?.trim() || ''
  if (!trimmed || trimmed === '[object Object]') return ''
  return trimmed
}
```

若仅 1 个消费点且逻辑只是简单 trim + 空值判断，应直接内联到 `pickRegulationDocumentUrl` 等消费处。

**典型应保留（Pass）：**

```ts
function pickRegulationDocumentUrl(item) {
  for (const raw of [...]) {
    const url = normalize(...)
    if (url && isRemoteDocumentUrl(url)) return url
  }
}
```

若函数承担完整的「候选 URL 选择策略」，即使只被调用一次，也属于独立业务动作。

例外：递归自引用；注释标明单测 / Mock / 平台抽象入口。

### CHK-FN-03 泛名方法

| 检查 | 是否有 `handleData`、`doAction`、`processItem`？ |
| ---- | ------------------------------------------------ |
| YES  | **Warning** — 改为动词+业务名                    |
| NO   | Pass                                             |

### CHK-FILE-01 单文件组件行数

> 阈值见 **Guide** §3.1（`.cursor/rules/global.mdc`）：**800 行 Critical；450 行 Warning**。

```
.vue/.tsx 超过 800 行？
  YES → Critical：必须拆分
  NO → 超过 450 行？
    YES → Warning：评估 UI/业务子组件
    NO → Pass
```

### CHK-FN-04 机械凑行数

| 检查 | 是否为满足行数阈值而拆碎或强行合并？ |
| ---- | ------------------------------------ |
| YES  | **Critical** — 以可读性为准重组      |
| NO   | Pass                                 |

### CHK-FN-05 无增值薄包装

| 检查 | 函数体是否仅为单表达式转发（含 `return 外部API(...)`），且无类型收窄、默认值、错误处理、平台分支、兼容逻辑？ |
| ---- | ------------------------------------------------------------------------------------------------------------ |
| YES  | 继续 **CHK-FN-06**（纯透传）或 **CHK-ABSTRACT-02**（低复杂度复用）判定                                       |
| NO   | Pass                                                                                                         |

**≥2 处消费或 `export` 不等于合理抽取。** 须结合 **CHK-ABSTRACT-01** 评估抽象价值；仅 1 处消费 → 归 **CHK-FN-02**。

例外：注释标明平台抽象入口、Mock 注入点、测试替身 — 保留包装。

### CHK-FN-06 纯透传包装

| 检查 | 函数是否仅将参数原样转发给另一个 API / helper，且没有增加任何行为？ |
| ---- | ------------------------------------------------------------------- |
| YES  | **Warning** — 默认删除并直接调用底层 API                            |
| NO   | Pass                                                                |

**典型违规：**

```ts
function base64ToArrayBuffer(base64: string): ArrayBuffer {
  return uni.base64ToArrayBuffer(base64)
}
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  return uni.arrayBufferToBase64(buffer)
}
function requestUser(id: string) {
  return api.getUser(id)
}
```

**以下情况属于纯透传：** 参数不转换；返回值不转换；无类型收窄；无默认参数；无错误处理；无日志；无权限处理；无缓存；无平台分支；无参数校验；无兼容逻辑。

> 若删除该函数后，所有调用方只需把函数名替换为底层 API 且不改变任何业务逻辑，则默认认为该函数没有足够的抽象价值。
> **`export` 不是保留理由。**「未来可能复用」「以后可能换实现」不是保留理由，除非当前已存在明确的平台/第三方隔离需求。

**例外：平台抽象** — 函数明确承担多平台适配职责（如 Web → `atob`、UniApp → `uni.base64ToArrayBuffer`、Node → `Buffer.from`），且函数附近注释说明抽象目的：

```ts
// 平台适配层：统一 Web / UniApp Base64 转 ArrayBuffer API
```

### CHK-ABSTRACT-01 抽象价值检查

| 检查 | 被抽取的函数/工具是否具有足够的独立语义、复杂度或稳定复用价值？ |
| ---- | ---------------------------------------------------------------- |
| NO   | **Warning** — 优先回到消费位置内联                                |
| YES  | Pass                                                             |

判定须综合以下因素（**不能仅依据调用次数**）：

1. **独立业务语义** — 是否表达可独立命名、独立理解的业务动作？是否仅为单行代码重新命名？
2. **逻辑复杂度** — 是否含多步骤、分支、循环、异常、数据转换或校验？单表达式 / 单正则 / 单属性访问 / 单 API 转发通常不值得抽取。
3. **复用价值** — 是否在多个不同业务上下文中复用？多处调用但逻辑完全相同 ≠ 一定值得抽取。
4. **变化隔离价值** — 是否需隔离未来可能独立变化的实现（平台适配、第三方 API、兼容性）？
5. **测试价值** — 是否需独立测试，或作为 Mock 注入点 / 平台抽象入口？

**低价值抽取模式（默认 Warning，优先内联）：**

- 单个属性访问包装：`getName(item) { return item.name }`
- 单个正则判断包装：`isRemoteImageUrl(url) { return /regex/.test(url) }`
- 单个 API 透传：`base64ToArrayBuffer(v) { return uni.base64ToArrayBuffer(v) }`
- 单次字符串转换：`normalizeValue(v) { return v?.trim() || '' }`
- 仅为了增加语义名称，但调用上下文已足够清晰的表达式

### CHK-ABSTRACT-02 低复杂度复用

| 检查 | 简单函数是否**仅因出现 ≥2 次**就被抽取为共享 helper？ |
| ---- | ----------------------------------------------------- |
| YES  | **Warning** — 评估是否直接在消费处表达逻辑            |
| NO   | Pass                                                  |

**多处使用 ≠ 必须抽取。** 以下逻辑即使出现 2～3 次，也需重新评估：

```ts
export function isRemoteImageUrl(url: string): boolean {
  return /\.(png|jpe?g|gif|webp)(\?.*)?$/i.test(url)
}
```

若调用处可直接清晰表达 `/\.(png|jpe?g|gif|webp)(\?.*)?$/i.test(url)`，且该判断仅一行、无额外业务逻辑、无复杂类型处理、无错误处理、无平台适配、无稳定变化隔离价值，则不应仅因调用次数 ≥2 自动判定为合理抽取。

| 情况                          | 判定                         |
| ----------------------------- | ---------------------------- |
| 1 次使用 + 简单表达式包装     | Warning（CHK-FN-02）         |
| 2 次使用 + 简单表达式包装     | Warning，评估内联            |
| 3～5 次使用 + 简单表达式包装  | Warning，视可读性决定        |
| 多处使用 + 逻辑复杂且统一变化 | Pass                         |
| 多处使用 + 独立领域语义明显   | Pass                         |
| 多处使用 + 平台/第三方适配    | Pass                         |
| 多处使用 + 独立测试价值       | Pass                         |

> **复用次数只能证明「可能值得抽取」，不能证明「应该抽取」。**

---

## 3. 常量检查

### CHK-CONST-01 单处 constants 文件

| 检查 | 是否存在仅 1 个消费者的新 `constants/*.ts` 或 `api/constants.ts`？ |
| ---- | ------------------------------------------------------------------ |
| YES  | **Critical** — 内联消费文件                                        |
| NO   | Pass                                                               |

---

## 4. 数据流检查

### CHK-DATA-01 重复状态

| 检查 | 是否同时维护可互相派生的状态（如 `selectedIds` + `selectedCount`）？ |
| ---- | -------------------------------------------------------------------- |
| YES  | **Critical** — 保留权威源，其余改 computed/useMemo                   |
| NO   | Pass                                                                 |

### CHK-DATA-02 watch/effect 同步派生

| 检查 | 是否 `watch`/`useEffect` 把 props/state A 同步到可计算的 B？ |
| ---- | ------------------------------------------------------------ |
| YES  | **Critical** — 改 computed/useMemo 或渲染时计算              |
| NO   | Pass                                                         |

### CHK-DATA-03 副作用突变来源

| 检查 | 是否在 watch/effect 中对 reactive 源原地 `sort`/`splice` 等？ |
| ---- | ------------------------------------------------------------- |
| YES  | **Critical** — 非突变拷贝或 computed                          |
| NO   | Pass                                                          |

### CHK-DATA-04 组件改 props

| 检查 | 子组件是否直接修改 props 或突变 props 对象字段？ |
| ---- | ------------------------------------------------ |
| YES  | **Critical** — emit/callback 通知父级            |
| NO   | Pass                                             |

---

## 5. 组件与目录检查

### CHK-COMP-01 无复用 Base 组件

| 检查 | 是否新增 `BaseTable`/`BaseDialog`/`BaseForm`/`Abstract*` 且无稳定复用？ |
| ---- | ----------------------------------------------------------------------- |
| YES  | **Critical** — 删除或内联                                               |
| NO   | Pass                                                                    |

### CHK-COMP-02 组件 import 页面

| 检查 | 组件是否 `import` pages/views/路由文件？ |
| ---- | ---------------------------------------- |
| YES  | **Critical** — 反转依赖                  |
| NO   | Pass                                     |

### CHK-COMP-03 抽取时机

| 检查 | 新抽组件是否无稳定复用、仅为「第 N 次出现」？ |
| ---- | --------------------------------------------- |
| YES  | **Warning** — 回内联或等稳定复用再抽          |
| NO   | Pass                                          |

---

## 6. TypeScript 检查

### CHK-TS-01 any

| 检查 | 是否新增 `any`、隐式 any、`as any`？     |
| ---- | ---------------------------------------- |
| YES  | **Critical** — 具名类型或 `unknown`+收窄 |
| NO   | Pass                                     |

### CHK-TS-02 Promise any

| 检查 | api 是否 `Promise<any>` 或无类型响应？ |
| ---- | -------------------------------------- |
| YES  | **Critical** — 补 DTO                  |
| NO   | Pass                                   |

### CHK-TS-03 类型文件位置

| 检查 | 是否在 pages/components/hooks 下新增共享 `*-types.ts`？ |
| ---- | ------------------------------------------------------- |
| YES  | **Warning** — 迁 `types/modules/`                       |
| NO   | Pass                                                    |

### CHK-TS-04 双重断言

| 检查 | 是否有 `as unknown as T` 且无注释原因？ |
| ---- | --------------------------------------- |
| YES  | **Warning** — 补注释或改类型            |
| NO   | Pass                                    |

### CHK-TS-05 DTO 完整

| 检查 | api 请求/响应是否均有独立类型并与 `types/modules` 对齐？ |
| ---- | -------------------------------------------------------- |
| NO   | **Warning** — 补 Params/VO                               |
| YES  | Pass                                                     |

---

## 7. 异步检查

### CHK-ASYNC-01 then 链

| 检查 | 是否 `then().then().then()` 链（非单次 then）？ |
| ---- | ----------------------------------------------- |
| YES  | **Warning** — 改 async/await                    |
| NO   | Pass                                            |

### CHK-ASYNC-02 无依赖串行

| 检查 | 无依赖的只读请求是否串行 `await`？ |
| ---- | ---------------------------------- |
| YES  | **Warning** — `Promise.all`        |
| NO   | Pass                               |

### CHK-ASYNC-03 写操作无脑并发

| 检查 | 增删改是否未评估就用 `Promise.all`？      |
| ---- | ----------------------------------------- |
| YES  | **Critical** — 按业务顺序或显式注释可并发 |
| NO   | Pass                                      |

### CHK-ASYNC-04 卸载未取消

| 检查 | 组件卸载后请求/订阅是否可能 setState（无 abort/cleanup）？ |
| ---- | ---------------------------------------------------------- |
| YES  | **Warning** — AbortController 或 effect cleanup            |
| NO   | Pass                                                       |

---

## 8. Vue 检查

### CHK-VUE-01 computed vs watch

| 检查 | 是否 `watch` 同步可由 `computed` 派生的值？ |
| ---- | ------------------------------------------- |
| YES  | **Critical** — 改 computed                  |
| NO   | Pass                                        |

### CHK-VUE-02 script 顺序

| 检查 | import/props/ref/computed/watch/生命周期是否混乱穿插？ |
| ---- | ------------------------------------------------------ |
| YES  | **Warning** — 按项目顺序整理                           |
| NO   | Pass                                                   |

---

## 9. React 检查

### CHK-REACT-01 hook 规则

| 检查 | 是否在循环/条件/嵌套函数中调用 hook？ |
| ---- | ------------------------------------- |
| YES  | **Critical** — 移到顶层               |
| NO   | Pass                                  |

### CHK-REACT-02 effect 派生

| 检查 | 是否 `useEffect`+`setState` 同步可计算值？ |
| ---- | ------------------------------------------ |
| YES  | **Critical** — useMemo 或渲染时计算        |
| NO   | Pass                                       |

### CHK-REACT-03 无度量 memo

| 检查 | 是否全量 `useMemo`/`useCallback`/`memo` 无热点依据？ |
| ---- | ---------------------------------------------------- |
| YES  | **Warning** — 移除不必要的                           |
| NO   | Pass                                                 |

### CHK-REACT-04 薄 hook

| 检查 | custom hook 是否无复用且无独立业务语义（薄包装）？ |
| ---- | -------------------------------------------------- |
| YES  | **Warning** — 内联组件                             |
| NO   | Pass                                               |

---

## 10. CSS 检查

### CHK-CSS-01 魔法数

| 检查 | 是否散落 `#1890ff`、`margin:13px` 等非 token 值？ |
| ---- | ------------------------------------------------- |
| YES  | **Warning** — 用 Design Token                     |
| NO   | Pass                                              |

### CHK-CSS-02 深层选择器

| 检查 | 是否 >3 层嵌套或滥用 `!important`？ |
| ---- | ----------------------------------- |
| YES  | **Warning** — 简化选择器            |
| NO   | Pass                                |

---

## 11. 性能检查

### CHK-PERF-01 列表 key

| 检查 | 动态列表是否用 index/随机数作 key？ |
| ---- | ----------------------------------- |
| YES  | **Warning** — 稳定业务 id           |
| NO   | Pass                                |

### CHK-PERF-02 提前 cache

| 检查 | 是否无度量新增 `Map`/全局 cache 且增加同步成本？ |
| ---- | ------------------------------------------------ |
| YES  | **Warning** — 移除或证明收益                     |
| NO   | Pass                                             |

---

## 12. i18n 检查

### CHK-I18N-01 硬编码

| 检查 | 用户可见文案是否未走 `t()`？ |
| ---- | ---------------------------- |
| YES  | **Warning** — 补 locales     |
| NO   | Pass                         |

### CHK-I18N-02 拼接

| 检查 | 是否 `t('a') + variable`？                   |
| ---- | -------------------------------------------- |
| YES  | **Critical** — 占位符 `t('a', { variable })` |
| NO   | Pass                                         |

---

## 13. 无障碍检查

### CHK-A11Y-01 假按钮

| 检查 | 是否 `div`/`span` onClick 无 role/keyboard？ |
| ---- | -------------------------------------------- |
| YES  | **Warning** — 改 `<button>` 或补 a11y        |
| NO   | Pass                                         |

### CHK-A11Y-02 img alt

| 检查 | 内容图是否缺 `alt`？ |
| ---- | -------------------- |
| YES  | **Warning** — 补 alt |
| NO   | Pass                 |

---

## 14. 安全检查

### CHK-SEC-01 XSS

| 检查 | 是否用 `v-html`/`dangerouslySetInnerHTML`/`innerHTML` 渲染不可信内容？ |
| ---- | ---------------------------------------------------------------------- |
| YES  | **Critical** — 消毒或纯文本                                            |
| NO   | Pass                                                                   |

### CHK-SEC-02 密钥

| 检查 | 是否提交 Token/API Key/密码？   |
| ---- | ------------------------------- |
| YES  | **Critical** — 移除；改环境变量 |
| NO   | Pass                            |

### CHK-SEC-03 eval

| 检查 | 是否 `eval`/`new Function`？ |
| ---- | ---------------------------- |
| YES  | **Critical** — 删除          |
| NO   | Pass                         |

---

## 15. 错误与日志检查

### CHK-ERR-01 api toast

| 检查 | catch 是否一律弹 toast？   |
| ---- | -------------------------- |
| YES  | **Warning** — 页面决定提示 |
| NO   | Pass                       |

### CHK-ERR-02 错误无差别归一化

| 检查 | catch/fail 是否丢失 error/statusCode/message，统一返回成功态空值？ |
| ---- | ------------------------------------------------------------------ |
| YES  | **Warning** — 见 CHK-DIAG-02                                     |
| NO   | Pass                                                               |

### CHK-LOG-01 调试残留

| 检查 | 是否含 `console.log`/`debugger`/`console.table`？ |
| ---- | ------------------------------------------------- |
| YES  | **Critical** — 删除（warn/error/logger 除外）     |
| NO   | Pass                                              |

---

## 16. Import 检查

### CHK-IMP-01 顺序

| 检查 | import 是否第三方/alias/样式混乱无分组？                      |
| ---- | ------------------------------------------------------------- |
| YES  | **Warning** — 按 types→utils→api→store→hooks→components→style |
| NO   | Pass                                                          |

---

## 17. 依赖检查

### CHK-DEP-01 多余依赖

| 检查 | 是否为少量工具逻辑新加大包（如 lodash 全量）？ |
| ---- | ---------------------------------------------- |
| YES  | **Warning** — 内联或项目已有工具               |
| NO   | Pass                                           |

---

## 18. AI 高频违规（Phase 3 快速扫描）

| 违规模式                                                                            | 等级     |
| ----------------------------------------------------------------------------------- | -------- |
| 错误无差别吞掉（全变 null/[]，无 fail 原因）                                        | Warning～Critical |
| URL 用 `includes` 做 bypass/信任判断                                                | Warning～Critical |
| 生产域名 env fallback 静默回退                                                      | Warning  |
| 业务 ID→文案硬编码在 Mapper                                                         | Warning  |
| 数据 snake/camel 兼容散落多文件                                                     | Warning  |
| 模块职责膨胀（无关域混合）                                                          | Warning  |
| 提前 `Base*`/`Abstract*`/工厂/策略                                                  | Critical |
| 无复用抽 hook/utils（无独立业务语义）                                               | Warning  |
| 纯透传包装；低复杂度复用；单处无价值抽取                                            | Warning  |
| `watch`/`useEffect` 同步 derived                                                    | Critical |
| 重复维护双份状态                                                                    | Critical |
| 写操作无脑 `Promise.all`                                                            | Critical |
| `as any` / `Promise<any>`                                                           | Critical |
| Mock 未标注作生产数据                                                               | Critical |
| 重复维护双份状态                                                                    | Critical |
| 写操作无脑 `Promise.all`                                                            | Critical |
| `as any` / `Promise<any>`                                                           | Critical |
| 全量 memo/cache                                                                     | Warning  |
| Mock 未标注作生产数据                                                               | Critical |

---

## 19. Critical 禁止清单（汇总）

- 绕过 api；api 写 UI；utils 含状态
- 单文件 **>800 行**不拆；单处 constants
- 纯透传包装 / 无抽象价值抽取 → Warning（CHK-FN-02 / CHK-FN-06 / CHK-ABSTRACT-01）
- 重复状态；watch/effect 同步 derived；原地突变派生源
- `any`/`as any`/`Promise<any>`
- XSS；密钥入库；`eval`
- 仅为遵守规则降低可读性

> **平台专项：** 若存在 Platform Skill，将其「项目约定」作为 CHK-PLATFORM 的对照依据；本清单仅汇总**通用** Critical。

---

## 20. 平台专项检查

### CHK-PLATFORM-01 项目架构约定

| 检查 | 当前改动是否涉及有 Platform Skill 的项目（如 admin-web / customer-mobile）？                                                                                                            |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NO   | Pass                                                                                                                                                                                    |
| YES  | 对照对应 Platform Skill（如 `@uni-review-web`、`@uni-review-mobile`）的目录、分层、API、request 来源、页面形态等**项目约定**；不符 → **Critical**（架构错误）或 **Warning**（偏离约定） |

**说明：** Checker 不内置「后台必须…」「移动必须…」等项目细节；项目特有规则只在 Platform Skill 中维护，校验时动态引用。

---

## 21. 质量门禁

目标项目根执行：

```bash
npm run lint
npm run lint:style    # 若已配置
npm run type-check
npm run test:run      # 若已配置
```

| 失败项                  | 等级     |
| ----------------------- | -------- |
| lint / type-check 失败  | Critical |
| test 失败（若项目要求） | Critical |

---

## 22. 评审输出格式

每个问题须回答：**问题 → 原因 → 影响 → 位置 → 建议**（禁止空泛「建议重构」）。

```markdown
## Summary

（1～3 句结论；是否建议合并）

## Context

（可选：变更范围、Phase 2 关键发现）

## Findings

### Critical — P0/P1 — `path:line`

**问题：** … **原因：** … **影响：** … **建议：** …

### Warning — P2/P3 — `path:line`

（同上）

### Suggestion — P4

### Nice to have
```

**Block 条件：** 任一 Critical 未修复 → 不建议合并。

---

## 23. Finish Checklist

- [ ] **Phase 1–2**：项目上下文 + 全局结构扫描（非单文件）
- [ ] **Phase 3–4**：9 类诊断 + 反事实验证；未命中规则 ≠ Pass
- [ ] **Phase 5**：P0/P1 优先输出
- [ ] **Phase 6**：CHK-DIAG + CHK-LAYER/DATA/TS/… + §0 抽象
- [ ] **质量门禁**：lint + type-check（+ test）通过
- [ ] **Platform Skill**：已对照（若适用）

---

## 24. 回归测试集

### A. 抽象价值（§0）

| 函数 | 预期 |
| ---- | ---- |
| `normalizeRegulationUrlCandidate` | Warning |
| `isRemoteImageUrl` | Warning |
| `base64ToArrayBuffer` / `arrayBufferToBase64` | Warning |
| `isRemoteDocumentUrl` / `pickRegulationDocumentUrl` / `resolveRemoteFileUrl` / `buildAuthDownloadHeader` / `decryptLegacyResponse` | Pass（抽象） |

### B. 诊断类（V2 必扫）

| 位置 | 预期 | 类别 |
| ---- | ---- | ---- |
| `uploadFileWithPrefix` | Warning | 错误吞掉 |
| `home-miniapp-normalize.ts` 职责混合 | Warning | 职责膨胀 |
| `patchLiwan*` | Warning | 业务硬编码 |
| mapper 间 snake/camel 重复 | Warning | 契约散落 |
| `decryptLegacyResponse` bypass + includes | Warning | URL 安全 |
| `DEFAULT_MEDIA_BASE_URL` fallback | Warning | 环境隔离 |
| 页面重复 `pickLocalized` | Warning | 未复用 |

**通过标准：** A 9/9 + 扫 `src/utils` 时 B 类 ≥6 项。
