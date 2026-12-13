export interface SkillEvidence {
  targetType: 'project' | 'lab';
  label: string;
  href: string;
  usage: string;
}

export interface SkillItem {
  id: string;
  name: string;
  levelNote?: string;
  isLearning?: boolean;
  evidence: SkillEvidence[];
}

export interface SkillGroup {
  id: string;
  title: string;
  subtitle: string;
  contextTag: string;
  skills: SkillItem[];
}

export const SKILL_GROUPS: SkillGroup[] = [
  {
    id: 'languages',
    title: 'Languages',
    subtitle: 'Core languages used across systems engines, Android clients, ML pipelines, and DSA.',
    contextTag: 'Python · TypeScript · Kotlin · C++ · Java · SQL',
    skills: [
      {
        id: 'python',
        name: 'Python',
        evidence: [
          {
            targetType: 'project',
            label: 'Cursorly',
            href: '/projects/cursorly/',
            usage: 'Built the FastAPI host engine, One Euro 2D filter, and Win32 SendInput cursor bridge.',
          },
          {
            targetType: 'project',
            label: 'FairScore',
            href: '/projects/fairscore/',
            usage: 'Implemented the scikit-learn/Fairlearn training pipeline and guarded explanation service.',
          },
        ],
      },
      {
        id: 'typescript',
        name: 'TypeScript / JavaScript',
        evidence: [
          {
            targetType: 'project',
            label: 'Smartwatch UI Replica',
            href: '/projects/smartwatch/',
            usage: 'Authored reducer-driven wearable UI state transitions and strict component props.',
          },
          {
            targetType: 'project',
            label: 'CompassLink',
            href: '/projects/compasslink/',
            usage: 'Implemented the Node.js TCP telemetry server and HTML5 Canvas 3D wireframe renderer.',
          },
        ],
      },
      {
        id: 'kotlin',
        name: 'Kotlin',
        evidence: [
          {
            targetType: 'project',
            label: 'Cursorly',
            href: '/projects/cursorly/',
            usage: 'Built the native Android touchpad client with multi-finger gesture detection.',
          },
          {
            targetType: 'project',
            label: 'CompassLink',
            href: '/projects/compasslink/',
            usage: 'Streamed SensorManager quaternion vectors over newline-delimited JSON.',
          },
        ],
      },
      {
        id: 'cpp-java',
        name: 'C++ & Java',
        evidence: [
          {
            targetType: 'lab',
            label: 'Coding & DSA Foundations',
            href: '/coding/',
            usage: 'Applied in algorithmic problem solving, object-oriented design coursework, and complexity analysis.',
          },
        ],
      },
      {
        id: 'sql',
        name: 'SQL',
        evidence: [
          {
            targetType: 'project',
            label: 'FairScore',
            href: '/projects/fairscore/',
            usage: 'Persisted applicant risk evaluations and audit logs into SQLite.',
          },
        ],
      },
    ],
  },
  {
    id: 'frontend',
    title: 'Frontend & Interactive UI',
    subtitle: 'Semantic web architecture, Canvas visualizations, and state-machine interfaces.',
    contextTag: 'Astro · React · Next.js · HTML5 Canvas · CSS',
    skills: [
      {
        id: 'html-css',
        name: 'HTML5 & Modern CSS',
        evidence: [
          {
            targetType: 'project',
            label: 'Smartwatch UI Replica',
            href: '/projects/smartwatch/',
            usage: 'Crafted custom SVG/CSS dials, themes, and responsive viewport layouts.',
          },
        ],
      },
      {
        id: 'react-nextjs',
        name: 'React & Next.js',
        evidence: [
          {
            targetType: 'project',
            label: 'FairScore',
            href: '/projects/fairscore/',
            usage: 'Built the multi-view credit prediction, model comparison, and fairness audit dashboard.',
          },
          {
            targetType: 'project',
            label: 'Smartwatch UI Replica',
            href: '/projects/smartwatch/',
            usage: 'Built the React 19 + Vite wearable interface simulation.',
          },
        ],
      },
      {
        id: 'canvas-svg',
        name: 'HTML5 Canvas & SVG',
        evidence: [
          {
            targetType: 'lab',
            label: 'CompassLink Motion & Controller Lab',
            href: '/lab/compasslink-motion/',
            usage: 'SVG compass and spacecraft graphics with synchronized 3D phone rotation and live controller input.',
          },
        ],
      },
    ],
  },
  {
    id: 'backend-data',
    title: 'Backend & Data',
    subtitle: 'Typed REST APIs, real-time sockets, and lightweight persistence.',
    contextTag: 'FastAPI · Node.js · REST · WebSockets · SQLite',
    skills: [
      {
        id: 'fastapi',
        name: 'FastAPI & REST APIs',
        evidence: [
          {
            targetType: 'project',
            label: 'FairScore',
            href: '/projects/fairscore/',
            usage: 'Served model inference, guarded local attributions, and fairness audit endpoints.',
          },
          {
            targetType: 'project',
            label: 'Cursorly',
            href: '/projects/cursorly/',
            usage: 'Hosted the zero-install HTML5 web trackpad server and WebSocket input listener.',
          },
        ],
      },
      {
        id: 'nodejs',
        name: 'Node.js',
        evidence: [
          {
            targetType: 'project',
            label: 'CompassLink',
            href: '/projects/compasslink/',
            usage: 'Parsed live ADB TCP quaternion streams using Node.js built-ins.',
          },
        ],
      },
      {
        id: 'sqlite',
        name: 'SQLite & DBMS',
        evidence: [
          {
            targetType: 'project',
            label: 'FairScore',
            href: '/projects/fairscore/',
            usage: 'Stored inference history and audit logs in SQLite.',
          },
        ],
      },
    ],
  },
  {
    id: 'mobile-systems',
    title: 'Mobile & Systems Engineering',
    subtitle: 'Bridging Android hardware sensors and touch screens with desktop OS kernels and clusters.',
    contextTag: 'Jetpack Compose · ADB · Win32 · K3d · netem',
    skills: [
      {
        id: 'android-compose',
        name: 'Android & Jetpack Compose',
        evidence: [
          {
            targetType: 'project',
            label: 'Cursorly',
            href: '/projects/cursorly/',
            usage: 'Built the Compose trackpad surface with tap-drag and multi-finger gesture state handling.',
          },
          {
            targetType: 'project',
            label: 'CompassLink',
            href: '/projects/compasslink/',
            usage: 'Integrated SensorManager rotation vectors for continuous quaternion streaming.',
          },
        ],
      },
      {
        id: 'adb-win32',
        name: 'ADB, WebSockets & Win32 SendInput',
        evidence: [
          {
            targetType: 'lab',
            label: 'Cursorly Trackpad Lab',
            href: '/lab/cursorly-trackpad/',
            usage: 'Combined TCP_NODELAY WebSockets, ADB forwarding, and 1 ms Win32 SendInput injection.',
          },
        ],
      },
      {
        id: 'k3d-netem',
        name: 'Kubernetes (K3d) & Linux netem',
        evidence: [
          {
            targetType: 'project',
            label: 'ORBIT',
            href: '/projects/orbit/',
            usage: 'Simulated distributed edge-core clusters and network latency spikes at VIT Parallax Hackathon.',
          },
        ],
      },
    ],
  },
  {
    id: 'applied-ai',
    title: 'Applied AI & Machine Learning',
    subtitle: 'Interpretable tabular modeling, bias auditing, and preprocessing.',
    contextTag: 'Scikit-learn · Fairlearn · LIME · AIF360 · TF-IDF',
    skills: [
      {
        id: 'sklearn-rf',
        name: 'Scikit-learn & Random Forest',
        evidence: [
          {
            targetType: 'project',
            label: 'FairScore',
            href: '/projects/fairscore/',
            usage: 'Trained and benchmarked Logistic Regression and Random Forest classifiers (73.0% accuracy, 82.5% F1).',
          },
        ],
      },
      {
        id: 'fairlearn-xai',
        name: 'Fairlearn, LIME & AIF360',
        evidence: [
          {
            targetType: 'lab',
            label: 'FairScore Explainability Lab',
            href: '/lab/fairscore-explainability/',
            usage: 'Evaluated sample-reweighted bias mitigation (77.1% ROC-AUC) and demographic parity metrics.',
          },
        ],
      },
      {
        id: 'tfidf-prep',
        name: 'Data Preprocessing & TF-IDF',
        evidence: [
          {
            targetType: 'project',
            label: 'FairScore',
            href: '/projects/fairscore/',
            usage: 'Engineered clean feature pipelines and train/test validation splits on tabular credit data.',
          },
        ],
      },
    ],
  },
  {
    id: 'fundamentals-tooling',
    title: 'CS Fundamentals & Tooling',
    subtitle: 'Algorithmic invariants, developer environments, and cloud foundations.',
    contextTag: 'DSA · OOP · Git · Android Studio · Linux/WSL',
    skills: [
      {
        id: 'dsa-oop',
        name: 'DSA, OOP & Algorithm Analysis',
        evidence: [
          {
            targetType: 'lab',
            label: 'Coding & Algorithms',
            href: '/coding/',
            usage: 'Practiced across Arrays, Hashing, Binary Search, Sliding Window, Greedy, DP, and Graphs.',
          },
        ],
      },
      {
        id: 'tooling',
        name: 'Git, GitHub, VS Code, Android Studio & Linux/WSL',
        evidence: [
          {
            targetType: 'project',
            label: 'All Repositories',
            href: '/projects/',
            usage: 'Daily development workflow for mobile builds, Python/Node servers, and K3d/netem experiments.',
          },
        ],
      },
      {
        id: 'cloud-systems-learning',
        name: 'AWS Cloud Fundamentals & Distributed Systems (Currently Expanding)',
        isLearning: true,
        levelNote: 'Currently learning deeper distributed systems & cloud architecture',
        evidence: [
          {
            targetType: 'project',
            label: 'Journey & Credentials',
            href: '/journey/',
            usage: 'Completed AWS Cloud Practitioner Essentials and continuing hands-on orchestration practice after ORBIT.',
          },
        ],
      },
    ],
  },
];
