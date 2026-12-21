/**
 * Builds the page markup from src/content.ts. Pure string functions with no DOM access:
 * vite.config.ts calls renderPage() at build time, so the HTML ships fully rendered.
 */
import { education, experience, profile, projects, research, skills, type Row } from './content.ts';
import { esc } from './lib/html.ts';

export const SECTIONS = [
  { id: 'about', title: 'About' },
  { id: 'experience', title: 'Experience' },
  { id: 'research', title: 'Research' },
  { id: 'projects', title: 'Projects' },
  { id: 'education', title: 'Education' },
  { id: 'skills', title: 'Skills' },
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
  const rl = projects.find((p) => /flow control/i.test(p.title));
  return `
  <section id="top" class="hero" aria-label="Introduction">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <h1 class="hero-name">${esc(profile.name)}</h1>
        <p class="hero-role">${esc(profile.role)}</p>
        <p class="hero-tagline">${esc(profile.tagline)}</p>
        ${actions(true)}
        ${socialLinks('hero-links')}
      </div>
      <figure class="figure">
        <div class="figure-frame" data-wake>
          <img class="figure-poster" src="/figure-1.png" width="1137" height="854" loading="lazy" alt="A still of the simulation: red and blue vortices shed alternately behind the cylinder, with the drag trace below." />
          <div class="panel">
            <canvas class="field" aria-hidden="true"></canvas>
            <p class="readout" aria-hidden="true">Re = 150 <i>·</i> t = <b data-t>0.0</b> <i>·</i> θ = <b data-theta>+30.0°</b></p>
          </div>
          <div class="panel panel-trace">
            <canvas class="trace" aria-hidden="true"></canvas>
            <p class="readout readout-cd" aria-hidden="true">C<sub>D</sub> = <b data-cd>—</b> <i>·</i> <span class="dash"></span> thesis mean 1.65</p>
          </div>
        </div>
        <div class="figure-controls">
          <button type="button" class="ctl-btn" data-play>Pause</button>
          <fieldset class="ctl-mode">
            <legend>Tail</legend>
            <label><input type="radio" name="tail" value="free" data-mode checked /><span>Free</span></label>
            <label><input type="radio" name="tail" value="fixed" data-mode /><span>Fixed</span></label>
          </fieldset>
          <label class="ctl-range">
            <span class="sr-only">Tail angle</span>
            <input type="range" min="-60" max="60" step="1" value="0" data-angle disabled />
            <output data-angle-out>0°</output>
          </label>
          <button type="button" class="ctl-btn" data-restart>Restart</button>
        </div>
        <figcaption>
          <b>Figure 1.</b> Vortex shedding behind a cylinder with a hinged tail at <span class="math">Re = 150</span>,
          the set-up of my undergraduate thesis in aeronautical engineering: vorticity above, drag coefficient <span class="math">C<sub>D</sub></span> recorded below, against the thesis’s mean of 1.65.
          The tail swings on a torsional spring, driven by the wake.
          <span class="js-only">Set the tail to <i>Fixed</i> and move the slider to hold it still${
            rl ? `, as the RL agent in my <a class="link" href="#${slug(rl.title)}">flow-control project</a> learned to,` : ','
          } and watch the drag respond. Solved live in your browser with a lattice Boltzmann method.</span>
        </figcaption>
      </figure>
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
        const pad = (n: number) => String(n).padStart(2, '0');
        const pages = Array.from(
          { length: p.pageCount },
          (_, i) =>
            `<img src="${esc(p.pagesDir)}/p-${pad(i + 1)}.jpg" width="${p.pageSize[0]}" height="${p.pageSize[1]}" alt="${
              i === 0 ? 'Page 1: title, author and abstract.' : ''
            }" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async" data-page="${i + 1}" />`,
        ).join('');
        return `
    <article class="paper">
      <h3 class="paper-title">${esc(p.title)}</h3>
      <p class="paper-meta">${esc(p.authors)} <span aria-hidden="true">·</span> ${esc(p.date)} <span aria-hidden="true">·</span> ${esc(p.status)}</p>
      <p class="paper-summary">${esc(p.summary)}</p>
      <details class="abstract">
        <summary>Abstract</summary>
        <p>${p.abstractHtml}</p>
      </details>
      <div class="reader" data-reader>
        <div class="reader-bar">
          <span class="reader-count" aria-hidden="true">Page <b data-reader-page>1</b> of ${p.pageCount}</span>
          <span class="reader-actions">
            ${link('Open PDF', p.pdf, { newTab: true })}
            ${download('Download PDF', p.pdf, p.pdfName)}
          </span>
        </div>
        <div class="reader-scroll" tabindex="0" role="region" aria-label="${esc(p.title)}, ${p.pageCount} pages as images. Open the PDF for selectable text.">
          ${pages}
          <a class="reader-more" href="${esc(p.pdf)}" target="_blank" rel="noopener">
            <span class="on-wide">Open the PDF for selectable text</span><span class="on-narrow">Read the full paper</span>
            <span class="reader-more-sub">PDF, ${p.pageCount} pages${icon('out')}</span>
          </a>
        </div>
      </div>
      <p class="paper-links">${p.links.map((l) => link(esc(l.label), l.href)).join('')}</p>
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
          <p>${esc(p.description)}</p>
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
    ${work()}
    ${researchList()}
    ${projectList()}
    ${schooling()}
    ${skillList()}
    ${contact()}
  </main>
  ${footer()}`;
}
