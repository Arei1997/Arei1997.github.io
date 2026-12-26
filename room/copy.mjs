// Every fact below comes from src/content.ts or from what Arei listed. The Supra, guitars, record player, LEGO, Pokémon, prints and cat are decoration: they open nothing.
import { profile, experience, education, research, projects, skills } from '../src/content.ts';
const site = profile.siteUrl, text = site + '/cv/', P = (t) => projects.find((p) => p.title === t);
const esc = (s) => s.replace(/&(?!\w+;)/g, '&amp;').replace(/</g, '&lt;');
const a = (href, label) => `<a href="${href}"${/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : ''}>${label}</a>`;
const tech = (t) => (t ? `<p class="tech">${t.map(esc).join(' · ')}</p>` : '');
const list = (h) => (h ? `<ul>${h.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : '');
const mail = `mailto:${profile.email}`, cv = site + profile.cv;
const interest = (l) => profile.interests.find((i) => i.label === l).value;
const relink = (h) => h.replaceAll('class="link" ', '').replaceAll('#figure-1', '#simulation');

const project = (p, h = 'h3') => `<section class="proj"><${h}>${esc(p.title)}</${h}>${p.result ? `<p class="result">${esc(p.result)}</p>` : ''}<p>${esc(p.description).replace('the paper in §3', a('#research', 'the paper under Research'))}</p>${tech(p.tech)}<p class="links">${[p.repo && a(p.repo, 'Code'), p.status && `<span>${esc(p.status)}</span>`].filter(Boolean).join(' ')}</p></section>`;
const paper = research[0];
// One entry on the timeline: the dates down the side, the work beside them.
const row = (when, body) => `<section class="row"><p class="when">${when.replace(' – ', '<br>– ').replace('Alongside delivery work', 'Alongside')}</p><div>${body}</div></section>`;
const told = (w) => `<p class="lead">${esc(w.brief.lead)}</p>${list(w.brief.points)}${tech(w.tech)}${w.repo ? `<p class="links">${a(w.repo, 'Code')}</p>` : ''}`;
const job = (j) => `<section class="job"><h3>${esc(j.company)}</h3><p class="meta">${esc(j.role)}${j.location ? `, ${j.location}` : ''}${j.engagements ? `<br>${j.period}` : ''}</p>${j.engagements ? j.engagements.map((e) => row(e.period, `<h4>${esc(e.name)}</h4>${told(e)}`)).join('') : row(j.period, told(j))}</section>`;
const school = (e) => row(e.period, `<h3>${esc(e.degree)}</h3><p class="meta">${esc(e.school)}</p>${e.project ? `<p>${esc(e.project)}</p>` : ''}${e.modules ? `<p class="tech">${esc(e.modules)}</p>` : ''}`);

// What is on the record player. Spotify keeps this playlist and changes its songs from time to time.
export const PLAYLIST = { id: '37i9dQZF1DWV7EzJMK2FUI', name: 'Jazz in the Background' };
// The CV sections, in reading order, then the things in the room that open but aren't sections.
// slug, id in the picture (ID in scene.mjs), title, line under the title, body
const sections = [
  ['experience', 3, 'Experience', '', experience.map(job).join('')],
  ['education', 5, 'Education', '', education.map(school).join('')],
  ['research', 2, 'Research', '', row(paper.date, `<h3>${esc(paper.title)}</h3><p class="meta">${paper.authors}. ${paper.status}</p>
    <p>${esc(paper.summary)}</p>
    <p class="actions">${a(site + paper.pdf, 'Read the PDF')} ${a(paper.links[0].href, paper.links[0].label)}</p>
    <details><summary>Abstract</summary><p>${paper.abstractHtml}</p></details>
    <p class="note">All 40 pages can also be read ${a(text + '#research', 'on the text version of this site')}.</p>`) + row('Live', `<h3>Flow simulation</h3><p>The set-up from my undergraduate thesis: flow past a cylinder with a hinged tail. ${a('#simulation', 'Run it here')}.</p>`)],
  ['projects', 4, 'Projects', '', projects.map((p) => project(p)).join('')],
  ['skills', 6, 'Skills', '', `${skills.map((g) => row(esc(g.name), `<p>${g.items.map(esc).join(', ')}</p>`)).join('')}${row('Certified', `<p>${esc(profile.facts.find((f) => f.label === 'Certifications').value).split(' · ').join('<br>')}</p>`)}`],
];
const extras = [
  ['simulation', 1, 'Live flow simulation', '', `
    <div class="fig" id="fig"><canvas id="flow" width="224" height="84" role="img" aria-label="Computed flow past a cylinder with a hinged tail, red and blue showing which way the fluid spins"></canvas>
    <div class="figbar js-only"><button type="button" id="flowrun">Pause the flow</button><label for="tail">Tail angle <output id="tailout">free</output></label><input id="tail" type="range" min="-45" max="45" step="1" value="0"><button type="button" id="tailfree" aria-pressed="true">Let it swing</button></div>
    <p class="read js-only">Drag coefficient <b id="cd">not running</b> <span id="ft"></span></p><noscript><p class="note">The picture of the room shows one computed frame. The live version needs JavaScript.</p></noscript></div>
    <p>The set-up from my undergraduate thesis: flow past a cylinder with a hinged tail, at a Reynolds number of 150. Move the tail and watch the drag change.</p>
    <p class="note">This is a real lattice Boltzmann solver running in the page. Here you move the tail yourself; in ${a(text + '#figure-1', 'Figure 1 on the text version')} an agent learns to do it, on a finer grid.</p>
    ${project(P('Deep RL for Active Flow Control'))}`],
  ['piano', 7, 'Piano', 'Piano Teacher', `<p>${esc(interest('Music'))}</p>${project(P('Piano Teacher'))}`],
  ['console', 8, 'PS1 and NES', 'Play a round', `
    <div class="fig game js-only" id="game"><div class="screen"><canvas id="ring" width="160" height="92" tabindex="0" role="img" aria-label="A small fighting game: you, in a red jacket, against a fighter in blue"></canvas><p class="call" id="call" role="status"></p><button type="button" id="fightgo">Play</button></div>
    <div class="pads"><button type="button" data-k="left" aria-label="Move left">←</button><button type="button" data-k="right" aria-label="Move right">→</button><button type="button" data-k="block">Block</button><button type="button" data-k="punch">Punch</button><button type="button" data-k="kick">Kick</button></div>
    <p class="hands"><kbd>←</kbd> <kbd>→</kbd> move, <kbd>↓</kbd> block, <kbd>J</kbd> punch, <kbd>K</kbd> kick</p></div>
    <p>A one-on-one fight in the spirit of Tekken. You are in the red jacket, and the first to win two rounds takes the match. Blocking and hitting back works better than mashing.</p><p>With games, what interests me is ${esc(interest('Games').replace(/^H/, 'h'))}</p>${project(P('Pickpath'))}`],
  ['records', 9, 'Record player', PLAYLIST.name, `
    <div class="fig js-only" id="deck"></div>
    <p>Press play and keep looking around: the music carries on after you close this.</p>
    <p class="note">Played by Spotify. Without a Spotify login you hear a short preview of each song. ${a('https://open.spotify.com/playlist/' + PLAYLIST.id, 'Open the playlist in Spotify')}</p>`],
];
const article = ([slug, id, name, opens, body], n) => `<article id="${slug}" data-id="${id}" data-n="${n}" data-name="${name}" data-opens="${esc(opens)}"><h2 tabindex="-1">${name}</h2>${opens ? `<p class="opens">${esc(opens)}</p>` : ''}${body}</article>`;
export const articles = [...sections.map((s, i) => article(s, i + 1)), ...extras.map((s) => article(s, ''))].join('\n');
export const index = `<nav aria-label="Sections"><ol class="ix">${sections.map(([slug, id, name], i) => `<li><a href="#${slug}" data-id="${id}"><span class="n">${i + 1}</span><span class="o">${name}</span></a></li>`).join('')}</ol>
<ul class="also"><li><a href="#piano" data-id="7">Piano</a></li><li><a href="#console" data-id="8">Fighting game on the television</a></li><li><a href="#records" data-id="9">Record player</a></li></ul></nav>`; // .also shows only when focused: these can otherwise only be reached through the picture
export const intro = profile.introHtml.map((p) => `<p>${relink(p).replace('In the figure below, an agent learns to cut drag in the set-up from', 'The monitor on the desk shows the flow from')}</p>`).join('');
export const head = { title: `${profile.name} — ${profile.role}`, tagline: esc(profile.tagline).replace(/"/g, '&quot;'), name: profile.name, site };
export const header = `<h1>${profile.name}</h1><p class="role">${esc(profile.role)}</p><p class="cta">${`<a class="btn" href="${cv}" download="${profile.cvName}">Download CV</a>`} <a class="btn line" href="${mail}">Email me</a></p><p class="addr">${profile.links.map((l) => a(l.href, l.label)).join(' ')}</p>`;
