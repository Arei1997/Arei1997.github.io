/**
 * All of the site's copy lives in this file — edit it to update the portfolio.
 */
export interface Link {
  label: string;
  href: string;
}

/** A project or line of work inside a job (e.g. one client engagement), shown nested under it. */
export interface Engagement {
  name: string;
  period: string;
  highlights: string[];
  tech?: string[];
}

export interface Experience {
  role: string;
  company: string;
  period: string;
  highlights?: string[];
  tech?: string[];
  engagements?: Engagement[];
}

export interface Education {
  school: string;
  degree: string;
  period: string;
  /** Optional thesis title. */
  project?: string;
  modules?: string[];
}

export interface Project {
  title: string;
  description: string;
  tech: string[];
  repo?: string;
}

export interface Paper {
  title: string;
  date: string;
  status: string;
  /** A plain-English summary for the page. */
  summary: string;
  /** The PDF, served from /public. */
  pdf: string;
  links: Link[];
}

export interface SkillGroup {
  name: string;
  items: string[];
}

export const profile = {
  name: 'Arei M',
  initials: 'AM',
  role: 'Software engineer · AI engineering · Incoming PhD · SC cleared',
  location: 'London/Manchester',
  /** Final public URL, no trailing slash — used for SEO tags. */
  siteUrl: 'https://arei1997.github.io',
  /** GoatCounter site code (the "xyz" in xyz.goatcounter.com). Stats are private to your dashboard. Leave empty to disable. */
  goatcounter: '',
  tagline:
    'Software engineer at Mercator Digital. 2+ years on HMRC’s critical national infrastructure. I also build AI/ML applications. In April 2027 I start a PhD at the University of Manchester.',
  /** The About section, as trusted HTML (for the in-page links). Each link gets an icon in src/render.ts. */
  aboutHtml: [
    'Software engineer at Mercator Digital. 2+ years on <a href="#work">HMRC’s critical national infrastructure</a>. I also trained graduates in Java.',
    'In April 2027 I start a <a href="#education">PhD at the University of Manchester</a> in AI test verification. I also build <a href="#projects">AI/ML applications</a>.',
  ],
  email: 'arei1997@hotmail.co.uk',
  /** Put a PDF in /public (e.g. public/cv.pdf) and set this to '/cv.pdf'. Leave empty to hide the button. */
  cv: '/cv.pdf',
  /** Filename the CV is saved as when downloaded. */
  cvName: 'Arei-M-CV.pdf',
  links: [
    { label: 'GitHub', href: 'https://github.com/Arei1997' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/arei1/' },
  ] satisfies Link[],
};

export const experience: Experience[] = [
  {
    role: 'Software Engineer',
    company: 'Mercator Digital',
    period: 'Jul 2024 – Present',
    engagements: [
      {
        name: 'Football Fixtures Scheduler',
        period: 'Nov 2026 – Present',
        highlights: [
          'Building a serverless Scala backend that produces football league fixture schedules.',
          'Wrote the scheduling algorithms in a functional style.',
          'Cut solver run time **from 14 to 8 minutes**.',
          'Ran thorough end-to-end tests covering all edge cases.',
        ],
        tech: ['Scala', 'AWS', 'Terraform', 'TypeScript'],
      },
      {
        name: 'HMRC Automation Platform',
        period: 'Feb 2026 – Nov 2026',
        highlights: [
          'Delivered automation services across platform, build and live services for HMRC’s Automation Platform Services.',
          'Cut the technical failure rate of HMRC’s most business-critical automation **from 16% to 9%**.',
          'Monitored and supported 75+ production robots.',
          'Worked with many teams across different parts of HMRC, solving problems that cut across many areas.',
        ],
      },
      {
        name: 'NCTS (New Computerised Transit System)',
        period: 'Jul 2024 – Feb 2026',
        highlights: [
          'Developed and maintained critical national infrastructure APIs in Scala and the Play Framework, including the Common Transit Convention services that validate, convert and route transit movements.',
          'Led parts of the Scala 3 migration across several HMRC services, keeping them backward compatible and reducing technical debt.',
          'Refactored NCTS microservices to optimise for latency, cutting **over 6,000 lines** of legacy code.',
          'Built a Python pipeline that generates HTML documentation for the NCTS Phase 6 Technical Interface Specification, using a dangling-else resolution algorithm with lookahead to parse and indent complex business rules.',
          'Delivered accessibility fixes, Welsh translations and new user journeys for the Pension Scheme Return and CDS Reimbursement Claim frontends across several production releases.',
        ],
        tech: ['Scala', 'Java', 'Play Framework', 'Python', 'MongoDB'],
      },
      {
        name: 'Java Training & Mentoring',
        period: 'Alongside delivery work',
        highlights: [
          'Designed and delivered a hands-on Java curriculum for junior developers.',
          'Mentored and onboarded new engineers, training them in Java and guiding them through the codebase, development workflows and HMRC service standards.',
        ],
        tech: ['Java', 'Spring Boot', 'TDD'],
      },
    ],
  },
  {
    role: 'Software Engineer Intern',
    company: 'IBM',
    period: 'Jul 2023 – Sep 2023',
    highlights: [
      'Built a speech recognition model in Python for people with dysarthric speech.',
      'Led its integration into IBM Watson’s chatbot platform, so people with speech motor disorders could use commercial services more easily.',
      'Met senior leaders and stakeholders to set the project’s scope and requirements, and kept expectations clear throughout.',
      'Chose the IBM Cloud services that trained and deployed Watson actions, letting users shop on a React website by voice alone.',
      'Designed the React interface with accessibility and ease of use in mind.',
      'Ran user acceptance, functionality and compatibility tests, and used the results to find gaps to fix.',
      'Oversaw the REST APIs, documented with Swagger, that connected the shop’s back end to Watson.',
      'Coordinated the team’s tasks through Git.',
      'Ran regular team meetings to track progress, milestones and next steps.',
      'Worked in Agile sprints, with planning, stand-ups, reviews and retrospectives.',
    ],
    tech: ['Python', 'React', 'IBM Watson'],
  },
  {
    role: 'Software Engineering Research Intern',
    company: 'City, University of London',
    period: 'Jun 2021 – Sep 2021',
    highlights: [
      'Worked with engineering professors and PhD students on thermodynamic analysis tools for turbojet and energy research.',
      'Led the coding of a Python tool for Brayton cycle analysis, which made turbojet cycle research faster and more precise.',
      'Built an interactive map that reads Excel and JSON data and shows energy use in densely populated countries such as China, **saving 40 hours** of research time.',
      'Kept logs of issues, their root causes and the fixes that stopped them coming back.',
      'Mentored a first-year student and handed them research tasks to grow into.',
    ],
    tech: ['Python'],
  },
];

export const education: Education[] = [
  {
    school: 'The University of Manchester',
    degree: 'PhD Computer Science',
    period: 'From Apr 2027',
    project: 'Exploring the Use of AI Techniques for Code Generation, Verification and Signing in Test-Only Development',
  },
  {
    school: 'UCL, University College London',
    degree: 'MSc Computer Science',
    period: 'Sep 2022 – Sep 2023',
    project: 'Training a Machine Learning NLP Model with IBM Watson Speech Recognition for Improved Communication in Speech Motor Disorders',
    modules: ['Object-Oriented Programming', 'AI Training and Modelling', 'Computer Architecture and Operating Systems', 'Algorithmics', 'Database Systems Engineering', 'App Engineering', 'Functional Programming', 'Project Management for Engineers', 'Tech Entrepreneurship and Venture Building', 'Affective Interaction'],
  },
  {
    school: 'City, University of London',
    degree: 'BEng Aeronautical Engineering',
    period: 'Sep 2019 – May 2022',
    project: 'Deep Reinforcement Learning for Active Flow Control around a Circular Cylinder',
    modules: ['Propulsion', 'Fluid Mechanics', 'Thermodynamics', 'Structural Mechanics and Analysis', 'Control Systems', 'Flight Mechanics', 'Multivariable Calculus and Linear Algebra', 'Computational Mathematics'],
  },
];

export const research: Paper[] = [
  {
    title:
      'The Sharpe Ratio of Meta-Labelled Strategies: Exact Formulae, the Cost of Bet-Count Risk, and the Sharpe-Optimal Threshold',
    date: 'December 2026',
    status: 'Working paper',
    summary:
      'How much does filtering a trading strategy’s signals improve its risk-adjusted return, and how strict should the filter be? This paper answers both exactly, with **31 results machine-checked in Lean 4**.',
    pdf: '/research/edge-intensity.pdf',
    links: [{ label: 'Code and Lean proofs', href: 'https://github.com/Arei1997/edge-intensity' }],
  },
];

export const projects: Project[] = [
  {
    title: 'Trading Thesis AI',
    description: 'A generative AI application that evaluates live financial news against your own trading theses.',
    tech: ['TypeScript', 'Next.js', 'PostgreSQL', 'RAG', 'Claude API'],
    repo: 'https://github.com/Arei1997/trading-thesis-ai',
  },
  {
    title: 'Piano Teacher',
    description: 'A learning app that reads sheet music, lights up the keys to press and has an AI teacher to chat to.',
    tech: ['Python', 'FastAPI', 'React', 'RAG', 'Claude API'],
    repo: 'https://github.com/Arei1997/piano-teacher',
  },
  {
    title: 'Banking Voice Agent',
    description: 'A multilingual voice agent that checks who is calling and answers account enquiries.',
    tech: ['Azure', 'OpenAI API', 'Anthropic API'],
  },
  {
    title: 'Deep RL for Active Flow Control',
    description: 'A reinforcement learning agent that moves a flap behind a cylinder to reduce its drag. From my undergraduate thesis.',
    tech: ['MATLAB', 'PPO', 'CFD'],
    repo: 'https://github.com/Arei1997/Active-Flow-control-Navier-Stokes/tree/python-port',
  },
  {
    title: 'Brain Tumour Detection',
    description: 'Detects tumours in brain MRI slices, with 84% accuracy on held-out scans.',
    tech: ['Python', 'TensorFlow', 'scikit-learn'],
    repo: 'https://github.com/Arei1997/Classification-of-Brain-Tumors',
  },
  {
    title: 'LearnedCache',
    description: 'A model that learns what a CPU cache should throw out, tested on real program traces.',
    tech: ['Python', 'PyTorch'],
  },
  {
    title: 'Pickpath',
    description: 'A game in which you run a robotic warehouse by writing real Java.',
    tech: ['Java'],
    repo: 'https://github.com/Arei1997/pickpath',
  },
  {
    title: 'Amazon Review Sentiment',
    description: 'Flags negative Alexa reviews from their text alone.',
    tech: ['Python', 'scikit-learn'],
    repo: 'https://github.com/Arei1997/Amazon-Reviews',
  },
];

export const skills: SkillGroup[] = [
  { name: 'Languages', items: ['Python', 'TypeScript', 'Scala', 'Java', 'C#', 'Lean', 'SQL'] },
  { name: 'AI', items: ['RAG', 'Tool calling', 'Structured outputs', 'LLM evaluation (Langfuse)'] },
  { name: 'ML tools', items: ['PyTorch', 'TensorFlow', 'scikit-learn', 'pandas', 'NumPy', 'Hugging Face', 'Rattle'] },
  { name: 'Back end', items: ['FastAPI', 'Node.js', 'Play Framework', 'Spring Boot', 'Microservices'] },
  { name: 'Front end', items: ['React', 'Next.js', 'Tailwind CSS'] },
  { name: 'Data', items: ['PostgreSQL', 'MongoDB', 'Redis', 'MySQL', 'DynamoDB', 'Prisma'] },
  { name: 'Cloud & DevOps', items: ['AWS', 'Docker', 'Terraform', 'CI/CD'] },
  { name: 'Certification', items: ['AWS Certified Machine Learning Engineer – Associate'] },
];
