/**
 * Builds the page markup from src/content.ts. Pure string functions with no DOM access:
 * vite.config.ts calls renderPage() at build time, so the HTML ships fully rendered.
 */
import { education, experience, profile, projects, research, skills, type Row } from './content.ts';
import { flow } from './lib/flow.ts';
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
  pin: '<path d="M8 14.5S3 10.2 3 6.5a5 5 0 0 1 10 0c0 3.7-5 8-5 8z"/><circle cx="8" cy="6.5" r="1.6"/>',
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

/** A title that opens its work: dark like the other titles, with the link blue under it. */
const titleLink = (title: string, href: string) =>
  `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(title)}<span class="sr-only"> (opens in a new tab)</span></a>`;

/** The one download pattern: label plus the down arrow. */
const download = (label: string, href: string, filename: string, cls = 'link') =>
  `<a class="${cls}" href="${esc(href)}" download="${esc(filename)}">${label}${icon('down')}</a>`;

/** The page's one pattern: reading text in the main column, small facts beside it. */
const row = (main: string, side: string, size = '') =>
  `<div class="pair"><div class="main${size && ` ${size}`}">${main}</div><div class="side">${side}</div></div>`;

const facts = (items: Row[]) =>
  `<dl class="facts">${items.map((r) => `<div><dt>${esc(r.label)}</dt><dd>${esc(r.value)}</dd></div>`).join('')}</dl>`;

/** Escaped text in which **this** is set bold. */
const strong = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

/** Each point is its own short paragraph. */
const points = (items: string[] = []) => items.map((h) => `<p>${strong(h)}</p>`).join('');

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
      <p>${profile.role.split(' · ').map((r) => `<span>${esc(r)}</span>`).join('<i>&nbsp;·</i> ')}</p>
    </div>
    <div class="actions">
      ${download('Download CV', profile.cv, profile.cvName, 'btn')}
      <a class="btn btn-outline" href="mailto:${esc(profile.email)}">Email me</a>
      ${links(profileLinks)}
      <p class="place">${icon('pin')}<span class="sr-only">Based in </span>${esc(profile.location)}</p>
    </div>
    <nav aria-label="Sections">
      ${SECTIONS.map((s, i) => `<a href="#${s.id}" data-nav="${s.id}"><span aria-hidden="true">§${i + 1}</span>${s.title}</a>`).join('')}
    </nav>
  </header>`;
}

/** The opening: the first sentences large across the page, the rest smaller under them, then the flow.
    Its title is for screen readers and the menu only. */
function about() {
  const [lead, ...rest] = profile.aboutHtml.map((p) => `<p>${p}</p>`);
  return `
  <section id="about" class="section" aria-labelledby="about-title">
    <h2 id="about-title" class="sr-only">About</h2>
    <div class="lead">${lead}</div>
    <div class="under">${rest.join('')}</div>
  </section>
  ${flow()}`;
}

const schooling = () =>
  section(
    'education',
    education
      .map((e) =>
        row(
          `<h3>${esc(e.degree)}</h3>
          <p class="org">${esc(e.school)}</p>
          ${points(e.project ? [e.project] : [])}`,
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
          `<h3 id="${slug(p.title)}">${p.repo ? titleLink(p.title, p.repo) : esc(p.title)}</h3>
          ${points([p.description])}`,
          note(p.status) +
            tools(p.tech) +
            links(p.repo ? [link('Source', p.repo, { srExtra: `for ${esc(p.title)}` })] : []),
          p.lead ? 'big' : 'small',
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
          `<h3>${titleLink(p.title, p.pdf)}</h3>
          ${points([p.summary])}`,
          date(`${p.date} · ${p.status}`) +
            links([
              link('Open PDF', p.pdf, { newTab: true }),
              ...p.links.map((l) => link(esc(l.label), l.href)),
            ]),
          'big',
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
      </p>
      <p class="reach">
        ${download('Download CV', profile.cv, profile.cvName, 'btn')}
        <button type="button" data-copy="${esc(profile.email)}" hidden>Copy address</button>
        <span class="note" role="status" data-copy-status></span>
      </p>`,
      links(profileLinks),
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
      <div class="thread">
      ${schooling()}
      ${work()}
      ${skillList()}
      ${projectList()}
      ${researchList()}
      ${contact()}
      </div>
      ${footer()}
    </main>
  </div>`;
}
