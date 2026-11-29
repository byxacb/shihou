# 打卡 · 分享卡 · 部署

## 一、打卡

- 组件：`components/Checkin.jsx`，存储：`lib/checkins.js`（`localStorage` 键 `shihou.checkins.v1`）。
- 一页月历，每天一枚 36px 圆圈：打过卡的填朱土、数字反白、内圈留 2.5px 纸色像钤印的边框；今天加 2px 松烟描边；未来日改虚线；选中日外面套一圈虚线。
- 左侧是连续天数（78px 宋体朱色）、累计与本月数。
- 点「打今天的卡」落一枚「已」字朱印（260ms，ease-out），按钮转成「今天已打卡」；再点一次撤卡。
- 数据只在本机，不传服务端。

## 二、分享卡

`components/ShareCard.jsx`，760 宽（移动端自适应到 350），导出 2 倍图。

结构：双线版框 → 页眉「食候　苍洱食笺 / 小雪　第 8 天」→ 云纹线 → 大日期 → 一句话营养 → 三张菜图（早/午/晚各带一枚方形印角标，下接菜名与 kcal）→ 鱼尾 → 三格统计（连续 / 累计 / 今日 kcal）→ 二维码 + 朱印「食候」→ 细线 + 「大理　二十四番风候　·　11 月 29 日」。

- 二维码指向 `/?date=YYYY-MM-DD`，由 `/api/qr`（`qrcode` 库）现场生成 SVG，透明底、墨色点。
- 「保存图片」用 `html-to-image` 的 `toPng`，2 倍像素，导出名 `食候-YYYY-MM-DD.png`。
- 「复制链接」复制同一地址。
- 「发到乡建 DAO」走 `POST /api/share` → `{XJDAO_API_ORIGIN}/v1/posts`，幂等键现生成；未登录跳授权，登录但没有 `posts:write` 时提示去重新授权。

分享文案：`食候 ｜ 2026-11-29 小雪第 8 天｜今日三餐全素：早 …；午 …；晚 …。合计 1177 kcal，连续打卡 N 天。`

## 三、部署

### 临时 HTTPS（现在就能用）

本机 `pnpm start` 跑在 :3100，用 Cloudflare 快速隧道换一个公网 HTTPS 地址：

```bash
cloudflared tunnel --url http://localhost:3100
```

拿到 `https://<随机>.trycloudflare.com`。这个地址随进程生死，只适合演示与联调，不能用于 xjdao 正式登记。

### 已上线的公网地址（临时）

```
https://turning-cars-purposes-productivity.trycloudflare.com
```

由 `cloudflared tunnel --url http://localhost:3100` 提供，指向本机 3100 端口。已实测：首页 200 并在浏览器完整渲染（月历 30 枚圈、打卡按钮、分享卡、稻米登录）；`/api/auth/session` 正常，演示登录在 HTTPS 下写入 `Secure` cookie 并回到公网域名；`/api/qr` 200。

**这个地址随 cloudflared 进程生死，不能用于 xjdao 正式登记**，只用来演示和截图。试过 `serveo.net`（对浏览器弹 Browser Warning 拦截页，二维码扫进去先看到警告）和 `localhost.run`（502），最后用 cloudflared。

### 正式部署（Vercel）

`vercel.json` 已就位（`framework: nextjs`、`pnpm build`、`hkg1`）。

```bash
npx vercel login
npx vercel --prod
```

环境变量在 Vercel 项目设置里补齐（值同 `.env.local`）：

| 变量 | 说明 |
| --- | --- |
| `DEEPSEEK_API_KEY` / `DEEPSEEK_BASE_URL` / `DEEPSEEK_MODEL` | 三餐生成与换菜 |
| `DOUBAO_API_KEY` / `DOUBAO_BASE_URL` / `DOUBAO_IMAGE_MODEL` | 菜品图 |
| `XJDAO_CLIENT_ID` / `XJDAO_CLIENT_SECRET` | 稻米登录（登记后才有） |
| `XJDAO_REDIRECT_URI` | `https://<域名>/api/auth/xjdao/callback` |
| `XJDAO_SCOPE` | `identity profile posts:write` |
| `AUTH_SECRET` | 会话签名密钥，32 字节以上随机串 |

### 登记回调

部署拿到稳定域名后，把 `https://<域名>/api/auth/xjdao/callback` 报给 xjdao 管理员，权限申请 `identity profile posts:write`。登记完把 `client_id` / `client_secret` 填进 Vercel 环境变量，重新部署一次即可。

### 注意

- 会话是签名 cookie，不落库，serverless 下可直接用。
- `html-to-image` 与 `qrcode` 都是纯 JS，无需额外运行时。
- `data/days-2026.json` 打包进服务端，5MB 左右，Vercel 允许。

## 四、两套版式

同一套 CSS，按断点切换，不是另写一套。

| 断点 | 版式 |
| --- | --- |
| > 1180 | 三餐三栏（时光轨 \| 主图 \| 食单纸）；版框、书耳、页码全开 |
| 901–1180 | 时光轨转横排；日历左栏收起 |
| ≤ 900 | 单列。版序：标题 → 三餐 → 打卡 → 筛选 → 判断 → 节气笺 → 底注；版框隐藏；分享卡从顶部排 |
| ≤ 520 | 顶栏只留印章；品牌副标题收起；节气大 watermark 关闭；打卡格 30px |

移动端专门处理过的地方：

- **版序**：\`.checkin\` 与 \`.celadon-band\` 原来没有 \`order\`，在 \`main\` 的 flex 里默认排到最前，手机上会先看到打卡再看到标题。已显式给 1–7。
- **分享卡**：原来 \`place-items: center\`，卡片比屏高时上半截够不着；改成 \`align-items: start\` + 顶部内边距，关闭按钮改 \`position: fixed\`，操作条 \`position: sticky\` 贴在底部。
- **顶栏**：≤520 时账号只留 21px 印章（\`aria-label\` 补了「登录稻米账号」），品牌副标题收起，给导航让位。
- **安全区**：\`viewport-fit=cover\` + 页脚 \`env(safe-area-inset-bottom)\`，避开 iPhone 底部横条。
- **装饰**：苍山线描在窄屏必被裁，直接 \`display: none\`；点按高亮 \`-webkit-tap-highlight-color: transparent\`。

实测 360 / 390 / 430 三档：\`scrollWidth\` 均等于视口宽，\`main\` 内无元素越界。

## 五、稻米收款（已接通）

### 实际拿到的凭证

登记出来的是**收款应用**，不是登录客户端。两者在 xjdao 是两条线：

| 用途 | 凭证 | 现状 |
| --- | --- | --- |
| 收稻米积分 | 应用 ID、积分 ID、收款钱包 ID、`RICE_PAYMENT_KEY` | ✅ 已接通并实测出单 |
| 稻米账号登录 | `client_id`、`client_secret` | ❌ 还没登记，登录页仍是「待登记」 |

### 配置

`.env.local`（不进仓库）：

```
RICE_API_BASE_URL=https://xjdao.net
RICE_CHECKOUT_ORIGIN=https://xjdao.net
RICE_APP_ID=<应用 ID>
RICE_POINT_ID=<积分 ID>
RICE_PAYEE_ACCOUNT_ID=<收款钱包 ID>
RICE_PAYMENT_KEY=<密钥>
```

密钥只在服务端读，构建产物里搜 `rice_pay_` 命中 0 次。

### 流程

1. 页脚「支持食候 · 10 稻米」→ `POST /api/pay/start`
2. 服务端 `POST {RICE_API_BASE_URL}/v1/payment-intents`，`{external_order_id: shihou-<ts>-<rand>, amount: "10"}`
3. 校验 `checkout_url` 的 origin 与 `/point-checkout/` 前缀，303 跳收银台；同时写 `shihou_rice` 签名 cookie（pid / ext / amt / exp 30 分钟）
4. Rice 回跳 `?rice_order_id=<id>` → `GET /v1/payment-intents/{id}` 查单
5. 六项核对：`id`、`external_order_id`、`point_id`、`amount`、`status === "succeeded"`、`transaction_id` 非空
6. 通过则显示「收到 10 稻米 + 交易号」，清 cookie

### 返回地址的坑

登记时填的返回地址是 `…/api/auth/xjdao/callback`，那是登录回调。为了不改登记，回调路由里先判断 `rice_order_id`：有就转给支付回跳，没有才走 OAuth。两条路都通。

如果之后能改登记，建议改成 `https://<域名>/api/pay/return`，职责更清楚。

### 实测

- `POST /v1/payment-intents` → **201**，`point_id` 与登记一致，`checkout_url` 打开 **200**
- 未付款回跳 → 「还没付款 · status pending · amount 10」
- 登录回调带 `rice_order_id` → 同样进支付结果页，不再报「授权请求已过期」

## 六、这个库能覆盖到哪一步

四份指南，正好对应你要的四件事：

| 想做的 | 指南 | 接口 | 需要的凭证 | 谁来办 | 现状 |
| --- | --- | --- | --- | --- | --- |
| 用户登录 | `xjdao-oauth-login.md` | `GET /oauth/authorize` · `POST /api/oauth/token` · `GET /api/oauth/userinfo` | `client_id` + `client_secret` + 已登记 HTTPS 回调 | xjdao 管理员登记 | 代码已写，缺凭证 |
| 发帖到社区 | `xjdao-article-sharing.md` | `POST /v1/posts` | 同一个客户端 + `posts:write` | 同上，登记时一并申请 | 代码已写，缺 scope |
| 发积分（打卡挑战） | `faucet-app-wallet.md` | `POST /api/faucet-apps`（登记）· `POST /v1/faucet-apps/<id>/claims`（领取） | Faucet 应用 `id` + `credential`，预算从自己钱包拨 | **所有者本人用 Rice 会话登记** | 代码已写，缺凭证 |
| 收积分（打赏） | `point-payments.md` | `POST /v1/payment-intents` | `RICE_PAYMENT_KEY` | 已自助完成 | ✅ 通 |

### 关键点：Faucet 不用等管理员

`POST /api/faucet-apps` 的授权依据是**所有者自己的 Rice 会话**，不是管理员发的客户端。请求体：

```json
{"name":"食候素食打卡","point_id":"<稻米积分 ID>","budget":1000,"amount":10}
```

预算在同一事务里从所有者默认钱包拨进一个独立业务钱包，响应给 `data.id`、`data.wallet_id`、`data.credential`。之后每次 `claim` 从那个钱包扣，按 Rice 用户 ID 终身一次，重复领取返回同一笔交易。预算用完活动自动结束。

这正是「乡建发起素食打卡挑战，参与者领积分到自己钱包」的机制。

### 账号互通怎么落

1. 登录拿到 `sub`（稳定的 Rice 用户 ID），作为我们系统里的用户主键。
2. 领取时 `user_id` 用同一个 `sub` —— 积分直接进这个账号的稻米钱包。
3. 发帖时用该用户的访问令牌，作者由令牌决定，不用再传 ID。

一条 `sub` 打通登录、发帖、发积分。

### 已经写好的部分

- `POST /api/challenge/claim`：校验连续打卡天数（服务端按日期序列重算，不信客户端的天数），达标后调 `/v1/faucet-apps/<id>/claims`，返回交易号。
- 打卡区显示「连续 7 天可领 10 稻米 · 还差 N 天」，达标后变成「领取 10 稻米」按钮。
- `POST /api/share`：发帖，带 `Idempotency-Key`，正文 + 文章卡片链接。
- 演示身份（`sub=demo-rice-account`）会被拒，防止假 ID 占掉真实额度和预算。

### 还差的三串凭证

| 变量 | 从哪来 |
| --- | --- |
| `XJDAO_CLIENT_ID` / `XJDAO_CLIENT_SECRET` | 管理员登记，报 `https://<域名>/api/auth/xjdao/callback` 和 scope `identity profile posts:write` |
| `FAUCET_APP_ID` / `FAUCET_APP_KEY` | 所有者本人在 Rice 会话下 `POST /api/faucet-apps` 的响应 |

拿到后填进环境变量重启即可，不用改代码。

## 七、凭证怎么拿（三条不同渠道）

| 凭证 | 渠道 | 自助？ | 找谁 |
| --- | --- | --- | --- |
| `RICE_PAYMENT_KEY`（收款） | `https://xjdao.net/developer/payments` | ✅ 已拿到 | 自己 |
| `FAUCET_APP_ID` / `FAUCET_APP_KEY`（发积分） | `POST /api/faucet-apps`，用**自己 Rice 账号的会话** | ✅ 可以，但没有页面，要发一次请求 | 自己 |
| `XJDAO_CLIENT_ID` / `XJDAO_CLIENT_SECRET`（登录） | 无自助页面（`/developer`、`/developer/apps` 都是 404） | ❌ | xjdao 管理员 |

### Faucet：自己就能开

在浏览器登录 `https://xjdao.net`，开控制台（F12 → Console），先查已有活动：

```js
fetch('https://xjdao.net/api/faucet-apps', { credentials: 'include' })
  .then(r => r.json()).then(console.log)
```

没有就登记一个（`point_id` 用稻米资产 `3mzxyyt7uxaph`，预算从你默认稻米钱包拨）：

```js
fetch('https://xjdao.net/api/faucet-apps', {
  method: 'POST',
  credentials: 'include',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    name: '食候素食打卡',
    point_id: '3mzxyyt7uxaph',
    budget: 1000,
    amount: 10
  })
}).then(r => r.json()).then(console.log)
```

返回里的 `data.id` → `FAUCET_APP_ID`，`data.credential` → `FAUCET_APP_KEY`。

同一所有者对同一资产重复登记同名会 409；凭证丢了用 `POST /api/faucet-apps/<id>/rotate` 换。

### 登录客户端：只能找管理员

没有自助入口。要找的是**活动主办方 / 工作坊 1 的 JIANG**（他讲的就是乡建 DAO 接入），现场问或在活动群里问，也可以给 `github.com/xjdao2025/integration` 提 issue。

报这几项：

- 应用名：食候
- 目标环境：线上 xjdao.net
- 回调：`https://<你的域名>/api/auth/xjdao/callback`（**必须 HTTPS，且要和你部署的域名完全一致**）
- 权限：`identity profile posts:write`
- 用途：稻米账号登录、打卡分享到乡建 DAO

回 `client_id` 与 `client_secret` 即可。

## 八、技术栈集成页面读到的三件事

`https://dali-hack.xjdao.xyz/` 的「乡建技术栈集成」页写明比赛开放**三项核心能力**：

1. **乡建数字身份登录** —— 统一身份认证，用户用乡建数字身份登录参赛应用
2. **乡建「稻米积分」应用** —— 奖励发放 / 流转结算 / 权益兑换
3. **乡建社区广场信息分享** —— 一键分享到广场，原文举例里就有「**素食食养打卡**」

### 关键差别：Semi 是自助，xjdao 要找管理员

页面上的 Semi 接入指南写着：「**开发者可注册 OAuth 应用并配置回调地址**」，具体路径是登录 Semi 后进 `/oauth/apps`，创建应用时当场返回 `client_id` 和 `client_secret`。

而 `xjdao-oauth-login.md` 里 xjdao 的客户端是「向 xjdao 管理员登记」。两条线不是一个门。

| | Semi | xjdao（Rice） |
| --- | --- | --- |
| 注册 | ✅ 自助，`https://www.semi.im/oauth/apps` | ❌ 管理员登记 |
| 拿到 | `client_id` / `client_secret` | `client_id` / `client_secret` |
| 能做什么 | 用户登录、拿 handle | 登录 + **发帖到广场** + **领稻米积分**（要 Rice 的 `sub`） |
| 每个应用 | 最多 10 条回调，可同时挂隧道和正式域名 | 一个回调 |

### 已实现

- `GET/POST /api/auth/semi/start` + `/api/auth/semi/callback`：授权码 + PKCE S256，换码后读 UserInfo 建会话，cookie 名 `shihou_semi_attempt` / `shihou_semi_session`，与 xjdao 那套互不干扰。
- 未配置时 `/api/auth/semi/start` 返回 503 并提示去 `semi.im/oauth/apps` 注册。
- 配了假 client 实测：303 → `https://www.semi.im/oauth/authorize?client_id=…&code_challenge_method=S256…`，attempt cookie 正常下发。

### 一句话结论

**登录今天就能通**（Semi 自助），但**稻米积分和发到社区广场要等 xjdao 客户端**——因为那两件事要 Rice 的用户 ID 和 `posts:write` 令牌，Semi 的令牌换不来。

## 九、Semi 凭证已接入

### 配置（已写入 `.env.local`）

```
SEMI_FRONTEND_URL=https://www.semi.im
SEMI_ISSUER=https://api.semi.im
SEMI_CLIENT_ID=WXT-…
SEMI_CLIENT_SECRET=（服务端专用）
SEMI_REDIRECT_URI=https://<域名>/api/auth/semi/callback
SEMI_SCOPE=openid profile
```

### 已实测

- 顶栏入口变成「乡建登录」，点进去 303 到
  `https://www.semi.im/oauth/authorize?client_id=WXT-…&redirect_uri=…&code_challenge_method=S256`
- Semi 那边正常渲染「南塘数字身份 · 请先登录 · 需要登录后才能授权此应用」，说明 `client_id` 和回调地址都被接受了
- 回调缺 attempt cookie 时 303 回 `/?login=expired`（一开始错误地跳 `localhost:3100`，已改成 `requestOrigin()`，现在回公网域名）

### 登录后的限制

Semi 会话在 cookie 里带 `provider: "semi"`。领稻米积分的接口会拒：

```
POST /api/challenge/claim → 403 {"reason":"need-rice"}
```

因为 faucet 的 `user_id` 必须是 Rice 用户 ID，Semi 的 `sub` 不是。发帖同理。

### 10 条回调的用法

Semi 每个应用最多 10 条回调，现场演示建议把两条都登记进去：

- `https://<隧道>.trycloudflare.com/api/auth/semi/callback`（今天用）
- `https://<正式域名>/api/auth/semi/callback`（部署后）
```

## 十、scope 改成含发帖

```
XJDAO_SCOPE=identity profile posts:write
```

授权页带上 `scope=identity+profile+posts:write` 后仍是正常的「请先登录 xjdao」状态，没有报错，说明客户端允许这三项。

登录后回调里会检查换码响应的 `token.scope`，含 `posts:write` 才把访问令牌写进会话（字段 `writer`），有效期与令牌一致（900 秒）。

`POST /api/share` 的请求体现在是：

```json
{
  "text": "食候 ｜ 2026-11-29 小雪第 8 天｜今日三餐全素：早 …；午 …；晚 …。合计 1177 kcal，连续打卡 N 天。",
  "article": { "url": "https://<域名>/?date=2026-11-29", "title": "食候 · 今日三餐", "description": "（正文前 120 字）" }
}
```

头带 `Idempotency-Key`（UUID 去横线），成功返回 201 和 `post_url`，前端显示「已发布」。

### 登录后应该验的三条

1. 顶栏显示 handle，刷新不掉。
2. 分享卡按钮从「登录稻米后发布」变「发到乡建 DAO」，点完出现帖子链接。
3. 打卡区「领取 10 稻米」不再提示「需要稻米账号」，而是「奖励还没开通」（因为 faucet 还没登记）。

## 十一、分享卡重构

### 卡面改了什么

- 去掉「今日三餐全素」的说法。
- 加入**营养四格**：热量 / 蛋白 / 纤维 / 钙（全天合计，来自三餐估算之和）。
- 加入**节气一句话**（`term.line`），比如「小雪腌菜，豌豆尖最嫩，温差大、气候干」。
- 保留连续天数、累计天数、今日 kcal。
- 右下角显示登录账号 **@handle**，旁边是「食候」朱印 —— 证明这张卡是本人打的。
- 扫码仍然是当日食单页。

### 三张图为什么以前一样

旧版直接读 `dish.image`，静态数据里大部分菜没有预生成图，于是三张都退回同一个占位图。现在改成和正文一样走 `/api/dish-image` → `/api/generated-image?hash=…`，按菜品逐张取。实测同一天三餐拿到三个不同的 hash。

导出前会 `await img.decode()`，避免图片还没解码就被截成空框。

### 打卡按钮

- 未打卡：「打今天的卡」
- 打卡后：主按钮变成「**生成分享卡**」，旁边「撤销打卡」；页脚的小字入口隐藏
- 未打卡时页脚保留「先看卡片」，可以先预览

### 图片能不能一起发到社区

**不能。** xjdao 的 `POST /v1/posts` 只收 `text` 和 `article{url,title,description}`，没有图片上传字段（`openapi.json` 里也确认过，只有 payment-intents 两个接口）。

现在的做法是：帖子带上食单页链接，读者点进去看当天的三餐和卡片。「保存图片」用来导出 PNG，需要配图可以自己贴。

## 十二、四个新功能

### 1. 分享链接打开的是卡，不是网站

新增 `/card/[date]`（服务端渲染）：只有一张卡，底部一句「在食候里看这一天」。

分享卡里的二维码和发帖的 `article.url` 都改成 `https://<域名>/card/<date>`。读者点进去看到的就是这张卡。

卡面抽成了 `components/CardBody.jsx`，弹窗和公开页共用同一份结构。

### 2. 自己记三餐（带照片）

`components/CustomCheckin.jsx` + `POST /api/upload`。

- 早/午/晚三行：选照片（JPG/PNG/WebP，单张 ≤3.5MB）+ 菜名（≤16 字）+ 一句做法（≤20 字，可空）
- 照片存到 `public/uploads/`，返回 `/uploads/<name>`
- 保存时写 `localStorage` 的 `shihou.custom.v1`（按日期），并直接记一次打卡
- 有自记数据时，分享卡改用这些菜名和照片，营养四格自动隐藏（没有估算来源）

### 3. 主页「想吃」输入框（支持语音）

`components/WishBox.jsx`，放在节气尺下面、三餐上面。

- 输入框：「手边有什么食材、想吃什么口味、有什么忌口」，上限 120 字
- 麦克风按钮用 `webkitSpeechRecognition`（zh-CN），说一句就填进去；不支持的浏览器自动隐藏
- 点「按这个配」把这句话塞进 `/api/recommend?want=…`

### 4. 这句话进了同一条推理链

`app/api/recommend` 多了一个 `want` 参数：

- 有 `want` 时跳过预设食单，走 `generateDay → proposeDishes`
- `proposeDishes` 把 `want` 放进 payload，并在 system prompt 追加第 8 条：能配合就配合、至少在一餐体现，与全素或 allowed 冲突就忽略
- 换菜（`POST /api/recommend`）不受影响

实测：`want=有豆腐和菠菜，想吃辣` 时同一天生成的是「饵丝豆腐汤 / 洋芋蚕豆焖饭 / 菠菜腐竹羹」，和默认的「香干豌豆尖饵丝 / 藜麦洋芋豆腐焖饭 / 芋头萝卜腐竹汤」完全不同。

### 注意

- `/api/upload` 写的是本机磁盘，`next start` 可用；Vercel 的 serverless 文件系统只读，部署到那边要换对象存储（S3/R2/OSS）。
- 自记三餐存在本机 `localStorage`，换设备就看不到；发到社区的是卡片链接，图片不跟着走（xjdao 发帖接口没有图片字段）。

## 十三、想吃 → 推理链（修了三个坑）

### 坑一：食材叫法对不上，菜被静默丢掉

食材库用大理叫法：`洋芋`。用户说「土豆」，模型给的 id 匹配不上，`cleanDish` 直接判废；三餐凑不满就整体退回当天预设食单 —— 用户看到的就是「跟没说一样」。

现在：
- `lib/dishes.js` 的 `normalizeWant()` 先把地方叫法归一到库里的名字（土豆→洋芋、西红柿→番茄、泡菜→酸腌菜…），再交给模型。
- 展示层用 `lib/alias.js` 的 `commonName()`，食材旁边补一个通用叫法：`洋芋 土豆`、`藜麦 藜麦米`。

### 坑二：模型少给一餐就整份作废

`generateDay` 以前要求三份全过校验，否则退回 `buildDay`。现在：

- 模型给了就先用模型的；
- 缺哪一餐，就从 365 天菜库里按这句话挑最贴近的一道补上（`libraryDish()` + `toAiShape()`）；
- 只有连菜库都补不齐才退回原食单。

所以「想吃土豆」在模型抽风时，仍然给出三道洋芋菜，而不是原样。

### 坑三：模型干脆只回两条

提示词里加了第 10 条：**meals 必须正好三条，少一条都算失败**。加完以后同一句话连续两次都走 AI 成功。

### 现在这条链

```
用户一句话
  → normalizeWant 归一叫法
  → candidatesFor 从 141/233/226 道真实菜里挑出每餐 6 道最贴近的
  → proposeDishes（payload 带 want + candidates，提示词第 8/9/10 条）
  → cleanDish 逐个校验
  → 缺的餐用 libraryDish 补
  → buildAiDay
```

返回体带 `wish` / `wishRaw` / `aiUsed`，前端在输入框下面回显「按『想吃土豆，偏辣，拌米饭』配的」，模型没接上时补一句「模型没接上，按菜库里最贴近的配的」。

### 实测

| 输入 | 结果 |
| --- | --- |
| 想吃土豆，偏辣，拌米饭 | 蚕豆洋芋藜麦焖饭 / 板栗洋芋藜麦焖饭 / 冬瓜洋芋豆腐汤（两餐有洋芋） |
| 今天有点上火，想吃清淡一点 | 小米南瓜豆腐羹 / 藜麦蚕豆香干焖饭 / 莲藕山药腐竹汤 |
| 最近有点虚，想吃点温补的 | 小米南瓜豆腐羹 / 蚕豆香干藜麦饭 / 芋头腐竹白菜汤 |

### 还不好使的地方

「偏辣」这种口味约束，模型经常不落实 —— 上面三道洋芋菜都不辣。要稳，得在 `cleanDish` 之后加一个口味检查（比如要求至少一道步骤里出现辣椒/花椒/酸腌菜），我没时间加。

### 补：真实菜名

- `lib/dishes.js` 加了 `CLASSICS`：早餐 20 / 午餐 24 / 晚餐 18 道**真实存在的家常菜、地方菜**（小米南瓜粥、葱油饼、麻婆豆腐、地三鲜、干煸四季豆、冬瓜汤…）。
- `candidatesFor` 把匹配到这句话的经典菜排在候选最前，再补自家 365 天菜库里的同类。
- 提示词第 9–11 条：候选里排前面的都是真菜，优先用原名；做素版保留原型（宫保鸡丁→宫保豆腐）；菜名不许生造；三餐必须正好三条。
- 模型第一次少给餐时，第二次改用**精简请求**（去掉 18 个候选名，只留这句话），成功率明显回升。

实测：

| 输入 | 结果 |
| --- | --- |
| 想吃麻婆豆腐，清淡一点 | 豌豆尖香干饵丝 / 清淡香菇麻婆豆腐 / 莲藕腐竹萝卜汤 |
| 吃点热的汤面，有菠菜 | 菠菜豆腐饵丝汤 / 藜麦蚕豆香干焖饭 / 芋头腐竹木耳汤 |
| 想吃土豆，偏辣，拌米饭 | 酸腌菜豌豆尖饵丝 / 蚕豆洋芋藜麦焖饭 / 番茄洋芋豆腐汤 |

**没有接联网搜索。** 要真搜菜谱，需要搜索 API（Serper / Tavily / Bing）的 key，我们这边没有；现在是靠模型自己对中华菜谱的记忆 + 菜库候选约束，不出生造名。

模型偶尔还会给「清淡香菇麻婆豆腐」这种把口味词塞进菜名的写法，够用但不够干净。

## 十四、菜谱从哪来（接了 HowToCook）

### 数据

`data/dish-names.json`，来源 [Anduin2017/HowToCook](https://github.com/Anduin2017/HowToCook)（375 道菜的中文家常菜谱库）。

从 `vegetable_dish` / `soup` / `staple` / `breakfast` 里筛掉荤菜和蛋奶，留下 **121 道**素食或可做素版的菜名：地三鲜、红烧茄子、虎牙青椒、干锅花菜、手撕包菜、蒜蓉西兰花、酸辣土豆丝、罗汉斋、素什锦、陕西油泼面、豆角焖面……

只取菜名，克数和做法仍由我们自己的食材库 + 营养模型算，避免两份营养标准打架。

### 菜池规模

| 来源 | 早餐 | 午餐 | 晚餐 |
| --- | --- | --- | --- |
| HowToCook 筛选 | 25 | 72 | 24 |
| 自家经典池 | 20 | 24 | 18 |
| 365 天预生成食单 | 141 | 233 | 226 |

候选从每餐 6 条提到 **10 条**。

### 命名规则

模型以前会自己拼「番茄茄子香干藜麦饭」这种生造词。现在提示词第 9 条写死：

> 菜名写成「<候选里的真实菜名>+盖饭/配饭/汤」的形式，例如「红烧茄子盖糙米饭」「麻婆豆腐盖小米饭」「地三鲜配小米粥」；不要自己把几样食材拼成新词。

实测「想吃茄子」→ **红烧茄子盖藜麦饭**。

### 结构上的取舍

我们一餐是「一碗里同时有主食、豆制品蛋白、蔬菜」，所以没法只给一道「红烧茄子」。现在的做法是：**真实菜名 + 我们的搭配**（红烧茄子盖藜麦饭），而不是另起一个新菜名。

真要摆成「红烧茄子 + 米饭 + 汤」三小碟，得把 `meals[].dish` 改成 `meals[].dishes[]`，推荐、营养合计、卡片三栏、分享文案都要跟着改——这是结构改动，没在这次做。

## 十五、菜谱库（data/recipes.json）

### 怎么来的

抓 `Anduin2017/HowToCook` 的 `dishes/{vegetable_dish,soup,staple,breakfast}` 共 173 篇 Markdown，用脚本解析：

- 菜名：`# <名字>的做法`
- 热量：`预估卡路里：`
- 食材与调料：`## 必备原料和工具` 的列表，去掉锅/炉/机/刀/碗 这类工具，剩下的按调料表拆成 `ingredients` 与 `seasonings`
- 做法：`## 操作` 的编号步骤
- 全素过滤：含肉/禽/鱼虾/蛋/奶/芝士的一律剔除

### 结果

**60 道全素菜谱**（午 49 / 晚 6 / 早 5），带完整食材、调料、步骤、热量，拆出 **193 种食材名**。

字段：

```json
{
  "id": "htc-12",
  "name": "红烧茄子",
  "slot": "lunch",
  "category": "vegetable_dish",
  "kcal": 547,
  "ingredients": ["青茄子", "青辣椒", "洋葱", "西红柿"],
  "seasonings": ["盐", "酱油", "淀粉"],
  "steps": ["青茄子、青辣椒、西红柿、洋葱洗净。", "…"]
}
```

### 用在哪儿

- `lib/dishes.js` 的 `RECIPES` 直接进候选池，匹配上你那句话的菜名排在最前。
- `/dishes` 是菜谱库页面，按早/午/晚分组，点开看食材、调料、做法、热量。

实测「想吃地三鲜」→ **地三鲜盖小米饭**，用的是库里的真名。

### 离 500 道还差什么

HowToCook 的全素子集只有 60 道。要到 500，只有三条路：

1. 再接几个上游菜谱源（下厨房、美食杰、豆果）——同样的解析脚本可以复用，但要处理反爬和授权。
2. 让模型按这个 schema 补写——快，但就回到"编"的老问题。
3. 人工按模板录入——最准，最慢。

我建议 1 + 3：先用 1 把量堆到 300 左右，再人工校 100 道核心菜。

### 混合模式（真实菜谱 + 模型配）

- 每餐生成后，用 `recipeByName()` 去菜谱库认领：先精确匹配，再模糊匹配（「地三鲜盖小米饭」认得出「地三鲜」）。
- 认领上的，菜名旁多一枚「有谱」标签，食材下面多一行**调料**：地三鲜 → 豆瓣酱、生抽、糖、淀粉。
- 认领不上的就是模型现配的，不贴标签。

这样库里有多少真实菜谱，用户就能一眼看出哪些是「照着做过的」，哪些是「新配的」。

### 又试了一个数据源，没成

`ngl567/CookBook-KG` 的 N-Triples 知识图谱：60 道菜、1280 条三元组，按全素筛完只剩 4 道（泡椒黑木耳、爽心木耳沙拉、香椿意面、凉拌木耳）。不值得并进来。

zh.wikibooks 的食谱分类是空的。

### 结论

- 真实全素菜谱：**60 道**（HowToCook）
- 真实菜名（无做法）：121 道（手筛）
- 365 天预生成菜名：约 600 个

要再上一个量级，得拿下厨房/美食杰这类站点，那是反爬 + 授权问题，今晚做不完。

## 十六、抓取三家的实测结果（2026-11-29 22:00）

### 结论：不是我不抓，是这台机器访问不到

| 站点 | 首页 | 分类页 | 说明 |
| --- | --- | --- | --- |
| 下厨房 www.xiachufang.com | **404**（nginx） | 404 | DNS 解析到 CDN，回源 404 |
| 美食杰 www.meishij.net | **404**（nginx） | 200 但 138 字节 | 首页本身就是 404 |
| 豆果 www.douguo.com | 200（226KB） | **403 forbidden access** | 浏览器打开也是 `forbidden access` |
| 美食天下 www.meishichina.com | 403 | — | 直接拒 |
| 香哈 www.xiangha.com | 200 但 138 字节 | — | 空壳 |

浏览器（真实 Chrome）打开豆果分类页，返回的也是 17 字节的 `forbidden access` —— 不是 UA 问题，是 IP/地域封禁。

### 换的替代源

- `ngl567/CookBook-KG`：60 道菜，全素只剩 4 道
- `xiaoyangyyy/chinese-ancient-recipes`（古菜谱，公有领域）：3,944 条，按全素筛完 **0 条**——古人菜谱几乎条条都提肉
- HuggingFace 数据集搜索：接口无返回
- zh.wikibooks 食谱分类：空

### 给你留了抓取脚本

`scripts/scrape_douguo.mjs`（110 行，纯 Node，无依赖）：

```bash
node scripts/scrape_douguo.mjs --pages 3 --cats 素食,凉菜,热菜,主食,汤,早餐
```

- 走分类页 → 详情页，抓菜名、主料、辅料、步骤
- 过滤荤菜，1.2 秒一次请求，结果写 `data/recipes-web.json`
- **在你自己的网络（或手机热点）里跑**，大概率能通——我这边被封的是 IP

跑完把 `data/recipes-web.json` 发我，我并进 `data/recipes.json`，按同样的 schema 展示「有谱」标签和调料。

## 十七、版序调整

### 新的从上到下

1. 标题 + 想吃 + 节气尺 + 七天条（**右上角新增「打卡」按钮**）
2. 三餐（主图 + 食单纸）
3. 从天气到这一餐（判断链）
4. 节气笺 + 今日案语（青瓷带）
5. **打卡**
6. 底注

打卡从「三餐后面」挪到了「节气笺后面」，读的顺序变成：看菜 → 为什么 → 节气 → 打卡。手机端的 `order` 也同步改了。

### 顶部打卡按钮

`.intro-row` 里 h1 的右边、日期元信息左侧，一枚朱框「打卡」。

- **没打卡**：点了滚到打卡区并闪一下（1.6 秒的朱色外圈）
- **已打卡**：点了直接弹出分享卡

实测：未打卡点击 → `scrollY 2414`，停在打卡区；打卡后再点 → 分享卡弹出。

## 十八、创意食谱广场（交易小市集）

### 是什么

`/market` —— 大家自己发明的素菜：看图、看作者，用稻米换做法。

### 发布

- 菜名（2–16 字，自己取）
- 成品照（必填，走 `/api/upload` 存 `public/uploads`）
- 食材（一行写清，如「北豆腐 200g、牛肝菌 100g、小米辣 2 个」）
- 做法（多行，别人照着能做）
- 标价：10 / 30 / 50 稻米
- 作者取当前登录账号的 handle；没登录点发布直接跳授权

存 `data/market.json`（服务端 fs），上限 200 条。

### 广场

四列自适应卡片：图、菜名、@作者、右上角价格。点进详情。

### 详情与解锁

- 图片、菜名、作者、食材：**免费看**
- 做法：锁着。显示「用 N 稻米解锁做法」
- 点按钮 → `POST /api/pay/start?ref=<id>&amount=<price>` → 真收银台
- 付款回来 → `GET /v1/payment-intents/<id>` 核对 → 通过后写 `shihou_owned` 签名 cookie（含已解锁 id 列表），303 回 `/market/<id>?paid=1`
- 之后详情页直接显示做法

### 实测

```
POST /api/market  → {"ok":true,"id":"r-b6244d1ef8"}
GET  /api/market  → 列表里 steps 为空（未购买）
GET  /market/r-…  → 200，显示「用 30 稻米解锁做法」
POST /api/pay/start?ref=r-…&amount=30 → 303 到 point-checkout
```

### 没做的

- 发布者的收款分成：现在所有稻米进的是「食候」这一个收款应用的钱包，没有按作者分账。要做得分账，需要每个作者各自登记收款应用，或者平台先代收再结算。
- 同一份食谱被多人买的记录：现在只记「这台设备解锁了」，没有服务端购买台账。

### 交易链路实测（2026-11-29 22:20）

| 步骤 | 结果 |
| --- | --- |
| 发布食谱 | `POST /api/market` → `{"ok":true,"id":"r-b6244d1ef8"}` |
| 未购买看列表 | `steps` 为空 |
| 打开详情 | 200，显示「用 30 稻米解锁做法」 |
| 点解锁 | 303 → `https://xjdao.net/point-checkout/SFMyNTY…` |
| 收银台页面 | 真页面：「乡建 DAO 积分收银台 · 确认积分付款 · 登录后可核对收款方、金额和可用余额」 |
| 查单（未付款） | `{"ok":false,"reason":"unpaid","status":"pending"}` |
| 查单（无订单） | `{"ok":false,"reason":"no-order"}` 404 |

### 兜底：回跳失败也能解锁

隧道断掉时收银台的「返回应用」会 502。详情页加了「已经付过了？点这里查」：

`POST /api/pay/verify` 读本机的 `shihou_rice` cookie 里的 `pid`，直接向 Rice 查单，核对通过就写 `shihou_owned` 并刷新页面——不需要回跳成功。

### 还不能算「真能收款」

1. 没做过真实付款：付款人要乡建账号 + 稻米余额，我这边没有。
2. 钱进的是「食候」一个收款钱包，作者不分账。
3. 解锁记在本机 cookie，没有服务端台账。

### 发布卡住的原因：不是审核，是登录墙

`MarketClient.submit()` 里原来有一句：

```js
if (!signedIn) { window.location.href = "/api/auth/xjdao/start"; return; }
```

没登录的人点发布，会被弹到乡建授权页——表单内容还在，但页面跳走了，看起来就是「卡着不动」。

**整条发布链路没有任何大模型审核。** 只有字段校验：菜名 2–16 字、食材非空、做法 ≥4 字、图片必须是 `/uploads/` 下的文件。

### 改法：不登录也能发

- `POST /api/market` 不再要求会话；作者取 `user?.handle || "游客"`
- 客户端去掉跳转，按钮固定显示「发布到广场」
- 加了限流：同一 IP 10 分钟内最多 5 条，防止刷屏
- 失败的提示补全：菜名不对 / 食材空 / 做法太短 / 没传图 / 发太快

实测：无会话直接 `POST /api/market` → `{"ok":true,"id":"r-a4ea5f9ef4"}`；界面上点发布不再跳转，缺字段时当场提示「食材写一下」。

## 十九、收款切到 DEMO 资产

### 新配置（`.env.local`）

```
RICE_APP_ID=3n3hfzrirk37h
RICE_POINT_ID=3mzxroabg7i5s      # DEMO
RICE_PAYEE_ACCOUNT_ID=3n3gf5faknjvt
RICE_PAYMENT_KEY=rice_pay_N2e3…  # DEMO 收款应用
RICE_API_BASE_URL=https://xjdao.net
RICE_CHECKOUT_ORIGIN=https://xjdao.net
```

原来的稻米应用凭证已替换（DEMO 是独立资产，和稻米互不相通）。

### 实测

| 检查 | 结果 |
| --- | --- |
| `POST /v1/payment-intents` | **201**，返回 `point_id: 3mzxroabg7i5s`（DEMO） |
| `POST /api/pay/start?ref=…&amount=30` | 303 → `point-checkout/…` |
| 收银台页面 | 「乡建 DAO 积分收银台 · 登录后确认付款」 |
| `POST /api/pay/verify`（未付） | `{"ok":false,"reason":"unpaid","status":"pending"}` |

### 付款人要先有 DEMO

DEMO 余额不在稻米钱包里。去 <https://point-demo.xjdao.net/faucet> 登录领取 10 DEMO（每个账号终身一次），再回来买。

### 校验仍然对得上

`handleRiceReturn` 和 `/api/pay/verify` 都用 `RICE_POINT_ID` 校验订单资产，换资产后自动只认 DEMO 的订单，不会把稻米订单当成功。

## 二十、交易系统对照检查（2026-11-29 22:40）

按 `point-payments.md` / `openapi.json` / `faucet-app-wallet.md` 逐条对。

### 已满足

| 文档要求 | 我们的实现 |
| --- | --- |
| 服务端建单，金额来自商品数据 | `POST /api/pay/start` 金额取 `data/market.json` 里菜的 price |
| `external_order_id` 应用内唯一 | `shihou-<ts>-<rand>` |
| 校验 `checkout_url` 的 origin 和 `/point-checkout/` 前缀 | 有，不符就抛错 |
| 回跳带 `rice_order_id` 才能查单 | 有，缺了就报「没有收到支付单号」 |
| 六项核对（id / external_order_id / point_id / amount / succeeded / transaction_id） | 全部实现 |
| 余额不足、过期、未付款不交付 | 必须 `succeeded` 且交易号非空 |
| 刷新、重复回跳不重复交付 | 交付动作是写 cookie 里的 id 列表，天然幂等 |
| 用户没回跳时能恢复 | `POST /api/pay/verify` 手动查单 + `POST /api/pay/reconcile` 后台补单 |
| 订单持久化 | `data/orders.json`：id / ref / ext / pid / amount / status / transactionId / fulfilled |

### 刚补的两个洞

1. **金额篡改**：原来 `/api/pay/start?amount=10` 会照单全收，30 稻米的菜能 10 块买走。现在金额只认服务端记录的商品价，URL 里的 amount 直接忽略。实测传 `amount=10` 建出来的是 **30**。
2. **订单没落库**：原来只存在签名 cookie 里。现在每次建单写 `data/orders.json`，回跳/查单时更新状态。

### 还差的（文档明确要求，我们没做）

| 缺口 | 说明 |
| --- | --- |
| 数据库事务 + 唯一约束 | 文档要求对 `transaction_id` 和交付任务各加唯一约束。我们用单文件顺序写，够单机用，但不是事务级保证 |
| 过期订单的重新购买入口 | 文档要求 `expired` 时展示重购入口，我们没做 UI |
| 退款 / 取消 | 文档写明「当前公开接口未提供」，不是我们欠的 |
| 作者分账 | 所有款进一个收款钱包，作者不分账 |
| **Faucet 发放** | 第三个文档讲的是发积分。没有 `FAUCET_APP_ID/KEY`，打卡挑战的「领取 10 稻米」仍是「奖励还没开通」 |

### 一句话

**收钱、核单、交付这条主链是做完了的**，单机版；离文档说的「正式接入」还差事务级幂等和后台常驻对账，那需要数据库或 KV。发积分的 Faucet 完全没接。

### 发布卡住的真因：手机照片太大

复现与实测（2026-11-29 22:35）：

| 上传体积 | 结果 |
| --- | --- |
| 0.2 MB | 200，0.0s |
| 3.0 MB | 200，0.0s |
| 5.0 MB | **413 Payload Too Large**（Next 在进入路由前就拒了） |
| HEIC | 415（我们自己的类型检查） |

手机直出的照片通常 4–8MB，超过 Next 路由处理器的请求体上限，请求在到达 `/api/upload` 之前就被拒；客户端 `res.json()` 拿到的是 HTML，抛错后状态含糊，看起来就是「一直上传中」。

没传图直接点发布时，接口返回 422 photo，提示文字在表单最底部，容易看不见，于是像「卡住」。

### 改法：先压缩再上传

新增 `lib/imageClient.js`：

- `compressToDataUrl()`：canvas 缩到长边 1600、JPEG 0.82
- `uploadPhoto()`：压缩后 POST `/api/upload`，统一返回 `{ok,url}` 或 `{ok:false,reason}`

「发布创意菜」和「自己记三餐」都改用它。文件大小校验放宽到 12MB（压缩前），压缩后一般 200–400KB。

### 实测

用一张 **6.4MB / 3000×4000** 的 JPEG 走完整流程：

1. 点「选一张」→ 预览图出现 `/uploads/mx1xremu-…jpg`
2. 填菜名「测试酿青椒」、食材、做法
3. 点「发布到广场」→ 表单收起，广场出现新卡片
4. `GET /api/market` → `count 3`，第一条就是「测试酿青椒 @游客 10」

### 预览空白的原因：next start 不服务运行时新增的 public 文件

`public/` 是构建期快照。上传写进 `public/uploads/`，但 `next start` 的静态处理器认的是构建时的目录清单，新文件一律 **404** —— 所以「上传成功」之后预览是裂图，广场卡片也是空白。

实测：

```
GET /uploads/mx1xremu-82a7d43a3c.jpg    → 404
GET /api/uploads/mx1xremu-82a7d43a3c.jpg → 200
```

改法：新增 `app/api/uploads/[name]/route.js`，从磁盘读文件、按扩展名给 content-type、immutable 长缓存；`/api/upload` 返回 `/api/uploads/<name>`；旧的 4 条记录做了一次 URL 迁移。

### 去审核

- 服务端只保留「菜名 > 16 字」一条硬限；菜名、食材、做法、图片都可以空着发
- 客户端删掉「食材写一下 / 做法至少写几个字 / 先传一张成品照」这些拦截
- 失败提示统一成「没发出去：<原因>」

### 价格自定义

三个固定档位换成数字输入框（1–999），服务端 price 直接取整存，建单金额用同一个值。

实测：发「酸辣蕨根粉」标价 **25** → 卡片显示 25 稻米 → `/api/pay/start` 建出的订单金额 **25**。

### 上传速度

6.4MB 原图 → canvas 压到长边 1600、JPEG 0.82 → 约 240KB，浏览器里从选图到预览约 2–3 秒。

### 创意食谱卡（补做）

详情页加了「生成食谱卡」按钮，打开一张 760 宽的卡：

- 页眉：食候　苍洱食笺 ｜ 创意素菜
- 云纹线 → 4:3 成品大图
- 菜名（宋体 34）→ @作者
- 食材一行
- 鱼尾 → 左下二维码（扫进详情页）、中间价格「25 稻米解锁做法」、右下朱印
- 页脚：大理　二十四番风候　·　食候创意食谱广场

三个动作：

| 按钮 | 行为 |
| --- | --- |
| 保存图片 | html-to-image 导出 2 倍 PNG，文件名 `食候食谱-<菜名>.png` |
| 复制链接 | 复制 `/market/<id>` |
| 发到乡建 DAO | `POST /api/share`，正文含菜名、作者、食材、价格与链接 |

实测：卡片 760 宽、图片加载成功、二维码在、价格 25 正确；点「保存图片」提示「图片已保存」。

### 发帖「网络没通」的原因

`RecipeCard.post()` 里原来用 `crypto.randomUUID()` 生成幂等键。这个 API 需要**安全上下文 + 较新的浏览器**：iOS Safari 15.4 以下、部分安卓 WebView、以及任何非 https/localhost 的页面里它就是 `undefined`，调用会抛 TypeError。

那个 TypeError 被 `catch` 吞掉，统一显示成「网络没通」——看起来像断网，其实是本地就抛了。

改法：

```js
function makeKey() {
  try { if (crypto?.randomUUID) return crypto.randomUUID().replace(/-/g, ""); } catch {}
  return (Date.now().toString(36) + Math.random().toString(36).slice(2, 12)).replace(/[^a-z0-9]/g, "").slice(0, 32);
}
```

打卡分享卡（`ShareCard`）用的是同一个写法，一起修了。

另外把错误提示改成带原因的：

- 走到 catch → 「网络没通：<具体报错>」
- 服务端返回失败 → 「没有发出去：<reason 或状态码>」

这样下次再出问题，提示会直接告诉是哪一步。

### 那条报错的真身：crypto.randomUUID

用户看到的 `网络没通：The string did not match the expected pattern` 是 **Safari/WebKit 对 `crypto.randomUUID()` 的报错**。这个 API 只在安全上下文且较新内核里可用，老 iOS Safari、部分安卓 WebView 里调用就抛这句。

第一次修的时候只加了 try/catch 降级，但页面缓存的还是旧 JS，所以看起来「依旧」。

最终改法：**彻底不用 crypto**。

```js
function makeKey() {
  const t = Date.now().toString(36);
  let r = "";
  for (let i = 0; i < 10; i++) r += "0123456789abcdefghijklmnopqrstuvwxyz"[Math.floor(Math.random() * 36)];
  return (t + r).slice(0, 32);
}
```

幂等键只要求 1–128 个 ASCII 字母数字，时间戳 + 随机 10 位完全够，且在任何浏览器都不会抛。

同时把响应解析改成先 `text()` 再 `JSON.parse`：拿不到 JSON 时直接把状态码和前 80 个字打到界面上，不再一律归成「网络没通」。

实测（浏览器里伪造演示会话）：点「发到乡建 DAO」→ 提示「这个账号没有发帖授权，重新登录时勾选发布权限」，说明请求真的发出去、服务端也回了，只是没有 `posts:write`。

### 502 的来源

`服务端返回 502：<!DOCTYPE html>…` 这段 HTML 是 **Cloudflare 的错误页**，不是我们的接口返回。含义是：隧道没能从源站（本机 3100）拿到响应。

当时我正好在反复改代码并重启服务，重启的那几秒里隧道请求会得到 502。

两处改法：

1. 客户端对 502/503/504 **用同一个幂等键自动重试一次**（等 1.5 秒），隧道抖动不影响结果
2. 演示前不再重启服务

实测（隧道稳定后连打三次）：

```
try 1: 401 1.43s
try 2: 401 3.69s
try 3: 401 1.11s
```

都是 JSON，没有 502。

## 二十一、广场版式微调

### 返回做成按钮

`.market-back` / `.recipe-back` 从带下划线的文字改成 40px 高的方按钮：

- 左侧箭头 SVG + 文案，桌面端并排
- 手机端只留图标（40×40），文案 `display:none`
- 广场页用绝对定位钉在标题区右上角，不再被挤到文案下面
- 详情页在左上角

### 手机两列

`@media (max-width: 700px)` 下：

- `.market-grid` 固定两列 `repeat(2, minmax(0,1fr))`，间距 10px
- 图片改 1:1 方图，卡片宽 174px（390 宽屏）
- 菜名 14px、作者 10px、价格角标缩小

实测 390×844：返回按钮 40×40 在 (334, 0)，网格 `174px 174px`。

## 二十二、广场 2.0：三元数据 + 双广场 + 删除权

### 数据模型

`data/market.json` 每条新增：`device`（发布者设备号）、`views`（浏览数）、`price` 允许 0。

`data/social.json`：`{ likes: {id: [device]}, saves: {id: [device]} }`，喜欢和收藏按设备记，计数从数组长度算。

设备身份用签名 cookie `shihou_device`（一年有效），首次写操作时自动下发。

### 三个板块

| tab | 取数 |
| --- | --- |
| 大广场 | `GET /api/market?scope=all` |
| 我的作品 | `?scope=mine`，按 `device` 过滤，带 `views / likes / saves` |
| 我的收藏 | `?scope=saved`，取 `social.saves` 里属于自己的 |

### 喜欢 / 收藏 / 删除

- `POST /api/market/<id>/like`、`/save`：切换状态，返回最新计数
- `DELETE /api/market/<id>`：只有 `recipe.device === 请求设备` 才能删，否则 403 `not-owner`
- 卡片左上角删除键（仅自己的作品显示）、底部喜欢/收藏/浏览数
- 详情页动作条：喜欢 / 收藏 / 删除这道菜（仅作者可见）

### 免费发布

发布时二选一：「免费公开」或「稻米解锁 + 价格输入框」。免费的直接显示做法，不出现解锁按钮。

### 端到端实测（真实点击）

| 步骤 | 结果 |
| --- | --- |
| 广场加载 | 三个 tab 都在，「大广场」默认选中，3 张卡 |
| 发布免费菜（传 6.4MB 图） | 预览正常 → 发布 → 自动切到「我的作品」→ 卡片标「免费」 |
| 点喜欢 | 计数 0 → 1 |
| 点收藏 → 切「我的收藏」 | 列表里出现刚收藏的那道 |
| 打开详情 | 「创意素菜 · 免费公开」，做法直接可见，无锁 |
| 刷新详情 | 浏览数 1 → 2 |
| 点「删除这道菜」 | 确认后跳回广场，卡片消失 |
| 用无设备 cookie 调 DELETE | `403 {"reason":"not-owner"}` |
| 打开食谱卡 | 卡片 760 宽，菜名、价格、图片、二维码齐全 |

### 顺手清理

- 删掉 4 条没图的测试记录（游客测试菜 / 测试酿青椒 / 菌子烧豆腐 / 酸辣蕨根粉）
- 有一条发布时把食材填进了菜名字段（「饵丝 200g、鸡枞菌油 20」），已改名为「菌油拌饵丝」，价格 10
- 「腐乳烤茄子」30、「酸腌菜炒儿菜」10（原来都存成了 1）
