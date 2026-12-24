import { $, app, esc, photo, brand } from './common.js?v=20261224b';
import { login, publish, logout } from './repository.js';
import { smartParseText } from './import.js';
import { translateZhToEn } from './translator.js';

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
  experience: ['company', 'role', 'period', 'overview', 'tags', 'points', 'resumePoints'],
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
  overview: '角色概览（一句话，始终显示）',
  points: '工作内容（每行一项，使用 ｜ 分隔小标题与正文）',
  resumePoints: '简历要点（每行一项，用于 PDF；留空则沿用工作内容）',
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
  'resumePoints',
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
  busy = false,
  offline = false;

function signIn() {
  app.innerHTML = `<header><div class="bar wrap">${brand('Chengcheng Zhao')}</div></header>
    <form class="login"><h1>站点管理</h1>
      <p>仅限站长本人（GitHub 账号 laid966）使用。你只需要维护<b>中文版</b>；点击「保存并发布」时，英文版会自动作为地道英文翻译同步更新，无需手改英文。</p>
      <div class="method">
        <h3>方式一 · 推荐：经典令牌（权限最全，一键创建）</h3>
        <ol><li><a target="_blank" rel="noopener noreferrer" href="https://github.com/settings/tokens/new?scopes=repo&description=portfolio-admin">点此打开经典令牌页（已自动勾选 repo 权限）↗</a></li>
          <li>确认 GitHub 账号为 <b>laid966</b>，设置有效期（可自定义为 1 年），点击生成并复制 <code>ghp_…</code> 令牌。</li></ol>
        <p>经典令牌勾选 <code>repo</code> 后拥有本站公开仓库的完整读写权限，保存并发布不会再出现权限不足。</p>
      </div>
      <div class="method">
        <h3>方式二 · 最小权限：精细令牌</h3>
        <ol><li><a target="_blank" rel="noopener noreferrer" href="https://github.com/settings/personal-access-tokens/new">创建 GitHub 精细访问令牌 ↗</a></li>
          <li>Repository access 选择 Only select repositories，仅勾选 <b>laid966.github.io</b>。</li>
          <li>Repository permissions → <b>Contents: Read and write</b>（Metadata 会自动带 Read-only）。</li></ol>
      </div>
      <div class="method">
        <h3>方式三 · 完全不用令牌：离线草稿</h3>
        <p>没有令牌或不想折腾权限时，点下方「不用令牌 · 离线编辑草稿」。修改只保存在本机，改完点「导出 content.json」，再到 GitHub 仓库网页用上传文件替换 content.json 即可发布。</p>
      </div>
      <label>GitHub 访问令牌<input required type="password" id="credential" autocomplete="off" placeholder="ghp_… 或 github_pat_…"></label>
      <p id="error" role="alert"></p>
      <button class="button primary">验证并读取云端内容</button>
      <button type="button" class="button" id="offline-login">不用令牌 · 离线编辑草稿</button>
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
      $('#error').textContent = error.message + ' 如果令牌权限仍不够，请改用上方「经典令牌」或「离线编辑草稿」。';
      button.disabled = false;
    }
  };
  $('#offline-login').onclick = async () => {
    try {
      const response = await fetch('content.json?t=' + Date.now(), { cache: 'no-store' });
      if (!response.ok) throw Error('无法读取 content.json。');
      data = await response.json();
      original = JSON.stringify(data);
      offline = true;
      editor();
      report('离线草稿模式：修改只保存在当前页面；改完点右侧「导出 content.json」，再到 GitHub 网页替换 content.json。');
    } catch (error) {
      $('#error').textContent = error.message;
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
  $('#version').textContent = '中文版' + (offline ? ' · 离线草稿' : '');
  $('#lang-banner').innerHTML = '当前只编辑 <b>中文版</b>；保存并发布时，英文版会自动按地道简历英文翻译并同步到英文主页与英文简历，无需手工修改英文。';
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
    content.innerHTML = `<div class="panel"><h2>数据备份</h2><p>导出包含中英文和联系方式的 content.json（英文由中文自动翻译）。恢复后需手动发布。</p>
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
      `<div class="row"><p>${tab === 'projects' ? '首页精选按前 3 项展示。' : ''}只改中文即可，保存时英文自动翻译同步。</p>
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
    fields[type].map((k) => [k, k === 'points' || k === 'resumePoints' ? [] : choices[k] ? Object.keys(choices[k])[0] : '']),
  );
}
function editor() {
  app.innerHTML = `<fieldset id="editor">
    <header><div class="bar wrap"><b>站点管理 · <span id="version"></span></b><div class="actions">
      <button id="logout">退出</button></div></div></header>
    <main class="wrap"><div class="tabs"></div><div id="lang-banner" class="lang-banner"></div><div id="form"></div></main>
    <div id="savebar"><div class="wrap"><span id="notice" role="status"></span>
    <button id="home" class="button">预览主页</button><button id="cv" class="button">预览简历</button>
    <button class="button primary" id="publish">保存并发布</button></div></div>
  </fieldset>`;
  render();
  changed();
  if (offline) {
    $('#publish').textContent = '导出 content.json';
    report('离线草稿模式：修改只在本机，点右侧「导出 content.json」后到 GitHub 网页替换即可同步。');
  }
  $('#logout').onclick = () => {
    if (dirty() && !confirm('退出将放弃所有未发布的内容，确定退出？')) return;
    data = original = null;
    sessionStorage.removeItem('preview');
    logout();
    signIn();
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
      key === 'points' || key === 'resumePoints'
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
  $('#publish').onclick = offline ? downloadDraft : save;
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
        field === 'points' || field === 'resumePoints'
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
    const next = structuredClone(data);
    const old = JSON.parse(original);
    if (JSON.stringify(next.zh) !== JSON.stringify(old.zh)) {
      report('检测到中文修改，正在自动翻译成地道英文…');
      next.en = await translateZhToEn(next.zh, next.en, old.zh);
      validate(next);
    }
    report('正在提交…');

    const commit = await publish(next);
    data = next;
    original = JSON.stringify(data);
    report('已保存 ' + commit.slice(0, 7) + '，英文已自动翻译同步。GitHub Pages 更新通常需要 30–90 秒，之后刷新前台即可看到新版。', true);
  } catch (error) {
    report(error.message);
  } finally {
    lock(false);
  }
}
async function downloadDraft() {
  if (!data) return;
  try {
    lock(true);
    const next = structuredClone(data);
    const old = JSON.parse(original);
    if (JSON.stringify(next.zh) !== JSON.stringify(old.zh)) {
      report('检测到中文修改，正在自动翻译成地道英文…');
      next.en = await translateZhToEn(next.zh, next.en, old.zh);
      validate(next);
    }
    data = next;
    original = JSON.stringify(data);
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' }));
    a.download = 'content.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
    report('已导出 content.json（中文与自动翻译的英文一并更新）。请到 GitHub 仓库首页 → Add file → Upload files，替换 content.json 并提交。', true);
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
