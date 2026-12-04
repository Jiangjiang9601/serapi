# Serapi Tag 视觉与交互规范

> 状态：设计稿方向已收敛为 **Quiet Glass**，尚未接入应用代码；用户仍可在实现前调整视觉。
>
> 适用范围：Electron workspace 的 TM/TB 详情、编辑框内联 Tag、片段插入与整句插入。
>
> 关联文档：[桌面端UI规范.md](../桌面端UI规范.md)（PyQt6/Acrylic 历史基线）、[MUST_DO.md](MUST_DO.md)、[P0_GUARD_INDEX.md](P0_GUARD_INDEX.md)、[DEV_PITFALLS_AND_TASTE.md](DEV_PITFALLS_AND_TASTE.md)。
>
> 预览：[tag-display-preview.html](tag-display-preview.html) · [tag-display-preview.png](tag-display-preview.png)

---

## 1. 核心原则

1. **Tag 是原子图形，不是可拆分的文本。**
2. **用户选区优先。** 工具不自动扩选、不自动补全、不因为“看起来不完整”直接拒绝。
3. **原文没有的 Tag，不写入译文。**
4. **颜色是索引，不是装饰。** 配对色只用于识别同一对开/闭 Tag。
5. **闭合 Tag 保留完整身份。** 不可只显示 `/` 或隐藏名称。
6. **玻璃只用于小表面。** 大面板和编辑区不做实时全屏 blur。
7. **不制造抖动。** 输入、滚动、切段不能让 Tag 闪烁或改变布局。

---

## 2. 视觉语言：Quiet Glass

### 2.1 总体

- 中性、克制、精确，接近 Apple / Figma 的桌面工具感；
- 浅色暖中性底 + 轻 Acrylic 光感；
- 不使用彩虹 Tag、霓虹、强渐变、发光边框；
- Tag 本体是浅磨砂胶囊，颜色只留在左侧 **2px 色轨**；
- hover / 键盘聚焦时成对点亮，而不是全部常亮。

### 2.2 结构

```text
┌─ 2px pair rail
│  ┌─ depth ticks (1–3)
│  │  ┌─ name / value
│  │  │
▌  ▏▎  size 14
```

- **pair rail**：同一对开/闭 Tag 共用一个低饱和强调色；颜色按 Tag 名称稳定映射，规则色优先，同对共享，不能每次渲染随机换色；
- **depth ticks**：1 / 2 / 3 根中性细竖线，表示嵌套深度；
- **open Tag**：浅玻璃底 + 内侧高光 + 轻阴影；
- **close Tag**：更轻的底、虚线/细边，保留完整标签名；
- **newline**：只有真正的换行 Tag 使用 `↵`；普通闭合 Tag 不能使用 `↵` 或 `/` 代替。

### 2.3 建议 token

> 具体色值需按主题 token 落地；以下为方向，不要在组件里散落硬编码。

| Token | 用途 |
|---|---|
| `--tag-pair-size` / `--tag-pair-font` / `--tag-pair-align` | 配对色；同对共享 |
| `--tag-surface` | 中性玻璃底 |
| `--tag-surface-close` | 闭 Tag 更轻的底 |
| `--tag-border` | 细亮边 |
| `--tag-rail` | 左侧 2px 色轨 |
| `--tag-depth` | 嵌套深度刻度 |
| `--tag-focus-ring` | 键盘 focus 环 |
| `--tag-newline` | `↵` 标记 |

### 2.4 禁止

- 闭合 Tag 只显示 `/`；
- 隐藏闭合 Tag 的完整名称；
- 用 emoji 当结构图标；
- 给每颗 Tag 加大面积 blur；
- 用高饱和色铺满整个 Tag；
- 用 tag 颜色作为唯一信息，不保留完整文本/深度线。

---

## 3. 展示模式

### 3.1 TM/TB 详情：full

- 原文和译文都从 token 渲染；
- 有 `srcTokens` / `tgtTokens` 用 token，缺失才回退纯文本；
- 开 Tag：名称 + 值（来自 memoQ `displaytext` / 已归一化显示值）；
- 闭 Tag：完整闭合形态；
- 同一对开/闭 Tag 共用 rail；
- hover / Tab 聚焦成对点亮；
- 标题/`title` 可看原始 Tag 与属性；
- 不使用 `mq:*` 原始名作为面向人的默认文案。

### 3.2 编辑框：compact

- 与 TM 详情共用同一 token 语言；
- 更小高度、更少信息，不显示完整值；
- 闭 Tag 仍保留完整名称；
- hover / 聚焦看完整属性；
- 不改变 token 数据、光标、选区；
- 不给每颗 Tag 开 `backdrop-filter`；
- 用静态半透明 + 内侧高光 + 轻阴影模拟玻璃。

### 3.3 显示值与原始值

- 面向人的名称优先 memoQ `displaytext`；
- 无 displaytext 时用标签名；
- 闭合 Tag 必须有完整闭合身份；
- `mq:*` 原始名只用于内部 API、调试日志和必须匹配模式的高级规则输入。

---

## 4. Tag 插入语义

### 4.1 原子选区

- Tag 在 UI 中是一个整体图形；
- 选区覆盖到它，整个 token 写入；
- 选区没覆盖，不写入；
- 不允许“只写半个 Tag”；
- 不自动扩选到完整 Tag 对；
- 不自动补全未选中的开/闭 Tag；
- 用户选错由用户承担，合法性交给 memoQ 校验。

### 4.2 原文校验

- 当前原文存在同类/同空值 Tag，才写入该 Tag；
- 原文没有，直接不写；
- 同类空值 Tag 不要求和原文位置逐行对齐；
- 多行 newline tag 不要求和原文一一对齐。

### 4.3 片段与整句

- 整句插入和选区片段插入共用同一条 token 路径；
- 不再用 `selection.toString()` 这种纯文本路径；
- 从 DOM 选区映射回 token range；
- 选区两端落在 Tag 图形内时，按整个 Tag 处理；
- 覆盖范围由用户在**当前译文**的选区决定；
- caret 插入；有选区则替换选区；
- 跨行按 newline token 拆行，不默认整段覆盖。

### 4.4 P0-06

- 对齐原文的空目标行不得生成尾部换行 Tag；
- 写前后对比行数/tag 数；
- 插入、拆分、合并都必须保持换行 Tag 不丢不多。

### 4.5 需要补的守卫

- token slice 单测：整句 / 片段 / 半 Tag 选区；
- source tag 存在/不存在；
- 多行 newline；
- 目标 caret/选区两种插入；
- P0-06 行数/tag 数回归；
- 真机 E164：TM 多行 Tag 插入、片段插入、闭 Tag 完整性。

---

## 5. 玻璃与性能边界

- 页面底层可以有一层静态 Acrylic；
- 大卡片/编辑区保持薄透但静态的层级；
- 玻璃集中在 Tag、按钮、小浮层；
- 不在大面板上叠多层 `backdrop-filter`；
- 编辑框 Tag 默认只做半透明 + 高光 + 轻阴影；
- 只有 hover/focus 的 Tag 或详情中少量 Tag 才考虑真实 blur；
- 背景/主题变化不能让 Tag 对比度掉到不可读。

---

## 6. 可访问性

- 所有交互 Tag 可 Tab 聚焦；
- focus ring 可见，不能只靠 hover；
- `title` 或可访问名称包含完整 Tag 信息；
- 颜色不是唯一信息载体：完整名称、rail、depth 至少保留两种；
- 支持 `prefers-reduced-motion`；
- 深浅主题都要检查对比度；
- 不使用纯 emoji 作为语义图标。

---

## 7. 实现顺序

1. 抽统一 token renderer；
2. TM/TB 详情 full 模式（先只读展示，不动插入）；
3. 编辑框 compact 模式；
4. token-aware 片段插入 + 原文校验 + 跨行拆行；
5. 补守卫、E164 真机；
6. 最后才讨论真实 blur / 动效增强。

---

## 8. 当前不做

- 不为了“结构合法”自动补齐开/闭 Tag；
- 不把 Tag 拆成文本；
- 不把闭合 Tag 简化为 `/`；
- 不给编辑框每颗 Tag 加实时 blur；
- 不在没有用户确认前改应用代码。
