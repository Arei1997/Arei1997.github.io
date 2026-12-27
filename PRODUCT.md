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
The personal site of Arei M: an SC-cleared software engineer and AI engineer at Mercator Digital (previously on HMRC's critical national infrastructure) with an aeronautical engineering background, who starts a PhD in Computer Science at the University of Manchester in April 2027 (LLMs for code generation in test-only development; supervisor Suzanne Embury).

It is working if a visitor leaves having **emailed Arei** or **downloaded the CV**.

## Positioning
An engineer moving into research, who shows depth through working artefacts rather than claims about it:
- a working paper with Lean-checked proofs, with its PDF;
- shipped software projects.

## Operating Context
- Read on desktop and phone, in light and dark mode.
- Visitors often arrive from the CV or an application and may jump straight to the research or contact sections.
- Static site on GitHub Pages: Vite + TypeScript, no framework. The page is rendered to HTML at build time from `src/content.ts`, and client JavaScript only adds behaviour.

## Capabilities and Constraints
- One page: About, Education, Experience, Skills, Projects, Research, Contact.
- The live Figure 1 and the in-page paper viewer were removed at the owner's request; the paper links to its PDF.
- The CV is at `public/cv.pdf`. The single source of copy is `src/content.ts`, and it must agree with the CV: the CV is the source of truth for titles, dates, metrics and credentials.
- No AI-tool attribution anywhere in the code, commits or site.

## Brand Commitments
- **Must keep:** the maths/CS academic-paper feel (numbered sections, serif reading type).
- **Required qualities, in the owner's words:** professional, clean, readable.
- **Open to change:** the contour-line background and everything else visual. Suggestions are welcome.
- Voice: plain, specific, first person; no hype, no "corny" lines.

## Evidence on Hand
- Paper: `public/research/edge-intensity.pdf` and the repo github.com/Arei1997/edge-intensity.
- CV: `public/cv.pdf`.
- Project repos are linked from `src/content.ts`.
- There are no testimonials, metrics or press. Don't invent any.

## Product Principles
1. Show the work; don't describe it. A working artefact beats an adjective.
2. Readable first: typography and structure serve both a skim by a recruiter and a close read by an academic.
3. Every section should make it easy to reach the CV or email.
4. Restraint is part of the credibility. Nothing decorative that competes with the content.

## Accessibility & Inclusion
Reduced motion is respected: entrances are disabled. The page must stay readable in light and dark mode and work without JavaScript.
