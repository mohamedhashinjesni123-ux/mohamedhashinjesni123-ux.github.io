export interface WorkbenchModuleSpec {
  id: 'cursorly' | 'compass' | 'fairscore';
  label: string;
  file: string;
  repoUrl: string;
  module: string;
  channel: string;
  state: string;
  stages: Array<{ label: string; lines: [number, number]; summary: string }>;
  codeLines: string[];
}

export const WORKBENCH_MODULES: Record<'cursorly' | 'compass' | 'fairscore', WorkbenchModuleSpec> = {
  cursorly: {
    id: 'cursorly',
    label: 'Cursorly',
    file: 'cursorly/engine/filter_one_euro.py',
    repoUrl: 'https://github.com/mhsatgit/cursorly',
    module: 'Mobile-to-PC Input Engine',
    channel: 'WS · ADB · RFCOMM · HID',
    state: 'Win32 SendInput + 1ms timer',
    stages: [
      { label: 'Input delta', lines: [1, 1], summary: 'Capture horizontal and vertical movement with the elapsed time.' },
      { label: 'Filter & accumulate', lines: [2, 3], summary: 'Smooth both axes and carry fractional motion into the next update.' },
      { label: 'Host input', lines: [4, 5], summary: 'Send the accumulated whole-pixel movement to the Windows input host.' },
    ],
    codeLines: [
      '# Cursorly — Adaptive 1€ filter + sub-pixel',
      'def process_delta(dx: float, dy: float, dt: float):',
      '    fx, fy = one_euro_2d.filter(dx, dy, dt)',
      '    ix, iy = subpixel_accum.accumulate(fx, fy)',
      '    win32_mouse.send_relative(ix, iy)',
      '    return {"packet": "!BBffd", "bytes": 18}',
    ],
  },
  compass: {
    id: 'compass',
    label: 'CompassLink',
    file: 'android/.../UsbSensorTransport.kt',
    repoUrl: 'https://github.com/mhsatgit/compasslink',
    module: 'Quaternion Sensor Bridge',
    channel: 'SensorManager · ADB Reverse',
    state: '3D Canvas + Windows Input',
    stages: [
      { label: 'Sensor input', lines: [1, 2], summary: 'Read the orientation quaternion from the Android sensor event.' },
      { label: 'Frame encoding', lines: [3, 3], summary: 'Place the quaternion components in the order expected by the receiver.' },
      { label: 'USB transport', lines: [4, 4], summary: 'Send each orientation frame as newline-delimited JSON over the ADB tunnel.' },
    ],
    codeLines: [
      '// CompassLink — [x, y, z, w] orientation stream',
      'override fun onSensorChanged(ev: SensorEvent) {',
      '    SensorManager.getQuaternionFromVector(q, ev.values)',
      '    val f = Orientation(q[1], q[2], q[3], q[0])',
      '    adbTcpBridge.emitNdjson(f)',
      '}',
    ],
  },
  fairscore: {
    id: 'fairscore',
    label: 'FairScore',
    file: 'apps/api/app/services/explainability.py',
    repoUrl: 'https://github.com/mhsatgit/fairscore',
    module: 'Fair Credit Intelligence',
    channel: 'FastAPI · scikit-learn · Fairlearn',
    state: 'Guarded XAI + Audit UI',
    stages: [
      { label: 'Exclude attributes', lines: [1, 2], summary: 'Skip protected attributes when assembling the local explanation.' },
      { label: 'Check direction', lines: [3, 4], summary: 'Compare the feature’s expected direction with the model attribution.' },
      { label: 'Suppress conflicts', lines: [5, 5], summary: 'Omit contributions where the two directions disagree.' },
    ],
    codeLines: [
      '# FairScore — Guarded local explanations',
      'if feat in EXCLUDED_EXPLANATION_FEATURES:',
      '    continue  # omit protected attributes',
      'sem = _semantic_impact(feat, value)',
      'if sem and sem != model_impact:',
      '    continue  # suppress polarity conflict',
    ],
  },
};
