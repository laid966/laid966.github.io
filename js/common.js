export const $ = (selector) => document.querySelector(selector);
export const app = $('#app');
const params = new URLSearchParams(location.search);
export const preview = params.get('preview') === '1';
export const lang = (params.get('lang') || localStorage.getItem('language')) === 'en' ? 'en' : 'zh';
export const t = (zh, en) => (lang === 'en' ? en : zh);
document.documentElement.lang = t('zh-CN', 'en');
export const esc = (value) =>
  String(value ?? '').replace(
    /[&<>"']/g,
    (c) =>
      ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      })[c],
  );
export const link = (file) => file + '?lang=' + lang + (preview ? '&preview=1' : '');
export const languageButton = () =>
  `<button class="language" aria-label="${t('切换到英文', 'Switch to Chinese')}">${icon('globe')}${t('EN', '中文')}</button>`;
export function bindLanguage() {
  $('.language').onclick = () => {
    const url = new URL(location.href);
    const next = t('en', 'zh');
    localStorage.setItem('language', next);
    url.searchParams.set('lang', next);
    location.replace(url);
  };
}
export async function read() {
  try {
    const data = preview
      ? JSON.parse(sessionStorage.getItem('preview'))
      : await fetch('content.json?t=' + Date.now(), { cache: 'no-store' }).then((r) => r.json());
    if (!data?.[lang]) throw Error('Missing content');
    return data;
  } catch (error) {
    app.innerHTML = `<p class="wrap">${t('内容加载失败，请刷新页面或重新打开预览。', 'Could not load content. Refresh or reopen the preview.')}</p>`;
    throw error;
  }
}
export const paths = {
  arrow: 'M6 18 18 6M6 6h12v12',
  mail: 'M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM3 7l9 6 9-6',
  file: 'M14 2H5v20h14V7l-5-5v6h5M9 12h6m-6 4h6',
  down: 'M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5',
  globe: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z',
  moon: 'M21 14A9.5 9.5 0 0 1 10 3a9.5 9.5 0 1 0 11 11Z',
  sun: 'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4',
  plus: 'M4 12h16M12 4v16',
  close: 'M5 5l14 14M5 19 19 5',
  back: 'M20 12H4m7-7-7 7 7 7',
  menu: 'M3 7h18M3 17h18',
  copy: 'M9 9h12v12H9zM5 15H3V3h12v2',
  pin: 'M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
};
export function icon(id) {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`;
}
export const safeLink = (url) => (/^https:\/\//i.test(url) ? esc(url) : '#');
export const photo = (url) =>
  /^(assets\/images\/[\w.-]+|data:image\/(jpeg|png|webp);base64,[\w+/=]+)$/.test(url)
    ? url
    : 'assets/images/avatar.jpg';
export const brand = (name) =>
  `<a class="brand" href="${link('./')}"><img src="assets/mark.svg" alt="">${esc(name)}</a>`;
export const point = (line) => {
  const [lead, ...body] = line.split(/[｜|]/);
  return body.length ? `<strong>${esc(lead)}</strong> ${esc(body.join('｜'))}` : esc(line);
};
