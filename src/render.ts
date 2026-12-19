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

const NAV: SectionId[] = ['about', 'experience', 'research', 'projects', 'skills', 'contact'];

const external = (href: string) => (/^https?:/.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '');

const rows = (items: Row[]) =>
  `<dl class="rows">${items.map((r) => `<div><dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd></div>`).join('')}</dl>`;

function section(id: SectionId, body: string) {
  const n = SECTIONS.findIndex((s) => s.id === id) + 1;
  const { title } = SECTIONS[n - 1];
  return `
  <section id="${id}" class="section" aria-labelledby="${id}-title">
    <div class="wrap section-grid">
      <h2 id="${id}-title" class="section-title reveal"><span class="num">§${n}</span>${title}</h2>
      <div class="section-body reveal">${body}</div>
    </div>
  </section>`;
}

function header() {
  const name = profile.name.split(' ');
  return `
  <header class="topbar">
    <div class="wrap topbar-inner">
      <a class="brand" href="#top">${esc(name[0])} <span>${esc(name.slice(1).join(' '))}</span></a>
      <nav class="nav" aria-label="Sections">
        ${NAV.map((id) => `<a href="#${id}" data-nav="${id}">${SECTIONS.find((s) => s.id === id)!.title}</a>`).join('')}
      </nav>
      ${profile.cv ? `<a class="topbar-cv" href="${esc(profile.cv)}" download>CV <span aria-hidden="true">↓</span></a>` : ''}
    </div>
  </header>`;
}

function hero() {
  const [first, ...rest] = profile.name.split(' ');
  return `
  <section id="top" class="hero" aria-label="Introduction">
    <div class="wrap hero-grid">
      <div class="hero-copy">
        <p class="eyebrow">${esc(profile.role)} <span aria-hidden="true">·</span> ${esc(profile.location)}</p>
        <h1 class="hero-name">${esc(first)} <em>${esc(rest.join(' '))}</em></h1>
        <p class="hero-tagline">${esc(profile.tagline)}</p>
        <p class="hero-links">
          <a class="btn" href="#projects">Selected work</a>
          <a class="link" href="mailto:${esc(profile.email)}">Email</a>
          ${profile.links.map((l) => `<a class="link" href="${esc(l.href)}"${external(l.href)}>${esc(l.label)}</a>`).join('')}
        </p>
      </div>
      <figure class="figure">
        <div class="figure-frame" data-wake>
          <div class="panel">
            <canvas class="field" aria-hidden="true"></canvas>
            <p class="readout" aria-hidden="true">Re = 150 <i>·</i> t = <b data-t>0.0</b> <i>·</i> θ = <b data-theta>+30.0°</b></p>
          </div>
          <div class="panel panel-trace">
            <canvas class="trace" aria-hidden="true"></canvas>
            <p class="readout readout-cd" aria-hidden="true">C<sub>D</sub> = <b data-cd>—</b> <i>·</i> thesis mean <span class="dash"></span> 1.65</p>
          </div>
        </div>
        <div class="figure-controls">
          <button type="button" class="ctl-btn" data-play aria-pressed="false">Pause</button>
          <label class="ctl"><input type="checkbox" data-free checked /> Free tail</label>
          <label class="ctl ctl-range">Set angle <input type="range" min="-60" max="60" step="1" value="0" data-angle /> <output data-angle-out>0°</output></label>
        </div>
        <figcaption>
          <b>Figure 1.</b> Vortex shedding behind a cylinder with a hinged tail at <span class="math">Re = 150</span>,
          the set-up of my undergraduate thesis: vorticity above, drag coefficient <span class="math">C<sub>D</sub></span> recorded below, against the thesis's mean of 1.65.
          The tail swings on a torsional spring, driven by the wake, or you can set its angle as the RL agent did.
          Solved live in your browser with a lattice Boltzmann method.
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

function work() {
  return section(
    'experience',
    `
    <ol class="entries">
      ${experience
        .map(
          (job) => `
        <li class="entry">
          <p class="entry-period">${esc(job.period)}</p>
          <div>
            <h3>${esc(job.role)}</h3>
            <p class="entry-org">${esc(job.company)}${job.location ? `, ${esc(job.location)}` : ''}</p>
            <p>${esc(job.summary)}</p>
            <ul class="highlights">${job.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>
          </div>
        </li>`,
        )
        .join('')}
    </ol>`,
  );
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
            `<img src="${esc(p.pagesDir)}/p-${pad(i + 1)}.jpg" width="${p.pageSize[0]}" height="${p.pageSize[1]}" alt="" loading="${i < 2 ? 'eager' : 'lazy'}" decoding="async" data-page="${i + 1}" />`,
        ).join('');
        return `
    <article class="paper">
      <h3 class="paper-title">${esc(p.title)}</h3>
      <p class="paper-meta">${esc(p.authors)} <span aria-hidden="true">·</span> ${esc(p.date)} <span aria-hidden="true">·</span> ${esc(p.status)} <span aria-hidden="true">·</span> ${p.pageCount} pages</p>
      <p class="paper-summary">${esc(p.summary)}</p>
      <div class="reader" data-reader>
        <div class="reader-bar">
          <span class="reader-count" aria-hidden="true">Page <b data-reader-page>1</b> of ${p.pageCount}</span>
          <span class="reader-actions">
            <a href="${esc(p.pdf)}" target="_blank" rel="noopener">Open PDF <span aria-hidden="true">↗</span></a>
            <a href="${esc(p.pdf)}" download>Download</a>
          </span>
        </div>
        <div class="reader-scroll" tabindex="0" role="region" aria-label="${esc(p.title)}, ${p.pageCount} pages as images. Open the PDF for selectable text.">
          ${pages}
        </div>
      </div>
      <p class="paper-links">${p.links.map((l) => `<a class="link" href="${esc(l.href)}"${external(l.href)}>${esc(l.label)}</a>`).join('')}</p>
    </article>`;
      })
      .join(''),
  );
}

function projectList() {
  const n = SECTIONS.findIndex((s) => s.id === 'projects') + 1;
  return section(
    'projects',
    `
    <ol class="projects">
      ${projects
        .map(
          (p, i) => `
        <li class="project">
          <div class="project-head">
            <h3><span class="num">${n}.${i + 1}</span>${esc(p.title)}</h3>
            <p class="project-links">
              ${p.paper ? `<a href="${esc(p.paper)}"${external(p.paper)}>Paper<span class="sr-only"> for ${esc(p.title)}</span> <span aria-hidden="true">↗</span></a>` : ''}
              ${p.repo ? `<a href="${esc(p.repo)}"${external(p.repo)}>Source<span class="sr-only"> for ${esc(p.title)}</span> <span aria-hidden="true">↗</span></a>` : ''}
              ${p.live ? `<a href="${esc(p.live)}"${external(p.live)}>Live<span class="sr-only"> ${esc(p.title)}</span> <span aria-hidden="true">↗</span></a>` : ''}
            </p>
          </div>
          <p>${esc(p.description)}</p>
          <p class="tech">${esc(p.tech.join(' · '))}</p>
        </li>`,
        )
        .join('')}
    </ol>`,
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
            ${e.project ? `<p class="entry-project">${esc(e.project)}</p>` : ''}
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
    <a class="contact-email" href="mailto:${esc(profile.email)}">${esc(profile.email)}</a>
    <p class="contact-links">
      ${profile.cv ? `<a class="btn" href="${esc(profile.cv)}" download>Download CV</a>` : ''}
      ${profile.links.map((l) => `<a class="link" href="${esc(l.href)}"${external(l.href)}>${esc(l.label)}</a>`).join('')}
    </p>`,
  );
}

function footer() {
  return `
  <footer class="footer">
    <div class="wrap footer-inner">
      <span>© ${new Date().getFullYear()} ${esc(profile.name)}</span>
      <span>Set in Newsreader, Inter and JetBrains Mono.</span>
    </div>
  </footer>`;
}

export function renderPage() {
  return `
  <a class="skip-link" href="#main">Skip to content</a>
  ${header()}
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
