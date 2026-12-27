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

/** The page's one pattern: reading text in the main column, small facts beside it. */
const row = (main: string, side: string) =>
  `<div class="pair"><div class="main">${main}</div><div class="side">${side}</div></div>`;

const facts = (items: Row[]) =>
  `<dl class="facts">${items.map((r) => `<div><dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd></div>`).join('')}</dl>`;

/** One point reads as a sentence; only several make a list. */
const points = (items: string[] = []) =>
  items.length === 1 ? `<p>${esc(items[0])}</p>` : items.length ? `<ul class="bullets">${items.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>` : '';

const note = (text?: string, cls = 'note') => (text ? `<p class="${cls}">${esc(text)}</p>` : '');

const date = (text: string) => note(text, 'note date');

/** Tools, with the dot kept at the end of a line rather than the start of the next. */
const tools = (items: string[] = []) => (items.length ? `<p class="note">${items.map((t, i) => `<span>${esc(t)}${i < items.length - 1 ? ' ·' : ''}</span>`).join(' ')}</p>` : '');

const links = (items: string[]) => (items.length ? `<p class="links">${items.join('')}</p>` : '');

const profileLinks = profile.links.map((l) => link(esc(l.label), l.href));

function section(id: SectionId, body: string) {
  return `
  <section id="${id}" class="section" aria-labelledby="${id}-title">
    <h2 id="${id}-title">${SECTIONS[sectionNumber(id) - 1].title}</h2>
    <div class="rows">${body}</div>
  </section>`;
}

/** Name, actions and contents: a column beside the text on wide screens; above it, with the contents
    as a sticky row, on narrow ones. */
function menu() {
  return `
  <header class="menu">
    <div class="who">
      <h1>${esc(profile.name)}</h1>
      <p>${profile.role.split(' · ').map((r) => `<span>${esc(r)}</span>`).join(' ')}</p>
    </div>
    <div class="actions">
      ${download('Download CV', profile.cv, profile.cvName, 'btn')}
      <a class="btn btn-outline" href="mailto:${esc(profile.email)}">Email me</a>
      ${links(profileLinks)}
    </div>
    <nav aria-label="Sections">
      ${SECTIONS.map((s, i) => `<a href="#${s.id}" data-nav="${s.id}"><span aria-hidden="true">§${i + 1}</span>${s.title}</a>`).join('')}
    </nav>
  </header>`;
}

/** The opening: the first sentences large across the page, the rest in short columns under them.
    Its title is for screen readers and the menu only. */
const degrees = () =>
  `<ul class="degrees">${education
    .flatMap((e) =>
      e.top
        ? `<li><img src="${esc(e.top.icon)}" width="42" height="42" alt=""><span>${esc(e.degree)}<small>${esc(e.top.name)}</small></span></li>`
        : [],
    )
    .join('')}</ul>`;

function about() {
  const [lead, ...rest] = profile.aboutHtml.map((p) => `<p>${p}</p>`);
  return `
  <section id="about" class="section" aria-labelledby="about-title">
    <h2 id="about-title" class="sr-only">About</h2>
    <div class="lead">${lead}</div>
    <div class="under">${rest.join('')}${degrees()}${facts(profile.facts)}</div>
  </section>`;
}

const schooling = () =>
  section(
    'education',
    education
      .map((e) =>
        row(
          `<h3>${esc(e.degree)}</h3>
          <p class="org">${esc(e.school)}</p>
          ${e.project ? `<p>${esc(e.project)}</p>` : ''}`,
          date(e.period),
        ),
      )
      .join(''),
  );

const work = () =>
  section(
    'experience',
    experience
      .map(
        (j) =>
          row(
            `<h3>${esc(j.role)}</h3><p class="org">${esc(j.company)}</p>${points(j.highlights)}`,
            date(j.period) + tools(j.tech),
          ) +
          (j.engagements ?? [])
            .map((e) => row(`<h4>${esc(e.name)}</h4>${points(e.highlights)}`, date(e.period) + tools(e.tech)))
            .join(''),
      )
      .join(''),
  );

function skillList() {
  const groups = skills.map((g) => ({ label: g.name, value: g.items.join(', ') }));
  const half = Math.ceil(groups.length / 2);
  return section('skills', row(facts(groups.slice(0, half)), facts(groups.slice(half))));
}

const projectList = () =>
  section(
    'projects',
    projects
      .map((p) =>
        row(
          `<h3 id="${slug(p.title)}">${esc(p.title)}</h3>
          <p>${esc(p.description)}</p>`,
          note(p.status) +
            tools(p.tech) +
            links(p.repo ? [link('Source', p.repo, { srExtra: `for ${esc(p.title)}` })] : []),
        ),
      )
      .join(''),
  );

const researchList = () =>
  section(
    'research',
    research
      .map((p) =>
        row(
          `<h3>${esc(p.title)}</h3>
          <p>${esc(p.summary)}</p>`,
          date(`${p.date} · ${p.status}`) +
            links([
              link('Open PDF', p.pdf, { newTab: true }),
              ...p.links.map((l) => link(esc(l.label), l.href)),
            ]),
        ),
      )
      .join(''),
  );

const contact = () =>
  section(
    'contact',
    row(
      `<p class="email">
        <a href="mailto:${esc(profile.email)}">${esc(profile.email)}</a>
        <button type="button" data-copy="${esc(profile.email)}" hidden>Copy address</button>
        <span class="note" role="status" data-copy-status></span>
      </p>`,
      '',
    ),
  );

const footer = () => `
  <footer class="section">
    <div class="rows">${row(
      note(`© ${new Date().getFullYear()} ${profile.name} · Updated December 2026`),
      links([link('Source for this site', 'https://github.com/Arei1997/Arei1997.github.io')]),
    )}</div>
  </footer>`;

export function renderPage() {
  return `
  <a class="skip-link" href="#main">Skip to content</a>
  <div class="page">
    ${menu()}
    <main id="main">
      ${about()}
      ${schooling()}
      ${work()}
      ${skillList()}
      ${projectList()}
      ${researchList()}
      ${contact()}
      ${footer()}
    </main>
  </div>`;
}
