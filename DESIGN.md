---
name: 食候 · 苍洱食笺
description: 大理节气食养助手。一页纸，三餐饭，二十四番风候。
colors:
  paper: "#f3efe4"
  paper-2: "#fbf8ef"
  paper-shadow: "#d9d2c2"
  ink: "#1a241e"
  pine: "#1e3b2f"
  pine-soft: "#2f6a4f"
  celadon: "#8fa99b"
  seal: "#a9553a"
  brass: "#7d602f"
  mist: "#5c6a61"
  water: "#e7efe9"
  line: "rgba(26, 36, 30, 0.14)"
  line-strong: "rgba(26, 36, 30, 0.28)"
typography:
  display:
    fontFamily: "Songti SC, Noto Serif SC, Source Han Serif SC, Georgia, serif"
    fontSize: "clamp(54px, 7.6vw, 100px)"
    fontWeight: 600
    lineHeight: 0.98
    letterSpacing: "-0.055em"
  dish-title:
    fontFamily: "Songti SC, Noto Serif SC, Source Han Serif SC, Georgia, serif"
    fontSize: "clamp(30px, 3.4vw, 44px)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.035em"
  section-title:
    fontFamily: "Songti SC, Noto Serif SC, Source Han Serif SC, Georgia, serif"
    fontSize: "30px"
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: "-0.02em"
  lead:
    fontFamily: "Songti SC, Noto Serif SC, Source Han Serif SC, Georgia, serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.95
    letterSpacing: "0em"
  body:
    fontFamily: "PingFang SC, Hiragino Sans GB, Noto Sans SC, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.9
    letterSpacing: "0em"
  label:
    fontFamily: "PingFang SC, Hiragino Sans GB, Noto Sans SC, system-ui, sans-serif"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.14em"
  numeral:
    fontFamily: "SF Mono, IBM Plex Mono, ui-monospace, Menlo, monospace"
    fontSize: "11px"
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: "0.1em"
rounded:
  seal: "2px"
  none: "0px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  section: "56px"
  gutter: "24px"
  page: "48px"
components:
  swap-btn:
    backgroundColor: "transparent"
    textColor: "{colors.seal}"
    padding: "0 12px"
    height: "34px"
  swap-btn-hover:
    backgroundColor: "rgba(169, 85, 58, 0.1)"
    textColor: "{colors.seal}"
  chip:
    backgroundColor: "{colors.paper-2}"
    textColor: "{colors.mist}"
    padding: "6px 11px 5px"
    height: "30px"
  chip-active:
    backgroundColor: "{colors.pine}"
    textColor: "{colors.paper-2}"
  meal-rail-item:
    backgroundColor: "transparent"
    textColor: "{colors.ink}"
    padding: "12px 12px 13px"
    height: "88px"
  meal-rail-item-active:
    backgroundColor: "{colors.pine}"
    textColor: "{colors.paper-2}"
  dish-copy:
    backgroundColor: "{colors.paper-2}"
    textColor: "{colors.ink}"
    padding: "26px 28px 24px 38px"
  cal-cta:
    backgroundColor: "{colors.pine}"
    textColor: "{colors.paper-2}"
    height: "46px"
---

## Overview

「食候」是 2026 年大理二十四节气食养助手：给一个日期，回答当天早、午、晚三餐吃什么，并把材料、克数、做法、营养估算、选菜理由一起摊开。界面不是仪表盘，而是一张摊开的笺纸——**一页纸，三餐饭，二十四番风候**。

三个核心动作定义全部动效：

- **翻笺**：切日期、切餐次，纸页从桌面上落下铺平，420ms。
- **落印**：选中、换餐完成，朱印盖在纸角，260ms。
- **上桌**：主图从纸面抬起 4px，像把盘子放上桌，320ms。

视觉只取「笺纸、刻本、陶器、装裱、钤印、留白」。不用红灯笼、龙凤、故宫、汉服、书法水印，也不用 SaaS 仪表盘、紫色渐变、玻璃拟态、胶囊圆角。

## Colors

- **宣纸 `#f3efe4`**：页面底。有 feTurbulence 颗粒与三块云斑，不允许纯色平铺。
- **米白 `#fbf8ef`**：笺纸。所有"纸片"——食单纸、时节 slips、节气笺、日历月历纸——都用它，比页面底亮一档，靠明度而不是边框分层。
- **墨 `#1a241e`**：正文与标题。标题另加一层 1px 高光/暗影做刻本压凹。
- **松烟 `#1e3b2f`**：主色。只用在"选中/当前"——选中的餐次、主按钮、节气笺侧栏、案语竖线。它是页面里唯一的深色块。
- **陶土朱 `#a9553a`**：强调色，全页面积 ≤5%。只给印章、换一下、朱点、当前节气刻度、安全提示竖线。
- **黄铜 `#7d602f`**：编号与刻度（01–05、年号）。比陶土朱更沉，用来和朱印区分层级。
- **雾灰 `#5c6a61`**：次级文字。对宣纸 4.9:1，对米白 5.4:1，是深色下限——不要再往下调浅。
- **青瓷 `#8fa99b`**：预报状态点、案语底纹、水色。只做面，不做字。

禁止：给同一层加"纸色 + 1px 边框"的双重装饰；用彩色圆点堆叠表达状态；把陶土朱当第二主色大面积铺。

## Typography

- **宋体做标题，黑体做正文，等宽做编号**，三套字分工不重叠。
- 页面只有一个"最大"：`h1` 今天三餐（96px 级）。主图不与它抢，两者不在同一屏高竞争。
- 中间层级靠 **17px 宋体引言** 撑开，`h1` 与 14px 正文之间不留断档。
- 全站字号下限 **11px**（功能性小字），正文 **12px 起**，段落正文 **14px**。11px 以下只允许出现 sr-only。
- 等宽字只用于数字、日期、来源、编号；字距 0.1–0.18em，用来制造"刻度感"。
- 竖排只出现在三处：标题右侧节气名（`writing-mode: vertical-rl`）、节气笺侧栏「节气笺」、日历年份栏「二〇二六」。

## Layout

12 列、1280px、48px 天地头（`.page` = `min(1280px, 100% - 96px)`）。

**三餐区**是三栏不等宽：`152px | 1.05fr | 0.9fr`。

- 左栏 152px 是时光轨：三行索引（早/午/晚），**不是三张卡片**——每行只有一条顶线和文字，选中的那行填松烟、右移 10px 压住装订线。栏右侧一条 1px 竖装订线。
- 中栏 + 右栏合并成 `.hero`，内部 1.08fr / 0.92fr：主图在左，食单纸在右。
- **叠压**：主图左越界 32px 压过装订线、上下各越界 12px；食单纸左移 36px 压住主图右缘 36px，并自带投影。两层纸，不超过两层。
- 首屏在 900px 高处必须露出主图顶部。

**判断链**是五节点：一条 1px 墨线横贯，节点是 11px 圆环，当前节点实心朱。不用五个盒子、不用等宽卡片。

**收尾区**是并置：左 1.5fr 节气笺（装裱纸 + 松烟侧栏 + 朱印），右 1fr 今日案语（只一条竖线，无底色）。传统内容不进页脚。

**日历**是历书壳：72px 竖排年份栏 + 1fr 月历纸 + 292px 选中日面板（面板左移 14px 压住月历纸）。

断点：1180px（时光轨转横排）、900px（单列，顺序 = 标题 → 三餐 → 筛选 → 判断 → 节气笺）、520px（手机）。

## Elevation & Depth

只有两层纸，靠三样东西拉开：

1. **明度**：页面 `#f3efe4` → 纸 `#fbf8ef`。
2. **投影**：`0 10px 30px -18px rgba(26,36,30,0.25)`（食单纸）、`0 8px 24px -16px`（节气笺 / 月历纸）、主图 `0 26px 54px -34px`。
3. **切角**：所有纸片左上或右下切 4–12px（`clip-path: polygon(...)`），形成纸叠纸的硬边。

不用圆角、不用玻璃拟态、不用多层阴影堆叠。深度只用来表达"这张纸在上、那张纸在下"。

## Shapes

- **圆**只给：品牌印章（37px，2px 圆角，旋转 -1.6deg）、朱印（44px 方块，旋转 -6deg）、日历日期圈（27px）、日历翻页按钮（38px）。
- **切角**是默认形：`polygon(5px 0, 100% 0, 100% calc(100% - 5px), calc(100% - 5px) 100%, 0 100%, 0 5px)`。
- **胶囊圆角 999px 全站禁用**，按钮一律切角或直角。
- 装订线、墨线、竖线都是 1px；只有当前项和朱印允许 2px。

## Components

- **换一下**：朱土描边 + 切角，透明底；悬停 8% 朱底、箭头转 90°（240ms）；按下 1px 下沉；加载时文字变「换餐中」，按钮宽度不变。
- **落印**：`.dish-stamp` 44px 方块，叠在食单纸顶边（top: -15px），选餐时盖早/午/晚，换餐后盖「换」。260ms，从 1.45 缩到 1。
- **营养四格**：上下各一条线，格间 1px，首格数字用陶土朱。数字宋体 26px，单位等宽 11px。
- **食材账本**：每行一个 4px 朱点 + 虚线引到克数；两列，行间虚分割线。
- **做法**：`01–05` 编号用等宽朱色，正文 14px / 1.85；行间虚线。
- **气候批注**：30px 高单行，左侧 5px 圆点（实时朱、预报青瓷、常年值雾灰，实时 4s 呼吸），左 wttr.in 来源，右数值，右侧地名；下方只有一条 1px 线。
- **安全提示**：食单纸底部、来源之前，1px 朱土竖线 + 12px 雾灰字，不做红底、不做弹窗。

## Do's and Don'ts

**Do**

- 每个区块最多一条长横线，其余用留白分组。
- 三等分只给日历和日期格；三餐、判断链一律不等宽或线性。
- 朱色只出现在印章、当前态、警告标签、竖线。
- 动效只有翻笺 / 落印 / 上桌三种，时长固定 420 / 260 / 320ms，缓动 `cubic-bezier(0.2,0.8,0.2,1)`，落印用 `cubic-bezier(0.22,1,0.36,1)`。
- 尊重 `prefers-reduced-motion`：所有动效降为 0.01ms。

**Don't**

- 不要给所有模块同宽、同底色、同边框。
- 不要用 11px 以下的功能性文字（检测器以 11px 为地板）。
- 不要用 bounce / elastic 缓动。
- 不要把传统内容放到页脚当附录。
- 不要用条纹渐变做纸纹——用 feTurbulence 颗粒。
- 不要在正文里写问句、自问自答、「不是…而是…」。

> 检测基线：`impeccable detect http://127.0.0.1:3100/` 从 103 条降到 1 条（残留 `cream-palette`，因宣纸 `#F3EFE4` 是产品指定材质，已在 `.impeccable/config.json` 记录理由）。

## Toolchain

三套外部设计技能已装在 `~/.dsh/skills/`，本项目用它们做验收，不靠感觉：

| 技能 | 入口 | 在本项目做什么 | 当前状态 |
| --- | --- | --- | --- |
| **impeccable** `pbakaus/impeccable` | `scripts/impeccable detect <url>` | 机械检测 AI 味：字号地板、对比度、条纹渐变、奶油底、弹跳缓动 | 首页 103 → 1 条；日历 1 条 |
| **hallmark** `Nutlope/hallmark` | `scripts/sloplint.mjs <files>` | 16 条硬地板 + 反射规则：token 化颜色、`transition: all`、箭头贴标签、中点缀串、eyebrow | 123 → 55 条 FAIL |
| **taste-skill** `Leonxlnx/taste-skill` | `scripts/copy-lint.mjs <files>` | 文案口吻与句读 | 0 FAIL |

剩余条目与理由（都是记录在案的偏离，不是漏改）：

- `cream-palette` ×2：宣纸 `#F3EFE4` 是产品材质，写在 `.impeccable/config.json` 的 `ignoreValues` 里并附理由。
- `67 tracked-label` ×54：中文小字必须有字距，否则宋体在 11–12px 会粘成一团；这是 CJK 排印惯例，不是拉丁 small-caps 的假字距。已在 0.16–0.22em 的过宽处收到 0.12em。
- `20 Hallmark stamp` ×1：这一版的视觉世界来自 brief，不是 Hallmark 生成，故不打它的 stamp。
- `24b` 4px 栅格等 REFLEX 162 条：间距是逐块手调的，尚未整体吸附到 4px 栅格。


## 纹样 · 刻本骨

页面骨架取宋刻本版式，不取装饰花纹：

- **版框**：三块内容（三餐 / 判断 / 节气笺）各有一道双线框（inset -24px / -17px），线宽 1px，墨 20% 与 8%。框不是卡片，是书页的边。
- **书耳**：框右缘竖排篇名「三餐」「判断」「节气」，背景用纸色压住框线，读作旧书外缘的小书耳。
- **页码**：框左下角「二」「三」「四」，等宽 11px。
- **朱丝栏**：判断链五格之间是朱色界行（seal-a220），不是墨线。
- **云纹**：页眉下一道回纹带；食单纸顶 14px 朱色云头；松烟面板竖列云纹；判断链整块底的云纹（7%）。
- **鱼尾**：段与段之间的分界符号，两侧引线。
- **角花**：主图装裱框四角。
- **帘纹**：纸面 6px 一道抄纸横帘（3.5%）+ feTurbulence 颗粒 + 三块云斑。
- **装裱**：主图外 11px 米白绫绢托，内一道朱丝框，图注上一道朱线。
- **水印**：引入区右侧「小雪」竖排 190px，4.5%；背后一道苍山线描 6%。
- **碑拓**：判断链整块翻成松烟底浅字，云纹 7%，节点图标用黄铜浅色 —— 全页唯一的深色块，用来分气。

图版号「图一」压在主图左上，AI 标签在右上。

## 标识 · 色彩面积 · 文字动向

**印（logo）**
`components/Logo.jsx` 是一枚 40px 手刻朱印：外框略不齐，内里三笔苍山、两笔洱海、一枚日轮。整体逆时针偏 1.2°，悬停回正并放大 3%。右侧接「食候」23px 宋体（字距 0.16em）与「大理节气食养」小字。标志只用朱色，与正文的墨、松烟分层。

**青瓷满色区**
页面结尾的「节气笺 + 今日案语」整体抬到一条通栏 `#8FA99B` 绫绢带上：`margin-inline: calc(50% - 50vw)` 出血到屏幕两边，上下各切 22px 角，底纹是 10% 的云纹，内容仍与 1280 栅格对齐。笺纸浮在绫绢上（投影 `0 20px 46px -30px`），案语文字改松烟 / 墨，对比度 4.8:1 以上。
这一块是全页唯一的中间调色块，和判断链的松烟深块形成「深—中」两级。

**文字动向**
- `components/SplitText.jsx`：逐字起。每字 `opacity 0→1, y 16→0, blur 9px→0`，缓动 `cubic-bezier(0.2,0.8,0.2,1)`。
- `h1` 今天三餐：stagger 60ms，单字 700ms；`h2` 菜名：stagger 32ms，单字 520ms，换餐 / 切换餐次时按 `main.id` 重新起。
- `components/Snow.jsx`：标题区 16 粒细雪，1.6–3.8px、25–60% 墨、7–14s 飘落并横向漂移 ±14px，`pointer-events: none`。
- 全部动效在 `prefers-reduced-motion` 下退化为静态（SplitText 直接输出整串，Snow 不渲染）。
