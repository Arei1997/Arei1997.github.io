/**
 * All of the site's copy lives in this file — edit it to update the portfolio.
 */
export interface Link {
  label: string;
  href: string;
}

export interface Row {
  label: string;
  value: string;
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
  /** Also shown at the top of the page, with the university's icon (from /public) and short name. */
  top?: { icon: string; name: string };
}

export interface Project {
  title: string;
  description: string;
  tech: string[];
  repo?: string;
  /** A short status note, e.g. for work in progress or code that isn't public. */
  status?: string;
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
    'Software engineer at Mercator Digital. I spent over two years on HMRC’s critical national infrastructure and build generative AI applications. In April 2027 I start a part-time PhD at the University of Manchester.',
  /** The About section, as trusted HTML (for the in-page links). The first paragraph is set larger. */
  aboutHtml: [
    'Software engineer at Mercator Digital. I spent over two years on <a class="link" href="#experience">HMRC’s critical national infrastructure</a>, and trained graduates in Java.',
    'In April 2027 I start a <a class="link" href="#education">PhD at the University of Manchester</a> in AI test verification. I also build <a class="link" href="#projects">generative AI/ML applications</a>.',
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
  facts: [{ label: 'Based in', value: 'London/Manchester' }] satisfies Row[],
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
        highlights: ['Building a serverless Scala backend that produces football league fixture schedules.'],
        tech: ['Scala', 'AWS', 'Terraform', 'TypeScript'],
      },
      {
        name: 'HMRC Automation Platform',
        period: 'Feb 2026 – Nov 2026',
        highlights: [
          'Cut the technical failure rate of HMRC’s most business-critical automation from 16% to 9%.',
          'Monitored and supported 75+ production robots.',
        ],
      },
      {
        name: 'NCTS (New Computerised Transit System)',
        period: 'Jul 2024 – Feb 2026',
        highlights: [
          'Developed and maintained REST APIs and microservices in Scala.',
          'Built a Python pipeline that generates documentation for the live HMRC Developer Hub.',
          'Led parts of the Scala 3 migration across HMRC’s open-source microservices.',
        ],
        tech: ['Scala', 'Play Framework', 'Python', 'MongoDB'],
      },
      {
        name: 'Java Training & Mentoring',
        period: 'Alongside delivery work',
        highlights: ['Designed and delivered a hands-on Java curriculum for junior developers.'],
        tech: ['Java', 'Spring Boot', 'TDD'],
      },
    ],
  },
  {
    role: 'Software Engineer Intern',
    company: 'IBM',
    period: 'Jul 2023 – Sep 2023',
    highlights: ['Built a Python and React application that people with speech impairments could operate by voice.'],
    tech: ['Python', 'React', 'IBM Watson'],
  },
  {
    role: 'Software Engineering Research Intern',
    company: 'City, University of London',
    period: 'Jun 2021 – Sep 2021',
    highlights: ['Built a Python tool that maps jet engine energy usage across East Asia.'],
    tech: ['Python'],
  },
];

export const education: Education[] = [
  {
    school: 'The University of Manchester',
    degree: 'PhD Computer Science, part-time',
    period: 'From Apr 2027',
    project: 'Exploring the use of LLMs for Code Generation in Test-Only Development',
  },
  {
    school: 'UCL, University College London',
    degree: 'MSc Computer Science',
    period: 'Sep 2022 – Sep 2023',
    project: 'Applying Speech Recognition Technology to IBM Watson for Improved Communication for Speech Motor Disorder Applications',
    top: { icon: '/logos/ucl.svg', name: 'UCL' },
  },
  {
    school: 'City, University of London',
    degree: 'BEng Aeronautical Engineering',
    period: 'Sep 2019 – May 2022',
    project: 'Deep Reinforcement Learning for Active Flow Control around a Circular Cylinder',
    top: { icon: '/logos/city.png', name: 'City, University of London' },
  },
];

export const research: Paper[] = [
  {
    title:
      'The Sharpe Ratio of Meta-Labelled Strategies: Exact Formulae, the Cost of Bet-Count Risk, and the Sharpe-Optimal Threshold',
    date: 'December 2026',
    status: 'Working paper',
    summary:
      'How much does filtering a trading strategy’s signals improve its risk-adjusted return, and how strict should the filter be? This paper answers both exactly, with 31 results machine-checked in Lean 4.',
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
    status: 'In progress',
  },
  {
    title: 'Pickpath',
    description: 'A game in which you run a robotic warehouse by writing real Java.',
    tech: ['Java'],
    repo: 'https://github.com/Arei1997/pickpath',
    status: 'Early prototype',
  },
  {
    title: 'Amazon Review Sentiment',
    description: 'Flags negative Alexa reviews from their text alone.',
    tech: ['Python', 'scikit-learn'],
    repo: 'https://github.com/Arei1997/Amazon-Reviews',
  },
];

export const skills: SkillGroup[] = [
  { name: 'Languages', items: ['Python', 'TypeScript', 'Scala', 'Java', 'SQL'] },
  { name: 'Generative AI', items: ['RAG', 'Tool calling', 'Structured outputs', 'LLM evaluation (Langfuse)'] },
  { name: 'Back end', items: ['FastAPI', 'Node.js', 'Play Framework', 'Spring Boot', 'Microservices'] },
  { name: 'Front end', items: ['React', 'Next.js', 'Tailwind CSS'] },
  { name: 'Data', items: ['PostgreSQL', 'MongoDB', 'Redis'] },
  { name: 'Cloud & DevOps', items: ['AWS', 'Docker', 'Terraform', 'CI/CD'] },
  { name: 'Certification', items: ['AWS Certified Machine Learning Engineer – Associate'] },
];
