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

/** The same work told more briefly, for the timeline beside the room: one opening line, then short points. */
export interface Brief {
  lead: string;
  points: string[];
}

/** A project or line of work inside a job (e.g. one client engagement), shown nested under it. */
export interface Engagement {
  name: string;
  period: string;
  highlights: string[];
  brief: Brief;
  tech?: string[];
}

export interface Experience {
  role: string;
  company: string;
  period: string;
  location?: string;
  summary?: string;
  highlights?: string[];
  /** For a job without engagements. */
  brief?: Brief;
  tech?: string[];
  /** Optional link to code from this role. */
  repo?: string;
  engagements?: Engagement[];
}

export interface Education {
  school: string;
  degree: string;
  period: string;
  /** Optional project line, shown above the modules (e.g. a thesis or PhD topic). */
  project?: string;
  /** Optional in-page link for the project line, e.g. to the matching project entry. */
  projectLink?: string;
  modules?: string;
}

export interface Project {
  title: string;
  /** A measured outcome, printed in red under the title. Only for projects that have one. */
  result?: string;
  description: string;
  /** The same in one line, for the list beside the room. The lead project has none and is told in full. */
  line?: string;
  tech: string[];
  repo?: string;
  live?: string;
  /** In-page link to the paper in the Research section. */
  paper?: string;
  /** Featured projects come first; the rest follow under "More projects". */
  featured?: boolean;
  /** A short status note, e.g. for work in progress or code that isn't public. */
  status?: string;
}

export interface Paper {
  title: string;
  authors: string;
  date: string;
  status: string;
  /** A plain-English summary for the page. */
  summary: string;
  /** The abstract, as trusted HTML (it needs <sup> for the maths). Shown in a disclosure above the reader. */
  abstractHtml: string;
  /** The PDF, served from /public. */
  pdf: string;
  /** Filename the PDF is saved as when downloaded. */
  pdfName: string;
  /** Page images rendered from the PDF by scripts/paper-pages.sh, numbered p-01.jpg, p-02.jpg, … */
  pagesDir: string;
  pageCount: number;
  /** Size of one page image in pixels, so the reader can reserve space before images load. */
  pageSize: [number, number];
  links: Link[];
}

export interface SkillGroup {
  name: string;
  items: string[];
}

export const profile = {
  name: 'Arei M',
  initials: 'AM',
  role: 'Software engineer · AI engineering · Active SC clearance',
  location: 'Stockport, Greater Manchester',
  /** Final public URL, no trailing slash — used for SEO tags. */
  siteUrl: 'https://arei1997.github.io',
  /** GoatCounter site code (the "xyz" in xyz.goatcounter.com). Stats are private to your dashboard. Leave empty to disable. */
  goatcounter: '',
  tagline:
    'Software engineer at Mercator Digital with active SC clearance. I spent over two years on HMRC’s critical national infrastructure, and build generative AI applications. In April 2027 I start a part-time PhD at the University of Manchester on using LLMs to write code from tests.',
  /** The opening paragraphs beside the pass, as trusted HTML (for the in-page links). */
  introHtml: [
    'I’m a software engineer at Mercator Digital. I spent over two years on <a class="link" href="#experience">HMRC’s critical national infrastructure</a> and cut the technical failure rate of its most business-critical automation from 16% to 9%. I also designed and taught a Java course.',
    'In April 2027 I start a part-time <a class="link" href="#education">PhD at the University of Manchester</a>, alongside work, on using LLMs to write code from tests. I also build <a class="link" href="#projects">generative AI applications</a>.',
    'Before that I did an MSc in Computer Science at UCL and a BEng in Aeronautical Engineering. In the figure below, an agent learns to cut drag in the set-up from <a class="link" href="#figure-1">my undergraduate thesis</a>.',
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
  about: [
    "I'm a software engineer at Mercator Digital. For over two years I built and ran microservices on HMRC's critical national infrastructure: Scala APIs with the Play Framework for NCTS, then the automation platform behind 75+ production robots. I now work on a serverless Scala fixtures scheduler on AWS. I like writing tests first, and I don't mind explaining technical things to people who don't code.",
    "I did a BEng in Aeronautical Engineering before moving into software with an MSc in Computer Science at UCL. My BEng thesis trained a reinforcement learning agent to reduce drag in a CFD simulation, which is about as close as those two degrees get. Outside work I build generative AI applications in Python and TypeScript, using RAG, tool calling and LLM evaluation.",
  ],
  facts: [
    { label: 'Current role', value: 'Software engineer, Mercator Digital' },
    { label: 'Based in', value: 'Stockport, Greater Manchester' },
    { label: 'Clearance', value: 'Active SC clearance' },
    {
      label: 'Certifications',
      value: 'AWS Certified Machine Learning Engineer – Associate',
    },
  ] satisfies Row[],
  interests: [
    {
      label: 'Cars',
      value:
        'Mostly the engineering side, especially aerodynamics.',
    },
    {
      label: 'Games',
      value: "How they're made. I notice the controls and the design about as much as the game itself.",
    },
    {
      label: 'Music',
      value: "Piano and guitar. Learning the piano got me interested in how people learn, so I built an app to help anyone learn it.",
    },
  ] satisfies Row[],
  contactBlurb: 'Email is the quickest way to reach me, whether it’s about work, an AI project or something on this site.',
};

export const experience: Experience[] = [
  {
    role: 'Software Engineer',
    company: 'Mercator Digital',
    period: 'Jul 2024 – Present',
    location: 'London, UK',
    engagements: [
      {
        name: 'Football Fixtures Scheduler',
        period: 'Nov 2026 – Present',
        highlights: [
          'Building an end-to-end serverless Scala backend that produces football league fixture schedules with constraint-based solvers, on AWS Lambda and S3 with Terraform and GitHub Actions CI/CD.',
          'Built a code generator that turns the API’s Scala JSON schemas into TypeScript types, so API clients get compile-time type safety that stays in sync with the backend. Snapshot tests surface any API contract change in code review.',
        ],
        brief: {
          lead: 'Building an end-to-end serverless Scala backend that produces football league fixture schedules.',
          points: [
            'Constraint-based solvers on AWS Lambda and S3, with Terraform and GitHub Actions CI/CD.',
            'A code generator turns the API’s Scala JSON schemas into TypeScript types, so API clients get compile-time type safety that stays in sync with the backend.',
            'Snapshot tests surface any API contract change in code review.',
          ],
        },
        tech: ['Scala', 'AWS Lambda', 'S3', 'Terraform', 'GitHub Actions', 'TypeScript'],
      },
      {
        name: 'HMRC Automation Platform',
        period: 'Feb 2026 – Nov 2026',
        highlights: [
          'Cut the technical failure rate of HMRC’s most business-critical automation from 16% to 9%.',
          'Investigated the errors with other teams and fixed retry loops that were causing timeouts inside the workflows.',
          'Monitored and supported 75+ production robots handling sensitive taxpayer data across Self Assessment, Fraud and Pensions, and reported reliability and failure trends to senior stakeholders.',
        ],
        brief: {
          lead: 'Cut the technical failure rate of HMRC’s most business-critical automation from 16% to 9%.',
          points: [
            'Investigated the errors with other teams and fixed retry loops that were causing timeouts inside the workflows.',
            'Monitored and supported 75+ production robots handling sensitive taxpayer data across Self Assessment, Fraud and Pensions.',
            'Reported reliability and failure trends to senior stakeholders.',
          ],
        },
      },
      {
        name: 'NCTS (New Computerised Transit System)',
        period: 'Jul 2024 – Feb 2026',
        highlights: [
          'Developed and maintained critical national infrastructure REST APIs and microservices in Scala and the Play Framework, covering message validation, conversion and routing.',
          'Built a Python pipeline that turns the NCTS Phase 6 Technical Interface Specification into developer documentation on the live HMRC Developer Hub, parsing complex business rules so external developers can integrate with NCTS.',
          'Improved MongoDB query performance by designing a compound index following the equality-sort-range rule and making result ordering deterministic.',
          'Led parts of the Scala 3 migration across several of HMRC’s open-source microservices, and refactored over 6,000 lines of legacy code from the NCTS auditing service.',
          'Worked in Agile/Scrum teams, contributing to design, estimation, code review and documentation.',
        ],
        brief: {
          lead: 'Developed and maintained critical national infrastructure REST APIs and microservices in Scala and the Play Framework.',
          points: [
            'The services validate, convert and route messages.',
            'Built a Python pipeline that turns the NCTS Phase 6 Technical Interface Specification into documentation on the live HMRC Developer Hub, so external developers can integrate with NCTS.',
            'Improved MongoDB query performance with a compound index and deterministic result ordering.',
            'Led parts of the Scala 3 migration across several of HMRC’s open-source microservices.',
            'Refactored over 6,000 lines of legacy code from the NCTS auditing service.',
            'Contributed to design, estimation, code review and documentation in Agile/Scrum teams.',
          ],
        },
        tech: ['Scala', 'Play Framework', 'Python', 'MongoDB', 'Microservices'],
      },
      {
        name: 'Java Developer Training & Mentoring',
        period: 'Alongside delivery work',
        highlights: [
          'Designed and delivered a hands-on Java curriculum for junior developer cohorts (TDD, SOLID, Spring Boot), and mentored new engineers through onboarding and code review.',
        ],
        brief: {
          lead: 'Designed and delivered a hands-on Java curriculum for junior developer cohorts.',
          points: [
            'Covers TDD, SOLID and Spring Boot.',
            'Mentored new engineers through onboarding and code review.',
          ],
        },
        tech: ['Java', 'Spring Boot', 'TDD'],
      },
    ],
  },
  {
    role: 'Software Engineer Intern',
    company: 'IBM',
    period: 'Jul 2023 – Sep 2023',
    location: 'London, UK',
    highlights: [
      'Built a Python and React application with its API from scratch, and trained IBM Watson NLP models on real data from stroke patients so users with speech impairments could operate it by voice.',
      'Deployed the models on IBM Cloud and presented progress to senior stakeholders.',
    ],
    brief: {
      lead: 'Built a Python and React application, with its API, that users with speech impairments could operate by voice.',
      points: [
        'Trained IBM Watson NLP models on real data from stroke patients.',
        'Deployed the models on IBM Cloud and presented progress to senior stakeholders.',
      ],
    },
    tech: ['Python', 'React', 'IBM Watson', 'IBM Cloud'],
  },
  {
    role: 'Software Engineering Research Intern',
    company: 'City, University of London',
    period: 'Jun 2021 – Sep 2021',
    location: 'London, UK',
    highlights: [
      'Built a Python data visualisation tool combining Excel and JSON sources to map jet engine energy usage across East Asia, saving the researchers an estimated 40 hours.',
    ],
    brief: {
      lead: 'Built a Python data visualisation tool that maps jet engine energy usage across East Asia.',
      points: [
        'Combines Excel and JSON sources.',
        'Saved the researchers an estimated 40 hours.',
      ],
    },
    tech: ['Python', 'Data visualisation'],
  },
];

export const education: Education[] = [
  {
    school: 'The University of Manchester, Department of Computer Science',
    degree: 'PhD Computer Science, part-time',
    period: 'From Apr 2027',
    project:
      'Thesis: Exploring the use of LLMs for Code Generation in Test-Only Development, supervised by Suzanne Embury. Test-Only Development is a variant of TDD in which the developer writes only the failing unit tests and a driver writes the code that makes them pass; the project asks whether code-generating LLMs can make that driver cover far more cases, and take on the refactoring step too.',
  },
  {
    school: 'UCL, University College London',
    degree: 'MSc Computer Science',
    period: 'Sep 2022 – Sep 2023',
    project: 'Thesis: a voice assistant combining speech recognition with NLP intent classification and slot filling.',
    modules: 'Databases · Functional Programming · Algorithms · Computer Architecture · Software Engineering',
  },
  {
    school: 'City, University of London',
    degree: 'BEng Aeronautical Engineering',
    period: 'Sep 2019 – May 2022',
    project: 'Thesis: Deep Reinforcement Learning for Active Flow Control around a Circular Cylinder.',
    projectLink: '#deep-rl-for-active-flow-control',
    modules: 'Aerodynamics · Structural Mechanics · Control Systems · Machine Learning · Mathematics',
  },
];

export const research: Paper[] = [
  {
    title:
      'The Sharpe Ratio of Meta-Labelled Strategies: Exact Formulae, the Cost of Bet-Count Risk, and the Sharpe-Optimal Threshold',
    authors: 'Arei M',
    date: 'December 2026',
    status: 'Working paper',
    summary:
      'If you use a second model to filter a trading strategy’s signals, how much does it really improve the risk-adjusted return, and how strict should the filter be? This paper answers both exactly. The filter acts only through one quantity, the edge intensity κ; the usual plug-in formula overstates the Sharpe ratio; and the best threshold lies between 50% and 75%. 31 of the results are machine-checked in Lean 4, and out of sample on four US equity ETFs (2018–2026) the formula matches single-fund Sharpe ratios with a correlation of 0.997.',
    abstractHtml:
      'Meta-labelling separates the decision of which side to bet on (a primary model) from the decision of whether to bet at all (a secondary classifier). We derive how the classifier’s operating point determines the Sharpe ratio of the resulting strategy. In the binomial-bet framework of López de Prado, the Sharpe ratio depends on the filter only through a single quantity, the edge intensity <i>κ</i> = <i>µ</i><sup>2</sup>/E[<i>R</i><sup>2</sup>], whatever the arrival process of signals. The natural plug-in formula overstates the Sharpe ratio, because filtering makes the number of bets random; we give the exact correction. Meta-labelling helps if and only if it raises <i>κ</i>, which defines an explicit frontier in ROC space. The Sharpe-optimal policy is a threshold on the calibrated meta-probability; for symmetric payoffs it is <i>t</i><sup>∗</sup> = (1 + 2<i>p</i>′)/4, where <i>p</i>′ is the precision of the traded bets, so <i>t</i><sup>∗</sup> lies between ½ and ¾, and it is unique under log-concavity. We also give tests computable from a single confusion matrix. The algebraic core is machine-checked in Lean 4, and the quantitative claims are checked by Monte Carlo simulation. Out of sample on four US equity ETFs (2018–2026), the formula predicts single-ETF Sharpe ratios with correlation 0.997; after a design-effect correction for cross-ETF correlation, estimated in sample, the pooled predictions have mean absolute error 0.008.',
    pdf: '/research/edge-intensity.pdf',
    pdfName: 'Arei-M-2026-Sharpe-Ratio-of-Meta-Labelled-Strategies.pdf',
    pagesDir: '/research/pages',
    pageCount: 40,
    pageSize: [1075, 1520],
    links: [{ label: 'Code and Lean proofs', href: 'https://github.com/Arei1997/edge-intensity' }],
  },
];

export const projects: Project[] = [
  {
    title: 'Trading Thesis AI',
    description:
      'A full-stack generative AI application that evaluates live financial news against user-defined theses and returns structured verdicts through Claude tool calling. News arrives over REST, WebSocket and RSS; Redis deduplication cuts redundant LLM calls; a BullMQ queue retries with exponential backoff; and RAG grounds each evaluation, with Langfuse tracing and evaluation measuring output quality across prompt versions.',
    tech: ['TypeScript', 'Express', 'Next.js', 'React', 'PostgreSQL', 'Redis', 'BullMQ', 'RAG', 'Langfuse', 'Claude API'],
    repo: 'https://github.com/Arei1997/trading-thesis-ai',
    featured: true,
  },
  {
    title: 'Piano Teacher',
    description:
      'A learning app that transcribes sheet music using LLM vision and structured outputs, lights up the keys to press, and has a streamed AI teacher chat grounded with RAG and evaluated in Langfuse. The FastAPI backend and React frontend ship in one multi-stage Docker image, with a pytest suite, health checks and automatic deployment on every push to main.',
    line: 'A learning app that reads sheet music with LLM vision, lights up the keys to press and has an AI teacher to chat to.',
    tech: ['Python', 'FastAPI', 'React', 'TypeScript', 'Vite', 'Docker', 'PostgreSQL', 'RAG', 'Langfuse', 'Claude API'],
    repo: 'https://github.com/Arei1997/piano-teacher',
  },
  {
    title: 'Banking Voice Agent',
    description:
      'A multilingual voice agent with caller identity checks, two-factor authentication and tools that answer account enquiries.',
    line: 'A multilingual voice agent that checks who is calling and answers account enquiries.',
    tech: ['Azure', 'OpenAI API', 'Anthropic API'],
  },
  {
    title: 'Edge Intensity',
    result: '31 results machine-checked in Lean 4',
    description:
      'The code and Lean 4 proofs behind the paper in §3: an exact theory of when filtering trading signals raises the Sharpe ratio, with a Python pipeline that tests it on twenty years of ETF data.',
    line: 'The code and Lean 4 proofs behind the paper in §3.',
    tech: ['Lean 4', 'Mathlib', 'Python', 'Probability', 'LaTeX'],
    repo: 'https://github.com/Arei1997/edge-intensity',
    paper: '#research',
  },
  {
    title: 'Deep RL for Active Flow Control',
    description:
      'A reinforcement learning agent that learns to move a hinged flap behind a cylinder to reduce its drag, inside a Navier–Stokes flow solver. From my undergraduate thesis.',
    line: 'A reinforcement learning agent that moves a hinged flap behind a cylinder to reduce its drag. From my undergraduate thesis.',
    tech: ['MATLAB', 'PPO', 'Actor-critic', 'Navier–Stokes CFD'],
    repo: 'https://github.com/Arei1997/Active-Flow-control-Navier-Stokes/tree/python-port',
  },
  {
    title: 'Brain Tumour Detection',
    result: '84% accuracy and a ROC-AUC of 0.955 on held-out scans',
    description:
      'Detects tumours in brain MRI slices with transfer learning: frozen EfficientNetB0 features and logistic regression. One image in five turned out to be a duplicate, so I found them with perceptual hashing and kept every copy on the same side of each split.',
    line: 'Detects tumours in brain MRI slices, with a ROC-AUC of 0.955 on held-out scans.',
    tech: ['Python', 'TensorFlow', 'Keras', 'scikit-learn', 'OpenCV'],
    repo: 'https://github.com/Arei1997/Classification-of-Brain-Tumors',
  },
  {
    title: 'LearnedCache',
    description:
      'Trains a model to imitate Belady’s optimal cache eviction using only what a CPU knows at each memory access, then benchmarks its miss rate against LRU, SRRIP and other hardware policies on real program traces.',
    line: 'A model that learns what a CPU cache should throw out, tested on real program traces.',
    tech: ['Python', 'NumPy', 'Numba', 'PyTorch'],
    status: 'In progress · code not yet public',
  },
  {
    title: 'Pickpath',
    description:
      'A programming game in which you run a robotic warehouse by writing real Java. Your code is compiled in memory and drives the robot on its own thread, with an in-game editor and errors that point to your line.',
    line: 'A game in which you run a robotic warehouse by writing real Java.',
    tech: ['Java 21', 'In-memory compilation', 'Game engine'],
    repo: 'https://github.com/Arei1997/pickpath',
    status: 'Early prototype',
  },
  {
    title: 'Amazon Review Sentiment',
    result: 'F1 of 0.61 and PR-AUC of 0.69 on unseen reviews',
    description:
      'Flags negative Alexa reviews from their text alone. A quarter of the data was duplicated text, which had quietly inflated F1 from 0.61 to 0.69 before I removed it.',
    line: 'Flags negative Alexa reviews from their text alone.',
    tech: ['Python', 'scikit-learn', 'TF-IDF', 'pandas'],
    repo: 'https://github.com/Arei1997/Amazon-Reviews',
  },
];

export const skills: SkillGroup[] = [
  { name: 'Languages', items: ['Python', 'TypeScript', 'Scala', 'Java', 'SQL', 'Lean 4', 'MATLAB'] },
  { name: 'Generative AI', items: ['LLM applications', 'RAG', 'Tool calling', 'Structured outputs', 'LLM tracing and evaluation (Langfuse)', 'Conversational agents'] },
  { name: 'Back end', items: ['FastAPI', 'Node.js (Express)', 'Play Framework', 'Spring Boot', 'REST APIs', 'Microservices', 'Event-driven systems'] },
  { name: 'Front end', items: ['React', 'Next.js', 'Vite', 'Tailwind CSS'] },
  { name: 'Data', items: ['PostgreSQL', 'pgvector', 'MongoDB', 'Redis'] },
  { name: 'Cloud & DevOps', items: ['AWS (Lambda, S3)', 'Docker', 'Terraform', 'CI/CD (GitHub Actions, Jenkins)', 'Git', 'GitHub'] }
];
