export interface NavItem {
  label: string;
  href: string;
  key: 'home' | 'projects' | 'skills' | 'coding' | 'journey' | 'lab' | 'contact';
}

export const SITE_CONFIG = {
  sourceUrl: 'https://github.com/mhsatgit/mhsatgit.github.io',
  owner: {
    name: 'Mohamed Hashin S.',
    fullName: 'Mohamed Hashin S',
    shortName: 'Hashin',
    roleLine: 'CSE Undergraduate & Software Engineer',
    badges: ['CSE Undergraduate', 'Software Engineer'],
    portfolioSubtitle: 'Portfolio',
    intro:
      'I build reliable, user-focused software at the intersection of mobile, systems, and AI — turning ideas into practical, impactful applications through clean design, solid engineering, and a curious, experimental mindset.',
    extendedBio: [
      "I'm a Computer Science and Engineering undergraduate at Chennai Institute of Technology, focused on building reliable software systems from first principles.",
      'Rather than keeping ideas purely theoretical, I enjoy connecting layers together — pairing mobile hardware sensors and unbuffered touch capture with low-latency desktop engines, or auditing machine learning pipelines for transparency and fairness.',
    ],
    disciplines: [
      { label: 'Systems', icon: 'code' },
      { label: 'Mobile', icon: 'smartphone' },
      { label: 'AI/ML', icon: 'brain' },
      { label: 'Full-Stack', icon: 'layers' },
    ],
    email: 'mohamedhashins@gmail.com',
    githubUrl: 'https://github.com/mhsatgit',
    githubHandle: 'github.com/mhsatgit',
    linkedinUrl: 'https://linkedin.com/in/mohamed-hashin-s-569151384',
    linkedinHandle: 'mohamed-hashin-s-569151384',
    resumeUrl: '/assets/resume/Mohamed_Hashin_S_Resume.pdf',
    resumeFilename: 'Mohamed_Hashin_S_Resume.pdf',
    education: {
      institution: 'Chennai Institute of Technology',
      degree: 'B.E. Computer Science and Engineering',
      period: '2025–2029 (expected)',
      cgpa: '9.03',
      classXII: '84.2%',
      classX: '86.6%',
    },
  },
  meta: {
    defaultTitle: 'Mohamed Hashin S. | Portfolio',
    defaultDescription:
      'Engineering portfolio of Mohamed Hashin S., a CSE undergraduate building mobile-to-PC systems, explainable AI tools, and interactive browser simulations.',
    ogImage: '/assets/images/og-preview.svg',
    favicon: '/assets/icons/favicon.svg?v=2',
  },
  nav: [
    { label: 'Home', href: '/', key: 'home' },
    { label: 'Projects', href: '/projects/', key: 'projects' },
    { label: 'Skills', href: '/skills/', key: 'skills' },
    { label: 'Coding', href: '/coding/', key: 'coding' },
    { label: 'Journey', href: '/journey/', key: 'journey' },
    { label: 'Lab', href: '/lab/', key: 'lab' },
    { label: 'Contact', href: '/contact/', key: 'contact' },
  ] satisfies NavItem[],
} as const;
