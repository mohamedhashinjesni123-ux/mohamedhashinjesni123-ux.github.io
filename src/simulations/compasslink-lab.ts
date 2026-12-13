const directions = {
  Up: [0, -1, -90],
  Right: [1, 0, 0],
  Down: [0, 1, 90],
  Left: [-1, 0, 180],
} as const;

type Direction = keyof typeof directions;
type Command = Direction | 'Dash' | 'Center';
const start = { x: 50, y: 50, facing: 'Right' as Direction };
const bound = (value: number) => Math.max(0, Math.min(100, value));

export function moveShip(position: typeof start, command: Command) {
  if (command === 'Center') return start;
  const facing = command === 'Dash' ? position.facing : command;
  const [dx, dy] = directions[facing];
  const distance = command === 'Dash' ? 20 : 5;
  return { x: bound(position.x + dx * distance), y: bound(position.y + dy * distance), facing };
}

export function mountCompassLab(selectStage: (index: number) => void): () => void {
  const lab = document.querySelector<HTMLElement>('.compass-lab');
  if (!lab) return () => {};

  const events = new AbortController();
  const { signal } = events;
  const get = <T extends Element = HTMLElement>(selector: string) => lab.querySelector<T>(selector)!;
  const drag = get('.cl-drag');
  const sliders = get('.cl-sliders');
  const pad = get('.cl-pad');
  const ship = get<SVGSVGElement>('.cl-ship');
  const readback = get('.cl-readback');
  const buttons = lab.querySelectorAll<HTMLButtonElement>('[data-mode-btn]');
  const axes = (['pitch', 'roll', 'yaw'] as const).map((axis) => ({
    axis,
    input: get<HTMLInputElement>(`#lab-compass-${axis}`),
    output: get(`#lab-read-${axis}`),
  }));

  // Both models inherit the same transform, including when the back is facing the viewer.
  const renderPose = () => {
    for (const { axis, input, output } of axes) {
      const value = input.value + '°';
      lab.style.setProperty('--' + axis, input.value + 'deg');
      input.setAttribute('aria-valuetext', value);
      input.previousElementSibling!.textContent = value;
      output.textContent = value;
      if (axis === 'yaw') get('.cl-angle').textContent = value;
    }
  };

  for (const { input } of axes) {
    input.addEventListener('input', () => {
      renderPose();
      selectStage(2);
    }, { signal });
  }

  const [{ input: pitch }, , { input: yaw }] = axes;
  let origin: { id: number; x: number; y: number; pitch: number; yaw: number } | null = null;
  drag.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || origin) return;
    drag.setPointerCapture(e.pointerId);
    origin = { id: e.pointerId, x: e.clientX, y: e.clientY, pitch: pitch.valueAsNumber, yaw: yaw.valueAsNumber };
    selectStage(0);
  }, { signal });

  drag.addEventListener('pointermove', (e) => {
    if (!origin || e.pointerId !== origin.id) return;
    const angle = origin.yaw + Math.round((e.clientX - origin.x) * 0.8);
    yaw.valueAsNumber = ((angle + 180) % 360 + 360) % 360 - 180;
    // Range inputs also clamp pointer changes to their keyboard limits.
    pitch.valueAsNumber = origin.pitch - Math.round((e.clientY - origin.y) * 0.65);
    renderPose();
  }, { signal });

  drag.addEventListener('lostpointercapture', () => { origin = null; }, { signal });

  let position = start;
  function renderShip(action: string) {
    ship.style.left = position.x + '%';
    ship.style.top = position.y + '%';
    ship.style.rotate = directions[position.facing][2] + 'deg';
    readback.textContent = `${action} · X ${position.x}  Y ${position.y}`;
  }

  function send(command: Command) {
    position = moveShip(position, command);
    renderShip(command);
  }

  const held = new Map<string, { button: HTMLButtonElement; timer?: number }>();
  function press(source: string, button: HTMLButtonElement) {
    if (held.has(source)) return;
    const command = button.dataset.input as Command;
    button.classList.add('is-held');
    send(command);
    selectStage(3);
    const timer = command in directions ? window.setInterval(() => send(command), 95) : undefined;
    held.set(source, { button, timer });
  }

  function release(source: string) {
    const active = held.get(source);
    if (!active) return;
    window.clearInterval(active.timer);
    held.delete(source);
    if (![...held.values()].some(({ button }) => button === active.button)) {
      active.button.classList.remove('is-held');
    }
  }

  function stopInput() {
    origin = null;
    for (const source of held.keys()) release(source);
  }

  pad.querySelectorAll<HTMLButtonElement>('button').forEach((button) => {
    button.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      button.setPointerCapture(e.pointerId);
      press(String(e.pointerId), button);
    }, { signal });
    for (const type of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
      button.addEventListener(type, (e) => release(String(e.pointerId)), { signal });
    }
    // Keyboard and assistive technology clicks have no preceding pointer press.
    button.addEventListener('click', (e) => {
      if (e.detail === 0) {
        send(button.dataset.input as Command);
        selectStage(3);
      }
    }, { signal });
  });

  lab.addEventListener('keydown', (e) => {
    if (pad.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
    const key = e.key.toLowerCase();
    const button = key === 'a' ? get<HTMLButtonElement>('[data-input="Dash"]')
      : key === 'b' ? get<HTMLButtonElement>('[data-input="Center"]')
      : e.key.startsWith('Arrow') && e.key.slice(5) in directions
        ? get<HTMLButtonElement>(`[data-input="${e.key.slice(5)}"]`) : null;
    if (!button) return;
    e.preventDefault();
    if (!e.repeat) press(key, button);
  }, { signal });
  window.addEventListener('keyup', (e) => release(e.key.toLowerCase()), { signal });
  window.addEventListener('blur', stopInput, { signal });
  window.addEventListener('pagehide', stopInput, { signal });
  document.addEventListener('visibilitychange', stopInput, { signal });
  lab.addEventListener('focusout', (e) => {
    // A drag blurs the previously focused slider or button after pointerdown.
    if (!pad.hidden && !lab.contains(e.relatedTarget as Node | null)) stopInput();
  }, { signal });

  // After a touch drag Chromium can deliver the next tap without a click.
  // Activate on release inside the button, keeping native keyboard and mouse clicks.
  function onActivate(button: HTMLButtonElement, action: () => void) {
    button.addEventListener('pointerup', (event) => {
      if (event.pointerType !== 'touch') return;
      if (button.contains(document.elementFromPoint(event.clientX, event.clientY))) action();
    }, { signal });
    button.addEventListener('click', (event) => {
      if (event.pointerType !== 'touch') action();
    }, { signal });
  }

  buttons.forEach((button) => onActivate(button, () => {
    stopInput();
    const controller = button.dataset.modeBtn === 'controller';
    buttons.forEach((btn) => btn.setAttribute('aria-pressed', String(btn === button)));
    drag.hidden = sliders.hidden = get('.cl-view').hidden = controller;
    pad.hidden = get('.cl-space').hidden = get('.cl-guide').hidden = !controller;
    selectStage(controller ? 1 : 0);
  }));

  onActivate(get<HTMLButtonElement>('#lab-compass-reset'), () => {
    stopInput();
    if (pad.hidden) {
      for (const { input } of axes) input.value = input.defaultValue;
      renderPose();
    } else {
      position = start;
      renderShip('Ready');
    }
    selectStage(pad.hidden ? 0 : 1);
  });

  renderPose();
  renderShip('Ready');
  return () => {
    stopInput();
    events.abort();
  };
}
