export type ProjectCategory = 'systems' | 'mobile' | 'ai-ml' | 'frontend';

export interface ArchitectureStage {
  id: string;
  label: string;
  shortTag: string;
  summary: string;
  metric: string;
}

export interface EngineeringDecision {
  title: string;
  decision: string;
  tradeoff: string;
}

export interface ProjectImage {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
}

export interface ProjectRecord {
  id: 'compasslink' | 'cursorly' | 'fairscore' | 'orbit' | 'smartwatch';
  slug: string;
  title: string;
  fullTitle: string;
  subtitle: string;
  domainLabel: string;
  categories: ProjectCategory[];
  featuredOrder?: 1 | 2 | 3;
  status: string;
  role: string;
  summary: string;
  homeSummary: string;
  problem: string;
  audience: string;
  outcome: string;
  contribution: string[];
  architectureSummary: string;
  stages: ArchitectureStage[];
  decisions: EngineeringDecision[];
  testingEvidence: string[];
  limitations: string[];
  techStack: string[];
  repoUrl?: string;
  liveUrl?: string;
  labSlug?: string;
  journeyMilestoneId: string;
  images: ProjectImage[];
}

export const PROJECTS: ProjectRecord[] = [
  {
    id: 'compasslink',
    slug: 'compasslink',
    title: 'CompassLink',
    fullTitle: 'CompassLink – Live Android Orientation & Motion Control',
    subtitle: 'Smartphone Motion & Controller Bridge',
    domainLabel: 'Mobile · Systems',
    categories: ['mobile', 'systems'],
    featuredOrder: 1,
    status: 'Open-source Android-to-PC telemetry & controller bridge',
    role: 'Sole Author & Systems Developer',
    summary:
      'An Android-to-PC live orientation dashboard and customizable controller bridge streaming smartphone SensorManager quaternion data into a 3D handset visualization and Windows input engine.',
    homeSummary:
      'Turns a smartphone into a versatile motion/controller input for a PC, with low-latency, real-time communication.',
    problem:
      'Real-time phone orientation visualization and motion input typically depend on fragile LAN discovery or opaque drivers without live telemetry diagnostics.',
    audience:
      'PC simulation users, developers inspecting live mobile IMU telemetry, and gamers experimenting with phone-based motion controls.',
    outcome:
      'Delivered a Kotlin SensorManager companion streaming normalized quaternions over USB/wireless ADB reverse tunneling into a Node.js + HTML5 Canvas 3D dashboard and Windows virtual input bridge.',
    contribution: [
      'Built the Kotlin Android sensor service reading rotation-vector events via SensorManager.getQuaternionFromVector.',
      'Implemented newline-delimited JSON streaming over ADB reverse TCP tunneling (:8765) for zero-firewall USB and wireless ADB links.',
      'Created the local Node.js telemetry server, interactive HTML5 Canvas 3D handset wireframe, and Windows virtual Xbox/keyboard/mouse profile bridge.',
    ],
    architectureSummary:
      'Motion input from Android SensorManager streams as normalized [x, y, z, w] quaternions across an ADB reverse TCP tunnel to a Node.js signal processor that drives the 3D Canvas dashboard and Windows host input.',
    stages: [
      {
        id: 'motion-input',
        label: 'Motion Input',
        shortTag: 'SensorManager',
        summary:
          'Kotlin Android service samples device rotation vectors via SensorManager.getQuaternionFromVector into normalized [x, y, z, w] frames.',
        metric: 'Quaternion [x, y, z, w] stream',
      },
      {
        id: 'controller-bridge',
        label: 'Controller Bridge',
        shortTag: 'ADB Reverse :8765',
        summary:
          'ADB reverse TCP forwarding routes phone frames to localhost:8765 over USB or wireless ADB without router multicast fragility.',
        metric: 'NDJSON over TCP :8765',
      },
      {
        id: 'signal-processing',
        label: 'Signal Processing',
        shortTag: 'Node.js Parser',
        summary:
          'Node.js built-ins parse quaternion frames, compute heading, pitch, and roll Euler angles, and track measured sensor cadence.',
        metric: 'Heading / Pitch / Roll Euler readout',
      },
      {
        id: 'host-interface',
        label: 'Host Interface',
        shortTag: '3D Canvas & Input',
        summary:
          'Renders the interactive 3D handset wireframe in HTML5 Canvas and maps motion/touch-look to hybrid keyboard/mouse or Windows XInput.',
        metric: '3D Canvas + XInput readback',
      },
    ],
    decisions: [
      {
        title: 'ADB Reverse Tunneling vs. Raw LAN UDP Broadcast',
        decision:
          'Chose ADB reverse TCP forwarding on port 8765 with newline-delimited JSON as the primary transport.',
        tradeoff:
          'Requires ADB debugging enabled on the handset, in exchange for reliable USB/wireless connectivity across restrictive campus and public Wi-Fi networks.',
      },
      {
        title: 'Zero-Dependency HTML5 Canvas 3D Projection',
        decision:
          'Built a custom 3D rotation and perspective projection pipeline directly on HTML5 2D Canvas instead of bundling WebGL/Three.js.',
        tradeoff:
          'Simpler wireframe and plane shading compared to full PBR meshes, while keeping the PC dashboard lightweight with Node.js built-ins and instant theme synchronization.',
      },
    ],
    testingEvidence: [
      'Verified live USB and wireless ADB telemetry streaming against the local pc/index.html 3D Canvas dashboard.',
      'Validated drag-to-orbit inspection and XInput readback profiles on Windows.',
      'Browser Lab simulation includes deterministic unit tests for Euler-to-3D rotation projection and quaternion readout bounds.',
    ],
    limitations: [
      'Live phone streaming requires Android USB/wireless debugging (ADB) and Windows host tooling; the browser Lab runs a self-contained simulated handset model.',
      'Virtual Xbox controller output depends on Windows virtual gamepad driver availability on the host machine.',
    ],
    techStack: ['Kotlin', 'SensorManager', 'Node.js', 'HTML5 Canvas', 'JavaScript', 'ADB', 'C# / PowerShell'],
    repoUrl: 'https://github.com/mhsatgit/compasslink',
    labSlug: 'compasslink-motion',
    journeyMilestoneId: 'compasslink-build',
    images: [
      {
        src: '/assets/projects/compasslink/dashboard-3d.webp',
        alt: 'CompassLink3D local PC dashboard showing USB and wireless connection toggle, 3D phone canvas, and live sensor telemetry card',
        caption: 'Actual CompassLink PC dashboard UI (pc/index.html) displaying live 3D orientation and connection modes.',
        width: 1280,
        height: 800,
      },
    ],
  },
  {
    id: 'cursorly',
    slug: 'cursorly',
    title: 'Cursorly',
    fullTitle: 'Cursorly – Ultra-Precise Mobile Mouse Control',
    subtitle: 'Mobile-to-PC Mouse Input',
    domainLabel: 'Mobile · HCI',
    categories: ['mobile', 'systems'],
    featuredOrder: 2,
    status: 'Open-source MIT mobile-to-PC input engine',
    role: 'Sole Author & Systems Developer',
    summary:
      'An open-source, end-to-end mobile-to-PC touchpad and mouse control system built with a Python + FastAPI + Win32 SendInput host engine and a Kotlin + Jetpack Compose Android client.',
    homeSummary:
      'Controls your PC mouse from a smartphone using intuitive touch input, with real-time signal transmission.',
    problem:
      'Mobile remote-mouse tools often suffer from capacitive touch jitter, lost sub-pixel motion during integer OS cursor ticks, and fragile single-transport setups.',
    audience:
      'Developers, presenters, and desktop users who want a responsive smartphone trackpad over Wi-Fi, USB ADB, Bluetooth, or a zero-install browser client.',
    outcome:
      'Implemented a multi-transport input pipeline combining a 2D One Euro adaptive filter, velocity ballistics, fractional SubpixelAccumulator, and native Win32 SendInput dispatch.',
    contribution: [
      'Designed the Python signal-processing engine (One Euro 2D filter, dynamic velocity ballistics, and fractional sub-pixel accumulation).',
      'Built the Kotlin + Jetpack Compose Android client and zero-install HTML5 web trackpad client served by FastAPI.',
      'Implemented multi-transport support across WebSocket (TCP_NODELAY), ADB kernel forwarding, Bluetooth RFCOMM, and standalone BLE HID mouse.',
    ],
    architectureSummary:
      'Capacitive touch deltas and multi-finger gestures flow from Android or browser clients over compact 18-byte packets into a One Euro adaptive filter and sub-pixel accumulator driving Win32 SendInput.',
    stages: [
      {
        id: 'touch-input',
        label: 'Touch Input',
        shortTag: 'Android / Browser',
        summary:
          'Captures raw touch deltas plus 200 ms / 8 dp tap-drag state disambiguation, 2-finger scroll/pinch, and 3-finger desktop switching.',
        metric: '200 ms / 8 dp gesture state machine',
      },
      {
        id: 'signal-filtering',
        label: 'Signal Filtering',
        shortTag: '1€ Filter + Subpixel',
        summary:
          'Adaptive One Euro cutoff suppresses low-speed capacitive jitter while preserving fast flicks; SubpixelAccumulator preserves fractional pixels.',
        metric: '1€ adaptive filter + sub-pixel carry',
      },
      {
        id: 'transport-layer',
        label: 'Transport Layer',
        shortTag: 'WS · ADB · RFCOMM · HID',
        summary:
          'Streams binary !BBffd packets (18 bytes) via WebSocket (TCP_NODELAY), ADB tunnel, Bluetooth RFCOMM, or standalone BLE HID.',
        metric: '18-byte !BBffd binary packet',
      },
      {
        id: 'desktop-output',
        label: 'Desktop Output',
        shortTag: 'Win32 SendInput',
        summary:
          'Injects relative integer cursor motion into Windows via SendInput with 1 ms timer resolution and UDP/mDNS host discovery.',
        metric: 'Win32 SendInput + 1 ms timer',
      },
    ],
    decisions: [
      {
        title: 'One Euro Adaptive Filter + Fractional SubpixelAccumulator',
        decision:
          'Paired a speed-adaptive One Euro low-pass filter with residual fractional delta accumulation before casting to integer Win32 SendInput ticks.',
        tradeoff:
          'Adds minimal stateful per-axis filtering overhead in Python, preventing both stationary tremor and slow-drag dead zones.',
      },
      {
        title: 'Multi-Transport Adapter Architecture',
        decision:
          'Separated transport adapters (WebSocket, ADB, RFCOMM, BLE HID, Browser Trackpad) from the core cursor engine.',
        tradeoff:
          'Requires maintaining consistent packet framing across adapters, in exchange for working across locked-down Wi-Fi networks, USB cables, or zero-install browsers.',
      },
    ],
    testingEvidence: [
      'Verified zero-install browser trackpad UI (cursorly/adapters/web_server.py) with sensitivity, orientation, sniper mode, and mouse button controls.',
      'Unit-tested One Euro 2D filter smoothing, cutoff adaptation, and SubpixelAccumulator residual preservation in the portfolio test suite.',
    ],
    limitations: [
      'Host cursor injection targets Windows Win32 SendInput (with ADB Linux kernel streaming for direct setups); the portfolio Lab simulates the filter and transport behavior inside the browser sandbox.',
    ],
    techStack: ['Python', 'FastAPI', 'Win32 SendInput', 'Kotlin', 'Jetpack Compose', 'WebSockets', 'ADB'],
    repoUrl: 'https://github.com/mhsatgit/cursorly',
    labSlug: 'cursorly-trackpad',
    journeyMilestoneId: 'cursorly-build',
    images: [
      {
        src: '/assets/projects/cursorly/web-trackpad.webp',
        alt: 'Cursorly mobile web trackpad client showing sensitivity slider, orientation toggle, sniper mode, and left/right mouse buttons',
        caption: 'Cursorly mobile web trackpad interface served by cursorly/adapters/web_server.py.',
        width: 800,
        height: 1560,
      },
    ],
  },
  {
    id: 'fairscore',
    slug: 'fairscore',
    title: 'FairScore',
    fullTitle: 'FairScore – Explainable & Fair Credit Risk Prediction',
    subtitle: 'Explainable AI & Fairness',
    domainLabel: 'AI/ML · Responsible AI',
    categories: ['ai-ml', 'frontend'],
    featuredOrder: 3,
    status: 'Deployed full-stack ML prototype (educational)',
    role: 'Developer & ML Systems Builder',
    summary:
      'An educational credit-risk assessment platform that predicts loan default risk on the UCI German Credit dataset, explains individual predictions, and audits demographic bias.',
    homeSummary:
      'A machine learning system with built-in explainability and fairness analysis to make model decisions more transparent and equitable.',
    problem:
      'Opaque credit scoring models can mask demographic disparities and surface misleading or protected-attribute explanations when local attributions are left unguarded.',
    audience:
      'Students, ML engineers, and reviewers exploring interpretable tabular risk scoring and algorithmic fairness trade-offs.',
    outcome:
      'Built a FastAPI + Scikit-learn + Fairlearn backend paired with a Next.js + TypeScript dashboard comparing Logistic Regression, Baseline Random Forest (73.0% accuracy, 82.5% F1), and Fairlearn mitigation (77.1% ROC-AUC).',
    contribution: [
      'Trained and compared Logistic Regression, Baseline Random Forest, and Fairlearn sample-reweighted mitigation models on the UCI German Credit dataset.',
      'Implemented semantically guarded tree-path explainability that excludes protected attributes and suppresses polarity conflicts before rendering attributions.',
      'Built the Next.js + TypeScript prediction, model performance, and fairness audit interface with SQLite evaluation history logging.',
    ],
    architectureSummary:
      'Structured applicant features enter a FastAPI inference service that scores risk across baseline and Fairlearn-mitigated models, filters tree-path attributions for protected attributes and polarity conflicts, and reports group fairness metrics.',
    stages: [
      {
        id: 'sample-inputs',
        label: 'Applicant Inputs',
        shortTag: 'UCI German Credit',
        summary:
          'Validates numeric and categorical applicant attributes (duration, credit amount, savings, installment rate, employment, age) via FastAPI.',
        metric: 'UCI German Credit schema',
      },
      {
        id: 'risk-scoring',
        label: 'Risk Scoring',
        shortTag: 'RF + Fairlearn',
        summary:
          'Evaluates default probability across Baseline Random Forest (73.0% acc / 82.5% F1) and Fairlearn reweighted mitigation (77.1% ROC-AUC).',
        metric: '73.0% Acc · 77.1% ROC-AUC',
      },
      {
        id: 'feature-contributions',
        label: 'Feature Contributions',
        shortTag: 'Guarded XAI',
        summary:
          'Extracts local feature contributions while skipping EXCLUDED_EXPLANATION_FEATURES and suppressing polarity-conflicting attributions.',
        metric: 'Protected attributes omitted',
      },
      {
        id: 'fairness-audit',
        label: 'Fairness Audit',
        shortTag: 'Group Metrics + SQLite',
        summary:
          'Measures demographic parity difference, disparate impact, and equal opportunity difference across groups and logs history in SQLite.',
        metric: 'Parity · Disparate Impact · Equal Opp.',
      },
    ],
    decisions: [
      {
        title: 'Semantically Guarded Local Explanations',
        decision:
          'Excluded protected attributes from explanation outputs and suppressed attributions whose sign conflicted with domain monotonicity.',
        tradeoff:
          'Produces more consistent, policy-aligned explanations for users, at the cost of hiding raw noisy splits that occasionally occur in small tabular trees.',
      },
      {
        title: 'Fairlearn Reweighting Comparison View',
        decision:
          'Exposed both Baseline Random Forest and Fairlearn sample-reweighted models side by side rather than hiding the accuracy-vs-fairness shift.',
        tradeoff:
          'Requires clear educational labeling of metrics, helping reviewers see the trade-off between parity metrics and ROC-AUC.',
      },
    ],
    testingEvidence: [
      'Live deployment hosted at mhsatgit.github.io/fairscore/ with Dashboard, Credit Prediction, Model Performance, and Fairness Audit views.',
      'Recorded 73.0% accuracy and 82.5% F1 on Baseline Random Forest and 77.1% ROC-AUC with Fairlearn sample-reweighted mitigation on UCI German Credit.',
    ],
    limitations: [
      'Educational demonstration trained on the historical 1,000-row UCI German Credit dataset; not calibrated or approved for real lending decisions.',
      'The browser Lab simulator models the published teaching formula and illustrative feature contributions locally without calling the Python backend.',
    ],
    techStack: ['Python', 'FastAPI', 'Scikit-learn', 'Fairlearn', 'Next.js', 'TypeScript', 'SQLite'],
    repoUrl: 'https://github.com/mhsatgit/fairscore',
    liveUrl: 'https://mhsatgit.github.io/fairscore/',
    labSlug: 'fairscore-explainability',
    journeyMilestoneId: 'fairscore-build',
    images: [
      {
        src: '/assets/projects/fairscore/dashboard.webp',
        alt: 'FairScore live web application dashboard showing UCI German Credit Dataset metrics, Random Forest 73.0% accuracy, 82.5% F1 score, and fairness status',
        caption: 'FairScore Overview Dashboard showing UCI German Credit metrics and model summary.',
        width: 1280,
        height: 800,
      },
      {
        src: '/assets/projects/fairscore/fairness-audit.webp',
        alt: 'FairScore live Fairness Audit view showing Gender Fairness selection rates, demographic parity difference, disparate impact, and equal opportunity difference',
        caption: 'Fairness Audit comparing selection rates, demographic parity difference, disparate impact, and equal opportunity.',
        width: 1280,
        height: 800,
      },
      {
        src: '/assets/projects/fairscore/credit-prediction.webp',
        alt: 'FairScore credit prediction form and guarded local explanation breakdown',
        caption: 'Individual credit risk prediction with guarded local feature contributions.',
        width: 1280,
        height: 800,
      },
      {
        src: '/assets/projects/fairscore/model-performance.webp',
        alt: 'FairScore model performance comparison across Logistic Regression, Random Forest, and Fairlearn mitigation',
        caption: 'Model comparison across Logistic Regression, Baseline Random Forest, and Fairlearn mitigation.',
        width: 1280,
        height: 800,
      },
    ],
  },
  {
    id: 'orbit',
    slug: 'orbit',
    title: 'ORBIT',
    fullTitle: 'ORBIT – Multi-Objective Edge-Core Dynamic Workload Orchestrator',
    subtitle: 'Edge-Core Cloud Orchestration',
    domainLabel: 'Distributed Systems · Hackathon Runner-Up',
    categories: ['systems'],
    status: 'VIT Parallax Hackathon Runner-Up (Team of 5 · Simulated Architecture)',
    role: 'Migration Controller & K3d/netem Simulation Engineer (Team of 5)',
    summary:
      'A simulated distributed Edge-Core-Cloud workload orchestration prototype built at the VIT Parallax Hackathon using local Kubernetes (K3d) and Linux netem network emulation.',
    homeSummary:
      'Models predictive workload migration between core cloud nodes and regional edge clusters under shifting node load and network latency.',
    problem:
      'Static placement in geo-distributed Edge-Core clusters causes SLA violations when regional traffic surges exceed capacity caps or WAN latency spikes.',
    audience:
      'Distributed systems reviewers and hackathon evaluators examining predictive edge offloading and zero-drop rolling migration.',
    outcome:
      'Secured Runner-Up at VIT Parallax Hackathon as a five-member team, demonstrating predictive pre-warming and core-1 to edge-chennai migration reaching 9.2 ms p95 latency in the simulated trace.',
    contribution: [
      'Developed the migration controller to dynamically migrate workloads between simulated edge and core nodes based on resource conditions.',
      'Worked with local Kubernetes (K3d) and Linux netem to emulate distributed cluster nodes and realistic network latency.',
      'Contributed to workload orchestration logic, simulation test runs, and the final technical demonstration.',
    ],
    architectureSummary:
      'Telemetry monitors cluster load and regional +60s demand forecasts against capacity caps, triggering PREDICTIVE_PREWARM and rolling workload migration between core-1 and edge-chennai.',
    stages: [
      {
        id: 'steady',
        label: '1. Steady State',
        shortTag: 'core-1 active',
        summary: 'inference-api serves baseline traffic on core-1 within normal CPU and latency thresholds.',
        metric: 'core-1 · Steady load',
      },
      {
        id: 'surge',
        label: '2. Surge Forecast',
        shortTag: '+60s Spike > 600 cap',
        summary: 'Predictive load monitor detects Chennai regional demand forecast exceeding the 600 request capacity cap.',
        metric: 'Forecast > 600 cap',
      },
      {
        id: 'migrate',
        label: '3. Predictive Migrate',
        shortTag: 'core-1 → edge-chennai',
        summary: 'Migration controller executes PREDICTIVE_PREWARM and shifts active pods from core-1 to edge-chennai with zero dropped requests.',
        metric: 'PREDICTIVE_PREWARM',
      },
      {
        id: 'settled',
        label: '4. SLA Stabilized',
        shortTag: '9.2 ms p95',
        summary: 'Traffic stabilizes on edge-chennai with measured 9.2 ms p95 latency in the recorded simulation.',
        metric: '9.2 ms p95 settled',
      },
    ],
    decisions: [
      {
        title: 'Local K3d + Linux netem Emulation',
        decision:
          'Simulated multi-region edge/core topology locally on K3d clusters with Linux netem latency shaping rather than provisioning live multi-region cloud VMs.',
        tradeoff:
          'Results reflect a controlled simulated cluster rather than production WAN hardware, while enabling reproducible hackathon demos and deterministic fault injection.',
      },
      {
        title: 'Predictive Pre-Warm Before Cutover',
        decision:
          'Triggered pre-warming on the destination edge node upon forecast breach before draining the core instance.',
        tradeoff:
          'Temporarily doubles pod footprint during handoff, preventing cold-start request drops during the surge.',
      },
    ],
    testingEvidence: [
      'Recorded 4-stage Edge ↔ Core migration trace (Steady → Surge → Migrate → Settled) deployed at orbit.aayu.sh.',
      'Demonstrated live to VIT Parallax Hackathon judges, earning Runner-Up among competing teams.',
    ],
    limitations: [
      'Simulated architecture run on local K3d and Linux netem; modeled telemetry in the portfolio Lab reproduces the decision controller and recorded trace.',
    ],
    techStack: ['Kubernetes (K3d)', 'Linux netem', 'Python / Go Orchestration', 'Edge-Core Topology', 'Telemetry'],
    repoUrl: 'https://github.com/aayushxr/orbit',
    liveUrl: 'https://orbit.aayu.sh/',
    labSlug: 'orbit-migration',
    journeyMilestoneId: 'vit-parallax',
    images: [
      {
        src: '/assets/projects/orbit/frame-1.webp',
        alt: 'ORBIT Edge-Core workload orchestrator steady state with inference-api on core-1',
        caption: 'Stage 1 — Steady State: inference-api running on core-1.',
        width: 1680,
        height: 1050,
      },
      {
        src: '/assets/projects/orbit/frame-2.webp',
        alt: 'ORBIT surge forecast showing Chennai spike expected above 600 capacity cap',
        caption: 'Stage 2 — Surge Forecast: Chennai +60s forecast exceeds 600 cap.',
        width: 1680,
        height: 1050,
      },
      {
        src: '/assets/projects/orbit/frame-3.webp',
        alt: 'ORBIT rolling migration moving inference-api from core-1 to edge-chennai with zero dropped requests',
        caption: 'Stage 3 — Rolling Migration: PREDICTIVE_PREWARM from core-1 to edge-chennai.',
        width: 1680,
        height: 1050,
      },
      {
        src: '/assets/projects/orbit/frame-5.webp',
        alt: 'ORBIT stabilized edge-chennai serving inference-api with 9.2ms p95 latency',
        caption: 'Stage 4 — SLA Stabilized: inference-api active on edge-chennai (9.2 ms p95).',
        width: 1680,
        height: 1050,
      },
    ],
  },
  {
    id: 'smartwatch',
    slug: 'smartwatch',
    title: 'Smartwatch UI Replica',
    fullTitle: 'Smartwatch UI Replica – State-Driven Wearable OS Simulation',
    subtitle: 'Browser UI Simulation',
    domainLabel: 'Frontend · State Machines',
    categories: ['frontend'],
    status: 'Deployed interactive web simulation',
    role: 'Sole Frontend Developer',
    summary:
      'A frontend-only browser simulation inspired by the Fastrack FT_A9508 (v6.7.16), recreating its always-on display, watch face, 21-app drawer, quick settings, and simulated workouts.',
    homeSummary:
      'Reducer-driven wearable interface simulation with swipe/drag gestures, crown button actions, and SVG app grid.',
    problem:
      'Wearable hardware interactions rely on tight gesture state transitions, wake/sleep timers, and compact screen layouts that are awkward to inspect outside physical devices.',
    audience:
      'Frontend engineers and UI reviewers evaluating deterministic state-machine UI architecture and micro-interactions.',
    outcome:
      'Shipped a responsive React 19 + TypeScript + Vite web simulation supporting swipe/drag gestures, wheel scrolling, side crown clicks, and arrow-key navigation.',
    contribution: [
      'Modeled the wearable OS screen transitions (AOD, Watch Face, 21-App Drawer, Activity Stats, Quick Settings, Multisport, Notifications) using a reducer-driven state machine.',
      'Hand-crafted custom SVG icons and responsive CSS layouts tailored to the compact circular/squircle watch viewport.',
      'Added multi-input navigation covering pointer drag, mouse wheel, physical side-button simulation, and keyboard arrow shortcuts.',
    ],
    architectureSummary:
      'Pointer, wheel, crown-button, and keyboard events dispatch typed actions into a reducer state machine that transitions between six core wearable views and simulated health telemetry.',
    stages: [
      {
        id: 'input-events',
        label: 'Input Capture',
        shortTag: 'Touch · Wheel · Keys',
        summary: 'Normalizes swipe/drag gestures, wheel ticks, crown clicks, and arrow keys into discrete navigation intents.',
        metric: 'Pointer + Keyboard + Crown',
      },
      {
        id: 'reducer-fsm',
        label: 'Reducer State Machine',
        shortTag: 'Deterministic FSM',
        summary: 'Pure TypeScript reducer transitions cleanly between AOD, Watch Face, App Drawer, Quick Settings, Sports, and Alerts.',
        metric: '6 primary watch views',
      },
      {
        id: 'svg-renderer',
        label: 'SVG & CSS Viewport',
        shortTag: '21-App Grid + Dials',
        summary: 'Renders crisp vector dials, health rings, and toggle controls using custom SVG and CSS.',
        metric: '21 custom SVG app icons',
      },
    ],
    decisions: [
      {
        title: 'Reducer-Driven Screen State Machine',
        decision:
          'Centralized navigation, AOD wake state, and quick-setting toggles inside a pure reducer rather than scattered component booleans.',
        tradeoff:
          'Slightly more upfront action typing, eliminating impossible simultaneous overlays across swipe directions.',
      },
    ],
    testingEvidence: [
      'Deployed live at mhsatgit.github.io/smartwatch/ with full screen gallery captured in the portfolio.',
      'Preserved interactive screen-switching gallery in the portfolio Lab.',
    ],
    limitations: [
      'Frontend-only simulation using synthetic step, calorie, and workout data; no physical Bluetooth wearable pairing.',
    ],
    techStack: ['React', 'TypeScript', 'Vite', 'CSS', 'SVG'],
    repoUrl: 'https://github.com/mhsatgit/smartwatch',
    liveUrl: 'https://mhsatgit.github.io/smartwatch/',
    labSlug: 'smartwatch-replica',
    journeyMilestoneId: 'smartwatch-build',
    images: [
      {
        src: '/assets/projects/smartwatch/watch-face.webp',
        alt: 'SmartWatch live web demo woken green X watch face',
        caption: 'Watch Face — Woken from AOD via MENU crown button.',
        width: 1280,
        height: 800,
      },
      {
        src: '/assets/projects/smartwatch/app-drawer.webp',
        alt: 'SmartWatch live web demo 21-app grid drawer',
        caption: '21-App Drawer — Custom SVG application grid.',
        width: 1280,
        height: 800,
      },
      {
        src: '/assets/projects/smartwatch/activity-health.webp',
        alt: 'SmartWatch live web demo Activity and Health metrics screen',
        caption: 'Activity & Stats — Simulated steps, calories, and active hours.',
        width: 1280,
        height: 800,
      },
      {
        src: '/assets/projects/smartwatch/quick-settings.webp',
        alt: 'SmartWatch live web demo Quick Settings controls panel',
        caption: 'Quick Settings — Battery status, DND, brightness, and toggles.',
        width: 1280,
        height: 800,
      },
      {
        src: '/assets/projects/smartwatch/sports.webp',
        alt: 'SmartWatch live web demo Recent Multisport workouts menu',
        caption: 'Multisport — Indoor Walk, Outdoor Run, and Outdoor Walk views.',
        width: 1280,
        height: 800,
      },
      {
        src: '/assets/projects/smartwatch/notifications.webp',
        alt: 'SmartWatch live web demo Notifications screen',
        caption: 'Notifications — Swipe Up view from watch face.',
        width: 1280,
        height: 800,
      },
    ],
  },
];

export const FEATURED_HOME_PROJECTS = PROJECTS.filter((p) => p.featuredOrder !== undefined).sort(
  (a, b) => (a.featuredOrder ?? 99) - (b.featuredOrder ?? 99)
);

export function getProjectBySlug(slug: string): ProjectRecord | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}
