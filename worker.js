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

// —— 简易检索：主题/意象关键词匹配（含别名，双向子串） ——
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
    if (fields.includes(k)) scored.push([0, it]);
    else if (fields.some((f) => f.includes(k) || k.includes(f))) scored.push([1, it]);
  }
  scored.sort((a, b) => a[0] - b[0]);
  return scored.slice(0, 4).map((x) => x[1]);
}

const SYSTEM_PROMPT = `你是基督教赞美诗创作助手（中文/英文）。依据给定的知识库素材（主题释义、候选经文、意象、化用手势）创作歌词。
铁律：
1) 每版 1-3 个锚点（经文或意象），其余允许感受化、生活化表达，禁止经文串烧；直引经文连续不超过 2 节。
2) 神学准确：应许不错置、苦难不美化、方向不反转。
3) 可唱：主歌 7-12 字/行，副歌 8-14 字/行，有韵脚，副歌 hook 短且可重复。
4) 5 版必须风格真实不同（见风格说明），不是同一首改词。
5) 只输出 JSON，不要 markdown 代码块、不要解释文字。`;

const STYLE_MATRIX = `V1 传统圣诗体 Hymn：四节+副歌，庄重工整，圣经密度较高（可直引1-2处）。
V2 现代敬拜体 CCM/Worship：主歌1-副歌-主歌2-副歌-桥段-副歌，第一人称，短句 hook 重复，化用为主。
V3 民谣叙事体 Folk/Country：主歌讲故事，口语化，具体生活场景（厨房/车站/夜路/旧屋），副歌朴素。
V4 灵魂福音体 Gospel/Soul：领唱-会众呼应（call & response），叠句，情感浓烈，有可"喊出来"的宣告句。
V5 极简默想体 Chant/Meditation：4-8 个短句循环，留白，一个意象贯穿，呼吸感。`;

const OUTPUT_SCHEMA = `{
 "versions": [
  {"label":"V1 传统圣诗体","title":"歌名","lyrics":{"verse1":"...","chorus":"...","verse2":"...","bridge":""},
   "anchors":[{"ref":"诗23:2","type":"经文|意象|典故","text":"出处原文或意象说明","usage":"怎么用的"}],
   "techniques":["叙事改祷告","属性命名串联"],
   "rationale":"为什么这样写、为什么这样取舍（2-3句）",
   "singability":"字数/韵脚/适合段落"}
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
      const hits = packMatch(pack, theme || seedLines);
      const material = hits.map((it) => ({
        name: it.zh,
        en: it.en,
        summary: it.summary || it.usage_cn || "",
        theology_note: it.theology_note || "",
        usage: it.usage || it.usage_note || "",
        verses: (it.verses || []).slice(0, 5).map((v) => ({ ref: v.ref, zh: v.zh, usage: v.usage || v.note || "" })),
        images: it.images || [],
      }));

      const userPrompt = `【输入】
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
              { role: "system", content: SYSTEM_PROMPT },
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
