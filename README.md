> 2026-12-30 · [雅歌网页字体 YAGE-WEB-FONT-001](AGENTS.md) · 交接必读。新增文字使用分包字库，中文中的英文和数字按 Source Sans 3 独立取字重。详见[共享规范](https://github.com/Sophie-su-81/SKILL-ai-ecosystem/blob/main/knowledge/YAGE-WEB-FONT-001.md)。本次仅同步文档和审核要求。

# 国际站恢复运行 · 2026-12-27

按项目所有者最新确认，圣经经文歌词知识库在国际站恢复使用： https://bible.dailylight.space/ 。本仓库解除归档，保留原始源码、历史、数据库和部署说明；恢复既有 Cloudflare 静态 Worker bible-lyrics 的独立域名及 bible-kb-api 的 /api/* 路由，不迁移或重建数据库。

国际站与境内站分别管理：本项目仅属于 dailylight.space 国际站。境内 yage.group 不部署本知识库、不增加相关跳转；不改变既定国内部署筛选规则。国际站工具导航 https://tool.dailylight.space/ 收录此入口。每日亮光为 https://dailylight.space/（word.dailylight.space 兼容），品牌主页为 https://home.dailylight.space/。

---

## 2026-12-24 · CIS 1.5 §7.6 分享图整改

通用横图恢复已确认 V3 原件，方图按规范网址一次分配固定值；未经创始人确认的自制专图不作为链接卡片。保留正文、功能、数据库和 API。通用横图 https://home.dailylight.space/media/share-v3.jpg。
- https://bible.dailylight.space/ → https://home.dailylight.space/media/wechat-B-clay.png
- https://bible.dailylight.space/read.html → https://home.dailylight.space/media/wechat-B-clay.png

网页自带 OG 与 image_src 可供平台读取，不宣称微信真机显示验收。后续发版保持已确认分配，专题专图须预览确认。

## 2026-12-24 · 分享预览

仅新增 HTML 静态 Open Graph、Twitter Card 和 image_src 元数据；新增同源 1200×630 JPEG 与 600×600 方形 JPEG。正文、功能、数据库和 API 不变。发布后检查 HTML 原始响应和两个图片地址；如需撤销，反向提交本次变更，不强推。

# 经文检索与上下文阅读 · 雅歌伙伴 V1.1

2026-12-19 · [正式站](https://bible.dailylight.space/) · 生产分支 `main`

## 本次变更

- 首次获得 1 点回忆时显示半透明中性深灰提示，白字，背景模糊 16 像素。出现 5 秒后自动移除，鼠标悬停和聚焦不延时，可提前手动关闭。隐私说明链接保留。
- index.html 与 read.html 共用 yage-meet-v1.js。两页均保留伙伴入口，验证由检索进入阅读时不重复计分。

## 联动与验收

同一浏览器的各站共用伙伴账户，按北京时间每天访问共计 1 点。首次累计达到 5 点自动进入伙伴中心。仅首次相遇提示使用 5 秒计时，设置雅名、恢复码和通行密钥对话框均保留原行为。

使用全新浏览器上下文首次访问，核对文案“很高兴与你相遇。”“今天的相遇，已成为 1 点回忆。”以及 5 秒消失。刷新、切站不应重复弹窗或增加当天访问积分。勿清理真实用户的身份凭证作测试。

## 维护与回滚

[修改前基线 61fc5acb](https://github.com/Sophie-su-81/Bible-lyrics/commit/61fc5acbcc905bcd1e450305fab1bdae2910ffd8)。需要撤回时在当前分支反向提交本次差异，保留后续改动，不回滚账本。每次发布请在同一提交更新 README，注明日期、范围、依赖、验收和回滚基线。

---

# Bible Lyrics · 上下文阅读 v3

[阅读示例](https://bible.dailylight.space/read.html?ref=诗篇23:2) · 2026-12-15

新增独立 read.html，沿用本站完整 verses.js。未调整首页搜索、歌词生成、Suno 复制、Worker 或 D1。Cloudflare 项目 bible-lyrics 继续发布 GitHub main。

## 链接与验收

- 入口为 /read.html?ref= 加 encodeURIComponent 编码的书卷全名与章节。支持诗篇23:2、罗马书5:3-4，单次限同章。Cloudflare 可能将 .html 重定向到无扩展名地址。
- 打开整章，单节或连续多节作为一个区域居中，高亮对应原文。上下滚动后点「回到本节」重新定位。检查首节、末节、横竖屏和非法引用。返回由浏览器历史恢复来源页。
- 章节内容由 textContent 输出。每日亮光的短句可能是节选，阅读页以本站原文为准。更新 verses.js 时须保留 VERSES 的 [书卷章:节, 正文] 二元组格式。

## 发布和回滚

功能分支 feature/context-reader-v3 → main。发布前基线 055f7765f9816ab8a4783dfa97a2781b5e61f12e 保存在 rollback/2026-12-15-before-context-v3。如需回滚，先撤回每日亮光的阅读入口，再反向提交本次合并，或临时恢复对应 Cloudflare 构建（发布前版本 2af1f352）并同步 GitHub。保留其他改动，勿强推。验证原有经文检索和创作入口。

---

# 圣经经文歌词知识库

[生产站](https://bible.dailylight.space) · 2026-12-15 更新（v2：经文搜索 + Suno 专用复制）

> 本次为该仓库第一次按 YAGE-Aroma 三分支规范发布。此前 main（005a676）为 v1 基线（续写模式 worker + 45 主题 seed + 手动搜索前端），已备份至 `rollback/2026-12-15-before-v2`。v1 无独立 README，本文件同时补记。

## 本次变化（v2）

**一、经文搜索升级（index.html）**
- 输入章节引用可直达经文：支持书卷全称/中文简称/英文全称/英文缩写（含 `诗23:1`、`诗篇 23：1`（全角冒号）、`詩篇第二十三篇第一節`（繁体中文数字）、`Ps 23:1`、`Psalm 23:1`），覆盖 66 卷别名表。
- 支持整章（`诗篇第二十三篇` → 6 节全出）、单节、同章连续多节（`诗23:1-3`）；约3:16 与约一3:16 正确区分，不混淆。
- 全文检索归一化升级：全半角、中英文标点、引号、空白统一；常用繁简兼容（`要以自己所有的為足` 与简体互相命中）；多关键词（空格分隔）要求同节全部命中、顺序不限。
- 无效输入有明确反馈：越界（`诗23:99` → "诗篇 23 章共 6 节"）、倒序（`诗23:5-2`）、跨章范围（`诗23:5-24:1` → 暂不支持提示）、纯标点（引导输入示例）；不静默跳到其他经文，"诗歌""约定"等普通词不误判为书卷。
- 任意页签输入引用均直达经文结果并正确标记"经文"标签；创作页编辑内容在页签切换时保留，不把已有歌词当搜索词。
- 保留原有：分卷折叠（每卷>5 条折叠）、加载更多分页、命中总数、复制引用。素材包（/api/pack）加载失败时仍可本地经文检索，不空转。
- 新增懒建索引：首次检索时对 31,103 节做一次性归一化转换并缓存，避免每次按键重复转换。

**二、Suno 专用复制（index.html）**
- 每版歌词新增「复制至 Suno」按钮：仅输出英文方括号段落标签 + 歌词正文（`[Verse 1]` / `[Chorus]` / `[Bridge]` / `[Pre-Chorus]` / `[Final Chorus]` / `[Outro]` 等映射），段落之间空行，可直接粘贴到 Suno 自定义歌词栏。
- 兼容中文数字段落名、英文标签、已有方括号（不重复加括号）；未知段落不丢正文；不改写、不翻译、不省略歌词；排除版本号/风格名/歌名/经文出处/演唱提示/按钮文案。
- 修复「复制整首」误带参考依据的问题：现在仅复制版本名、歌名、段落名与歌词。
- 剪贴板权限受限（如部分微信内置浏览器）时降级为可全选的纯文本框，提示手动复制。

## 技术逻辑

- **引用解析**：`parseRef()` → 全半角转换（FW 表）→ 繁简转换（T2S 表）→ 66 卷别名表（ALIAS：中文全称/简称/英文全称/缩写，长书名优先匹配）→ 中文数字解析（`cnNum()` 支持一/十/百组合）→ 正则捕获 卷(第)章(篇)[:节[-节]]。`checkRef()` 对照懒建索引的真实章节数校验越界。
- **全文检索**：`normQ()` 统一归一化（全角→半角、大小写、繁简、剥标点/空白）后 in-memory 子串匹配；索引 `vidx()` 惰性构建一次（{b,c,v,ref,norm} 数组），后续检索零转换成本。
- **Suno 标签映射**：`SUNO_TAG` 中→英标签表；`lyricSections()` 仅取歌词段落（排除"参考依据"区）；已有 `\[...\]` 开头的正文不再加标签。
- **降级复制**：`copyWithFallback()` 先试 navigator.clipboard，reject 时插入 textarea 手动复制，不静默失败。
- 未改动：worker.js（续写模式/韵脚版）、seed（45 主题版）、verses.js、计费与后台。

## 发布与验收

静态站连 GitHub 自动部署（bible-lyrics）；本次仅 index.html 变更，无需动 Worker 与 D1。

1. 上线后打开 https://bible.dailylight.space ，依次搜索：`诗23:1`、`詩篇第二十三篇第一節`、`Psalm 23:1`、`诗篇第二十三篇`、`诗23:1-3`、`牧者 缺乏`、`诗23:99`、`诗23:5-24:1`，核对命中数与提示语；另试 `Salm 23:1`（无此缩写）应回退到全文检索而非误报书卷。
2. 在"主题"页签输入 `创1:1`，应直达经文结果且"经文"标签点亮。
3. 生成一次五版歌词，对任一版本点「复制至 Suno」，粘贴到文本编辑器核对格式（英文方括号标签、无参考依据、段落空行）。
4. 手机端检查搜索按钮与回车行为、拼音组字中回车不搜索。

## 回滚

前端 v1 原始提交 [005a676](https://github.com/Sophie-su-81/Bible-lyrics/commit/005a676)，v1 备份分支 `rollback/2026-12-15-before-v2`。
先在 Cloudflare 的 bible-lyrics 部署记录恢复到 005a676 对应构建；或从 rollback 分支取回 index.html 反向提交至 main（不要强推）。Worker 与 D1 本次未动，无需回滚。回滚后检查：44 张主题卡、创作页签生成、`/api/health`。

---

# CIS 1.0 合规改写（2026-12-20）

- 字体：外部旧字体（home.dailylight.space YaGeSerif）替换为 CIS 1.0 自托管 Noto Serif CJK SC（GB2312 三子集 WOFF2）＋ Source Sans 3（Regular/Medium Italic/Semibold），fonts.css 随仓库分发。
- 颜色：历史色值按 CIS 1.0 语义映射（L1 墨黑/温润纸白/纯白/石墨灰，L2 东方自然色）；文字与背景对比度已按 WCAG 目标审计，无低对比正文。
- 备份：现生产版封存于 rollback/2026-12-20-before-cis10 分支；本分支为 feature/cis-1.0-compliance，合并 main 即触发 Cloudflare 部署。
- 验收：本地实测三站字体加载、对比度审计通过；线上验收按 README 顶部流程执行。
