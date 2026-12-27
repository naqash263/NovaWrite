// Text of the About page, shared by the React page and its prerendered copy.
// Every line about a project states only what its case study in caseStudies.ts documents.
export const aboutHero = {
  eyebrow: 'About Naqash Thaheem',
  title: 'One person, from the first idea to a tested launch',
  lead: 'I am a Technical Project Manager in the United Arab Emirates. I plan the work, build or coordinate it, test it and put it live, for businesses here and for remote clients.',
};

/** The section about me on the home page. */
export const homeAbout = {
  title: 'You talk to the person who does the work',
  text: 'I am Naqash Thaheem, a Technical Project Manager in the UAE. I find out what should get better, plan it, build or coordinate it, and test it before your customers see it.',
};

export const aboutFacts: [string, string][] = [
  ['3 apps', 'live on Google Play: CloudPOS4U, Zakifi and Zakifi Kids'],
  ['4 countries', 'with projects: UAE, Germany, Switzerland and Nicaragua'],
  ['3 languages', 'in one app: Zakifi works in English, Arabic and Urdu'],
];

export const aboutWork: { title: string; text: string; caseStudy: string }[] = [
  { title: 'Planning and managing', text: 'I ran this villa booking project in Nicaragua with milestones, change requests, user tests and client approvals.', caseStudy: 'villas-olimpia-ai-booking-automation' },
  { title: 'Building products', text: 'I am the product owner of this family budget and zakat app. It is free, has no ads, and is live on Google Play.', caseStudy: 'zakifi-muslim-family-budget-app' },
  { title: 'Testing', text: 'I built automated tests for the main tasks of this restaurant system, so every release can be checked in the same way.', caseStudy: 'cloudpos4u-restaurant-pos-saas' },
  { title: 'Using AI', text: 'As Chief Data Officer, I worked on a system that matches candidates to jobs by meaning, not only by exact keywords.', caseStudy: 'recruitment-one-ai-talent-matching' },
  { title: 'Connecting systems', text: 'I designed this workflow. It takes a HubSpot deal, writes the proposal with AI, creates the PDF and saves it to Google Drive.', caseStudy: 'ai-proposal-factory' },
  { title: 'Getting found on Google', text: 'This website is my own test case. Its topics come from search data, and automated tests check every change.', caseStudy: 'free-online-tools-platform' },
];

/** The nine steps of a project in plain words, in three parts, with what the client holds at the end of each. */
export const aboutPhases: { title: string; steps: [string, string][]; result: string }[] = [
  { title: 'Understand', steps: [['Discovery', 'the problem, the people and the limits'], ['Requirements', 'what the system must do, and how we check it'], ['Planning', 'scope, milestones, timeline and risks']], result: 'a clear scope, a timeline and a list of risks' },
  { title: 'Build and test', steps: [['Solution architecture', 'how the parts, data and tools fit together'], ['Implementation', 'development, connections and moving your data'], ['Quality assurance', 'tests by software, by me and by your team']], result: 'a working system that you have tried yourself' },
  { title: 'Launch and hand over', steps: [['Deployment', 'going live, with monitoring and a way back'], ['Handover', 'guides, access and known limits'], ['Project closure', 'your approval and ideas for the next step']], result: 'a live system, documentation and full access' },
];

export const aboutPromises: { title: string; text: string }[] = [
  { title: 'The problem comes before the tool', text: 'I first ask which process should get better. Then I choose the technology.' },
  { title: 'AI with a person in control', text: 'Assistants answer from content you approve, say when they do not know, and pass the chat to a person.' },
  { title: 'Honest numbers', text: 'I report figures from your own accounts. I do not promise a number of leads.' },
  { title: 'Tested before launch', text: 'Functions, connections and daily tasks are checked before your customers see them.' },
];

/** Service page for each group of skillGroups, by title. */
export const skillService: Record<string, string> = {
  'Project Management': 'technical-project-management',
  'AI & Automation': 'ai-automation',
  'Web & App Development': 'web-development',
  'Digital Marketing': 'digital-marketing',
  'SEO & Organic Growth': 'seo-organic-growth',
  'CRM & Business Systems': 'crm-business-systems',
  'QA & Testing': 'qa-test-automation',
  'Software & Technology': 'saas-product-development',
};
