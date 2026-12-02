import { getProjectBySlug } from './projects';

export type LabCategory = 'experiments' | 'prototypes' | 'tooling' | 'research';

export interface LabEntry {
  slug: string;
  title: string;
  subtitle: string;
  category: LabCategory;
  categoryLabel: string;
  status: string;
  purpose: string;
  limitations: string;
  projectSlug?: string;
  repoUrl?: string;
  liveUrl?: string;
  interactiveKind: 'compasslink' | 'cursorly' | 'orbit' | 'fairscore' | 'smartwatch' | 'workbench';
  controlsSummary: string[];
  outputsSummary: string[];
}

export const LAB_ENTRIES: LabEntry[] = [
  {
    slug: 'compasslink-motion',
    title: 'CompassLink Motion & 3D Orientation Lab',
    subtitle: 'Interactive 3D Handset Wireframe & Quaternion Telemetry',
    category: 'experiments',
    categoryLabel: 'Experiments',
    status: 'Interactive Canvas Simulation',
    purpose:
      'Inspect how smartphone pitch, roll, and yaw rotation angles project onto a 3D handset wireframe and derive normalized [w, z] quaternion readouts.',
    limitations:
      'Simulated browser telemetry using Euler-angle composition and drag-to-orbit input; hardware Android SensorManager + ADB reverse TCP (:8765) runs in the companion app.',
    projectSlug: 'compasslink',
    repoUrl: 'https://github.com/mhsatgit/compasslink',
    interactiveKind: 'compasslink',
    controlsSummary: ['Drag-to-orbit canvas', 'Pitch / Roll / Yaw sliders', 'Recorded motion sample', 'Deterministic Reset'],
    outputsSummary: ['3D projected handset & Z-axis vector', 'Heading, Pitch, Roll degrees', 'Quaternion (W, Z) & stage details'],
  },
  {
    slug: 'cursorly-trackpad',
    title: 'Cursorly Trackpad & One Euro Filtering Lab',
    subtitle: 'Adaptive Jitter Suppression, Sub-Pixel Carry & Multi-Transport',
    category: 'experiments',
    categoryLabel: 'Experiments',
    status: 'Interactive Trackpad Simulation',
    purpose:
      'Test how Cursorly’s 2D One Euro adaptive filter and SubpixelAccumulator smooth raw pointer input across simulated WebSocket, ADB Kernel, and BLE HID transports.',
    limitations:
      'Browser trackpad simulation models the Python One Euro 2D math and fractional carry locally; Win32 SendInput host injection requires running the Windows Python host.',
    projectSlug: 'cursorly',
    repoUrl: 'https://github.com/mhsatgit/cursorly',
    interactiveKind: 'cursorly',
    controlsSummary: ['Pointer / touch surface', 'Keyboard nudge buttons', 'Min-cutoff & Beta sliders', 'WS / ADB / HID switcher', 'Sample trace replay & Reset'],
    outputsSummary: ['Raw vs. smoothed trace comparison', 'Smoothed delta (dx, dy px)', 'Sub-pixel accumulator carry'],
  },
  {
    slug: 'orbit-migration',
    title: 'ORBIT Edge-Core Workload Migration Lab',
    subtitle: 'Predictive Pre-Warming & Latency-Driven Placement Replay',
    category: 'prototypes',
    categoryLabel: 'Prototypes',
    status: 'Interactive Replay + Threshold Controller',
    purpose:
      'Step through the 4-stage Edge ↔ Core migration trace from VIT Parallax Hackathon and adjust simulated regional load, capacity cap, and WAN netem latency.',
    limitations:
      'Reproduces the hackathon orchestration decision loop and recorded orbit.aayu.sh frames in-browser without a live K3d Kubernetes daemon or Linux kernel netem.',
    projectSlug: 'orbit',
    repoUrl: getProjectBySlug('orbit')?.repoUrl,
    liveUrl: 'https://orbit.aayu.sh/',
    interactiveKind: 'orbit',
    controlsSummary: ['Steady / Surge / Migrate / Settled step tabs', 'Auto-play / Pause toggle', 'Load, Capacity Cap & netem Latency sliders', 'Run Simulation & Reset'],
    outputsSummary: ['Active placement (core-1 vs. edge-chennai)', 'Measured/modeled p95 latency', 'Migration controller event log'],
  },
  {
    slug: 'fairscore-explainability',
    title: 'FairScore Explainability & Fairness Audit Lab',
    subtitle: 'Educational Credit Scoring, Guarded Attributions & Parity Metrics',
    category: 'research',
    categoryLabel: 'Research',
    status: 'Educational Browser Model',
    purpose:
      'Explore how applicant credit attributes affect a simplified risk score, how protected attributes are excluded from local explanations, and how Fairlearn mitigation trades off parity.',
    limitations:
      'Educational teaching formula calibrated to illustrate FairScore’s UCI German Credit pipeline (73.0% RF acc, 77.1% Fairlearn ROC-AUC); not a live Scikit-learn/Fairlearn backend or real lending model.',
    projectSlug: 'fairscore',
    repoUrl: 'https://github.com/mhsatgit/fairscore',
    liveUrl: 'https://mhsatgit.github.io/fairscore/',
    interactiveKind: 'fairscore',
    controlsSummary: ['Applicant presets', 'Credit amount, duration, savings & credit history', 'Baseline vs. Fairlearn Mitigated mode', 'Reset'],
    outputsSummary: ['Risk score & decision band', 'Guarded feature contribution bars', 'Demographic parity, disparate impact & equal opportunity comparison'],
  },
  {
    slug: 'engineering-workbench',
    title: 'Engineering Workbench (Code & Pipeline Inspector)',
    subtitle: 'Migrated Source Code, Telemetry & Architecture Node Explorer',
    category: 'tooling',
    categoryLabel: 'Tooling',
    status: 'Migrated Interactive Workbench',
    purpose:
      'Inspect core source snippets, communication channels, and interactive pipeline nodes across Cursorly, CompassLink, and FairScore in one unified developer view.',
    limitations:
      'Displays curated verified excerpts from each repository alongside interactive node inspection.',
    interactiveKind: 'workbench',
    controlsSummary: ['Module tabs (Cursorly, CompassLink, FairScore)', 'Pipeline stages linked to source lines'],
    outputsSummary: ['Syntax-highlighted source excerpt', 'Pipeline telemetry readout', 'Selected node responsibility'],
  },
  {
    slug: 'smartwatch-replica',
    title: 'Smartwatch UI Replica Screen Explorer',
    subtitle: 'State-Machine Screen Gallery & Navigation Inspector',
    category: 'prototypes',
    categoryLabel: 'Prototypes',
    status: 'Migrated Screen Gallery + Live Link',
    purpose:
      'Step through the six captured states of the reducer-driven Smartwatch UI Replica (Face, 21-App Drawer, Activity Stats, Quick Settings, Multisport, Notifications).',
    limitations:
      'Interactive screen-state preview using real captures from the deployed React 19 simulation; full swipe/crown experience runs at the live demo URL.',
    projectSlug: 'smartwatch',
    repoUrl: 'https://github.com/mhsatgit/smartwatch',
    liveUrl: 'https://mhsatgit.github.io/smartwatch/',
    interactiveKind: 'smartwatch',
    controlsSummary: ['6 screen controls', 'Swipe and keyboard arrow navigation', 'Return to Watch Face'],
    outputsSummary: ['Screen capture & state caption', 'Reducer transition summary'],
  },
];

export function getLabEntryBySlug(slug: string): LabEntry | undefined {
  return LAB_ENTRIES.find((entry) => entry.slug === slug);
}
