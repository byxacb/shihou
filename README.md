# 食候 · 苍洱食笺

> 二十四节气的素食食养助手 —— 看今天该吃什么，为什么这么吃，然后把它变成一张能发出去的卡。

第二届数智乡建黑客松（大理站）参赛作品 · 赛道：农业科技与低碳生活

一个把 **节气食养 · 打卡陪伴 · 创意食谱市集** 串在一起的全素饮食应用。技术上是 Next.js 全栈，钱和身份挂在乡建 DAO 的稻米积分上。

![首页](docs/shots/desktop.jpg)

---

## 它解决什么

大理的素食者有两个具体的麻烦：

1. **不知道今天该吃什么。** 节气、天气、身体状况、忌口，四件事凑在一起，没有一个工具会替你算。
2. **自己发明的素菜无处安放。** 做出来好吃，但市面上没有这道菜，也没有地方给它一个位置、一个价格。

食候对第一个问题给一份「有理由的三餐」，对第二个问题给一个「能标价的食谱广场」。

---

## 功能

### 一、今天三餐

每天一份早餐／午餐／晚餐，每餐是一道完整的菜：食材带克数、做法分步、营养可查。

- 365 天预生成食单（`data/days-2026.json`），按 24 节气与大理当季食材排布
- 三餐必须早中晚齐全，缺一餐就不算生成成功
- 食材来自带营养库的 60 种当季作物，每 100g 有 10 项营养值

### 二、跟它说你想吃什么

输入框支持打字或语音（Web Speech API，zh-CN）。说什么都行：

> 想吃土豆，偏辣，拌米饭 ｜ 今天有点上火，想吃清淡一点 ｜ 最近有点虚，想吃点温补的

处理链路：

```
你那句话
 → normalizeWant() 归一地方叫法（土豆→洋芋、西红柿→番茄）
 → candidatesFor() 从菜库与真实菜谱里挑出每餐 10 道最贴近的
 → DeepSeek proposeDishes()，提示词约束「优先用真菜名、素改保留原型、三餐必须齐」
 → cleanDish() 逐餐校验，缺哪餐用菜谱库补
 → 出餐 + 页面上回显「按『…』配的」
```

模型第一次少给餐时会用精简请求重试一次；再不行就从菜谱库补，不会静默退回默认食单。

![想吃](docs/shots/desktop.jpg)

### 三、把判断讲清楚

每餐下方一条五步判断链：**天气 → 节气 → 身体 → 食材 → 这一餐**。每一步都写清楚依据，不是黑箱推荐。

### 四、节气笺

青瓷带里的当季说明与本日案语：这个节气大理在吃什么、为什么这么配。文案来自本地知识库，不联网。

### 五、打卡与分享卡

- 月历圈日历，打卡点亮当天，连续天数自己算
- 七天挑战：连续 7 天可领 10 稻米（`lib/challenge.js`）
- 打卡后可生成**分享卡**：装裱大图、菜名、二维码、朱印，一键导出 PNG 或发到乡建 DAO
- 卡片有自己的独立页 `/card/<date>`，转发出去别人直接能看

![打卡](docs/shots/checkin.jpg)

![分享卡](docs/shots/share-card.jpg)

### 六、自己记三餐

某天没按推荐吃？三行就能记：餐次、照片、菜名、备注。记完的日期，分享卡会换成你自己的菜。

### 七、菜谱库

`/dishes` —— 60 道全素菜谱，带食材、调料、步骤、热量。

来源：抓取开源菜谱项目 [Anduin2017/HowToCook](https://github.com/Anduin2017/HowToCook) 的 173 篇 Markdown，解析出菜名、食材、调料、步骤，按全素标准（去肉禽鱼虾蛋奶）筛出 60 道。

![菜谱库](docs/shots/dishes.jpg)

### 八、创意食谱广场

`/market` —— 大家自己发明的素菜，可以免费公开，也可以标价换稻米。

三个板块：**大广场** / **我的作品** / **我的收藏**。

发布要填：菜名、成品照（手机直出即可，前端自动压到长边 1600）、食材、做法、价格（免费 或 1–999 稻米）。

![广场](docs/shots/market.jpg)

### 九、喜欢、收藏、删除权

- 每道菜可被喜欢、被收藏，计数实时更新
- 收藏进自己的收藏集
- 作者能删自己的作品（按设备签名 cookie 校验），别人删不了

### 十、用稻米换做法

- 食材免费看，**做法锁着**
- 点「用 N 稻米解锁做法」→ 乡建 DAO 积分收银台 → 付款 → 回跳核单 → 自动解锁
- 免费公开的菜直接显示做法，没有解锁按钮

核单六项：`id / external_order_id / point_id / amount / status === succeeded / transaction_id`。金额只认服务端记录的商品价，URL 里带的 `amount` 一律忽略。

收银台没回跳也不怕：详情页有「已经付过了？点这里查」，直接向 Rice 查单补交付；服务端另有 `/api/pay/reconcile` 扫描挂起订单。

### 十一、食谱卡

每道创意菜都能生成一张卡：4:3 成品大图、菜名、作者、食材、价格、二维码、朱印。可保存图片、复制链接、一键发到乡建 DAO。

![食谱卡](docs/shots/recipe-card.jpg)

---

## 技术栈

| 层 | 选型 |
| --- | --- |
| 框架 | Next.js 16.4（App Router, Turbopack）+ React 19 |
| 样式 | 手写 CSS（约 1900 行），宣纸／墨／青瓷／朱土一套 token，无 UI 库 |
| 动效 | Motion 14，尊重 `prefers-reduced-motion` |
| 模型 | DeepSeek `deepseek-flash`（配餐推理） |
| 图片 | 前端 canvas 压缩 + 本地存储，`/api/uploads/[name]` 直出 |
| 身份 | OAuth 2.0 + PKCE(S256)，HMAC 签名 HttpOnly cookie，无数据库 |
| 支付 | 乡建 DAO Rice 积分（`/v1/payment-intents`） |
| 数据 | 纯 JSON 文件（`data/*.json`），单机可跑 |

---

## 本地运行

```bash
pnpm install
cp .env.example .env.local   # 填 DeepSeek 与乡建 DAO 的凭证
pnpm build && pnpm start -p 3100
```

打开 <http://localhost:3100>。

### 环境变量

| 变量 | 用途 |
| --- | --- |
| `DEEPSEEK_API_KEY` | 配餐推理 |
| `XJDAO_CLIENT_ID` / `XJDAO_CLIENT_SECRET` | 乡建 DAO 登录 |
| `XJDAO_SCOPE` | 默认 `identity profile posts:write` |
| `SESSION_SECRET` | cookie 签名 |
| `RICE_PAYMENT_KEY` / `RICE_POINT_ID` / `RICE_PAYEE_ACCOUNT_ID` | 稻米收款 |
| `ARK_API_KEY` | 食单配图（可选，缺了走占位图） |

---

## 目录

```
app/
  page.js              今天三餐
  calendar/            全年日历
  card/[date]/         分享卡独立页
  dishes/              菜谱库
  market/              创意食谱广场 + 详情
  api/
    recommend/         配餐（want 参数触发模型）
    market/            广场增删查、喜欢、收藏
    pay/               建单、回跳核单、手动查单、后台补单
    upload/ uploads/   图片上传与直出
    auth/xjdao/        授权、回调、会话
    share/             发帖到乡建 DAO
    qr/                二维码
components/            Today / Checkin / ShareCard / RecipeCard / MarketClient …
lib/                   deepseek / dishes / market / social / orders / rice / auth
data/                  days-2026.json · recipes.json · dish-names.json · food.json
docs/                  设计文档、集成笔记、测试菜谱
scripts/              seed_market.mjs · scrape_douguo.mjs
```

---

## 设计

宣纸底 `#f3efe4`、墨 `#1a241e`、松烟 `#1e3b2f`、青瓷 `#8fa99b`、陶土朱 `#a9553a`、黄铜 `#7d602f`。

没有圆角胶囊，没有卡片阴影，分隔用细线、云纹、鱼尾、碑拓；朱色只占画面的极小比例，用在印章和关键动作上。

细节见 [DESIGN.md](DESIGN.md)。

---

## 已知限制

- **支付只跑通过「建单 → 收银台 → 查单 → 解锁」全链路，没做过一次真实付款**（需要带稻米余额的账号）
- 钱进「食候」一个收款钱包，**作者不分账**
- 解锁记录在签名 cookie 里，没有服务端购买台账；换设备会丢
- 广场存储在单机 JSON 文件，没有并发事务
- 发帖到乡建 DAO 需要 `posts:write`，演示账号没有这个权限

---

## 数据来源

- 菜谱：[Anduin2017/HowToCook](https://github.com/Anduin2017/HowToCook)
- 营养：中国食物成分表（每 100g）
- 节气：二十四节气通用历法 + 大理本地物候笔记

---

## 许可

MIT
