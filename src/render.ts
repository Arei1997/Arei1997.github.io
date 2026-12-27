/**
 * Builds the page markup from src/content.ts. Pure string functions with no DOM access:
 * vite.config.ts calls renderPage() at build time, so the HTML ships fully rendered.
 */
import { education, experience, profile, projects, research, skills, type Row } from './content.ts';
import { esc } from './lib/html.ts';

export const SECTIONS = [
  { id: 'about', title: 'About' },
  { id: 'education', title: 'Education' },
  { id: 'experience', title: 'Experience' },
  { id: 'skills', title: 'Skills' },
  { id: 'projects', title: 'Projects' },
  { id: 'research', title: 'Research' },
  { id: 'contact', title: 'Contact' },
] as const;

type SectionId = (typeof SECTIONS)[number]['id'];

const sectionNumber = (id: SectionId) => SECTIONS.findIndex((s) => s.id === id) + 1;

export const slug = (s: string) =>
  s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const isExternal = (href: string) => /^https?:/.test(href);

/** Small line icons, drawn at the text size in the current colour. */
const ICONS = {
  out: '<path d="M5.5 3.5h7v7M12.5 3.5l-9 9"/>',
  down: '<path d="M8 2.5v10M3.5 8.5 8 13l4.5-4.5"/>',
} as const;
const icon = (name: keyof typeof ICONS) =>
  `<svg class="icon" viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICONS[name]}</svg>`;

/** A text link. External links open in a new tab, carry the outward arrow and say so to screen readers. */
function link(label: string, href: string, opts: { srExtra?: string; newTab?: boolean } = {}) {
  const newTab = opts.newTab ?? isExternal(href);
  return `<a class="link" href="${esc(href)}"${newTab ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}${
    opts.srExtra ? `<span class="sr-only"> ${opts.srExtra}</span>` : ''
  }${newTab ? `${icon('out')}<span class="sr-only"> (opens in a new tab)</span>` : ''}</a>`;
}

/** The one download pattern: label plus the down arrow. */
const download = (label: string, href: string, filename: string, cls = 'link') =>
  `<a class="${cls}" href="${esc(href)}" download="${esc(filename)}">${label}${icon('down')}</a>`;

const rows = (items: Row[]) =>
  `<dl class="rows">${items.map((r) => `<div><dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd></div>`).join('')}</dl>`;

function section(id: SectionId, body: string) {
  const n = sectionNumber(id);
  const { title } = SECTIONS[n - 1];
  return `
  <section id="${id}" class="section" aria-labelledby="${id}-title">
    <div class="wrap section-grid">
      <h2 id="${id}-title" class="section-title reveal"><span class="num" aria-hidden="true">§${n}</span>${title}</h2>
      <div class="section-body reveal">${body}</div>
    </div>
  </section>`;
}

/** Download CV, plus (in the hero) Email me, which goes to the contact section's address and Copy button. */
const actions = (withEmail: boolean) => `
        <div class="actions">
          ${profile.cv ? download('Download CV', profile.cv, profile.cvName, 'btn') : ''}
          ${withEmail ? `<a class="btn btn-outline" href="mailto:${esc(profile.email)}">Email me</a>` : ''}
        </div>`;

const socialLinks = (cls: string) =>
  `<p class="${cls}">${profile.links.map((l) => link(esc(l.label), l.href)).join('')}</p>`;

function header() {
  return `
  <header class="topbar">
    <div class="wrap topbar-inner">
      <a class="brand" href="#top">${esc(profile.name)}</a>
      <nav class="nav" aria-label="Sections">
        ${SECTIONS.map((s) => `<a href="#${s.id}" data-nav="${s.id}">${s.title}</a>`).join('')}
      </nav>
      <div class="topbar-actions">
        <a class="topbar-link" href="mailto:${esc(profile.email)}">Email</a>
        ${profile.cv ? download('CV', profile.cv, profile.cvName, 'topbar-link') : ''}
      </div>
    </div>
  </header>`;
}

/** Wide screens only: a journal-style left margin with the name, contents and the two actions. */
function margin() {
  return `
  <aside class="margin" aria-label="Contents and contact">
    <a class="margin-name" href="#top">${esc(profile.name)}</a>
    <p class="margin-role">${esc(profile.role)}</p>
    <nav class="toc" aria-label="Contents">
      <ol>
        ${SECTIONS.map(
          (s, i) =>
            `<li><a href="#${s.id}" data-nav="${s.id}"><span class="toc-num" aria-hidden="true">§${i + 1}</span>${s.title}</a></li>`,
        ).join('')}
      </ol>
    </nav>
    <div class="margin-foot">
      <div class="margin-actions">
        ${profile.cv ? download('Download CV', profile.cv, profile.cvName, 'btn') : ''}
        <a class="btn btn-outline" href="mailto:${esc(profile.email)}">Email me</a>
      </div>
      ${socialLinks('margin-links')}
    </div>
  </aside>`;
}

function hero() {
  return `
  <section id="top" class="hero" aria-label="Introduction">
    <div class="wrap">
      <div class="hero-copy">
        <h1 class="hero-name">${esc(profile.name)}</h1>
        <p class="hero-role">${esc(profile.role)}</p>
        ${profile.introHtml.map((p) => `<p class="hero-tagline">${p}</p>`).join('')}
        ${actions(true)}
        ${socialLinks('hero-links')}
      </div>
    </div>
  </section>`;
}

function about() {
  return section(
    'about',
    `
    <div class="prose">${profile.about.map((p) => `<p>${esc(p)}</p>`).join('')}</div>
    ${rows(profile.facts)}
    <h3 class="sub">Outside work</h3>
    ${rows(profile.interests)}`,
  );
}

const techLine = (tech?: string[]) => (tech?.length ? `<p class="tech">${esc(tech.join(' · '))}</p>` : '');

/** Dates in the first column, the work in the second; on very wide screens the tech line and links
    move into a third, side-note column. */
function job(j: (typeof experience)[number]) {
  const side = techLine(j.tech) + (j.repo ? `<p class="entry-links">${link('Source', j.repo, { srExtra: `for the ${esc(j.company)} project` })}</p>` : '');
  return `
        <li class="entry">
          <p class="entry-period">${esc(j.period)}</p>
          <div class="entry-main">
            <h3>${esc(j.role)}</h3>
            <p class="entry-org">${esc(j.company)}${j.location ? `, ${esc(j.location)}` : ''}</p>
            ${j.summary ? `<p>${esc(j.summary)}</p>` : ''}
            ${j.highlights?.length ? `<ul class="highlights">${j.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : ''}
          </div>
          ${side ? `<div class="entry-side">${side}</div>` : ''}
          ${
            j.engagements?.length
              ? `<ol class="engagements">${j.engagements
                  .map(
                    (e) => `
            <li class="entry entry-sub">
              <p class="entry-period">${esc(e.period)}</p>
              <div class="entry-main">
                <h4>${esc(e.name)}</h4>
                <ul class="highlights">${e.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
              </div>
              ${e.tech?.length ? `<div class="entry-side">${techLine(e.tech)}</div>` : ''}
            </li>`,
                  )
                  .join('')}
          </ol>`
              : ''
          }
        </li>`;
}

function work() {
  return section('experience', `<ol class="entries">${experience.map(job).join('')}</ol>`);
}

function researchList() {
  return section(
    'research',
    research
      .map((p) => {
        return `
    <article class="paper">
      <h3 class="paper-title">${esc(p.title)}</h3>
      <p class="paper-meta">${esc(p.authors)} <span aria-hidden="true">·</span> ${esc(p.date)} <span aria-hidden="true">·</span> ${esc(p.status)}</p>
      <p class="paper-summary">${esc(p.summary)}</p>
      <details class="abstract">
        <summary>Abstract</summary>
        <p>${p.abstractHtml}</p>
      </details>
      <p class="paper-links">${link('Open PDF', p.pdf, { newTab: true })}${download('Download PDF', p.pdf, p.pdfName)}${p.links.map((l) => link(esc(l.label), l.href)).join('')}</p>
    </article>`;
      })
      .join(''),
  );
}

function projectEntry(p: (typeof projects)[number]) {
  return `
        <li class="project" id="${slug(p.title)}">
          <div class="project-head">
            <h3>${esc(p.title)}</h3>
            ${p.status ? `<p class="project-status">${esc(p.status)}</p>` : ''}
            <p class="project-links">
              ${p.paper ? link(`Paper in §${sectionNumber('research')}`, p.paper, { srExtra: `for ${esc(p.title)}` }) : ''}
              ${p.repo ? link('Source', p.repo, { srExtra: `for ${esc(p.title)}` }) : ''}
              ${p.live ? link('Live', p.live, { srExtra: esc(p.title) }) : ''}
            </p>
          </div>
          ${p.result ? `<p class="project-result">${esc(p.result)}</p>` : ''}
          <p>${esc(p.description.replace('§3', `§${sectionNumber('research')}`))}</p>
          <p class="tech">${esc(p.tech.join(' · '))}</p>
        </li>`;
}

function projectList() {
  const featured = projects.filter((p) => p.featured);
  const rest = projects.filter((p) => !p.featured);
  return section(
    'projects',
    `
    <ol class="projects">${featured.map(projectEntry).join('')}
    </ol>
    ${rest.length ? `<h3 class="sub">More projects</h3>
    <ol class="projects project-grid">${rest.map(projectEntry).join('')}
    </ol>` : ''}`,
  );
}

function schooling() {
  return section(
    'education',
    `
    <ol class="entries">
      ${education
        .map(
          (e) => `
        <li class="entry">
          <p class="entry-period">${esc(e.period)}</p>
          <div>
            <h3>${esc(e.degree)}</h3>
            <p class="entry-org">${esc(e.school)}</p>
            ${e.project ? `<p class="entry-project">${esc(e.project)}${e.projectLink ? ` ${link('See the project', e.projectLink)}` : ''}</p>` : ''}
            ${e.modules ? `<p class="modules">${esc(e.modules)}</p>` : ''}
          </div>
        </li>`,
        )
        .join('')}
    </ol>`,
  );
}

function skillList() {
  return section('skills', rows(skills.map((g) => ({ label: g.name, value: g.items.join(', ') }))));
}

function contact() {
  return section(
    'contact',
    `
    <p class="contact-text">${esc(profile.contactBlurb)}</p>
    <p class="contact-email-row">
      <a class="contact-email" href="mailto:${esc(profile.email)}">${esc(profile.email)}</a>
      <button type="button" class="ctl-btn" data-copy="${esc(profile.email)}" hidden>Copy address</button>
      <span class="copy-status" role="status" data-copy-status></span>
    </p>
    ${actions(false)}
    ${socialLinks('contact-links')}`,
  );
}

function footer() {
  return `
  <footer class="footer">
    <div class="wrap footer-inner">
      <span>© ${new Date().getFullYear()} ${esc(profile.name)}</span>
      <span>Updated December 2026 · plain TypeScript, rendered at build time. ${link('Source for this site', 'https://github.com/Arei1997/Arei1997.github.io')}</span>
    </div>
  </footer>`;
}

export function renderPage() {
  return `
  <a class="skip-link" href="#main">Skip to content</a>
  ${header()}
  ${margin()}
  <main id="main">
    ${hero()}
    ${about()}
    ${schooling()}
    ${work()}
    ${skillList()}
    ${projectList()}
    ${researchList()}
    ${contact()}
  </main>
  ${footer()}`;
}
