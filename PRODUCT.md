# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
- **Industry hiring**: recruiters and engineering managers judging Arei as a software engineer or ML engineer.

Typical situation: a single visit, often from a link in an email, an application or the CV, with a few minutes to decide whether to follow up.

## Product Purpose
The personal site of Arei M: an SC-cleared software engineer and AI engineer at Mercator Digital (previously on HMRC's critical national infrastructure) with an aeronautical engineering background.

It is working if a visitor leaves having **emailed Arei** or **downloaded the CV**.

## Positioning
An engineer who shows depth through working artefacts rather than claims about it:
- shipped software projects.

## Operating Context
- Read on desktop and phone, in light mode unless the visitor turns on night mode.
- Visitors often arrive from the CV or an application and may jump straight to the work or contact sections.
- Static site on GitHub Pages: Vite + TypeScript, no framework. The page is rendered to HTML at build time from `src/content.ts`, and client JavaScript only adds behaviour.

## Capabilities and Constraints
- One long page with a scene for each section, which changes as the page scrolls: intro (with contact links), work, projects, education, skills.
- The research section and its paper were removed at the owner's request (December 2026).
- The CV is at `public/cv.pdf`. The single source of copy is `src/content.ts`. It is newer than the CV (December 2026), so don't change it back to match the CV.
- No AI-tool attribution anywhere in the code, commits or site.

## Brand Commitments
- **Must keep:** serif reading type.
- **Required qualities, in the owner's words:** professional, clean, readable.
- **Open to change:** everything else visual. Suggestions are welcome.
- Voice: plain, specific, first person; no hype, no "corny" lines.

## Evidence on Hand
- CV: `public/cv.pdf`.
- Project repos are linked from `src/content.ts`.
- There are no testimonials, metrics or press. Don't invent any.

## Product Principles
1. Show the work; don't describe it. A working artefact beats an adjective.
2. Readable first: typography and structure serve both a skim by a recruiter and a close read by an engineer.
3. Every section should make it easy to reach the CV or email.
4. Restraint is part of the credibility. Nothing decorative that competes with the content.

## Accessibility & Inclusion
Reduced motion is respected: entrances are disabled. The page must work without JavaScript.
