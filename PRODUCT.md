# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Two audiences, weighted equally:
- **Academics**: PhD supervisors, researchers and future collaborators judging the quality of Arei's research and mathematics.
- **Industry hiring**: recruiters and engineering managers judging Arei as a software engineer or ML engineer.

Typical situation: a single visit, often from a link in an email, an application or the CV, with a few minutes to decide whether to follow up.

## Product Purpose
The personal site of Arei Mohammed: an SC-cleared software engineer and AI engineer at Mercator Digital (previously on HMRC's critical national infrastructure) with an aeronautical engineering background, who starts a PhD in Computer Science at the University of Manchester in April 2027 (LLMs for code generation in test-only development; supervisor Suzanne Embury).

It is working if a visitor leaves having **emailed Arei** or **downloaded the CV**.

## Positioning
An engineer moving into research, who shows depth through working artefacts rather than claims about it:
- a live lattice Boltzmann simulation from Arei's undergraduate thesis (a cylinder with a hinged flap), with an agent learning to cut its drag as you watch;
- a working paper with Lean-checked proofs that can be read in full on the page;
- shipped software projects.

## Operating Context
- Read on desktop and phone, in light and dark mode.
- Visitors often arrive from the CV or an application and may jump straight to the research or contact sections.
- Static site on GitHub Pages: Vite + TypeScript, no framework. The page is rendered to HTML at build time from `src/content.ts`, and client JavaScript only adds behaviour.

## Capabilities and Constraints
- One page: About, Experience, Research, Projects, Education, Skills, Contact.
- Figure 1 is a real-time D2Q9 lattice Boltzmann solver (Re 150) in which a PPO agent learns, live, to turn the tail and cut the drag. It is kept small and has no control bar, at the owner's request; pressing the flow pauses it. It must stay physically honest, so don't fake the numbers or the learning. The dashed "best fixed angle" value was measured with the same solver.
- The research reader is a scrollable stack of pre-rendered PDF page images (`scripts/paper-pages.sh`), with open/download links to the PDF.
- The CV is at `public/cv.pdf`. The single source of copy is `src/content.ts`, and it must agree with the CV: the CV is the source of truth for titles, dates, metrics and credentials.
- No AI-tool attribution anywhere in the code, commits or site.

## Brand Commitments
- **Must keep:** the Figure 1 simulation, the in-page scrollable paper, and the maths/CS academic-paper feel (numbered sections, captioned figures, serif reading type).
- **Required qualities, in the owner's words:** professional, clean, readable.
- **Visual direction (December 2026):** inspired by dominik.sh. Printed objects on a calm page: a pass with a portrait drawn as a neural-network mesh, a parts-tag contact card in buff, chart paper for Figure 1, banded listing paper for projects. Mono for anything printed, serif for reading. British racing green for the pass, buff for the tag, pale green paper; brick red marks links and measured results only.
- Voice: plain, specific, first person; no hype, no "corny" lines.

## Evidence on Hand
- Paper: `public/research/edge-intensity.pdf`, with page images in `public/research/pages/` and the repo github.com/Arei1997/edge-intensity.
- CV: `public/cv.pdf`.
- Project repos are linked from `src/content.ts`.
- The thesis results Figure 1 reproduces: mean C_D 1.65.
- There are no testimonials, metrics or press. Don't invent any.

## Product Principles
1. Show the work; don't describe it. A working artefact beats an adjective.
2. Readable first: typography and structure serve both a skim by a recruiter and a close read by an academic.
3. Every section should make it easy to reach the CV or email.
4. Restraint is part of the credibility. Nothing decorative that competes with the content.

## Accessibility & Inclusion
Reduced motion is respected: Figure 1 starts paused, and entrances are disabled. The page must stay readable in light and dark mode and work without JavaScript (the figure hides itself).
