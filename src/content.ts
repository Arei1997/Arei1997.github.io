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

export interface Experience {
  role: string;
  company: string;
  period: string;
  location?: string;
  summary: string;
  highlights: string[];
  tech: string[];
  /** Optional link to code from this role. */
  repo?: string;
}

export interface Education {
  school: string;
  degree: string;
  period: string;
  /** Optional project line, shown above the modules (e.g. a thesis or PhD topic). */
  project?: string;
  modules?: string;
}

export interface Project {
  title: string;
  description: string;
  tech: string[];
  repo?: string;
  live?: string;
  /** In-page link to the paper in the Research section. */
  paper?: string;
  /** Featured projects get a full-width entry; the rest share a two-column grid. */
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
  name: 'Arei Mohammed',
  initials: 'AM',
  role: 'Software engineer · Incoming PhD, University of Manchester',
  location: 'Manchester, UK',
  /** Final public URL, no trailing slash — used for SEO tags. */
  siteUrl: 'https://arei1997.github.io',
  /** GoatCounter site code (the "xyz" in xyz.goatcounter.com). Stats are private to your dashboard. Leave empty to disable. */
  goatcounter: '',
  tagline:
    'I build and look after critical HMRC systems. In April 2027 I start a PhD at the University of Manchester on using LLMs to write code from tests.',
  email: 'arei1997@hotmail.co.uk',
  /** Put a PDF in /public (e.g. public/cv.pdf) and set this to '/cv.pdf'. Leave empty to hide the button. */
  cv: '/cv.pdf',
  /** Filename the CV is saved as when downloaded. */
  cvName: 'Arei-Mohammed-CV.pdf',
  links: [
    { label: 'GitHub', href: 'https://github.com/Arei1997' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/arei1/' },
  ] satisfies Link[],
  about: [
    "I work on HMRC critical national infrastructure, including NCTS and Platform Automation. I write Java and Scala APIs with the Play Framework, and I also look after the automation robots that process a lot of HMRC's data cases. I like writing tests first, and I don't mind explaining technical things to people who don't code.",
    "I did a BEng in Aerospace Engineering before moving into software with an MSc in Computer Science at UCL. I've also trained a reinforcement learning agent to reduce drag in a CFD simulation, which is about as close as those two degrees get. In my spare time I study AI theory, build AI apps, and teach Java to junior developers.",
  ],
  facts: [
    { label: 'Current role', value: 'Software engineer, Mercator Digital / HMRC' },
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
    role: 'Automation Engineer / RPA Developer',
    company: 'HMRC',
    period: 'Feb 2026 – Present',
    location: 'London, UK',
    summary:
      'I build and maintain the automation robots that handle high-volume work in Self Assessment, Fraud and Pensions. I also use SQL and real-time automation to improve HMRC’s data collection.',
    highlights: [
      "Cut the failure rate of HMRC's most important automation machine from 16% to 4%.",
      'Look after more than 75 production robots: spotting failures, fixing them and keeping them running.',
      'Manage and write the SQL databases and scripts behind the automation platform.',
      'Build reports in IBM Cognos so senior stakeholders can see how the robots are performing.',
    ],
    tech: ['NiCE Automation Studio', 'SQL', 'IBM Cognos', 'RPA'],
  },
  {
    role: 'Software Engineer',
    company: 'Mercator Digital',
    period: 'Jul 2024 – Present',
    location: 'London, UK',
    summary:
      "I'm in the HMRC NCTS team, building the Scala APIs that validate, convert and route goods moving under the Common Transit Convention.",
    highlights: [
      'Led parts of the Scala 3 migration across several HMRC microservices without breaking existing clients.',
      'Led the framework version migration across the NCTS API services.',
      "Wrote a Python tool that turns the specifications into pages on HMRC's live developer portal. It parses thousands of conditional statements so external developers can read them.",
      'Worked on the Pension Scheme Return and CDS Reimbursement Claim front ends: accessibility fixes, Welsh translations and new user journeys.',
    ],
    tech: ['Scala', 'Play Framework', 'Python', 'Java', 'Microservices', 'TDD'],
  },
  {
    role: 'Software Engineering Intern',
    company: 'IBM',
    period: 'Jul 2023 – Sep 2023',
    location: 'London, UK',
    summary:
      'Alongside my thesis, I built a grocery app that people with dysarthric speech could use with their voice.',
    highlights: [
      'Added IBM Watson speech recognition to a React app so it could be used entirely by voice.',
      'Trained and deployed the Watson actions on IBM Cloud.',
      'Built the app and its product API from scratch, and presented progress to senior stakeholders.',
    ],
    tech: ['React', 'IBM Watson', 'IBM Cloud', 'Node.js', 'Machine Learning'],
    repo: 'https://github.com/Arei1997/IBM-Watson-speech-chatbot',
  },
  {
    role: 'Software Engineering Intern',
    company: 'City, University of London',
    period: 'Jun 2021 – Sep 2021',
    location: 'London, UK',
    summary: 'I built analysis tools for turbojet and energy research, working with professors and PhD students.',
    highlights: [
      'Wrote a Python tool for analysing the Brayton cycle, which made the cycle efficiency modelling more accurate.',
      'Built a tool that maps energy use across densely populated countries from Excel and JSON data, saving around 40 hours of research time.',
    ],
    tech: ['Python', 'Thermodynamics', 'Data visualisation'],
  },
];

export const education: Education[] = [
  {
    school: 'The University of Manchester, Department of Computer Science',
    degree: 'PhD Computer Science',
    period: 'From Apr 2027',
    project:
      'Exploring the use of LLMs for code generation in Test-Only Development, supervised by Suzanne Embury. Test-Only Development is a variant of TDD in which the developer writes only the failing unit tests and a driver writes the code that makes them pass; the project asks whether code-generating LLMs can make that driver cover far more cases, and take on the refactoring step too.',
  },
  {
    school: 'UCL, University College London',
    degree: 'MSc Computer Science',
    period: '2022 – 2023',
    modules: 'Databases · Functional Programming · Algorithms · Computer Architecture · Software Engineering',
  },
  {
    school: 'City, University of London',
    degree: 'BEng Aerospace Engineering',
    period: '2019 – 2022',
    modules: 'Aerodynamics · Structural Mechanics · Control Systems · Machine Learning · Mathematics',
  },
];

export const research: Paper[] = [
  {
    title:
      'The Sharpe Ratio of Meta-Labelled Strategies: Exact Formulae, the Cost of Bet-Count Risk, and the Sharpe-Optimal Threshold',
    authors: 'Arei Mohammed',
    date: 'December 2026',
    status: 'Working paper',
    summary:
      'If you use a second model to filter a trading strategy’s signals, how much does it really improve the risk-adjusted return, and how strict should the filter be? This paper answers both exactly. The filter acts only through one quantity, the edge intensity κ; the usual plug-in formula overstates the Sharpe ratio; and the best threshold lies between 50% and 75%. 31 of the results are machine-checked in Lean 4, and out of sample on four US equity ETFs (2018–2026) the formula predicts single-fund Sharpe ratios with a correlation of 0.997.',
    abstractHtml:
      'Meta-labelling separates the decision of which side to bet on (a primary model) from the decision of whether to bet at all (a secondary classifier). We derive how the classifier’s operating point determines the Sharpe ratio of the resulting strategy. In the binomial-bet framework of López de Prado, the Sharpe ratio depends on the filter only through a single quantity, the edge intensity <i>κ</i> = <i>µ</i><sup>2</sup>/E[<i>R</i><sup>2</sup>], whatever the arrival process of signals. The natural plug-in formula overstates the Sharpe ratio, because filtering makes the number of bets random; we give the exact correction. Meta-labelling helps if and only if it raises <i>κ</i>, which defines an explicit frontier in ROC space. The Sharpe-optimal policy is a threshold on the calibrated meta-probability; for symmetric payoffs it is <i>t</i><sup>∗</sup> = (1 + 2<i>p</i>′)/4, where <i>p</i>′ is the precision of the traded bets, so <i>t</i><sup>∗</sup> lies between ½ and ¾, and it is unique under log-concavity. We also give tests computable from a single confusion matrix. The algebraic core is machine-checked in Lean 4, and the quantitative claims are checked by Monte Carlo simulation. Out of sample on four US equity ETFs (2018–2026), the formula predicts single-ETF Sharpe ratios with correlation 0.997; after a design-effect correction for cross-ETF correlation, estimated in sample, the pooled predictions have mean absolute error 0.008.',
    pdf: '/research/edge-intensity.pdf',
    pdfName: 'Mohammed-2026-Sharpe-Ratio-of-Meta-Labelled-Strategies.pdf',
    pagesDir: '/research/pages',
    pageCount: 40,
    pageSize: [1075, 1520],
    links: [{ label: 'Code and Lean proofs', href: 'https://github.com/Arei1997/edge-intensity' }],
  },
];

export const projects: Project[] = [
  {
    title: 'Edge Intensity',
    description:
      'The code and Lean 4 proofs behind the paper in §3: an exact theory of when filtering trading signals raises the Sharpe ratio, with a Python pipeline that tests it on twenty years of ETF data.',
    tech: ['Lean 4', 'Mathlib', 'Python', 'Probability', 'LaTeX'],
    repo: 'https://github.com/Arei1997/edge-intensity',
    paper: '#research',
    featured: true,
  },
  {
    title: 'Deep RL for Active Flow Control',
    description:
      "A PPO agent that moves two hinged flaps on a cylinder inside a Navier-Stokes CFD solver, trying to reduce drag. I extended the solver from one flap to two, built the RL environment and the actor-critic networks, and trained it for 10,000 episodes. In laminar flow it got within 0.003 of the best fixed flap angle. In turbulent flow it didn't converge.",
    tech: ['MATLAB', 'PPO', 'Actor-critic', 'Navier–Stokes CFD'],
    repo: 'https://github.com/Arei1997/Active-Flow-control-Navier-Stokes/tree/python-port',
    featured: true,
  },
  {
    title: 'Trading Thesis AI',
    description:
      "You write down a trading thesis and the app watches the news for anything that affects it. Each relevant story goes to Claude, which sends back a structured verdict: direction, confidence, suggested action and risks. News comes in from Polygon, Finnhub and RSS, Redis filters out duplicates, a BullMQ queue runs the evaluations, and you get an email when confidence passes your threshold.",
    tech: ['TypeScript', 'Next.js', 'Node.js', 'PostgreSQL', 'Redis', 'Claude API'],
    repo: 'https://github.com/Arei1997/trading-thesis-ai',
  },
  {
    title: 'Brain Tumour Detection',
    description:
      'Detects tumours in brain MRI slices with transfer learning: frozen EfficientNetB0 features and logistic regression reach 84% accuracy and a ROC-AUC of 0.955 on held-out scans. One image in five turned out to be a duplicate, so I found them with perceptual hashing and kept every copy on the same side of each split.',
    tech: ['Python', 'TensorFlow', 'Keras', 'scikit-learn', 'OpenCV'],
    repo: 'https://github.com/Arei1997/Classification-of-Brain-Tumors',
  },
  {
    title: 'Piano Teacher',
    description:
      "An app for learning piano songs one key at a time. It shows the sheet music and lights up the keys to press. It can arrange a song for you or read a photo of sheet music, works with a MIDI keyboard, and has a falling-notes game mode and an AI teacher you can ask about the bar you're on.",
    tech: ['React', 'TypeScript', 'FastAPI', 'music21', 'Web MIDI', 'Tone.js'],
    repo: 'https://github.com/Arei1997/piano-teacher',
  },
  {
    title: 'Pickpath',
    description:
      'A programming game in which you run a robotic warehouse by writing real Java. Your code is compiled in memory and drives the robot on its own thread, with an in-game editor and errors that point to your line.',
    tech: ['Java 21', 'In-memory compilation', 'Game engine'],
    repo: 'https://github.com/Arei1997/pickpath',
    status: 'Early prototype',
  },
  {
    title: 'Amazon Review Sentiment',
    description:
      'Flags negative Alexa reviews from their text alone, with an F1 of 0.61 and PR-AUC of 0.69 on unseen reviews. A quarter of the data was duplicated text, which had quietly inflated F1 from 0.61 to 0.69 before I removed it.',
    tech: ['Python', 'scikit-learn', 'TF-IDF', 'pandas'],
    repo: 'https://github.com/Arei1997/Amazon-Reviews',
  },
  {
    title: 'LearnedCache',
    description:
      'Trains a model to imitate Belady’s optimal cache eviction using only what a CPU knows at each memory access, then benchmarks its miss rate against LRU, SRRIP and other hardware policies on real program traces.',
    tech: ['Python', 'NumPy', 'Numba', 'PyTorch'],
    status: 'In progress · code not yet public',
  },
];

export const skills: SkillGroup[] = [
  { name: 'Languages', items: ['Scala', 'Python', 'TypeScript', 'Java', 'JavaScript', 'SQL', 'C', 'MATLAB', 'Lean 4'] },
  { name: 'Back end', items: ['Play Framework', 'Spring Boot', 'Node.js', 'Microservices', 'REST APIs'] },
  { name: 'Front end', items: ['React', 'Next.js', 'Accessibility', 'Welsh localisation'] },
  { name: 'AI & ML', items: ['Claude API', 'LLM tool use', 'RAG', 'Prompt engineering', 'Langfuse evals', 'Reinforcement learning (PPO)', 'SageMaker'] },
  { name: 'Data & infrastructure', items: ['PostgreSQL', 'Redis', 'Docker', 'GitHub Actions', 'Jenkins', 'IBM Cloud'] },
  { name: 'Ways of working', items: ['TDD', 'JUnit 5', 'Agile / Scrum', 'RPA (NiCE)', 'Mentoring', 'Curriculum design'] },
];
