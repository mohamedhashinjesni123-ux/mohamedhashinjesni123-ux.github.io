export interface JourneyMilestone {
  id: string;
  kind: 'education' | 'hackathon' | 'build' | 'certification';
  period: string;
  title: string;
  organization: string;
  summary: string;
  outcomes: string[];
  linkLabel?: string;
  linkHref?: string;
}

export const JOURNEY_MILESTONES: JourneyMilestone[] = [
  {
    id: 'cit-degree',
    kind: 'education',
    period: '2025 – 2029 (Expected)',
    title: 'B.E. Computer Science and Engineering',
    organization: 'Chennai Institute of Technology',
    summary:
      'Undergraduate studies in computer science fundamentals, algorithms, database management systems, and software engineering while maintaining a 9.03 CGPA.',
    outcomes: [
      'Current CGPA: 9.03',
      'Prior Academic Records: Class XII (84.2%) · Class X (86.6%)',
      'Focus areas: full-stack engineering, applied AI, Android-to-PC systems, and DSA',
    ],
    linkLabel: 'View Skills & Evidence',
    linkHref: '/skills/',
  },
  {
    id: 'vit-parallax',
    kind: 'hackathon',
    period: 'Hackathon Achievement',
    title: 'VIT Parallax Hackathon — Runner-Up',
    organization: 'Team of 5 Members · ORBIT Project',
    summary:
      'Built a simulated multi-objective dynamic workload orchestrator for Edge-Core cloud architectures using local Kubernetes (K3d) and Linux netem network emulation.',
    outcomes: [
      'Secured Runner-Up out of competing hackathon teams',
      'Developed the migration controller dynamically shifting workloads between edge and core nodes',
      'Simulated realistic network latency and predictive pre-warming with K3d and netem',
    ],
    linkLabel: 'Read ORBIT Case Study',
    linkHref: '/projects/orbit/',
  },
  {
    id: 'cursorly-build',
    kind: 'build',
    period: 'Independent Systems Build',
    title: 'Cursorly — Mobile-to-PC Input Engine',
    organization: 'Open Source (MIT)',
    summary:
      'Engineered an end-to-end Android and browser trackpad system using One Euro adaptive filtering, fractional sub-pixel accumulation, and Win32 SendInput.',
    outcomes: [
      'Unified WebSocket (TCP_NODELAY), ADB kernel streaming, Bluetooth RFCOMM, and BLE HID transports',
      'Implemented 200 ms / 8 dp tap-drag and multi-finger gesture disambiguation',
    ],
    linkLabel: 'Explore Cursorly & Lab',
    linkHref: '/projects/cursorly/',
  },
  {
    id: 'compasslink-build',
    kind: 'build',
    period: 'Independent Systems Build',
    title: 'CompassLink — Orientation & Motion Bridge',
    organization: 'Android · Node.js · HTML5 Canvas',
    summary:
      'Connected Android SensorManager quaternion streams over ADB reverse tunneling to a local 3D Canvas telemetry dashboard and customizable PC controller bridge.',
    outcomes: [
      'Built custom zero-dependency 3D handset projection and drag-to-orbit inspection',
      'Added hybrid keyboard/mouse/gamepad profiles and Windows virtual XInput support',
    ],
    linkLabel: 'Explore CompassLink & Lab',
    linkHref: '/projects/compasslink/',
  },
  {
    id: 'fairscore-build',
    kind: 'build',
    period: 'Applied AI Build',
    title: 'FairScore — Explainable & Fair Credit Risk Platform',
    organization: 'FastAPI · Scikit-learn · Fairlearn · Next.js',
    summary:
      'Developed an educational credit-risk evaluation platform on the UCI German Credit dataset pairing local tree-path explainability with demographic fairness auditing.',
    outcomes: [
      'Benchmarked Baseline Random Forest (73.0% accuracy, 82.5% F1) vs. Fairlearn mitigation (77.1% ROC-AUC)',
      'Added guarded explanation filtering omitting protected attributes and suppressing polarity conflicts',
    ],
    linkLabel: 'Explore FairScore & Lab',
    linkHref: '/projects/fairscore/',
  },
  {
    id: 'smartwatch-build',
    kind: 'build',
    period: 'Frontend Architecture Build',
    title: 'Smartwatch UI Replica',
    organization: 'React 19 · TypeScript · Vite',
    summary:
      'Recreated a wearable interface inspired by Fastrack FT_A9508 (v6.7.16) as a reducer-driven state machine supporting touch drag, wheel, crown clicks, and keyboard controls.',
    outcomes: [
      'Built 6 core views including a 21-app custom SVG drawer and simulated multisport screens',
    ],
    linkLabel: 'Explore Smartwatch Case Study',
    linkHref: '/projects/smartwatch/',
  },
  {
    id: 'certifications-milestone',
    kind: 'certification',
    period: 'Credentials & Coursework',
    title: 'Python Institute Certifications & Cloud Coursework',
    organization: 'Python Institute · AWS Training & Certification',
    summary:
      'Formalized programming, OOP, and cloud fundamentals through verified credentials and structured coursework.',
    outcomes: [
      'PCEP – Python Certified Entry-Level Programmer (Python Institute)',
      'PCAP – Python Certified Associate Programmer (Python Institute)',
      'AWS Cloud Practitioner Essentials (Course Completion)',
      'Master in Java & Master in Python coursework',
    ],
  },
];
