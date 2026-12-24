/**
 * Automatic Chinese -> idiomatic English translation for the portfolio.
 * Uses a free, no-key LLM endpoint. Only changed fields are re-translated;
 * unchanged polished English is kept as-is. Existing English is passed as a
 * terminology/tone reference, while the Chinese source is authoritative.
 */
const ENDPOINT = 'https://text.pollinations.ai/openai';
const MODEL = 'openai-fast';

const PROFILE_KEYS = ['role', 'focus', 'status', 'location', 'tags', 'bio', 'summary'];
const SECTION_DEFS = [
  { key: 'experience', fields: ['company', 'role', 'period', 'overview', 'tags'], lists: ['points', 'resumePoints'] },
  {
    key: 'projects',
    fields: ['title', 'period', 'label', 'tags', 'subtitle', 'problem', 'decision', 'result', 'resume'],
    lists: [],
  },
  { key: 'education', fields: ['institution', 'degree', 'period', 'detail'], lists: [] },
  { key: 'skills', fields: ['category', 'items'], lists: [] },
];
const ENUM_FIELDS = new Set(['group', 'cover', 'logo']);

const SYSTEM_PROMPT = `You are a senior bilingual resume editor and native-English copywriter for an AI product manager's portfolio. Translate each SOURCE Chinese text into natural, idiomatic, recruiter-ready English. Write it the way a strong native-English product manager would actually phrase it — do not translate word-for-word, and avoid Chinglish. Keep every fact, number, tool, company and responsibility accurate. Never add, drop or infer any facts, metrics or responsibilities. SOURCE is authoritative.

REFERENCE is the previous English wording. Where it still matches SOURCE, keep its terminology and tone; where SOURCE has changed, follow SOURCE and rewrite naturally.

FORMAT RULES
- Preserve line breaks and numbered lists exactly (e.g. "1. ..." lines stay numbered).
- For "bullet" items: SOURCE starts with a short Chinese lead followed by the full-width separator ｜ and a sentence. Output: a short English Title-Case lead + '｜' + fluent English sentence(s). Keep the full-width ｜.
- For "tags" items: translate each tag and separate them with ' / ' (same count and order).
- Keep proper names: 韶音科技/韶音 → Shokz; 香港中文大学（深圳） → CUHK-Shenzhen; 电子科技大学 → UESTC; 科大讯飞 → iFLYTEK; 表情机器人团队 → Facial Robotics team; 研究助理 → Research Assistant; 产品经理 → Product Manager; AI 产品实习生 → AI Product Intern; 会议办公 → meeting and office work; AI 耳机 → AI headphones; 会议纪要 → meeting summaries; 行业专用提示词 → industry-specific prompts; 评测集 → evaluation set; 模型偏好 → model preferences; 新一代产品 → next-generation product; 竞品 → competitors / competitive research; 接入 → integration; 端侧 ASR → on-device ASR; 前后端开发 → frontend and backend developers; 十余万元 → over RMB 100,000; 至今 → Present.
- Use natural resume tense: past tense for completed work; present tense only for ongoing facts (e.g. "Present").
- Output ONLY a valid JSON object: {"translations":{"<id>":"<English text>", ...}} with every id exactly once. No markdown, no commentary.`;

function collectTasks(zh, enOld, zhOld) {
  const tasks = [];
  const push = (id, source, reference, kind) => {
    if (typeof source !== 'string' || !source.trim()) return;
    tasks.push({
      id,
      kind,
      source,
      reference: typeof reference === 'string' ? reference : '',
    });
  };

  for (const k of PROFILE_KEYS) {
    const changed = !zhOld || zhOld.profile?.[k] !== zh.profile?.[k];
    if (changed) push(`profile.${k}`, zh.profile?.[k], enOld?.profile?.[k], k === 'tags' ? 'tags' : 'text');
  }

  for (const def of SECTION_DEFS) {
    const listNew = Array.isArray(zh[def.key]) ? zh[def.key] : [];
    const listOld = Array.isArray(zhOld?.[def.key]) ? zhOld[def.key] : [];
    const sameShape = Boolean(zhOld) && listNew.length === listOld.length;
    listNew.forEach((item, i) => {
      const oldItem = sameShape ? listOld[i] || {} : {};
      for (const f of def.fields) {
        const val = item?.[f];
        if (!sameShape || val !== oldItem?.[f]) {
          push(`${def.key}.${i}.${f}`, val, enOld?.[def.key]?.[i]?.[f], f === 'tags' ? 'tags' : 'text');
        }
      }
      for (const listKey of def.lists || []) {
        const arr = Array.isArray(item?.[listKey]) ? item[listKey] : [];
        const oldArr = sameShape && Array.isArray(oldItem?.[listKey]) ? oldItem[listKey] : [];
        arr.forEach((s, j) => {
          if (!sameShape || s !== oldArr[j]) {
            push(
              `${def.key}.${i}.${listKey}.${j}`,
              s,
              enOld?.[def.key]?.[i]?.[listKey]?.[j],
              'bullet',
            );
          }
        });
      }
    });
  }
  return tasks;
}

function extractJson(text) {
  let t = String(text || '').trim();
  const fence = t.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  if (fence) t = fence[1].trim();
  const start = t.indexOf('{');
  const end = t.lastIndexOf('}');
  if (start >= 0 && end > start) t = t.slice(start, end + 1);
  return JSON.parse(t);
}

async function requestChunk(chunk) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 120000);
  try {
    const response = await fetch(ENDPOINT, {
      method: 'POST',
      cache: 'no-store',
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        temperature: 0.2,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: 'Translate these tasks:\n' + JSON.stringify({ tasks: chunk }, null, 2) },
        ],
      }),
    });
    if (!response.ok) throw Error('自动翻译服务暂时不可用（HTTP ' + response.status + '），请稍后重试。');
    const result = await response.json();
    const content = result?.choices?.[0]?.message?.content;
    if (!content) throw Error('自动翻译没有返回内容，请稍后重试。');
    const parsed = extractJson(content);
    const map = parsed?.translations || parsed;
    if (!map || typeof map !== 'object') throw Error('自动翻译返回格式异常，请稍后重试。');
    return map;
  } catch (error) {
    if (error?.name === 'AbortError') throw Error('自动翻译超时，请检查网络后重试。');
    if (error instanceof TypeError) throw Error('无法连接自动翻译服务，请检查网络后重试。');
    throw error;
  } finally {
    clearTimeout(timer);
  }
}

async function translateTasks(tasks) {
  const map = {};
  const CHUNK = 20;
  for (let i = 0; i < tasks.length; i += CHUNK) {
    const chunk = tasks.slice(i, i + CHUNK);
    let result;
    let lastError;
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        result = await requestChunk(chunk);
        break;
      } catch (error) {
        lastError = error;
        if (attempt === 0) await new Promise((r) => setTimeout(r, 2500));
      }
    }
    if (!result) throw lastError || Error('自动翻译失败，请重试。');
    for (const t of chunk) {
      const value = result[t.id];
      if (typeof value !== 'string' || !value.trim()) {
        throw Error('自动翻译结果不完整，请重试。');
      }
      if (t.kind === 'bullet' && t.source.includes('｜') && !/[｜|]/.test(value)) {
        throw Error('自动翻译结果格式异常，请重试。');
      }
      map[t.id] = value.trim();
    }
    if (i + CHUNK < tasks.length) await new Promise((r) => setTimeout(r, 3000));
  }
  return map;
}

function getPath(obj, path) {
  return path.split('.').reduce((cur, key) => (cur == null ? undefined : cur[key]), obj);
}

function setPath(obj, path, value) {
  const parts = path.split('.');
  let cur = obj;
  for (let i = 0; i < parts.length - 1; i++) {
    const key = parts[i];
    if (cur[key] == null || typeof cur[key] !== 'object') {
      cur[key] = /^\d+$/.test(parts[i + 1]) ? [] : {};
    }
    cur = cur[key];
  }
  cur[parts[parts.length - 1]] = value;
}

function buildBase(zh, enOld, zhOld) {
  const en = structuredClone(enOld || {});
  en.profile = en.profile && typeof en.profile === 'object' ? en.profile : {};
  for (const [k, v] of Object.entries(zh.profile || {})) {
    if (typeof v === 'string' && typeof en.profile[k] !== 'string') en.profile[k] = '';
  }
  for (const def of SECTION_DEFS) {
    const listNew = Array.isArray(zh[def.key]) ? zh[def.key] : [];
    const listOld = Array.isArray(zhOld?.[def.key]) ? zhOld[def.key] : [];
    const oldEn = Array.isArray(en[def.key]) ? en[def.key] : [];
    const sameShape = Boolean(zhOld) && listNew.length === listOld.length;
    en[def.key] = listNew.map((item, i) => {
      const old = sameShape && oldEn[i] && typeof oldEn[i] === 'object' ? oldEn[i] : {};
      const base = sameShape ? structuredClone(old) : {};
      for (const k of Object.keys(item || {})) {
        if (ENUM_FIELDS.has(k)) base[k] = item[k] ?? '';
        else if (!(k in base)) base[k] = typeof item[k] === 'string' ? '' : Array.isArray(item[k]) ? [] : '';
      }
      if (!sameShape) {
        for (const f of def.fields) if (typeof item?.[f] === 'string') base[f] = '';
        for (const listKey of def.lists || []) if (Array.isArray(item?.[listKey])) base[listKey] = [];
      }
      return base;
    });
  }
  return en;
}

/**
 * Returns an updated English object that faithfully translates `zh`.
 * Only Chinese edits are required; English is derived automatically.
 */
export async function translateZhToEn(zh, enOld, zhOld) {
  const tasks = collectTasks(zh, enOld, zhOld);
  const en = buildBase(zh, enOld, zhOld);
  if (!tasks.length) return en;
  const map = await translateTasks(tasks);
  for (const t of tasks) {
    const val = map[t.id];
    if (!val) continue;
    if (t.id.startsWith('profile.')) {
      en.profile[t.id.slice('profile.'.length)] = val;
    } else {
      setPath(en, t.id, val);
    }
  }
  // make sure bullet arrays remain well-formed
  for (const def of SECTION_DEFS) {
    const lists = def.lists || [];
    if (!lists.length) continue;
    for (const item of en[def.key] || []) {
      for (const listKey of lists) {
        if (!Array.isArray(item?.[listKey])) continue;
        for (let j = 0; j < item[listKey].length; j++) {
          if (typeof item[listKey][j] !== 'string') item[listKey][j] = '';
        }
      }
    }
  }
  return en;
}
