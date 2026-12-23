export function smartParseText(rawText) {
  if (!rawText || !rawText.trim()) return null;
  const text = rawText.trim();

  // 1. 如果直接是 JSON 格式
  if (text.startsWith('{') && text.endsWith('}')) {
    try {
      const parsed = JSON.parse(text);
      if (parsed.profile || parsed.experience || parsed.education) {
        return { type: 'json', data: parsed };
      }
    } catch (e) {
      // 继续走文本解析
    }
  }

  // 2. 文本正则与语义提取
  const extracted = {
    profile: {},
    education: [],
    experience: [],
    projects: [],
    skills: [],
  };

  // 匹配手机号
  const phoneMatch = text.match(/(1[3-9]\d{9}|1[3-9]\d[-\s]\d{4}[-\s]\d{4})/);
  if (phoneMatch) extracted.profile.phone = phoneMatch[0].replace(/[\s-]/g, '');

  // 匹配邮箱
  const emailMatch = text.match(/([a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+)/);
  if (emailMatch) extracted.profile.email = emailMatch[0];

  // 匹配姓名（常见两字或三字）
  const nameMatch =
    text.match(/(?:姓名|Name|我是|候选人)[:：\s]*([\u4e00-\u9fa5]{2,4})/i) ||
    text.match(/^([\u4e00-\u9fa5]{2,4})\s*(?:男|女|\d{2,4}|电话|邮箱)/m);
  if (nameMatch) extracted.profile.name = nameMatch[1];

  // 智能提取教育背景
  const eduRegex =
    /([2][0-9]{3}[.\-/][0-1]?[0-9]?(?:\s*[-~至到]\s*(?:[2][0-9]{3}[.\-/][0-1]?[0-9]?|至今|现在|在读))?)[,\s|]*([^\n,，|]+(?:大学|学院|分校|Institute|University))[,，\s|]*([^\n,，|]+(?:硕士|学士|本科|博士|研究生|通信|电子|计算机|工程|系|专业)?[^\n]*)/gi;
  let eduMatch;
  while ((eduMatch = eduRegex.exec(text)) !== null) {
    extracted.education.push({
      id: 'edu-' + Date.now() + Math.random().toString(36).substring(2, 5),
      period: eduMatch[1].trim(),
      institution: eduMatch[2].trim(),
      degree: eduMatch[3].trim(),
      highlights: [],
    });
  }

  // 智能提取经历段落（通过常见时间段分隔）
  const expRegex =
    /([2][0-9]{3}[.\-/][0-1]?[0-9]?(?:\s*[-~至到]\s*(?:[2][0-9]{3}[.\-/][0-1]?[0-9]?|至今|现在|在职))?)[,\s|]*([^\n,，|]+(?:公司|团队|实验室|集团|科技|研究院|有限责任公司))[,，\s|]*([^\n]+)/gi;
  let expMatch;
  while ((expMatch = expRegex.exec(text)) !== null) {
    extracted.experience.push({
      id: 'exp-' + Date.now() + Math.random().toString(36).substring(2, 5),
      period: expMatch[1].trim(),
      company: expMatch[2].trim(),
      role: expMatch[3].trim(),
      summary: '',
      responsibilities: [],
    });
  }

  return { type: 'text', data: extracted };
}
