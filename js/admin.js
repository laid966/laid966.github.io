import { $, app, esc, photo, brand } from './common.js';
import { login, publish, logout } from './repository.js';
import { smartParseText } from './import.js';

const tabs = {
  profile: '个人资料',
  experience: '实习经历',
  projects: '项目作品',
  education: '教育背景',
  skills: '专业技能',
  backup: '导入与备份',
};
const fields = {
  contact: ['phone', 'email', 'github'],
  profile: ['name', 'role', 'focus', 'status', 'location', 'tags', 'bio', 'summary'],
  experience: ['company', 'role', 'period', 'points'],
  projects: [
    'title',
    'period',
    'label',
    'tags',
    'group',
    'cover',
    'subtitle',
    'problem',
    'decision',
    'result',
    'resume',
  ],
  education: ['institution', 'degree', 'period', 'logo', 'detail'],
  skills: ['category', 'items'],
};
const names = {
  phone: '电话',
  email: '邮箱',
  github: 'GitHub 网址',
  name: '姓名',
  role: '岗位',
  focus: '求职方向',
  status: '求职状态',
  tags: '首页能力标签（用 / 分隔）',
  location: '意向城市',
  bio: '首页介绍',
  summary: '简历简介',
  company: '公司 / 团队',
  period: '时间',
  points: '工作内容（每行一项，使用 ｜ 分隔小标题与正文）',
  title: '项目名称',
  label: '项目角色',
  tags: '关键词',
  group: '项目分类',
  cover: '封面',
  subtitle: '卡片摘要',
  problem: '用户问题',
  decision: '方案与取舍',
  result: '交付与验证',
  resume: '简历项目描述（留空则仅在首页展示）',
  institution: '院校',
  degree: '专业及学位',
  logo: '校徽',
  detail: '课程 / 荣誉',
  category: '技能类别',
  items: '技能内容',
};
const choices = {
  group: { ai: 'AI 产品', design: '产品设计', tech: '技术探索' },
  cover: { audio: '音频', research: '产品研究', map: '地图', cube: '模型', drone: '无人机' },
  logo: { '': '无', cuhksz: '港中深', uestc: '电子科大' },
};
const multiline = [
  'bio',
  'summary',
  'points',
  'subtitle',
  'problem',
  'decision',
  'result',
  'resume',
  'detail',
  'items',
];
let data,
  original,
  lang = 'zh',
  tab = 'profile',
  busy = false;

function signIn() {
  app.innerHTML = `<header><div class="bar wrap">${brand('Chengcheng Zhao')}</div></header>
    <form class="login"><h1>站点管理</h1>
      <p>仅限 GitHub 账号 laid966。使用只授权给本站仓库的精细访问令牌登录，令牌只在当前页面内存中使用。</p>
      <ol><li><a target="_blank" rel="noopener noreferrer" href="https://github.com/settings/personal-access-tokens/new">创建 GitHub 令牌 ↗</a>，设置名称和有效期。</li>
      <li>选择 Only select repositories，仅勾选 laid966.github.io。</li>
      <li>为 Contents 选择 Read and write，生成并复制令牌。</li></ol>
      <label>GitHub 访问令牌<input required type="password" id="credential" autocomplete="off" placeholder="github_pat_…"></label>
      <p id="error" role="alert"></p>
      <button class="button primary">验证并读取云端内容</button>
    </form>`;
  $('form').onsubmit = async (event) => {
    event.preventDefault();
    const button = $('form button');
    button.disabled = true;
    $('#error').textContent = '';
    const credential = $('#credential').value.trim();
    $('#credential').value = '';
    try {
      data = await login(credential);
      original = JSON.stringify(data);
      editor();
    } catch (error) {
      $('#error').textContent = error.message;
      button.disabled = false;
    }
  };
}
const dirty = () => data && JSON.stringify(data) !== original;
function report(message, ok = false) {
  $('#notice').classList.toggle('success', ok);
  $('#notice').textContent = message;
}
function changed() {
  report(dirty() ? '有未发布的修改' : '与云端一致', !dirty());
}
function field(obj, key, idx) {
  const value = obj[key] ?? '';
  const attrs = `data-key="${key}" data-index="${idx}"`;
  const options = choices[key];
  let input;
  if (options)
    input = `<select ${attrs}>${Object.entries(options)
      .map(([k, v]) => `<option value="${k}" ${k === value ? 'selected' : ''}>${v}</option>`)
      .join('')}</select>`;
  else if (multiline.includes(key))
    input = `<textarea rows="${key === 'points' ? 8 : 3}" ${attrs}>${esc(Array.isArray(value) ? value.join('\n') : value)}</textarea>`;
  else input = `<input ${attrs} value="${esc(value)}">`;
  return `<label class="${multiline.includes(key) ? 'full' : ''}">${names[key]}${input}</label>`;
}
const form = (type, obj, index) =>
  `<div class="fields">${fields[type].map((key) => field(obj, key, index)).join('')}</div>`;

function render() {
  $('#switch').textContent = lang === 'zh' ? '编辑英文版' : '编辑中文版';
  $('#version').textContent = lang === 'zh' ? '中文版' : '英文版';
  $('.tabs').innerHTML = Object.entries(tabs)
    .map(([k, v]) => `<button class="${tab === k ? 'active' : ''}" data-tab="${k}">${v}</button>`)
    .join('');
  const content = $('#form');
  if (tab === 'profile') {
    content.innerHTML = `<div class="panel"><h2>个人资料</h2>${form(tab, data[lang].profile, 'profile')}</div>
      <div class="panel"><h2>联系方式与证件照</h2><p>中英文共用，将随网站公开。</p>
      <div class="headshot"><img src="${photo(data.contact.photo)}" alt="证件照"><label>更换证件照（建议 3∶4）<input type="file" id="upload" accept="image/jpeg,image/png,image/webp"></label></div>
      ${form('contact', data.contact, 'contact')}</div>`;
    $('#upload').onchange = replacePhoto;
  } else if (tab === 'backup') {
    content.innerHTML = `<div class="panel"><h2>数据备份</h2><p>导出包含两种语言和联系方式的 JSON。恢复后需手动发布。</p>
      <button class="button" id="export">下载当前备份</button>
      <label>恢复本站新版备份<input type="file" accept=".json" id="restore"></label></div>
      <div class="panel"><h2>从文本提取资料</h2><p>提取联系方式并向当前语言添加识别到的教育与实习经历。请逐项核对。</p>
      <label>简历原文<textarea rows="7" id="raw"></textarea></label><button class="button" id="parse">提取内容</button></div>`;
    $('#export').onclick = backup;
    $('#restore').onchange = restore;
    $('#parse').onclick = importText;
  } else {
    const list = data[lang][tab];
    content.innerHTML =
      `<div class="row"><p>${tab === 'projects' ? '首页精选按前 3 项展示。' : ''}仅修改当前语言，另一语言请切换后同步编辑。</p>
      <button class="button" data-action="add">＋ 新增</button></div>` +
      list
        .map(
          (obj, i) => `
      <div class="panel"><div class="row"><h2>${tabs[tab]} · ${i + 1}</h2>
      <div>${i ? `<button data-action="up" data-i="${i}">↑ 上移</button>` : ''}
      ${i < list.length - 1 ? `<button data-action="down" data-i="${i}">↓ 下移</button>` : ''}
      <button data-action="remove" class="danger" data-i="${i}">删除</button></div></div>
      ${form(tab, obj, i)}</div>`,
        )
        .join('');
  }
}
function makeEntry(type) {
  return Object.fromEntries(
    fields[type].map((k) => [k, k === 'points' ? [] : choices[k] ? Object.keys(choices[k])[0] : '']),
  );
}
function editor() {
  app.innerHTML = `<fieldset id="editor">
    <header><div class="bar wrap"><b>站点管理 · <span id="version"></span></b><div class="actions">
      <button id="switch" class="button"></button><button id="logout">退出</button></div></div></header>
    <main class="wrap"><div class="tabs"></div><div id="form"></div></main>
    <div id="savebar"><div class="wrap"><span id="notice" role="status"></span>
    <button id="home" class="button">预览主页</button><button id="cv" class="button">预览简历</button>
    <button class="button primary" id="publish">保存并发布</button></div></div>
  </fieldset>`;
  render();
  changed();
  $('#logout').onclick = () => {
    if (dirty() && !confirm('退出将放弃所有未发布的内容，确定退出？')) return;
    data = original = null;
    sessionStorage.removeItem('preview');
    logout();
    signIn();
  };
  $('#switch').onclick = () => {
    lang = lang === 'zh' ? 'en' : 'zh';
    render();
  };
  $('.tabs').onclick = (event) => {
    if (event.target.dataset.tab) {
      tab = event.target.dataset.tab;
      render();
    }
  };
  $('#form').oninput = (event) => {
    const { key, index } = event.target.dataset;
    if (!key) return;
    const obj =
      index === 'contact'
        ? data.contact
        : index === 'profile'
          ? data[lang].profile
          : data[lang][tab][index];
    const value = event.target.value;
    obj[key] =
      key === 'points'
        ? value
            .split('\n')
            .map((x) => x.trim())
            .filter(Boolean)
        : value;
    changed();
  };
  $('#form').onclick = (event) => {
    const { action, i } = event.target.dataset;
    if (!action) return;
    const list = data[lang][tab];
    if (action === 'add') list.unshift(makeEntry(tab));
    else if (action === 'remove') {
      if (!confirm('删除当前语言的这一项？')) return;
      list.splice(+i, 1);
    } else {
      const dest = +i + (action === 'up' ? -1 : 1);
      [list[i], list[dest]] = [list[dest], list[i]];
    }
    render();
    changed();
  };
  $('#home').onclick = () => preview('index.html');
  $('#cv').onclick = () => preview('resume.html');
  $('#publish').onclick = save;
}
function preview(file) {
  sessionStorage.setItem('preview', JSON.stringify(data));
  const child = window.open(file + '?lang=' + lang + '&preview=1', '_blank');
  if (child) child.opener = null;
  else report('请允许打开预览窗口。');
  sessionStorage.removeItem('preview');
}
function validate(candidate) {
  function check(type, obj) {
    for (const field of fields[type]) {
      const value = obj?.[field];
      const valid =
        field === 'points'
          ? Array.isArray(value) && value.every((v) => typeof v === 'string')
          : typeof value === 'string' && (!choices[field] || Object.hasOwn(choices[field], value));
      if (!valid) throw Error('请检查字段「' + names[field] + '」。');
    }
    if (!obj[fields[type][0]].trim()) throw Error('请填写「' + names[fields[type][0]] + '」。');
  }
  check('contact', candidate.contact);
  const { email, github, photo: url } = candidate.contact;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !github.startsWith('https://') || photo(url) !== url)
    throw Error('请检查邮箱、GitHub 地址与照片。');
  for (const code of ['zh', 'en']) {
    check('profile', candidate[code]?.profile);
    for (const type of ['experience', 'projects', 'education', 'skills']) {
      const list = candidate[code][type];
      if (!Array.isArray(list)) throw Error('缺少' + tabs[type]);
      list.forEach((item) => check(type, item));
    }
  }
}
function lock(state) {
  busy = state;
  $('#editor').disabled = state;
}
async function save() {
  if (!dirty()) return changed();
  try {
    validate(data);
    if (!confirm('中英文、照片和联系方式将一并提交到公开仓库，历史版本会保留。确认发布？')) return;
    lock(true);
    report('正在提交…');
    const next = structuredClone(data);

    const commit = await publish(next);
    data = next;
    original = JSON.stringify(data);
    report('已保存 ' + commit.slice(0, 7) + '。等待 GitHub Pages 更新后可打印新版 PDF。', true);
  } catch (error) {
    report(error.message);
  } finally {
    lock(false);
  }
}
async function replacePhoto(event) {
  const file = event.target.files[0];
  if (!file) return;
  lock(true);
  try {
    const img = await createImageBitmap(file);
    const canvas = document.createElement('canvas');
    const ratio = Math.min(1, 780 / img.width, 1040 / img.height);
    canvas.width = img.width * ratio;
    canvas.height = img.height * ratio;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = 'white';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    img.close();
    data.contact.photo = canvas.toDataURL('image/jpeg', 0.88);
    render();
    changed();
  } catch {
    report('无法读取这张图片。');
  } finally {
    lock(false);
  }
}
function backup() {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  a.download = 'portfolio-' + new Date().toISOString().slice(0, 10) + '.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
async function restore(event) {
  const file = event.target.files[0];
  if (!file) return;
  try {
    const candidate = JSON.parse(await file.text());
    validate(candidate);
    if (!confirm('用备份替换当前所有表单内容？')) return;
    data = candidate;
    changed();
  } catch (error) {
    report('备份不完整或格式错误。' + error.message);
  }
}
function importText() {
  const parsed = smartParseText($('#raw').value);
  if (!parsed || parsed.type !== 'text') return report('请粘贴简历文本。');
  const { profile, education, experience } = parsed.data;
  const count = Object.keys(profile).length + education.length + experience.length;
  if (!count) return report('未识别到可导入的内容。');
  if (!confirm('导入 ' + count + ' 项内容？同名个人信息将被替换。')) return;
  if (profile.name) data[lang].profile.name = profile.name;
  for (const key of ['phone', 'email']) if (profile[key]) data.contact[key] = profile[key];
  for (const { institution, degree, period } of education)
    data[lang].education.push({ ...makeEntry('education'), institution, degree, period });
  for (const { company, role, period } of experience)
    data[lang].experience.push({ ...makeEntry('experience'), company, role, period });
  report('已导入 ' + count + ' 项。请核实后再发布。', true);
}
window.addEventListener('beforeunload', (event) => {
  if (busy || dirty()) {
    event.preventDefault();
    event.returnValue = true;
  }
});
if (window.self === window.top) signIn();
