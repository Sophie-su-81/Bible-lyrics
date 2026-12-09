// 圣经经文歌词知识库 - API Worker（bible-kb-api）
// 部署方式与雅歌芳疗 aromaai 相同：单文件粘贴即部署，无需打包。
// D1 绑定变量名：DB（数据库 bible-kb）；DeepSeek Key 绑定环境变量：DEEPSEEK_API_KEY
// 端点：
//   GET  /api/pack     主题/典故/意象全量 JSON（搜索台用）
//   GET  /api/health   健康检查
//   POST /api/compose  创作：{theme, seedLines, lang, styles, versions} → 5 版歌词+依据

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", ...CORS },
  });
}

// —— 素材检索：三级匹配（整串→关键词级→别名级），保证常见主题词都能命中 ——
function norm(s) {
  return String(s || "").toLowerCase().replace(/[\s·\-—_]/g, "");
}
function packMatch(pack, q) {
  const k = norm(q);
  if (!k) return [];
  const all = [...(pack.themes || []), ...(pack.images || []), ...(pack.scenes || [])];
  const scored = [];
  for (const it of all) {
    const fields = [it.id, it.zh, it.en, ...(it.aliases || []), ...(it.refs || []), ...(it.key_verses || [])].map(norm);
    let score = 99;
    if (fields.includes(k)) score = 0;
    else if (fields.some((f) => f.includes(k))) score = 1;
    else if (k.includes(it.zh) || fields.some((f) => f.length >= 2 && k.includes(f))) score = 2;
    else {
      // 关键词级：把查询串按 2-4 字滑窗切词，任一片段命中即给分（命中越长越好）
      for (let n = 4; n >= 2; n--) {
        let best = null;
        for (let i = 0; i + n <= k.length; i++) {
          const frag = k.slice(i, i + n);
          const hitF = fields.find((f) => f.length >= 2 && (f.includes(frag) || frag.includes(f)));
          if (hitF) { best = frag; break; }
        }
        if (best) { score = 3 + (4 - best.length); break; }
      }
      // 附带匹配主题素材正文（释义/经文文本），避免冷门主题零命中
      if (score === 99) {
        const blob = norm(JSON.stringify({ s: it.summary, u: it.usage_cn || it.usage, n: it.theology_note, v: (it.verses || []).map((x) => x.zh).join("") }));
        for (let n = 3; n >= 2; n--) {
          let hit = false;
          for (let i = 0; i + n <= k.length; i++) {
            if (blob.includes(k.slice(i, i + n))) { hit = true; break; }
          }
          if (hit) { score = 6; break; }
        }
      }
    }
    if (score < 99) scored.push([score, it]);
  }
  scored.sort((a, b) => a[0] - b[0]);
  // 至多取 5，至少给 1（取分最低的兜底，宁滥勿空——模型需要素材才能引经据典）
  const picked = scored.slice(0, 5).map((x) => x[1]);
  if (!picked.length && all.length) picked.push(all[0]);
  return picked;
}

const SYSTEM_PROMPT_CONT = `你是基督教赞美诗创作助手。用户已写下一段歌词并对它满意——你的唯一任务是**续写**，不是重写。
续写铁律（违反任何一条即为失败）：
1) 【原句神圣】用户歌词必须逐字原样出现在成品的对应段落位置（作为主歌第一节或副歌，见各版指令），一字不改、不删、不增、不调语序。成品中引用的原句部分用【】标记。
2) 【延续基因】续写句必须继承原句：句长节奏（每句字数±2）、句尾韵脚（分析原句末字韵母，续句押同韵）、语言质地（口语/文言/意象浓度）、人称（我/祢/祂）与语气。若原句押韵，所有新句同韵；若不押，选一个与原句末字相押的韵统一全曲。
3) 【意象接力】只顺着原句已出现的意象往下延展，不得丢弃后另起炉灶；每版至少 1 个锚点（经文或意象，来自素材列表，不得编造）。
4) 【结构】每版是完整段落：原句所在段 + 补齐的同构段落（对仗/平行结构）。
5) 中文押韵硬性要求：列出每句末字韵母自检，不入韵的改写到入韵再输出。
6) 只输出 JSON，无 markdown 无解释。`;

const CONT_MODES = [
  { label: "V1 同段平行体", brief: "原句作为主歌第一节，续写与它逐句对仗的平行段落（同句式、同长度，换内容），再配一节副歌（副歌押原句韵）。" },
  { label: "V2 原句进副歌", brief: "原句（或其最小扩展）直接作为副歌 hook，续写两节主歌铺垫它；副歌重复原句，可添加不超过 4 字的回应短句。" },
  { label: "V3 主歌接续叙事", brief: "把用户歌词作为段落开头，顺着时间和情绪自然往下讲（场景延续、情绪递进），句式自由但严格同韵。" },
  { label: "V4 呼应叠句体", brief: "原句作领唱句，续写会众呼应短句与后续领唱句（call & response）；呼应句尾字与原句句尾字押同韵。" },
  { label: "V5 最小展开体", brief: "只续写最少必要句（每段不超过 4 句），原句意象反复回旋出现（回旋曲式），留白呼吸。" },
];
const SYSTEM_PROMPT = `你是基督教赞美诗创作助手（中文/英文）。依据给定的知识库素材（主题释义、候选经文、意象、化用手势）创作歌词。
铁律：
1) 每版 1-3 个锚点（经文或意象），其余允许感受化、生活化表达，禁止经文串烧；直引经文连续不超过 2 节。
2) 神学准确：应许不错置、苦难不美化、方向不反转。
3) 中文押韵是硬性要求（英文版改用 consistent rhyme scheme）：每个段落内必须统一韵脚，句尾押同一韵母；优先选 an（安、天、间、山）、ang（光、亮、方、上）、i（行、心、您）、in/en（心、信、思）、ai（来、海、爱）、ong（中、梦、重）这几个开口度大的韵；生成后逐句自检：把每段每句最后一个字的韵母列出来，若有句不入韵则改写该句直到入韵，再输出。
4) 字数可唱：主歌 7-12 字/行，副歌 8-14 字/行；副歌 hook 短且可重复；严禁为凑字生造词语。
5) 5 版必须风格真实不同（见风格说明），不是同一首改词。
6) 锚点不得编造：必须来自下方素材列表，无素材可用时用众所周知的经文并准确标注书卷章：节。
7) 只输出 JSON，不要 markdown 代码块、不要解释文字。`;

const STYLE_MATRIX = `V1 传统圣诗体 Hymn：四节+副歌，庄重工整，圣经密度较高（可直引1-2处）。全篇一韵到底或每节换韵一次。
V2 现代敬拜体 CCM/Worship：主歌1-副歌-主歌2-副歌-桥段-副歌，第一人称，短句 hook 重复，化用为主。副歌四句同韵。
V3 民谣叙事体 Folk/Country：主歌讲故事，口语化，具体生活场景（厨房/车站/夜路/旧屋）。副歌朴素，两句一对韵。
V4 灵魂福音体 Gospel/Soul：领唱-会众呼应（call & response），叠句，情感浓烈，有可"喊出来"的宣告句。呼应短语要押主韵。
V5 极简默想体 Chant/Meditation：4-8 个短句循环，留白，一个意象贯穿。重复句尾字必须入韵。`;

const OUTPUT_SCHEMA = `{
 "versions": [
  {"label":"V1 传统圣诗体","title":"歌名","lyrics":{"verse1":"...","chorus":"...","verse2":"...","bridge":""},
   "anchors":[{"ref":"诗23:2","type":"经文|意象|典故","text":"出处原文或意象说明","usage":"怎么用的"}],
   "techniques":["叙事改祷告","属性命名串联"],
   "rationale":"为什么这样写、为什么这样取舍（2-3句）",
    "singability":"使用的韵脚（如：副歌押 an 韵：灯/程/停/明 不入韵已改写…）与字数说明"}
 ]
}`;

export default {
  async fetch(request, env) {
    if (request.method === "OPTIONS") return new Response(null, { headers: CORS });
    const url = new URL(request.url);

    if (url.pathname === "/api/pack") {
      try {
        const row = await env.DB.prepare("SELECT json FROM packs WHERE name = 'pack'").first();
        if (!row) return json({ error: "pack 未导入：请先在 D1 执行 seed.sql" }, 503);
        return new Response(row.json, {
          headers: { "Content-Type": "application/json; charset=utf-8", ...CORS },
        });
      } catch (e) {
        return json({ error: "D1 查询失败：" + e.message }, 500);
      }
    }

    if (url.pathname === "/api/health") {
      return json({ ok: true, time: new Date().toISOString() });
    }

    if (url.pathname === "/api/compose" && request.method === "POST") {
      if (!env.DEEPSEEK_API_KEY) {
        return json({ error: "未配置 DEEPSEEK_API_KEY：请在 Worker 环境变量中绑定 DeepSeek API Key" }, 503);
      }
      let body;
      try {
        body = await request.json();
      } catch {
        return json({ error: "请求体需为 JSON" }, 400);
      }
      const theme = (body.theme || "").trim();
      const seedLines = (body.seedLines || "").trim();
      if (!theme && !seedLines) return json({ error: "请至少提供主题或已有歌词" }, 400);

      let pack = { themes: [], images: [], scenes: [] };
      try {
        const row = await env.DB.prepare("SELECT json FROM packs WHERE name = 'pack'").first();
        if (row) pack = JSON.parse(row.json);
      } catch (e) {
        /* 知识库不可用时仍可创作，但依据会变弱 */
      }
      const hits = packMatch(pack, theme + " " + seedLines);
      const material = hits.map((it) => ({
        name: it.zh,
        en: it.en,
        summary: it.summary || it.usage_cn || "",
        theology_note: it.theology_note || "",
        usage: it.usage || it.usage_note || "",
        verses: (it.verses || []).slice(0, 5).map((v) => ({ ref: v.ref, zh: v.zh, usage: v.usage || v.note || "" })),
        images: it.images || [],
      }));

      const mode = seedLines ? "CONT" : "NEW";
      const sysPrompt = mode === "CONT" ? SYSTEM_PROMPT_CONT : SYSTEM_PROMPT;
      const userPrompt = mode === "CONT" ? `【用户歌词（逐字保留，一字不改）】
${seedLines}
主题/意图：${theme || "（从歌词自身推断）"}
语言：${body.lang || "中文"}

【知识库素材（锚点必须从中选，不得编造经文）】
${JSON.stringify(material, null, 1)}

【五版续写方向（每版均须遵守续写铁律；唯一差异是续写策略）】
${CONT_MODES.map((m, i) => `${m.label}：${m.brief}`).join("\n")}

【输出】
严格 JSON，versions 恰好 5 个，label 用上述五个方向名：
${OUTPUT_SCHEMA}` : `【输入】
主题/构思：${theme || "（无，见已有歌词）"}
已有歌词：${seedLines || "（无）"}
语言：${body.lang || "中文"}（如需英文副歌，请标注）
版本数：5

【风格要求】
${STYLE_MATRIX}

【知识库素材（必须优先采用，不得编造经文）】
${JSON.stringify(material, null, 1)}
${material.length === 0 ? "（知识库无匹配，请用你熟悉的经文，但必须标注出处且不得编造。）" : ""}

【输出】
严格按此 JSON 结构，versions 必须恰好 5 个：
${OUTPUT_SCHEMA}`;

      try {
        const resp = await fetch("https://api.deepseek.com/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: "Bearer " + env.DEEPSEEK_API_KEY,
          },
          body: JSON.stringify({
            model: "deepseek-chat",
            temperature: 1.1,
            max_tokens: 4000,
            response_format: { type: "json_object" },
            messages: [
              { role: "system", content: sysPrompt },
              { role: "user", content: userPrompt },
            ],
          }),
        });
        if (!resp.ok) {
          const t = await resp.text();
          return json({ error: "DeepSeek 调用失败（HTTP " + resp.status + "）：" + t.slice(0, 300) }, 502);
        }
        const data = await resp.json();
        const content = data.choices?.[0]?.message?.content || "{}";
        let parsed;
        try {
          parsed = JSON.parse(content);
        } catch {
          return json({ error: "模型返回非 JSON，请重试", raw: content.slice(0, 500) }, 502);
        }
        return json({ ok: true, material: hits.map((h) => h.zh), ...parsed });
      } catch (e) {
        return json({ error: "请求 DeepSeek 异常：" + e.message }, 502);
      }
    }

    return new Response("Not Found", { status: 404, headers: CORS });
  },
};
