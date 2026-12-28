/**
 * Builds the page markup from src/content.ts. Pure string functions with no DOM access:
 * vite.config.ts calls renderPage() at build time, so the HTML ships fully rendered.
 */
import { education, experience, profile, projects, research, skills } from './content.ts';
import { esc } from './lib/html.ts';
import { icons, type Icon } from './lib/icons.ts';

const newTab = (href: string) => (/^https?:|\.pdf$/.test(href) ? ' target="_blank" rel="noopener noreferrer"' : '');
const newTabNote = (href: string) => (newTab(href) ? '<span class="sr-only"> (opens in a new tab)</span>' : '');

/** A link with its icon tile, which never wraps away from the first word. */
function chip(href: string, icon: Icon, text: string, attrs = newTab(href)) {
  const [first, ...rest] = text.split(' ');
  const label = `<span class="nb"><i>${icons[icon]}</i>${first}</span>${rest.length ? ` ${rest.join(' ')}` : ''}`;
  return `<a href="${esc(href)}"${attrs}>${label}${attrs === newTab(href) ? newTabNote(href) : ''}</a>`;
}

const titleLink = (title: string, href: string) => `<a href="${esc(href)}"${newTab(href)}>${esc(title)}${newTabNote(href)}</a>`;

/** Escaped text in which **this** is set bold. */
const strong = (s: string) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');
const points = (items: string[] = []) => items.map((h) => `<p>${strong(h)}</p>`).join('');
const tools = (items: string[] = []) => (items.length ? `<p class="tech">${items.map(esc).join(', ')}</p>` : '');
const heading = (title: string, side = '', tag = 'h3') =>
  `<header><${tag}>${title}</${tag}>${side && `<span class="when">${esc(side)}</span>`}</header>`;

/** Icons for the links inside the opening text, by the section they lead to. */
const SECTION_ICONS: Record<string, Icon> = { work: 'crown', education: 'cap', projects: 'spark' };
const withIcons = (html: string) =>
  html.replace(/<a href="#(\w+)">(.+?)<\/a>/g, (_, id: string, text: string) => chip(`#${id}`, SECTION_ICONS[id], text));

const intro = () => {
  const [github, linkedin] = profile.links;
  return `<h1>${esc(profile.name)}</h1>
    <p class="where"><i>${icons.pin}</i>${esc(profile.location)} <span id="clock"></span></p>
    ${profile.aboutHtml.map((p) => `<p>${withIcons(p)}</p>`).join('')}
    <p class="reach">Reach me by ${chip(`mailto:${profile.email}`, 'mail', 'email')} or on ${chip(linkedin.href, 'linkedin', linkedin.label)} and ${chip(github.href, 'github', github.label)}. Here is my ${chip(profile.cv, 'page', 'CV', ` download="${esc(profile.cvName)}"`)}.</p>`;
};

const work = () =>
  experience
    .map(
      (j) => `<article>${heading(esc(j.company), j.period)}<p class="role">${esc(j.role)}</p>${points(j.highlights)}${tools(j.tech)}
      ${(j.engagements ?? []).map((e) => `<section>${heading(esc(e.name), e.period, 'h4')}${points(e.highlights)}${tools(e.tech)}</section>`).join('')}</article>`,
    )
    .join('');

const projectList = () =>
  `<div class="grid">${projects
    .map((p) => `<article>${heading(p.repo ? titleLink(p.title, p.repo) : esc(p.title))}${points([p.description])}${tools(p.tech)}</article>`)
    .join('')}</div>`;

const researchList = () =>
  research
    .map(
      (p) => `<article>${heading(titleLink(p.title, p.pdf))}<p class="role">${esc(p.status)}, ${esc(p.date)}</p>${points([p.summary])}
      <p>${[chip(p.pdf, 'page', 'Paper'), ...p.links.map((l) => chip(l.href, 'github', l.label))].join(' &nbsp; ')}</p></article>`,
    )
    .join('');

const schooling = () =>
  education
    .map((e) => `<article>${heading(esc(e.degree), e.period)}<p class="role">${esc(e.school)}</p>${points(e.project ? [e.project] : [])}${e.modules ? `<p class="tech">Modules: ${e.modules.map(esc).join(', ')}</p>` : ''}</article>`)
    .join('');

const skillList = () => `<dl>${skills.map((g) => `<div><dt>${esc(g.name)}</dt><dd>${g.items.map(esc).join(', ')}</dd></div>`).join('')}</dl>`;

/** The sections in menu order. They follow one another down the page. */
const SECTIONS: [id: string, body: () => string][] = [
  ['intro', intro],
  ['work', work],
  ['projects', projectList],
  ['research', researchList],
  ['education', schooling],
  ['skills', skillList],
];

const view = ([id, body]: (typeof SECTIONS)[number]) => {
  const name = id === 'research' ? 'Independent research' : id[0].toUpperCase() + id.slice(1);
  const title = id === 'intro' ? '' : `<h2>${name}</h2>`;
  return `<section class="view" id="${id}" data-view="${id}">${title}${body()}</section>`;
};

export function renderPage() {
  return `
  <a class="skip-link" href="#main">Skip to content</a>
  <canvas id="scene" role="img" aria-label="Pixel landscape that changes with each section: a red tree on a hill, a port, hot air balloons, an observatory, a city by a river and a cabin in the mountains"></canvas>
  <div id="cover"></div>
  <main id="main" tabindex="-1">
    ${SECTIONS.map(view).join('\n    ')}
  </main>
  <div class="foot">
    <audio autoplay loop preload="auto" src="./background.mp3?v=4"></audio>
    <nav aria-label="Sections"><canvas id="cat" width="17" height="8" aria-hidden="true"></canvas>${SECTIONS.map(([id]) => `<a href="#${id}">${id}</a>`).join('<span aria-hidden="true">·</span>')}</nav>
    <button id="music" type="button" aria-label="Play background music" title="Play background music">
      <svg viewBox="0 0 12 12" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true">
        <path class="play" d="M3 1h2v1h1v1h2v1h1v1h2v2H9v1H8v1H6v1H5v1H3z"/>
        <path class="pause" d="M2 2h3v8H2zM7 2h3v8H7z"/>
      </svg>
    </button>
    <button id="mode" type="button" aria-label="Night mode"><svg viewBox="0 0 12 12" fill="currentColor" shape-rendering="crispEdges" aria-hidden="true"><path d="M3 1h3v1H5v1H4v4h1v1h1v1h4v1H9v1H3v-1H2V9H1V3h1V2h1zM9 1h1v1h1v1h-1v1H9V3H8V2h1z"/></svg></button>
  </div>`;
}
