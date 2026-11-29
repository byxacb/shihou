const BASE = process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com";
const MODEL = process.env.DEEPSEEK_MODEL || "deepseek-flash";

const SYSTEM = `你是「食候」的食养内容编辑。你只写一句 16 字以内的「案语」，不写营养数字，不做医疗判断，不写节气功效。
规则：
1. 只写口感、火候、当季或搭配。
2. 不出现“治疗、降糖、降脂、排毒、祛湿、健脾、补肾、增强免疫、补钙、补铁”等词。
3. 不用“不是…而是…”“先…再…”“真正的…”这类句式。
4. 只输出 JSON：{"note":"一句 16 字以内的案语"}。`;

const cache = new Map();
const BAD = /治疗|降糖|降血糖|降脂|降血脂|降血压|降压|降尿酸|降胆固醇|排毒|祛湿|健脾|补肾|养肾|调理|补血|补钙|补铁|润肺|养胃|降火|增强免疫|提高免疫|增强抵抗力|消炎|抗炎|防癌|根治|防便秘|助消化|控糖|减肥|有层次|恰到好处|不是.{0,8}而是|先.{0,6}再|真正的/;
const NUM = /\d+\s*(kcal|千卡|克|g|mg|毫克)/i;

async function requestOnce(payload) {
  const res = await fetch(`${BASE}/chat/completions`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}`,
    },
    signal: AbortSignal.timeout(12000),
    body: JSON.stringify({
      model: MODEL,
      temperature: 0.7,
      max_tokens: 600,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: JSON.stringify(payload) },
      ],
    }),
  });
  if (!res.ok) throw new Error(`deepseek ${res.status}`);
  const j = await res.json();
  const text = j.choices?.[0]?.message?.content || "";
  const parsed = JSON.parse(text);
  const note = typeof parsed.note === "string" ? parsed.note.trim().slice(0, 30) : "";
  if (!note) throw new Error("empty note");
  if (BAD.test(note) || NUM.test(note)) throw new Error("medical claim");
  return { note, model: MODEL };
}

export async function explain({ main, term, weather, dayIndex }) {
  const payload = {
    term: term.name,
    dayIndex,
    weather: weather.temp,
    humidity: weather.humidity,
    dish: main.name,
    ingredients: main.parts.map((p) => p.name),
    steps: main.steps,
    culture: main.culture,
  };

  const cacheKey = JSON.stringify(payload);
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const result = await requestOnce(payload);
      if (cache.size > 80) cache.clear();
      cache.set(cacheKey, result);
      return result;
    } catch (e) {
      if (attempt === 0) await new Promise((r) => setTimeout(r, 700));
      else console.error("[deepseek] explain failed:", e?.message || e);
    }
  }
  return null;
}

const DISH_SYSTEM = `你是「食候」的素食食谱编辑，为大理 2026 年节气食养助手设计每天的三餐。
只输出 JSON：
{"meals":[
 {"slot":"breakfast","name":"2-10字菜名","ingredients":[{"id":"食材id","grams":80}],"steps":["2-5步"],"note":"16字以内案语"},
 {"slot":"lunch","name":"...","ingredients":[...],"steps":[...],"note":"..."},
 {"slot":"dinner","name":"...","ingredients":[...],"steps":[...],"note":"..."}
]}
规则：
1. 必须输出 breakfast / lunch / dinner 三餐，顺序固定。
2. 每餐是一份完整的一碗/一盘：有主食或薯类、豆制品蛋白、蔬菜；早餐可粥/羹/面，午餐可焖饭/拌饭/面，晚餐可汤/羹/蒸菜。
3. 只能用 allowed 里的食材 id；每餐 2-6 种；克数 5-300；不要重复食材。
4. 全素；不用肉、鱼、蛋、奶、蜂蜜、猪油、骨汤、鱼露、蚝油、鸡精、虾皮。
5. 避开 avoid 里的忌口；五辛忌口时不用葱蒜韭薤兴渠洋葱。
6. 菜名和步骤不写营养数字、不写治疗/降糖/降脂/排毒/祛湿/健脾/补肾/增强免疫/补钙/补铁等词。
7. 按当天天气、身体感受、营养缺口和当季食材推理；每天三餐都不同。
8. 步骤写具体动作、火候和时间；每餐不超过 5 步。`;

function flattenAllowed(allowed) {
  return allowed.map((x) => `${x.id}:${x.name}`).join("、");
}

const WANT_RULE = "\n8. 用户还可能说了想吃什么、手边有什么食材、忌口或口味（payload.want）：能配合就配合，并至少在一餐的菜名或步骤里体现；若与全素、allowed 食材冲突，忽略该句但保持三餐结构完整。";

const POOL_RULE = "\n9. 菜名写成「<payload.candidates 里的真实菜名>+盖饭/配饭/汤」的形式，例如「红烧茄子盖糙米饭」「麻婆豆腐盖小米饭」「地三鲜配小米粥」；不要自己把几样食材拼成新词（例如「土豆茄子香干藜麦饭」这种写法）。\n10. 做素食改造时保留原型（宫保鸡丁→宫保豆腐），note 里点明。\n11. meals 必须正好三条，少一条都算失败。";

export async function proposeDishes({ date, term, weather, body, nutrition, goal, avoid, allowed, want = "", candidates = null }) {
  const payload = {
    date,
    term: term.name,
    dayIndex: term.dayIndex,
    weather: { temp: weather.temp, humidity: weather.humidity, source: weather.source },
    climate: term.daliClimate,
    body: body,
    nutrition,
    goal: goal || "不设目标",
    avoid,
    want: want || "",
    candidates: candidates || null,
    allowed: flattenAllowed(allowed),
  };
  const cacheKey = "dishes:" + JSON.stringify(payload);
  if (cache.has(cacheKey)) return cache.get(cacheKey);

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const plain = attempt > 0;
      const res = await fetch(`${BASE}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}` },
        signal: AbortSignal.timeout(30000),
        body: JSON.stringify({
          model: MODEL,
          temperature: 0.85,
          max_tokens: 3000,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: want ? DISH_SYSTEM + WANT_RULE + (plain ? "" : POOL_RULE) : DISH_SYSTEM },
            { role: "user", content: JSON.stringify(plain ? { ...payload, candidates: null } : payload) },
          ],
        }),
      });
      if (!res.ok) throw new Error(`deepseek ${res.status}`);
      const j = await res.json();
      const parsed = JSON.parse(j.choices?.[0]?.message?.content || "{}");
      const meals = Array.isArray(parsed.meals) ? parsed.meals : [];
      if (meals.length < 3) throw new Error("need 3 meals");
      if (cache.size > 80) cache.clear();
      cache.set(cacheKey, meals);
      return meals;
    } catch (e) {
      if (attempt === 0) await new Promise((r) => setTimeout(r, 700));
      else console.error("[deepseek] propose failed:", e?.message || e);
    }
  }
  return null;
}

const SWAP_SYSTEM = `你是「食候」的素食食谱编辑。用户想换掉一餐，保留同一天的节气、天气、身体与营养判断。
只输出 JSON：
{"dish":{"name":"2-10字菜名","ingredients":[{"id":"食材id","grams":80}],"steps":["2-5步"],"note":"16字以内案语"}}
规则：
1. 只换这一餐；必须与 current 不同，也不能与 others 重复。
2. 只能用 allowed 里的食材 id；2-6 种；克数 5-300；不要重复食材。
3. 这一餐是完整的一碗/一盘：主食或薯类、豆制品蛋白、蔬菜。
4. 全素；不用肉、鱼、蛋、奶、蜂蜜、猪油、骨汤、鱼露、蚝油、鸡精、虾皮。
5. 避开 avoid；五辛忌口时不用葱蒜韭薤兴渠洋葱。
6. 不写营养数字、不写治疗/降糖/降脂/排毒/祛湿/健脾/补肾/增强免疫/补钙/补铁等词。
7. 按当天的天气、身体感受、营养缺口和当季食材推理；步骤写具体动作、火候和时间。`;

export async function proposeSwap({ date, term, weather, body, nutrition, goal, avoid, allowed, slot, current, others }) {
  const payload = { date, term: term.name, dayIndex: term.dayIndex, weather, climate: term.daliClimate, body, nutrition, goal: goal || "不设目标", avoid, allowed: flattenAllowed(allowed), slot, current, others };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(`${BASE}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.DEEPSEEK_API_KEY}` },
        signal: AbortSignal.timeout(25000),
        body: JSON.stringify({
          model: MODEL,
          temperature: 0.9,
          max_tokens: 1600,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: SWAP_SYSTEM },
            { role: "user", content: JSON.stringify(payload) },
          ],
        }),
      });
      if (!res.ok) throw new Error(`deepseek ${res.status}`);
      const j = await res.json();
      const parsed = JSON.parse(j.choices?.[0]?.message?.content || "{}");
      if (!parsed.dish || typeof parsed.dish.name !== "string") throw new Error("no dish");
      return parsed.dish;
    } catch (e) {
      if (attempt === 0) await new Promise((r) => setTimeout(r, 700));
      else console.error("[deepseek] swap failed:", e?.message || e);
    }
  }
  return null;
}
