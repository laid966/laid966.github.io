import { pdfVersion } from './pdf-version.js?v=20261224d';
import {
  $,
  app,
  lang,
  t,
  read,
  icon,
  esc as e,
  link,
  photo,
  point,
  safeLink,
  languageButton,
  bindLanguage,
  preview,
} from './common.js?v=20261224b';
const data = await read();
const { profile: p, experience, education, projects, skills } = data[lang];
const c = data.contact;
const selected = projects.filter((x) => x.resume);
const section = (title, items, render) =>
  items.length ? `<section><h2>${title}</h2>${items.map(render).join('')}</section>` : '';
const line = (title, date, role = '') =>
  `<div class="line"><h3>${e(title)}${role ? `<span>${e(role)}</span>` : ''}</h3><time>${e(date)}</time></div>`;
document.title = p.name + ' - ' + p.role;
app.innerHTML = `
<div class="tools">
  <a href="${link('./')}">${icon('back')}${t('返回主页', 'Home')}</a>
  ${languageButton()}
  <button id="print" class="button primary">${icon('down')}${t('打印 / 另存 PDF', 'Print / Save PDF')}</button>
</div>
<main class="sheet">
  <div class="identity">
    <div>
      <h1>${e(p.name)}</h1>
      <div class="target">${e(p.role)} <span>${e(p.focus)}</span></div>
      <div class="info"><a href="tel:${e(c.phone)}">${e(c.phone)}</a><a href="mailto:${e(c.email)}">${e(c.email)}</a><a href="https://laid966.github.io/?lang=${lang}">laid966.github.io</a></div>
      <div class="cities">${e(p.location)} · <a href="${safeLink(c.github)}">${e(c.github.replace(/^https?:\/\//, ''))}</a></div>
    </div>
    <img src="${photo(c.photo)}" alt="${e(p.name)}">
  </div>
  ${p.summary ? `<p class="summary">${e(p.summary)}</p>` : ''}
  ${section(
    t('实习与研究经历', 'Experience'),
    experience,
    (job) => `<article>
    ${line(job.company, job.period, job.role)}
    <ul>${(Array.isArray(job.resumePoints) && job.resumePoints.length ? job.resumePoints : job.points)
      .map((text) => `<li>${point(text)}</li>`)
      .join('')}</ul></article>`,
  )}
  ${section(t('产品项目', 'Selected projects'), selected, (x) => `<article>${line(x.title, x.period)}<p>${e(x.resume)}</p></article>`)}
  ${section(
    t('教育背景', 'Education'),
    education,
    (x) => `<article>${line(x.institution, x.period)}
    <p><b>${e(x.degree)}</b> · ${e(x.detail)}</p></article>`,
  )}
  ${section(t('专业技能', 'Skills'), skills, (x) => `<div class="skill"><b>${e(x.category)}</b><span>${e(x.items)}</span></div>`)}
</main>`;
bindLanguage();
$('#print').onclick = async () => {
  await document.fonts.ready;
  await $('.sheet img').decode();
  window.print();
};
// A saved copy is valid only for its original content revision. Printing always uses live data.
async function matchesPDF() {
  if (preview || !crypto.subtle) return false;
  const bytes = new TextEncoder().encode(JSON.stringify(data));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return (
    Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('') === pdfVersion
  );
}
if (await matchesPDF()) {
  const a = document.createElement('a');
  a.download = p.name + '-' + p.role + '.pdf';
  a.className = 'button primary';
  a.href = 'assets/resume-' + lang + '.pdf';
  a.innerHTML = icon('down') + t('下载 PDF', 'Download PDF');
  $('#print').textContent = t('打印', 'Print');
  $('#print').classList.remove('primary');
  $('.tools').append(a);
}
