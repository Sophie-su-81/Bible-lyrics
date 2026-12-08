# 圣经经文歌词知识库 - 网站部署说明（照雅歌芳疗形态）

## 架构总览（与 aroma.dailylight.space 完全同构）

```
用户浏览器
   │
   ▼
https://bible.dailylight.space（子域可自定，CF DNS CNAME + 橙云代理）
   │
   ├── /*        → Worker「bible-kb-web」（静态站：index.html + verses.js，连 GitHub 自动部署）
   │
   └── /api/*    → Worker「bible-kb-api」（worker.js 单文件粘贴部署）
                    └─ D1 数据库「bible-kb」：主题/典故/意象包（seed.sql）
```

- 前端零构建：`index.html` + `verses.js` 两个纯文本文件，无 node_modules、无打包。
- 后端零打包：`worker.js` 一个文件，CF 界面粘贴即部署。
- 凭据：本站无 API Key、无密码，不需要设置任何环境变量；全部数据公开（公有领域的和合本 + KJV；NLT 因版权不上网站，只在本地速查台提供）。

## 文件清单

| 文件 | 用途 |
|---|---|
| `index.html` | 前端静态站（搜索/主题/典故/意象/经文检索/复制引用） |
| `verses.js` | 全书中文经文数据（前端搜索用，约 1MB） |
| `worker.js` | API Worker（/api/pack、/api/health） |
| `seed.sql` | D1 建表+数据导入（共 2 行 SQL） |

## 部署步骤（约 10 分钟）

### 1. 建 D1 数据库
Cloudflare Dashboard → Storage & Databases → D1 → Create database → 名称 `bible-kb`。
打开 Console，把 `seed.sql` 的两行分别粘贴执行（如单行过大报错，改用 wrangler：`npx wrangler d1 execute bible-kb --file=seed.sql --remote --yes`）。
验证：Console 里 `SELECT length(json) FROM packs;` 应返回约 50-60 万字节的数字。

### 2. 部署 API Worker
Workers & Pages → Create → Worker → 名称 `bible-kb-api` → Deploy。
进入该 Worker → Edit code → 全选粘贴 `worker.js` 内容 → Deploy。
Settings → Bindings → Add → D1 → Variable name 填 `DB`，Database 选 `bible-kb` → Deploy。
Settings → Variables and Secrets → Add → 类型选 **Secret** → 名称 `DEEPSEEK_API_KEY`，值粘贴你的 DeepSeek API Key → Deploy（密钥只存在 CF，前端不接触）。
验证：访问 `https://bible-kb-api.<你的子域>.workers.dev/api/health`，应返回 `{"ok":true}`；
创作接口可用性测试（无 key 时会返回 503 提示）：`POST /api/compose`，body `{"theme":"归家与安息"}`。
说明：只有"创作"页签会调用 DeepSeek（deepseek-chat，temperature 1.1，一次返回 5 版），单次约 30-60 秒、按 token 计费；主题/典故/意象/经文检索全部本地/D1 完成，不消耗 API。

### 3. 部署前端静态站
方式 A（推荐，与雅歌芳疗相同）：把本目录（含 index.html、verses.js）推到一个 GitHub 仓库（可 Public）。
Workers & Pages → Create → Workers (static assets) → From Git repository → 连接该仓库 → Deploy。
方式 B：Create Worker → 直接上传 `index.html` 与 `verses.js` 作为静态资产。

### 4. 绑定域名与路由（照雅歌芳疗的 dailylight.space 用法）
DNS：给你的托管域 `dailylight.space` 添加记录：`bible` CNAME → 前端静态站的 workers.dev 地址，开橙云代理。
Workers Routes（dailylight.space 域名下）：
- `bible.dailylight.space/api/*` → `bible-kb-api`
- `bible.dailylight.space/*` → `bible-kb-web`

（子域名和路径均可在部署时按你的习惯调整。）

### 5. 验证
浏览器打开 `https://bible.dailylight.space`：
- 首页应出现 44 张主题卡片；
- 搜索框输入"舒缓"应过滤出"安息"；
- 点开"神的应许"应显示 14 条候选经文（中英对照）；
- "经文"页签搜索"牧者"应命中 7 处。

## 日常改动

| 改什么 | 怎么改 |
|---|---|
| 前端样式/文案 | 改 index.html → push GitHub（或 CF 界面粘贴）→ 秒级生效 |
| 后端逻辑 | 改 worker.js → CF Dashboard → bible-kb-api → Edit code → 粘贴 → Deploy |
| 主题/典故/意象数据 | 本机 kb.py 资产更新后重新运行 `build_console.py` 生成新的 seed.sql → D1 Console 执行两行 → 即时生效 |
| 全书经文数据 | 同上，替换 verses.js 即可 |

## 与本地 Skill 的关系

- 本地技能（bible-lyric-kb）是**完整版**：含 NLT 三译对照、格莱美曲目库、中文圣诗 474 首、CCM 化用标注——这些版权或大数据资产不进公开网站。
- 网站是**公开分享版**：只含公有领域内容（和合本 + KJV），给手机/他人随时查。

> AI生成
