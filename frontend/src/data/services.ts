// Service landing pages. Each page targets one primary search intent (see SEO_ANALYSIS.md).

export interface ServiceSection {
  heading: string;
  intro?: string;
  list?: string[];
  steps?: string[]; // rendered as an ordered flow
  cards?: { title: string; text: string; examples?: string[] }[];
  /** A recorded conversation shown beside the list (data/assistantExample.ts). */
  chat?: 'english' | 'arabic';
  /** A measured fact shown under the section. Not part of the assistant's text, so it cannot quote it as a price. */
  note?: string;
}

export type ServiceGroup = 'build' | 'ai' | 'grow' | 'run';

export const serviceGroups: { id: ServiceGroup; title: string; text: string }[] = [
  { id: 'build', title: 'Build', text: 'Websites, apps and software products.' },
  { id: 'ai', title: 'AI', text: 'Assistants and automation that do real work.' },
  { id: 'grow', title: 'Grow', text: 'Get found, and turn visits into enquiries.' },
  { id: 'run', title: 'Run', text: 'Project delivery, business systems and quality.' },
];

export interface ServiceReference {
  /** Case study slug; its cover image is used. */
  caseStudy: string;
  /** Where it runs, e.g. "Android app and web app". */
  platform: string;
  text: string;
  link: { label: string; href: string };
}

export interface Service {
  slug: string;
  name: string;
  navLabel: string;
  /** Where the service sits in the menu and on the services page. */
  group: ServiceGroup;
  icon: 'web' | 'app' | 'saas' | 'seo' | 'marketing' | 'pm' | 'ai' | 'agent' | 'aisearch' | 'crm' | 'qa';
  summary: string;
  seoTitle: string;
  seoDescription: string;
  keywords: string[];
  h1: string;
  lead: string;
  /** 40-70 words that answer "What is this service / who is it for" on their own, for answer engines. */
  answer: string;
  /** Live products that show this work, with a verified link for each. */
  references?: ServiceReference[];
  sections: ServiceSection[];
  tools?: string[];
  /** Articles that help to decide, e.g. on limits and cost. */
  articles?: { to: string; label: string }[];
  faqs: { question: string; answer: string }[];
}

export const services: Service[] = [
  {
    slug: 'web-development',
    name: 'Web Development',
    navLabel: 'Web Development',
    group: 'build',
    icon: 'web',
    summary: 'Business websites, landing pages, online shops and web apps in Arabic and English, planned, built, tested and handed over to you.',
    seoTitle: 'Web Development & Website Design in Dubai & UAE',
    seoDescription:
      'Website design and web development in Dubai and the UAE: business sites, landing pages, online shops and web apps in Arabic and English, tested before launch.',
    keywords: ['web development Dubai', 'website development UAE', 'web design Dubai', 'freelance web developer Dubai', 'ecommerce website development UAE', 'Arabic English bilingual website', 'web app development UAE'],
    h1: 'Website Design & Web Development',
    lead: 'I plan, build and test websites that load quickly, read well on a phone, and give visitors a clear next step.',
    answer:
      'Web development covers the planning, design, build and testing of a website or web app. I do this for businesses in Dubai, across the UAE and remotely: company websites, landing pages, online shops and custom web apps, in English, Arabic or both. SEO, accessibility and speed are part of the build, and you own the result.',
    references: [
      {
        caseStudy: 'free-online-tools-platform',
        platform: 'Web platform, this website',
        text: 'The site you are reading: free calculators, a CV builder and developer tools, built with React, TypeScript, Laravel and PostgreSQL, with automated tests on every pull request.',
        link: { label: 'Browse the free tools', href: 'https://naqashthaheem.com/resources' },
      },
      {
        caseStudy: 'timetotime-online-tools',
        platform: 'Website in 9 languages',
        text: '196 free browser tools with a browser test for each one. It extends IT-Tools, an open-source project.',
        link: { label: 'Visit timetotime.net', href: 'https://timetotime.net/' },
      },
      {
        caseStudy: 'cloudpos4u-restaurant-pos-saas',
        platform: 'Web app and product website',
        text: 'A restaurant POS that runs in the browser on iPad, iPhone, Mac and PC. My part was product planning, website positioning, QA strategy and test automation.',
        link: { label: 'Visit cloudpos4u.com', href: 'https://cloudpos4u.com/en/' },
      },
    ],
    sections: [
      {
        heading: 'Websites I build',
        cards: [
          { title: 'Business websites', text: 'Clear pages for your services, your work and your contact details, with a form, phone or WhatsApp button where people need it.' },
          { title: 'Landing pages', text: 'One page for one offer or campaign, with one action to take and tracking that shows whether people take it.' },
          { title: 'Online shops', text: 'Product pages, basket, checkout, card payments, delivery options and VAT, tested as a full order from start to finish.' },
          { title: 'Web apps', text: 'Customer portals, booking systems, dashboards, calculators and internal tools that run in the browser.' },
        ],
      },
      {
        heading: 'Arabic and English, done properly',
        intro: 'An Arabic site is more than translated text. The whole layout has to read from right to left and still feel natural.',
        list: [
          'Right-to-left layouts, including menus, forms and icons',
          'Arabic fonts that stay clear at small sizes',
          'Numbers, dates, phone fields and mixed-language text checked in both directions',
          'A separate address for each language, linked so search engines show the right one',
          'Room for longer or shorter text in each language',
          'Arabic copy reviewed by a fluent reader before launch',
        ],
      },
      {
        heading: 'Speed, accessibility and SEO from the start',
        intro: 'These are cheaper to build in than to repair later, so they are in the scope from the first page.',
        list: [
          'Compressed images and only the code each page needs',
          'Layouts checked on phones, tablets and desktops',
          'Keyboard access, readable contrast and labelled forms',
          'Page titles, descriptions, headings and clean URLs',
          'Sitemap, canonical URLs and structured data',
          'Direct answers to common questions, in HTML that search engines and AI assistants can read',
        ],
      },
      {
        heading: 'From first call to launch',
        steps: ['Discovery', 'Page plan and scope', 'Fixed quote', 'Design', 'Build', 'Content and languages', 'Testing', 'Launch', 'Handover'],
      },
      {
        heading: 'What affects the price and the timeline',
        intro: 'I give a fixed quote after a short discovery. These points move it most:',
        list: [
          'Number of different page types, not only the page count',
          'One language or two',
          'Online payments, bookings or customer accounts',
          'Connections to a CRM, stock system or other software',
          'Whether text and photos are ready',
          'Moving content and addresses from an old site',
        ],
      },
      {
        heading: 'Testing before anyone sees it',
        intro:
          'I come from a QA background, so forms, checkout, links and layouts are tested in real browsers before launch. For larger sites I add automated Playwright tests that run on every change. That is how this website is maintained.',
      },
      {
        heading: 'Handover and ownership',
        intro: 'You should be able to change supplier without losing your site. At handover you receive:',
        list: [
          'The domain and hosting in your own accounts',
          'The source code, with any open-source licences listed',
          'Admin access and a short guide to editing content',
          'Access to analytics and Search Console',
          'A list of known limits and suggested next steps',
          'An agreed way to handle updates and fixes',
        ],
      },
    ],
    tools: ['React', 'TypeScript', 'Vite', 'Tailwind CSS', 'Node.js', 'Laravel', 'PostgreSQL', 'MySQL', 'Playwright', 'Lighthouse', 'GitHub Actions', 'Cloudflare'],
    faqs: [
      {
        question: 'How much does a website cost in Dubai or the UAE?',
        answer:
          'The price depends on the number of page types, languages, payments or bookings, and connections to other systems. A one-page campaign site and a bilingual online shop are very different jobs. I give a fixed quote after a short discovery, with the scope written down.',
      },
      {
        question: 'How long does it take to build a website?',
        answer:
          'It depends on the scope and on how soon the text, photos and decisions are ready. A landing page is much quicker than a shop or web app. After discovery you get a plan with dates for design, build, testing and launch.',
      },
      {
        question: 'Should I hire a freelancer or an agency for my website?',
        answer:
          'A single consultant suits a project where you want one person responsible from plan to launch. An agency suits work that needs many specialists at the same time. I am one consultant, and I can also manage your designers, developers or vendors if you already have them.',
      },
      {
        question: 'Can my website be in Arabic and English?',
        answer:
          'Yes. Each language gets its own pages, the Arabic version uses a full right-to-left layout, and the pages are linked so search engines can show the right language.',
      },
      {
        question: 'Who owns the website, code and domain?',
        answer:
          'You do. The domain and hosting stay in your accounts, and the source code is handed over at the end. Open-source parts keep their own licences, and I list them for you.',
      },
      {
        question: 'Is SEO included when you build a website?',
        answer:
          'Yes, the technical basics are included: titles, headings, clean URLs, a sitemap, structured data, mobile layout and speed. Keyword research and ongoing content are separate work, covered on my SEO & Organic Growth page.',
      },
    ],
  },
  {
    slug: 'app-development',
    name: 'App Development',
    navLabel: 'App Development',
    group: 'build',
    icon: 'app',
    summary: 'Android and Apple apps, from the first scope to testing, privacy forms, Google Play and App Store submission, and updates.',
    seoTitle: 'Mobile App Development in Dubai & UAE: Android & iOS',
    seoDescription:
      'Android and iOS app development in Dubai and the UAE: native or cross-platform, Arabic and English, testing, Google Play and App Store publishing, and updates.',
    keywords: ['mobile app development Dubai', 'app development UAE', 'Android app development', 'iOS app development', 'iPhone app development Dubai', 'Flutter or React Native', 'publish app on Google Play', 'App Store submission'],
    h1: 'Android & iOS App Development',
    lead: 'I take an app from idea to store listing: a small first version, the right technical route, honest testing, and a plan for updates.',
    answer:
      'App development covers the scope, design, build, testing and store release of a mobile app. I work on Android and Apple apps for businesses in Dubai, the UAE and abroad, in English, Arabic and other languages. That includes choosing native, cross-platform or browser-based, completing the privacy forms, submitting to Google Play or the App Store, and planning updates.',
    references: [
      {
        caseStudy: 'zakifi-muslim-family-budget-app',
        platform: 'Android app',
        text: 'A free app for budgets, zakat estimates and family money, in English, Arabic and Urdu with right-to-left layouts, and no ads or trackers.',
        link: { label: 'Zakifi on Google Play', href: 'https://play.google.com/store/apps/details?id=com.zakifi.app' },
      },
      {
        caseStudy: 'cloudpos4u-restaurant-pos-saas',
        platform: 'Android app; browser on iPad, iPhone, Mac and PC',
        text: 'A restaurant POS with barcode scanning by camera on Android. My part was product planning, QA strategy and test automation.',
        link: { label: 'CloudPOS4U on Google Play', href: 'https://play.google.com/store/apps/details?id=com.cloudpos4u.pos' },
      },
      {
        caseStudy: 'socialai-prompter-teleprompter',
        platform: 'Mac app and web app, Android in testing',
        text: 'A teleprompter that follows your voice on video calls. The Mac app is a free public beta for macOS 13 or later, on Apple Silicon and Intel. The online teleprompter runs in the browser, and an Android app of it is in testing.',
        link: { label: 'SocialAI Prompter for Mac', href: 'https://socialai.cloud/mac' },
      },
      {
        caseStudy: 'zakifi-kids-learning-app',
        platform: 'Android app; browser on iPhone, iPad and computers',
        text: 'A free learning app for children, set up by a parent, with the same lessons and progress on Android and in the browser.',
        link: { label: 'Zakifi Kids on Google Play', href: 'https://play.google.com/store/apps/details?id=com.zakifi.kids' },
      },
    ],
    sections: [
      {
        heading: 'Android and Apple, side by side',
        intro: 'The idea can be the same on both, but the build, the tests and the store review are different.',
        cards: [
          { title: 'Android', text: 'Phones and tablets, published on Google Play. There are many screen sizes and Android versions, so testing on a range of devices matters.' },
          { title: 'iPhone and iPad', text: 'Published on the App Store after App Review, with TestFlight for test versions. Apple has its own design and privacy rules.' },
          { title: 'Mac', text: 'Desktop software for macOS, offered as a direct download or through the Mac App Store.' },
        ],
      },
      {
        heading: 'Native, cross-platform or browser',
        intro: 'I recommend a route after I know what the app must do. A browser version is sometimes enough, and costs less to maintain.',
        cards: [
          { title: 'Native', text: 'Separate Android and Apple code. Best when the app depends on device features, background work or the newest system functions.' },
          { title: 'Cross-platform', text: 'One Flutter or React Native codebase for both stores. Often a good fit for forms, bookings, accounts and content.' },
          { title: 'Web app', text: 'Runs in the browser on any device, with no store review. Good for testing an idea, or for tools people open now and then.' },
        ],
      },
      {
        heading: 'From idea to store',
        steps: ['Discovery', 'First-version scope', 'Screen flow', 'Technical route', 'Build', 'Device testing', 'Privacy forms', 'Store review', 'Release', 'Updates'],
      },
      {
        heading: 'Publishing on Google Play',
        list: [
          'Developer account in your own name or company',
          'Store listing, screenshots and content rating',
          'Privacy policy and Data safety form',
          'Closed test first: personal accounts created after 13 November 2023 need at least 12 testers opted in for 14 days in a row before production access',
          'Fixes for anything the review raises',
          'Release, then a check of crashes and reviews',
        ],
      },
      {
        heading: 'Publishing on the App Store',
        list: [
          'Apple Developer account in your own name or company',
          'Test versions through TestFlight',
          'Privacy policy and App Privacy details',
          'Clear reasons for each permission the app asks for',
          'Listing, screenshots, age rating and review notes',
          'Replies and fixes if App Review rejects a version',
        ],
      },
      {
        heading: 'Testing on real conditions',
        intro: 'I test the main journeys on real devices and automate the checks that need repeating. Typical checks are:',
        list: [
          'Small and large screens, light and dark mode',
          'Arabic and other right-to-left layouts',
          'Slow, lost and returning internet connections',
          'Permissions refused as well as accepted',
          'Updating from an older version without losing data',
          'Sign-in, payments and account deletion, where the app has them',
        ],
      },
      {
        heading: 'What drives the cost of an app',
        intro: 'You get a fixed quote after a short discovery. The main factors are:',
        list: [
          'Android, Apple or both',
          'Accounts, payments, chat, maps or offline use',
          'A new server and admin panel, or an existing API',
          'Number of languages',
          'Privacy needs, especially for children, health or money',
          'How much support you want after release',
        ],
      },
      {
        heading: 'After the first release',
        intro:
          'New Android and iOS versions, store rules and user reviews all create work after launch. We agree in advance who watches crashes, who answers reviews and how often updates go out. The code and the store accounts stay with you.',
      },
    ],
    tools: ['Android', 'Google Play Console', 'App Store Connect', 'TestFlight', 'Flutter', 'React Native', 'REST APIs', 'Appium', 'Postman', 'GitHub Actions'],
    faqs: [
      {
        question: 'How much does it cost to develop an app in Dubai?',
        answer:
          'The cost depends on the features, the platforms, the server behind the app and the number of languages. Payments, chat, maps and offline use add the most work. I scope a small first version with you, then give a fixed quote.',
      },
      {
        question: 'Should I build for Android or iOS first?',
        answer:
          'Start with the platform most of your customers already use, which your website analytics can show. If they are split and the app is mainly forms or content, a cross-platform or web app can serve both from the start.',
      },
      {
        question: 'Is native or cross-platform better: Flutter, React Native or separate apps?',
        answer:
          'Cross-platform is often the better value for bookings, accounts and content, because one codebase serves both stores. Native is better when the app relies on device hardware, background work or the newest system features.',
      },
      {
        question: 'How long does it take to build and publish an app?',
        answer:
          'It depends on the size of the first version, plus time for testing and store review. On Google Play, a personal account created after 13 November 2023 also needs a closed test with at least 12 testers for 14 days in a row, so I plan that early.',
      },
      {
        question: 'Can you publish my app on Google Play and the App Store?',
        answer:
          'Yes, I prepare the listing, privacy forms and test release, submit the app from your developer account and handle review questions. The stores make the final decision, so approval cannot be promised. My own live apps are on Google Play and Mac today; on iPhone and iPad, Zakifi Kids and CloudPOS4U run in the browser.',
      },
    ],
  },
  {
    slug: 'saas-product-development',
    name: 'SaaS & Product Development',
    navLabel: 'SaaS & Product',
    group: 'build',
    icon: 'saas',
    summary: 'Plan, test, integrate, improve, and launch digital products, translating business requirements into maintainable software.',
    seoTitle: 'SaaS Product Consulting: Planning, QA & Launch',
    seoDescription:
      'SaaS product consulting from requirements and feature planning to API integration, QA, deployment, customer onboarding and release validation.',
    keywords: ['SaaS product consulting', 'SaaS product development', 'product requirements', 'SaaS launch', 'release validation'],
    h1: 'SaaS & Product Development',
    lead: 'My focus is on translating a business requirement into a working and maintainable product.',
    answer:
      'SaaS product development takes a business requirement and turns it into software that customers can sign in to, use and rely on. I help founders and product teams with requirements, feature planning, developer coordination, API integration, testing, deployment, customer onboarding and release checks, for a new product or one that is already live.',
    sections: [
      {
        heading: 'Areas I work on',
        list: ['Product requirements', 'Feature planning', 'User workflows', 'Frontend/backend coordination', 'API integration', 'Database workflows', 'QA', 'Deployment', 'Customer onboarding', 'Release validation'],
      },
      {
        heading: 'Product lifecycle',
        steps: ['Requirements', 'Feature planning', 'Architecture', 'Build & integrate', 'Test', 'Deploy', 'Onboard customers', 'Improve'],
      },
    ],
    tools: ['React', 'Node.js', 'PostgreSQL', 'MySQL', 'Electron', 'Docker', 'Git', 'GitHub', 'CI/CD', 'Cloudflare', 'VPS', 'Azure'],
    faqs: [
      {
        question: 'Can you help an existing SaaS product improve quality?',
        answer: 'Yes. A common starting point is a QA review and regression automation for critical workflows, followed by a release-validation process for future versions.',
      },
      {
        question: 'What does SaaS product development include?',
        answer:
          'It covers product requirements, feature planning, user workflows, frontend and backend coordination, API integration, QA, deployment, customer onboarding and release validation.',
      },
      {
        question: 'Do you stay involved after the product launches?',
        answer:
          'Yes, if you need it. Customer onboarding, improvements and release validation come after deployment in the product lifecycle I follow.',
      },
    ],
  },
  {
    slug: 'ai-agents-chatbots',
    name: 'AI Agents & Chatbots',
    navLabel: 'AI Agents & Chatbots',
    group: 'ai',
    icon: 'agent',
    summary: 'AI assistants for customers and staff on WhatsApp, websites and voice, with approved answers, human handover and proper testing.',
    seoTitle: 'AI Agents & WhatsApp Chatbots in Dubai & UAE',
    seoDescription:
      'AI agents and chatbots for businesses in Dubai and the UAE: WhatsApp, website and voice assistants in Arabic and English, tested, with handover to your team.',
    keywords: ['AI agent development Dubai', 'AI chatbot Dubai', 'AI chatbot UAE', 'WhatsApp chatbot UAE', 'WhatsApp AI agent', 'AI agents for business', 'Arabic AI chatbot', 'AI assistant for business', 'AI knowledge assistant'],
    h1: 'AI Agents & Chatbots for Business',
    lead: 'I plan, build and test AI assistants that answer from your own information, know their limits, and pass people to your team when they should.',
    answer:
      'An AI agent or chatbot answers questions and completes set tasks for your customers or staff, on WhatsApp, your website or by voice. I plan, build and test these assistants for businesses in Dubai, the UAE and abroad, in Arabic and English. They answer from approved content, say when they do not know, and ask a person before important actions.',
    references: [
      {
        caseStudy: 'cloudpos4u-restaurant-pos-saas',
        platform: 'WhatsApp AI ordering in Arabic, English and Urdu',
        text: 'Restaurant customers order by text or voice note, and staff can check each order. My part was product planning, QA strategy, and testing the AI answers with prompt regression checks.',
        link: { label: 'See WhatsApp ordering', href: 'https://cloudpos4u.com/en/whatsapp-ordering-for-restaurants' },
      },
      {
        caseStudy: 'socialai-prompter-teleprompter',
        platform: 'AI interviewer and answer feedback',
        text: 'People practise an interview with an AI interviewer in eight languages, including Arabic and Urdu. Each answer is marked Strong or Revisit, with one specific tip.',
        link: { label: 'See interview practice', href: 'https://socialai.cloud/interview-practice' },
      },
    ],
    sections: [
      {
        heading: 'Assistants I build',
        intro: 'Each assistant has one clear job. If the job is moving data between systems with no conversation, my AI & Automation service is the better place to start.',
        cards: [
          { title: 'Customer assistant', text: 'Answers questions on WhatsApp or your website, collects details, and takes booking or order requests for your team to confirm. It can reply at any hour, also when you are closed.' },
          { title: 'Company knowledge assistant', text: 'Answers staff questions from your own policies, manuals and price lists, and shows which document the answer came from.' },
          { title: 'Voice assistant', text: 'Understands voice notes and can reply with speech, for people who would rather talk than type.' },
          { title: 'AI inside your product', text: 'Search by meaning, summaries, feedback or guided help, added to an app or web product you already have.' },
        ],
      },
      {
        heading: 'What you pay for',
        note: 'A real number: in a test of 50 answers on 30 December 2026, the AI usage of the assistant on this page cost less than 0.2 US cents per answer at list price. Longer content, longer chats or a larger model cost more.',
        intro: 'An assistant has running costs as well as a build cost. I show them separately so there are no surprises:',
        list: [
          'Build: planning, content, connections and testing, as a fixed quote after discovery',
          'AI model usage: charged by the provider, and grows with the number and length of conversations',
          'WhatsApp: Meta message fees, plus the provider if you use one',
          'Hosting: the server, database and monitoring',
          'Care: reviewing conversations and updating content, if you want me to do it',
        ],
      },
      {
        heading: 'Arabic and English conversations',
        chat: 'arabic',
        intro: 'Customers may write in Gulf Arabic, formal Arabic, English, or a mix in one message. I treat language as something to test, not something to assume.',
        list: [
          'Test questions written the way your customers really write',
          'Common dialects and mixed-language messages included in the tests',
          'Arabic answers checked by a fluent reader before launch',
          'Names, prices, dates and addresses checked in both languages',
          'Handover to a person when the assistant is not sure what was meant',
        ],
      },
      {
        heading: 'Guardrails and human handover',
        chat: 'english',
        intro: 'AI models can be wrong and still sound sure. These limits are part of the build:',
        list: [
          'Answers come only from content you have approved',
          'It says so when it does not know',
          'Prices, stock and availability are read from your system, not guessed',
          'A person approves actions such as orders and refunds',
          'A customer can ask for a person at any point',
          'Conversations are logged, so mistakes can be found and corrected',
        ],
      },
      {
        heading: 'How an assistant is built',
        steps: ['Choose one job', 'Collect approved content', 'Set limits and handover', 'Privacy check', 'Build', 'Test with real questions', 'Small launch', 'Review conversations', 'Improve'],
      },
      {
        heading: 'Testing AI answers',
        intro: 'A demo that works once proves very little. Before launch, and after each change, I check:',
        cards: [
          { title: 'Fixed question set', text: 'Real questions with agreed answers, including ones the assistant must refuse or hand over.' },
          { title: 'Prompt regression tests', text: 'The same set runs again after a change to the prompt, content or model, to catch answers that got worse.' },
          { title: 'Cost and speed', text: 'The usage cost and waiting time of typical conversations, checked before you open it to everyone.' },
        ],
      },
      {
        heading: 'Privacy and your data',
        intro: 'We agree these points in writing before the build:',
        list: [
          'Which data goes to which AI provider, and why',
          'What must never be sent',
          'How long messages are kept, and who can read them',
          'Whether the provider may use the data for training under your plan',
          'How customers are told that they are talking to AI',
          'Where consent is needed, and how it is recorded',
        ],
      },
    ],
    tools: ['OpenAI', 'WhatsApp Business API', 'Meta Cloud API', 'Twilio', 'OpenAI TTS', 'Embeddings', 'Pinecone', 'n8n', 'REST APIs', 'Promptfoo', 'Pytest'],
    articles: [
      { to: '/blog/2025/11/08/ai-customer-support-published-results', label: 'AI customer support: published results, good and bad' },
      { to: '/blog/2025/11/02/customer-service-automation-chatbots-and-ticket-management-in-industry', label: 'Chatbots and tickets: what to automate, when to hand over' },
      { to: '/blog/2025/10/23/what-is-ai-automation-a-complete-beginners-guide', label: 'Rule, AI step or AI agent: which one do you need?' },
      { to: '/blog/2025/10/30/unlocking-business-potential-with-openai-integration', label: 'OpenAI API for business: tasks, costs and data rules' },
    ],
    faqs: [
      {
        question: 'How much does an AI chatbot cost in the UAE?',
        answer:
          'The cost has four parts: the build, AI model usage, WhatsApp or other message fees, and hosting. The build depends on the channels, languages and systems it connects to. I give a fixed quote for it after a short discovery, and estimate the running costs separately.',
      },
      {
        question: 'Can the chatbot answer in Arabic?',
        answer:
          'Yes, in Arabic and English, but quality has to be tested with your own questions. I include the dialects your customers use, have the Arabic checked by a fluent reader, and send unclear messages to a person.',
      },
      {
        question: 'What is the difference between a WhatsApp chatbot and an AI agent?',
        answer:
          'A simple WhatsApp chatbot follows fixed menus and replies. An AI agent understands free text, looks things up and can carry out steps such as checking availability. Menus are cheaper and more predictable, so a mix of both is often the sensible choice.',
      },
      {
        question: 'Can it take orders or bookings?',
        answer:
          'Yes. It can collect the details, check stock or availability in your system, calculate the total and ask the customer to confirm. I recommend that your team accepts each order or booking, at least at the start.',
      },
      {
        question: 'What happens if the AI gives a wrong answer?',
        answer:
          'It can happen, so the design limits the harm. The assistant answers only from approved content, important actions need a person, and conversations are logged. When a mistake is found, I correct the content or rules and add the question to the test set.',
      },
      {
        question: 'Will my data be used to train AI models?',
        answer:
          'It depends on the AI provider and the plan you use, and the terms can change. I check the current terms and settings with you before the build, and write down what is sent, how long it is kept and whether it may be used for training.',
      },
    ],
  },
  {
    slug: 'ai-automation',
    name: 'AI & Automation',
    navLabel: 'AI & Automation',
    group: 'ai',
    icon: 'ai',
    summary: 'AI agents, n8n workflows, and business process automation that connect your CRM, WhatsApp, email, databases, and business tools.',
    seoTitle: 'n8n & Workflow Automation Services in Dubai, UAE',
    seoDescription:
      'n8n and AI workflow automation for businesses in Dubai and the UAE: WhatsApp agents, lead qualification and proposals connected to your CRM, email and APIs.',
    keywords: ['AI automation consultant', 'workflow automation Dubai', 'workflow automation services UAE', 'n8n automation Dubai', 'n8n developer', 'n8n automation expert', 'n8n consultant', 'business process automation', 'WhatsApp automation', 'CRM workflow automation'],
    h1: 'AI Automation & Workflow Automation',
    lead: 'I design practical AI solutions that automate repetitive business processes, and I start with the process, not the tool.',
    answer:
      'AI and workflow automation connects the tools a business already uses so that repetitive work runs by itself. I design n8n workflows with AI steps for businesses in Dubai, the UAE and remotely: lead handling, WhatsApp replies, proposals, documents and CRM updates. Each project starts with the process, and people approve the steps that need judgement.',
    sections: [
      {
        heading: 'What I build',
        list: [
          'AI customer support assistants',
          'WhatsApp AI agents',
          'Lead qualification agents',
          'Automated proposal generation',
          'AI-powered recruitment matching',
          'Automated document processing',
          'AI knowledge-base assistants',
          'Email automation',
          'Customer follow-up automation',
          'Appointment and booking assistants',
          'Voice AI workflows',
          'CRM automation',
          'AI-driven business workflows',
        ],
      },
      {
        heading: 'How business process automation works',
        intro: 'I analyze manual business processes and redesign them as automated workflows:',
        steps: ['Business event', 'Automation', 'Decision logic', 'AI processing', 'CRM / database update', 'Notification', 'Reporting'],
      },
      {
        heading: 'Example: lead handling',
        steps: ['Lead received', 'Validate information', 'Enrich lead', 'Score lead', 'Assign salesperson', 'Send personalized message', 'Create CRM opportunity', 'Schedule follow-up'],
      },
      {
        heading: 'Example: customer inquiry',
        steps: ['Customer inquiry', 'AI understands request', 'Checks availability', 'Calculates pricing', 'Responds to customer', 'Creates booking request', 'Alerts business owner'],
      },
      {
        heading: 'n8n workflow automation',
        intro:
          'I build multi-system n8n workflows connecting APIs, CRMs, AI models, databases, WhatsApp, email and business tools. The objective is always to reduce manual work while maintaining visibility and control. For an assistant that talks to your customers or staff, see my AI Agents & Chatbots service.',
      },
      {
        heading: 'My approach to automation',
        intro:
          'I do not begin by asking "Which AI tool should we use?" I start with "What business process are we trying to improve?" Then I identify:',
        list: ['Trigger', 'Data source', 'Decision points', 'Manual work', 'AI opportunities', 'Required integrations', 'Human approval points', 'Failure scenarios', 'Monitoring', 'Business outcome'],
      },
    ],
    tools: ['OpenAI', 'n8n', 'Make', 'Zapier', 'REST APIs', 'Webhooks', 'WhatsApp Business API', 'Meta Cloud API', 'Twilio', 'OpenAI TTS', 'Google Workspace', 'Microsoft 365', 'CRM APIs', 'SQL databases'],
    faqs: [
      {
        question: 'Is n8n a good choice for business automation?',
        answer:
          'n8n works well when you need many integrations, custom logic, AI steps and the option to self-host for data control. For very simple two-app automations, Zapier or Make can be quicker to set up.',
      },
      {
        question: 'Can an AI agent reply to customers on WhatsApp?',
        answer:
          'Yes. A WhatsApp AI agent can answer questions from a knowledge base, check availability, calculate prices, collect details and hand over to a person. Provider choice (Meta Cloud API, Twilio or others) depends on business verification and budget.',
      },
      {
        question: 'Where should we start with business automation?',
        answer:
          'Start with one repetitive process, not with a tool. I map its trigger, data, decisions, manual work and failure scenarios, agree which steps need human approval, and then choose the integrations.',
      },
    ],
  },
  {
    slug: 'seo-organic-growth',
    name: 'SEO & Organic Growth',
    navLabel: 'SEO & Organic Growth',
    group: 'grow',
    icon: 'seo',
    summary: 'Keyword research, technical SEO, competitor analysis, content strategy, and search optimization, validated with automated testing.',
    seoTitle: 'Technical SEO Consultant in Dubai & UAE | Naqash Thaheem',
    seoDescription:
      'Technical SEO audits, keyword research, competitor analysis and content strategy for UAE businesses, with every fix validated by automated Playwright tests.',
    keywords: ['technical SEO consultant', 'SEO consultant Dubai', 'SEO audit UAE', 'keyword research services', 'competitor SEO analysis'],
    h1: 'SEO & Organic Growth',
    lead:
      'I help businesses improve their website visibility, technical health, search performance, and lead-generation potential by combining marketing objectives with technical implementation.',
    answer:
      'SEO makes a website easy to find in unpaid search results, and easy for search engines to crawl and understand. As a technical SEO consultant for Dubai and UAE businesses, I audit the site, research keywords and competitors, improve pages and structured data, and check every fix with automated browser tests. Reports use verified data only.',
    sections: [
      {
        heading: 'The complete path, not just rankings',
        steps: ['Search demand', 'Keyword', 'Search intent', 'Content', 'Technical SEO', 'User experience', 'Conversion'],
      },
      {
        heading: 'Technical SEO',
        intro: 'I analyze websites for technical problems that may prevent search engines from properly crawling, indexing, or ranking pages. Areas reviewed include:',
        list: [
          'Crawlability',
          'Indexability',
          'Robots.txt',
          'XML sitemaps',
          'Canonical URLs',
          'Redirects',
          'HTTP status codes',
          'Broken links',
          '404, 403 & 5xx errors',
          'Duplicate pages',
          'URL structure',
          'HTTPS configuration',
          'WWW vs non-WWW',
          'Core Web Vitals',
          'Mobile usability',
          'Page speed',
          'Structured data',
          'Internal linking',
          'JavaScript rendering issues',
          'Metadata',
          'Heading structure',
          'Image optimization',
        ],
      },
      {
        heading: 'Keyword research process',
        intro: 'Before creating or optimizing content, I research what users are actually searching for:',
        steps: [
          'Identify products and services',
          'Research seed keywords',
          'Analyze search volume',
          'Review keyword difficulty',
          'Understand search intent',
          'Analyze competitor rankings',
          'Identify long-tail opportunities',
          'Find content gaps',
          'Group keywords by topic',
          'Map keywords to pages',
          'Prioritize by business value',
          'Create an SEO content roadmap',
        ],
      },
      {
        heading: 'Search intent analysis',
        intro: 'A keyword alone is not enough. I classify keywords by intent to decide the correct page type.',
        cards: [
          { title: 'Informational', text: 'The user wants information.', examples: ['What is a subnet mask?', 'What is a 404 error?', 'How does CRM automation work?'] },
          { title: 'Commercial investigation', text: 'The user is comparing solutions.', examples: ['Best restaurant POS software', 'Zoho vs HubSpot', 'Best CRM for recruitment agencies'] },
          { title: 'Transactional', text: 'The user is ready to take action.', examples: ['Restaurant POS system UAE', 'Hire n8n automation specialist', 'CRM implementation services'] },
          { title: 'Navigational', text: 'The user wants a specific website, brand, or tool.' },
        ],
      },
      {
        heading: 'Competitor SEO analysis',
        intro:
          'The purpose is not to copy competitors. The goal is to understand what users expect, what Google currently rewards, and what competitors are missing.',
        list: ['Competitor keywords', 'Ranking pages', 'Organic traffic opportunities', 'Content gaps', 'Backlink profiles', 'Page structure', 'Search intent', 'Landing-page strategy', 'Feature comparison', 'Internal linking', 'Content depth', 'SERP positioning'],
      },
      {
        heading: 'On-page SEO',
        intro: 'For each important page, I review and optimize:',
        list: ['Primary keyword', 'Secondary keywords', 'Title tag', 'Meta description', 'H1', 'H2/H3 structure', 'URL', 'Opening paragraph', 'Content coverage', 'Semantic keywords', 'Internal links', 'Image alt text', 'Calls to action', 'Schema opportunities', 'Related questions', 'Readability'],
      },
      {
        heading: 'SEO content strategy',
        intro: 'Each page is designed around a specific search intent. Being quoted in AI answers is covered by my AI Search Optimization service. Typical content types include:',
        list: ['How-to articles', 'Product guides', 'Service pages', 'Comparison pages', 'Troubleshooting guides', 'Glossary pages', 'Technical tutorials', 'FAQs', 'Local landing pages', 'Industry-specific content'],
      },
      {
        heading: 'Programmatic & tool-based SEO',
        intro:
          'For websites with calculators, converters or utilities, I evaluate SEO opportunities around the functionality itself, so the tool is technically useful and can attract organic traffic.',
        steps: ['Keyword research', 'Competitor tool analysis', 'Feature gap analysis', 'Tool functionality', 'Automated testing', 'SEO content', 'Technical SEO', 'Performance monitoring'],
      },
      {
        heading: 'SEO quality assurance',
        intro:
          'SEO implementations should be tested too. I validate page response, canonical and meta tags, heading structure, internal links, structured data, redirects, broken URLs, tool and form functionality, responsive layouts, and JavaScript errors, using automated browser testing with Playwright, Selenium or Cypress so SEO and QA work together.',
      },
      {
        heading: 'SEO audit workflow',
        cards: [
          { title: '01 · Website discovery', text: 'Business model, target audience, services, target markets, current website, competitors.' },
          { title: '02 · Technical audit', text: 'Crawlability, indexation, status codes, sitemap, robots, canonicals, redirects, performance, mobile usability.' },
          { title: '03 · Keyword research', text: 'Primary, long-tail, commercial and informational keywords, grouped into clusters.' },
          { title: '04 · Competitor analysis', text: 'Ranking competitors, top pages, content structure, keywords, backlinks, features.' },
          { title: '05 · Content gap analysis', text: 'Missing landing pages, articles, FAQs, tools and comparison content; weak content.' },
          { title: '06 · Optimization', text: 'Content, metadata, page structure, internal links, technical issues, UX, calls to action.' },
          { title: '07 · Testing', text: 'Functionality, responsive layouts, SEO implementation, structured data, broken links, redirects.' },
          { title: '08 · Monitoring', text: 'Rankings, impressions, clicks, CTR, indexed pages, organic traffic, leads, conversions.' },
        ],
      },
      {
        heading: 'SEO reporting',
        intro:
          'Reporting connects rankings with business performance. Only verified results are reported, never estimated or invented numbers.',
        list: ['Organic impressions', 'Organic clicks', 'Click-through rate', 'Average position', 'Ranking keywords', 'Indexed pages', 'Organic sessions', 'Engagement', 'Leads', 'Conversions', 'Landing-page performance', 'Technical issues resolved'],
      },
    ],
    tools: ['Semrush', 'Google Search Console', 'Google Analytics', 'Google Trends', 'Google Keyword Planner', 'PageSpeed Insights', 'Lighthouse', 'Screaming Frog', 'Browser DevTools', 'Playwright'],
    faqs: [
      {
        question: 'What is included in a technical SEO audit?',
        answer:
          'Crawlability and indexation, robots.txt and XML sitemaps, canonicals and redirects, status codes and broken links, Core Web Vitals and mobile usability, structured data, internal linking, metadata and heading structure, and JavaScript rendering.',
      },
      {
        question: 'How long does SEO take to show results?',
        answer:
          'Technical fixes can be picked up as soon as pages are recrawled, while content and authority improvements usually take several months. I report on verified Search Console and analytics data rather than projections.',
      },
      {
        question: 'Why test SEO changes with Playwright?',
        answer:
          'Automated browser tests check titles, meta descriptions, canonicals, structured data and links on every release, so a later code change cannot silently undo SEO work.',
      },
    ],
  },
  {
    slug: 'ai-search-optimization',
    name: 'AI Search Optimization',
    navLabel: 'AI Search (AEO & GEO)',
    group: 'grow',
    icon: 'aisearch',
    summary: 'Help Google AI Overviews, ChatGPT, Perplexity and Copilot find, understand and quote your business, with honest measurement.',
    seoTitle: 'AI Search Optimization (AEO & GEO) in Dubai & UAE',
    seoDescription:
      'AI search optimization (AEO and GEO) for UAE businesses: be easier to find and quote in Google AI Overviews, ChatGPT, Perplexity and Copilot. No false promises.',
    keywords: ['AI search optimization', 'answer engine optimization', 'generative engine optimization', 'AEO services UAE', 'GEO services Dubai', 'Google AI Overviews optimization', 'ChatGPT visibility for business', 'AI Mode'],
    h1: 'AI Search Optimization (AEO & GEO)',
    lead: 'People now ask AI assistants which business to choose. I make your site easier for them to read, check and quote, and I measure what changes.',
    answer:
      'AI search optimization helps a business be found and quoted in AI answers from Google AI Overviews and AI Mode, ChatGPT, Perplexity and Copilot. It is also called AEO or GEO. For businesses in the UAE and abroad, I improve technical access, direct answers, business facts and evidence, then track the results. Nobody can guarantee that an AI tool will mention you.',
    references: [
      {
        caseStudy: 'free-online-tools-platform',
        platform: 'Web platform, this website',
        text: 'Pages are prerendered, so the text is in the HTML without JavaScript. Structured data and answers are built from the same data as the visible page.',
        link: { label: 'Browse the free tools', href: 'https://naqashthaheem.com/resources' },
      },
    ],
    sections: [
      {
        heading: 'What AI search optimization can and cannot do',
        intro:
          'It can make your pages accessible, clear and worth quoting. It cannot control what an AI system says. Answers change between people, days and versions, so be careful with anyone who sells a guaranteed mention.',
      },
      {
        heading: 'What Google says about AI features',
        intro: 'These points come from Google’s own guide to its AI features, and they rule out a few common myths:',
        list: [
          'There are no extra technical requirements: a page must be indexed and eligible to show a snippet',
          'Good SEO practice still applies',
          'No special schema is needed, and structured data must match the visible content',
          'Google Search ignores llms.txt, so the file neither helps nor harms there',
          'Traffic from AI features is reported in the Search Console Performance report',
        ],
      },
      {
        heading: 'What I work on',
        cards: [
          { title: 'Technical access', text: 'Robots rules for search and AI crawlers, indexing, and key text that is in the HTML without needing JavaScript.' },
          { title: 'Direct answers', text: 'The question as a heading, a clear answer in the first sentence, then the detail and any limits.' },
          { title: 'Business facts', text: 'Name, services, area, contact details and opening hours that match on your site, profiles and directories.' },
          { title: 'Original evidence', text: 'Case studies, first-hand explanations, dated figures with sources, and named authors.' },
          { title: 'Structured data', text: 'Markup for your business, services and articles that repeats only what visitors can see.' },
          { title: 'Mentions elsewhere', text: 'Accurate listings, partner pages and industry articles, because AI answers also draw on other websites. No bought or fake reviews.' },
        ],
      },
      {
        heading: 'How the work runs',
        steps: ['List real customer questions', 'Record today’s answers', 'Check crawler access', 'Fix facts and pages', 'Add evidence', 'Test the pages', 'Ask again every month', 'Adjust'],
      },
      {
        heading: 'How progress is measured',
        intro: 'There is no complete report for AI visibility, so I combine several sources and state their limits:',
        list: [
          'Search Console: impressions and clicks, which include Google’s AI features',
          'Analytics: visits that arrive from ChatGPT, Perplexity, Copilot and similar sites, when the source is passed on',
          'A fixed set of questions asked every month, with a record of who is named and which pages are linked',
          'Enquiries, by asking new customers how they found you',
        ],
      },
      {
        heading: 'Where this meets SEO',
        intro:
          'If search engines cannot crawl or index your site, start with my SEO & Organic Growth service. It covers technical audits, keyword research and rankings. This service adds the parts that matter when an AI tool writes the answer: quotable text, matching facts, evidence and a monthly check of the answers.',
      },
    ],
    tools: ['Google Search Console', 'Bing Webmaster Tools', 'Google Analytics', 'Schema.org', 'Semrush', 'Lighthouse', 'Playwright', 'Browser DevTools'],
    faqs: [
      {
        question: 'Is GEO different from SEO?',
        answer:
          'GEO builds on SEO rather than replacing it. Google says that normal good SEO still applies to its AI features. The extra work is in direct answers, consistent business facts, original evidence and checking what AI tools say about you.',
      },
      {
        question: 'Can you guarantee that ChatGPT mentions my business?',
        answer:
          'No, and nobody can. AI tools choose their own sources and their answers change. I can make your site easier to find, understand and quote, and show you every month whether the answers have changed.',
      },
      {
        question: 'Do I need an llms.txt file?',
        answer:
          'Not for Google: Google Search ignores the file, and it neither helps nor harms you there. Other services may read it. It is quick to add, and this website has one, but clear and accessible pages come first.',
      },
      {
        question: 'How do you measure AI search visibility?',
        answer:
          'I use Search Console for Google, analytics for visits from AI tools, and a fixed set of questions asked every month. No single tool shows everything, so the report says what each number includes and leaves out.',
      },
      {
        question: 'How long does AI search optimization take?',
        answer:
          'Fixes to access and page text can count once the pages are crawled again. Evidence and mentions on other websites take longer to build. I agree a starting record and monthly checks with you, not a promised date for results.',
      },
    ],
  },
  {
    slug: 'digital-marketing',
    name: 'Digital Marketing',
    navLabel: 'Digital Marketing',
    group: 'grow',
    icon: 'marketing',
    summary: 'Marketing strategy, Google Ads, social media, content, email and WhatsApp campaigns, with landing pages and tracking that show what works.',
    seoTitle: 'Digital Marketing & Google Ads in Dubai & UAE',
    seoDescription:
      'Digital marketing services in Dubai and the UAE for small businesses: strategy, Google Ads, social media, content, email, WhatsApp, landing pages and tracking.',
    keywords: ['digital marketing services Dubai', 'digital marketing UAE', 'freelance digital marketer Dubai', 'Google Ads Dubai', 'social media marketing UAE', 'WhatsApp marketing UAE', 'digital marketing for small business'],
    h1: 'Digital Marketing & Google Ads',
    lead: 'I plan and run campaigns around one question: which activity brings real enquiries, and what does each one cost you?',
    answer:
      'Digital marketing brings customers through paid ads, social media, content, email and messaging. I plan and set up these channels for small and medium businesses in Dubai, the UAE and abroad, together with the landing pages and tracking behind them. You see what was spent, which enquiries came in and what to change next. Organic search is a separate service.',
    sections: [
      {
        heading: 'What digital marketing covers here',
        cards: [
          { title: 'Google Ads', text: 'Search campaigns for people already looking for what you sell, with search terms reviewed and irrelevant clicks excluded.' },
          { title: 'Social media', text: 'A realistic posting plan and paid campaigns on the platforms your customers use, not on every platform.' },
          { title: 'Content', text: 'Posts, short scripts, guides and campaign copy in English and Arabic, checked for facts before they go out.' },
          { title: 'Email and WhatsApp', text: 'Follow-ups and offers for people who agreed to hear from you, with an easy way to stop.' },
        ],
      },
      {
        heading: 'Strategy before spend',
        intro: 'A short plan stops money going to the wrong place. It answers:',
        list: [
          'Who you want to reach, and in which emirates or countries',
          'What you offer and why someone should choose it',
          'What counts as a useful enquiry',
          'Which one or two channels to try first',
          'How much you can afford to test and learn with',
          'Who answers enquiries, and how quickly',
        ],
      },
      {
        heading: 'How a campaign runs',
        steps: ['Goal and budget', 'Audience and offer', 'Landing page', 'Tracking', 'Small launch', 'Review', 'Improve or stop', 'Report'],
      },
      {
        heading: 'Landing pages that match the ad',
        intro:
          'An ad and its page should say the same thing. I build or improve the page behind the campaign: one offer, a clear action by form, call or WhatsApp, quick loading on a phone, and an Arabic version if the ad is in Arabic.',
      },
      {
        heading: 'Email and WhatsApp with consent',
        intro: 'Messages work best when people expect them. I set up:',
        list: [
          'Clear opt-in on forms, with a record of when and how people agreed',
          'WhatsApp Business messages with approved templates',
          'An unsubscribe or stop option that works at once',
          'Follow-up steps connected to your CRM',
          'A hand-over to a person when someone replies',
          'No bought contact lists',
        ],
      },
      {
        heading: 'Tracking and reporting',
        intro: 'Tracking is set up and tested before ads start. Reports use figures from your own accounts:',
        list: [
          'Spend by channel and campaign',
          'Calls, forms, WhatsApp chats and sales',
          'Cost for each enquiry',
          'Enquiries that became customers, where your CRM records it',
          'Which ads, search terms and pages did the work',
          'What I recommend changing, and why',
        ],
      },
      {
        heading: 'How this differs from SEO',
        intro:
          'This service covers paid and direct channels: ads, social media, email and WhatsApp. My SEO & Organic Growth service covers unpaid search: technical audits, keyword research, page optimisation and search content. They share the same tracking, so you can compare them fairly.',
      },
      {
        heading: 'Your accounts stay yours',
        intro:
          'Ad accounts, pages, analytics and contact lists are created in your business name, and I work through shared access. You pay the ad platforms directly. If we stop working together, your data and campaign history stay with you.',
      },
    ],
    tools: ['Google Ads', 'Google Analytics', 'Google Keyword Planner', 'Semrush', 'HubSpot', 'Zoho CRM', 'n8n', 'WhatsApp Business API', 'Power BI'],
    faqs: [
      {
        question: 'Should I start with SEO or Google Ads?',
        answer:
          'Start with Google Ads if you need enquiries soon and have a budget to test, and with SEO if you can wait and want visits that do not depend on ad spend. Many businesses use ads to learn which searches bring customers, then build organic pages for them.',
      },
      {
        question: 'How long until digital marketing shows results?',
        answer:
          'Ads can bring visits as soon as they are approved, but it takes time to collect enough data to judge them. Social media and content build more slowly. I agree review dates with you at the start and do not promise a number of leads.',
      },
      {
        question: 'How do you measure digital marketing?',
        answer:
          'I measure enquiries and sales first: calls, forms, WhatsApp chats and orders, with the cost of each. Likes, views and clicks help to explain the result, but they are not the goal.',
      },
      {
        question: 'How much does digital marketing cost for a small business in the UAE?',
        answer:
          'There are two parts: my fee, and the money you pay to the ad platforms. The fee depends on the number of channels, languages, pages and campaigns. After a short discovery I give a fixed quote for the setup and agree a test budget with you.',
      },
      {
        question: 'Can you send WhatsApp marketing messages to my customers?',
        answer:
          'Yes, to customers who have agreed to receive them. I set up the opt-in, the message templates, the stop option and the link to your CRM. I do not send campaigns to bought or scraped lists.',
      },
    ],
  },
  {
    slug: 'crm-business-systems',
    name: 'CRM & Business Systems',
    navLabel: 'CRM & Business Systems',
    group: 'run',
    icon: 'crm',
    summary: 'Design and automate CRM pipelines, data models, integrations, dashboards, and operational workflows in Zoho CRM, HubSpot, and Bitrix24.',
    seoTitle: 'Zoho CRM & HubSpot Consultant in Dubai, UAE',
    seoDescription:
      'CRM implementation and automation for Zoho CRM, HubSpot and Bitrix24: pipeline design, data models, lead scoring, WhatsApp integration, dashboards and training.',
    keywords: ['CRM implementation UAE', 'Zoho CRM consultant', 'Zoho CRM consultant Dubai', 'HubSpot implementation', 'CRM automation', 'Bitrix24 implementation'],
    h1: 'CRM Implementation & Business Systems',
    lead: 'I work with CRM platforms to turn disconnected sales processes into structured, automated workflows.',
    answer:
      'CRM implementation turns scattered leads, chats and spreadsheets into one organised sales process. I set up and automate Zoho CRM, HubSpot and Bitrix24 for businesses in Dubai, the UAE and remotely, including pipelines, data migration, lead scoring, WhatsApp and email connections, dashboards, testing and user training. I start from how your team sells today.',
    sections: [
      {
        heading: 'Experience includes',
        list: ['Zoho CRM', 'HubSpot', 'Bitrix24', 'Custom CRM workflows', 'Lead pipelines', 'Deal pipelines', 'Customer lifecycle automation', 'Email workflows', 'WhatsApp integrations', 'CRM API integrations', 'Lead scoring', 'CRM dashboards', 'Automated follow-ups'],
      },
      {
        heading: 'Implementation process',
        steps: ['Business process analysis', 'CRM architecture', 'Pipeline design', 'Data model', 'Automation rules', 'Integration', 'Testing', 'User training', 'Deployment'],
      },
      {
        heading: 'Business systems',
        intro: 'Beyond CRM, I work on the systems that run daily operations:',
        list: ['Recruitment platforms', 'Booking and reservation systems', 'Restaurant POS systems', 'Dashboards and KPI reporting', 'Lead management', 'Customer communication', 'Odoo workflows'],
      },
    ],
    tools: ['Zoho CRM', 'HubSpot', 'Bitrix24', 'Odoo', 'Power BI', 'n8n', 'WhatsApp Business API', 'REST APIs'],
    faqs: [
      {
        question: 'Zoho CRM or HubSpot: which should we choose?',
        answer:
          'It depends on your process, budget and ecosystem. Zoho CRM is highly customisable and cost-effective, especially with other Zoho apps; HubSpot is strong for marketing-led teams. I compare both against your actual pipeline before recommending one.',
      },
      {
        question: 'Can you migrate data from spreadsheets or another CRM?',
        answer: 'Yes. Data model design, cleansing and migration are part of the implementation process, followed by testing and user training.',
      },
      {
        question: 'Can the CRM connect to WhatsApp and email?',
        answer:
          'Yes. WhatsApp integrations, email workflows and automated follow-ups are part of my CRM work, using the CRM API, n8n or the WhatsApp Business API.',
      },
    ],
  },
  {
    slug: 'qa-test-automation',
    name: 'QA & Test Automation',
    navLabel: 'QA & Testing',
    group: 'run',
    icon: 'qa',
    summary: 'Manual and automated testing strategies for SaaS, websites, APIs, and business applications with Playwright, Selenium, and Cypress.',
    seoTitle: 'QA & Test Automation Services: Playwright & Selenium',
    seoDescription:
      'QA and test automation for SaaS, web, mobile and APIs: Playwright, Selenium, Cypress, Appium and Pytest, with regression suites, UAT and release validation.',
    keywords: ['QA automation services', 'test automation UAE', 'Playwright testing', 'Selenium automation', 'API testing'],
    h1: 'QA & Test Automation',
    lead: 'My QA background gives me a quality-focused approach to delivery. I treat testing as part of the development process rather than something that happens only before release.',
    answer:
      'QA and test automation checks that software works before customers use it, and keeps checking after every change. I plan and build manual and automated tests for SaaS products, websites, mobile apps and APIs with Playwright, Selenium, Cypress, Appium and Pytest. It suits teams whose releases keep breaking things that worked before.',
    sections: [
      {
        heading: 'Testing experience',
        list: ['Functional testing', 'Regression testing', 'Integration testing', 'API testing', 'UI testing', 'End-to-end testing', 'UAT coordination', 'Cross-browser testing', 'Mobile testing', 'Test case design', 'Bug reporting', 'Release validation'],
      },
      {
        heading: 'Automation approach',
        cards: [
          { title: 'Page Object Model', text: 'Reusable page objects keep suites maintainable as the product grows.' },
          { title: 'API + UI layers', text: 'Fast API checks for business rules, focused UI tests for critical user journeys.' },
          { title: 'CI/CD pipelines', text: 'Tests run on every change so regressions are caught before release, not after.' },
        ],
      },
    ],
    tools: ['Playwright', 'Selenium', 'Cypress', 'Appium', 'Python', 'Pytest', 'API automation', 'CI/CD pipelines'],
    faqs: [
      {
        question: 'Playwright, Selenium or Cypress?',
        answer:
          'Playwright is my default for new web projects because of its speed, auto-waiting and multi-browser support. Selenium suits existing suites and wide language support; Cypress is productive for front-end-heavy teams.',
      },
      {
        question: 'What should be automated first?',
        answer: 'Start with the workflows that would hurt most if they broke, such as login, payments, orders and core APIs, then expand regression coverage release by release.',
      },
      {
        question: 'Do you test mobile apps and APIs as well as websites?',
        answer:
          'Yes. I test mobile apps, APIs, websites and SaaS products. Fast API checks cover the business rules, and a smaller set of UI tests covers the critical user journeys.',
      },
    ],
  },
  {
    slug: 'technical-project-management',
    name: 'Technical Project Management',
    navLabel: 'Project Management',
    group: 'run',
    icon: 'pm',
    summary: 'Plan and deliver software, AI, automation, and digital transformation projects, from requirements to UAT, deployment, and closure.',
    seoTitle: 'Technical Project Manager in the UAE | Naqash Thaheem',
    seoDescription:
      'Technical project management for software, AI, CRM and automation projects in the UAE: requirements, WBS, sprints, risk, vendors, UAT, deployment and closure.',
    keywords: ['technical project manager UAE', 'IT project management', 'software project manager', 'digital transformation project management', 'UAT management'],
    h1: 'Technical Project Management',
    lead: 'I manage technology projects from concept to production, combining traditional project management discipline with Agile execution where appropriate.',
    answer:
      'Technical project management means running a technology project from requirements to handover, with enough technical knowledge to question estimates and spot risks early. I do this for businesses in the UAE and remotely on software, AI, CRM and automation projects: scope, plan, vendors, risks, changes, user acceptance testing, deployment and closure documents.',
    sections: [
      {
        heading: 'Typical responsibilities',
        list: [
          'Business requirement gathering',
          'Project charter creation',
          'Scope definition',
          'Functional requirements',
          'Technical requirements',
          'Work Breakdown Structure',
          'Milestone planning',
          'Sprint planning',
          'Stakeholder management',
          'Risk identification',
          'Dependency management',
          'Change request management',
          'Vendor coordination',
          'Development tracking',
          'QA coordination',
          'UAT management',
          'Deployment planning',
          'Project handover',
          'Lessons learned',
          'Project closure documentation',
        ],
      },
      {
        heading: 'Delivery approaches',
        cards: [
          { title: 'Agile & Scrum', text: 'Sprint planning, backlog refinement, and iterative delivery for products that evolve with user feedback.' },
          { title: 'Waterfall', text: 'Clear phases, sign-offs, and change control for fixed-scope and compliance-driven projects.' },
          { title: 'Hybrid delivery', text: 'Milestone-based governance with Agile execution inside each phase, often the best fit for client projects.' },
        ],
      },
      {
        heading: 'Why a technical project manager',
        intro:
          'My background combines disciplines that are often handled by different people, so I can communicate with business stakeholders and technical teams while keeping the project focused on measurable business outcomes.',
      },
    ],
    tools: ['Project charter', 'WBS', 'Risk register', 'Change requests', 'UAT plans', 'Jira-style boards', 'Microsoft 365', 'Google Workspace'],
    faqs: [
      {
        question: 'What is the difference between a project manager and a technical project manager?',
        answer:
          'A technical project manager also understands the architecture, APIs, data and testing involved, so they can challenge estimates, spot integration risks early, and translate between business stakeholders and developers.',
      },
      {
        question: 'Can you manage external vendors and developers?',
        answer:
          'Yes. Vendor coordination, development tracking, change-request management and acceptance testing are core parts of how I run projects.',
      },
      {
        question: 'Do you work with Agile or Waterfall?',
        answer:
          'Both. I use Agile and Scrum for products that change with user feedback, Waterfall for fixed-scope or compliance-driven projects, and a hybrid of milestones with Agile work inside each phase for many client projects.',
      },
    ],
  },
];

export function getService(slug: string | undefined) {
  return services.find((s) => s.slug === slug);
}

/** Real product screen shown beside the title of each service page. */
export const servicePictures: Record<string, string> = Object.fromEntries(
  Object.entries({
    'web-development': 'timetotime-home',
    'app-development': 'zakifi-cover',
    'saas-product-development': 'cloudpos4u-dashboard',
    'ai-agents-chatbots': 'cloudpos4u-pos',
    'ai-automation': 'socialai-settings',
    'seo-organic-growth': 'platform-tools',
    'ai-search-optimization': 'timetotime-documents',
    'digital-marketing': 'platform-cover',
    'crm-business-systems': 'cloudpos4u-inventory',
    'qa-test-automation': 'cloudpos4u-kitchen-display',
    'technical-project-management': 'cloudpos4u-cover',
  }).map(([slug, name]) => [slug, `/images/case-studies/${name}.webp`]),
);
