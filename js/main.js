import {
  $,
  app,
  t,
  lang,
  link,
  esc as e,
  read,
  icon,
  point,
  brand,
  safeLink,
  photo,
  languageButton,
  bindLanguage,
} from './common.js?v=20261224b';

const root = document.documentElement;
root.dataset.theme =
  localStorage.getItem('data-theme') ||
  (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
const data = await read();
const { profile: p, projects, experience, education, skills } = data[lang];
const c = data.contact;
document.title = p.name + ' · ' + p.role;
const labels = {
  about: t('首页', 'Home'),
  projects: t('项目作品', 'Projects'),
  experience: t('实习经历', 'Experience'),
  education: t('教育背景', 'Education'),
  skills: t('专业技能', 'Skills'),
  contact: t('联系我', 'Contact'),
};
const heading = (id, title = labels[id]) => `<h2><img src="assets/mark.svg" alt="">${title}</h2>`;
const filters = {
  featured: t('精选', 'Featured'),
  ai: t('AI 产品', 'AI'),
  design: t('产品设计', 'UX'),
  tech: t('技术探索', 'Tech'),
  all: t('全部', 'All'),
};
const resume = `<a class="button primary" href="${link('resume.html')}">${icon('file')}${t('查看简历', 'View résumé')}${icon('arrow')}</a>`;
const mail = `mailto:${e(c.email)}`;
const navIds = Object.keys(labels).filter(
  (id) => id !== 'contact' && (!Array.isArray(data[lang][id]) || data[lang][id].length),
);
app.innerHTML = `
<header><div class="wrap bar">
  ${brand(data.en.profile.name)}
  <nav id="nav">${navIds.map((k) => `<a href="#${k}">${labels[k]}</a>`).join('')}</nav>
  <div class="actions">
    ${languageButton()}
    <button class="theme" aria-label="${t('切换明暗主题', 'Switch theme')}"></button>
    <a class="button primary compact" href="#contact">${labels.contact} ${icon('arrow')}</a>
    <button class="menu" aria-label="${t('导航', 'Menu')}" aria-controls="nav" aria-expanded="false">${icon('menu')}</button>
  </div>
</div></header>
<main class="wrap">
<section class="hero" id="about">
  <div class="intro">
    ${p.status ? `<div class="status"><i></i>${e(p.status)}</div>` : ''}
    <h1>${t('你好，我是', 'Hi, I’m ')}<span>${e(p.name)}<svg viewBox="0 0 200 15" preserveAspectRatio="none" aria-hidden="true"><path d="M4 12 Q82 -2 196 7 Q142 5 95 12" stroke="currentColor" stroke-width="4" stroke-linecap="round" fill="none"/></svg></span></h1>
    <div class="role">${e(p.role)}<span>${e(p.focus)}</span></div>
    ${p.tags ? `<div class="hero-tags">${p.tags.split(' / ').map((tag) => `<span>${e(tag)}</span>`).join('')}</div>` : ''}
    <p>${e(p.bio)}</p>
    <div class="buttons">${resume}<a class="button" href="${mail}">${icon('mail')}${t('给我发邮件', 'Email me')}</a></div>
  </div>
  <figure class="hero-photo">
    <img src="${photo(c.photo)}" alt="${e(p.name)} 正装照" fetchpriority="high">
    <figcaption><span>${t('求职方向', 'Target role')}</span>${t('产品经理（PM）', 'Product Manager')}</figcaption>
  </figure>
</section>
${
  projects.length
    ? `<section id="projects">
  <div class="row">${heading('projects', t('项目作品', 'Projects'))}
  <div class="filters">${Object.entries(filters)
    .filter(([key]) => key === 'all' || key === 'featured' || projects.some((x) => x.group === key))
    .map(([k, v]) => `<button data-filter="${k}">${v}</button>`)
    .join('')}</div></div>
  <div class="grid" id="cases"></div>
</section>`
    : ''
}
${
  experience.length
    ? `<section id="experience">${heading('experience')}
  ${experience
    .map(
      (job, i) => `<details ${!i ? 'open' : ''}>
    <summary><div class="job-lead"><div class="job-head"><h3>${e(job.company)}</h3><span>${e(job.role)}</span></div>${
      job.overview ? `<p class="job-overview">${e(job.overview)}</p>` : ''
    }${
      job.tags
        ? `<div class="job-tags">${String(job.tags)
            .split('/')
            .map((x) => x.trim())
            .filter(Boolean)
            .map((x) => `<span>${e(x)}</span>`)
            .join('')}</div>`
        : ''
    }</div><time>${e(job.period)}</time>${icon('plus')}</summary>
    <ul>${job.points.map((x) => `<li>${point(x)}</li>`).join('')}</ul>
  </details>`,
    )
    .join('')}
</section>`
    : ''
}
${
  education.length
    ? `<section id="education">${heading('education')}
  ${education
    .map(
      (x) => `<article class="school">
    ${['cuhksz', 'uestc'].includes(x.logo) ? `<img src="assets/images/${x.logo}_logo_official.png" alt="" loading="lazy">` : ''}
    <div><h3>${e(x.institution)}</h3><b>${e(x.degree)}</b><p>${e(x.detail)}</p></div><time>${e(x.period)}</time>
  </article>`,
    )
    .join('')}
</section>`
    : ''
}
${
  skills.length
    ? `<section id="skills">${heading('skills')}
  <div class="grid skills-grid">${skills
    .map(
      (s) =>
        `<article><h3>${e(s.category)}</h3><div class="skill-tags">${(s.items || '')
          .split(/[、,，]/)
          .map((x) => x.trim())
          .filter(Boolean)
          .map((x) => `<span>${e(x)}</span>`)
          .join('')}</div></article>`,
    )
    .join('')}</div>
</section>`
    : ''
}
<section id="contact">
  <div><h2>${labels.contact}</h2><div class="contact-links">
    <a href="${mail}">${e(c.email)}</a>
    <button class="copy" aria-label="${t('复制邮箱', 'Copy email')}">${icon('copy')}</button>
    <a href="tel:${e(c.phone)}">${e(c.phone)}</a>
    <a href="${safeLink(c.github)}">GitHub ${icon('arrow')}</a>
  </div><p>${icon('pin')}${e(p.location)}</p></div>
  ${resume}
</section>
</main>
<footer class="wrap">© ${new Date().getFullYear()} ${e(data.en.profile.name)} <a href="#about">${t('回到顶部', 'Back to top')} ↑</a></footer>
<dialog aria-labelledby="caseTitle"><button class="close" aria-label="${t('关闭', 'Close')}">${icon('close')}</button><article></article></dialog>`;

bindLanguage();
const theme = $('.theme');
function updateTheme() {
  theme.innerHTML = icon(root.dataset.theme === 'dark' ? 'sun' : 'moon');
}
updateTheme();
theme.onclick = () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  localStorage.setItem('data-theme', root.dataset.theme);
  updateTheme();
};
const menu = $('.menu');
function toggleMenu(open) {
  menu.setAttribute('aria-expanded', open);
  $('#nav').classList.toggle('open', open);
  menu.innerHTML = icon(open ? 'close' : 'menu');
}
menu.onclick = () => toggleMenu(menu.getAttribute('aria-expanded') !== 'true');
document.addEventListener('click', (event) => {
  if (!event.composedPath().includes(menu) && menu.getAttribute('aria-expanded') === 'true')
    toggleMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') toggleMenu(false);
});
function updateNav() {
  const active = navIds.filter((k) => $('#' + k).getBoundingClientRect().top < 150).pop() || 'about';
  document
    .querySelectorAll('nav a')
    .forEach((a) => a.classList.toggle('active', a.hash === '#' + active));
}
window.addEventListener('scroll', updateNav, { passive: true });
if (navIds.includes(location.hash.slice(1)) || location.hash === '#contact')
  $(location.hash).scrollIntoView();
updateNav();
$('.copy').onclick = async (event) => {
  const btn = event.currentTarget;
  try {
    await navigator.clipboard.writeText(c.email);
    btn.textContent = '✓';
    setTimeout(() => (btn.innerHTML = icon('copy')), 1600);
  } catch {
    window.prompt(t('复制邮箱', 'Copy email'), c.email);
  }
};

function showCases(key) {
  document
    .querySelectorAll('[data-filter]')
    .forEach((b) => b.setAttribute('aria-pressed', b.dataset.filter === key));
  $('#cases').innerHTML = projects
    .map((x, i) => {
      if (key === 'featured' ? i >= 3 : key !== 'all' && x.group !== key) return '';
      const tags = (x.tags || '')
        .split('/')
        .map((tag) => tag.trim())
        .filter(Boolean);
      return `<button class="case" data-index="${i}">
      <span class="cover ${e(x.cover)}"><span>${e(filters[x.group])}</span></span>
      <span class="case-heading">${e(x.title)} ${icon('arrow')}</span>
      <span class="desc">${e(x.subtitle)}</span>
      ${tags.length ? `<span class="case-tags">${tags.map((tag) => `<i>${e(tag)}</i>`).join('')}</span>` : ''}
      ${x.result ? `<span class="case-result"><b>${t('交付与验证', 'Outcome')}</b>${e(x.result)}</span>` : ''}
    </button>`;
    })
    .join('');
}
if (projects.length) {
  showCases('featured');
  $('.filters').onclick = (event) => {
    if (event.target.dataset.filter) showCases(event.target.dataset.filter);
  };
  const dialog = $('dialog');
  $('#cases').onclick = (event) => {
    const card = event.target.closest('button');
    if (!card) return;
    const x = projects[+card.dataset.index];
    const dialogTags = (x.tags || '')
      .split('/')
      .map((tag) => tag.trim())
      .filter(Boolean);
    $('dialog article').innerHTML =
      `<small>${e(x.label)} · ${e(x.period)}</small><h2 id="caseTitle">${e(x.title)}</h2>
      <div class="dialog-tags">${dialogTags.map((tag) => `<span>${e(tag)}</span>`).join('')}</div>` +
      [
        [t('用户问题', 'Problem'), x.problem],
        [t('方案与取舍', 'Approach'), x.decision],
        [t('交付与验证', 'Deliverables and validation'), x.result],
      ]
        .map(([label, text]) => `<h3>${label}</h3><p>${e(text)}</p>`)
        .join('');
    dialog.showModal();
    dialog.scrollTop = 0;
  };
  $('.close').onclick = () => dialog.close();
  dialog.onclick = (event) => {
    if (event.target === dialog) dialog.close();
  };
}
