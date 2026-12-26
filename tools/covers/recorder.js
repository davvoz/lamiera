// Runs inside the page of the game, served by `npm run dev`: takes the clock and the camera away from it, so that covers and videos come out the same on any computer.
const { game, view } = window.lamiera;
const advance = game.frame.bind(game);
const nothing = () => undefined;
/** Offsets of the camera and of what it looks at, from the character: x to the east, y up, z to the south. */
let shot = null;
/** How far the view of the game leans from the character: x to the east, y to the south. */
let lean = { x: 0, y: 0 };
export function leanTo([x, y]) { lean = { x, y }; }

/** The game stops running by itself, and shows neither panels nor writings. */
export function takeOver() {
  game.frame = nothing;
  game.drawUi = nothing;
  // An empty frame: the panels of the title must not stop the mouse any more.
  game.ui.begin();
  game.ui.end();
  const { rig, stage } = view;
  const usual = rig.update.bind(rig);
  rig.update = (target, lead, dt, time) => {
    usual(target, { x: lead.x + lean.x, y: lead.y + lean.y }, dt, time);
    const { eye, look, fov = 30 } = shot ?? {};
    const { camera } = stage;
    if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    if (!eye) return;
    camera.position.set(target.x + eye[0], eye[1], target.y + eye[2]);
    camera.lookAt(target.x + look[0], look[1], target.y + look[2]);
    camera.updateMatrixWorld();
  };
}

/** `ratio` above 1 draws more pixels than needed and lets the browser smooth them. */
export function frameAs(next, width, height, ratio) {
  shot = next;
  game.resize(width, height, ratio);
}

/** Plays `seconds`, in steps of a thirtieth. `aim`: point of the world, relative to the character, where the mouse points. */
export function play(seconds, { aim, fire = false } = {}) {
  const { mouse } = game.input;
  for (let i = 0; i < Math.max(1, Math.round(seconds * 30)); i++) {
    if (aim) {
      const { player } = game.world;
      const at = view.rig.toScreen(player.x + aim[0], 0.95, player.y + aim[1]);
      Object.assign(mouse, { x: at.x, y: at.y, down: fire, clicked: fire && i === 0 });
    }
    advance(1 / 30);
  }
}

/** The title, in the lettering of the game: worn metal over the dark. */
export function title(x, y, size) {
  const { ctx } = game.ui;
  const canvas = game.ui.canvas;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  const [px, py, s] = [x * canvas.width, y * canvas.height, size * canvas.width];
  const letters = document.createElement('canvas');
  [letters.width, letters.height] = [canvas.width, canvas.height];
  const pen = letters.getContext('2d');
  Object.assign(pen, { font: `${s}px "Saira Stencil One"`, textAlign: 'center', textBaseline: 'middle' });
  const metal = pen.createLinearGradient(0, py - s * 0.38, 0, py + s * 0.38);
  [[0, '#fff3d6'], [0.45, '#f0d9ae'], [0.62, '#f2a83b'], [1, '#b5471f']].forEach(([stop, color]) => metal.addColorStop(stop, color));
  pen.fillStyle = metal;
  pen.fillText('LAMIERA', px, py);
  // Scratches and rust bites, always the same ones.
  let seed = 7;
  const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  pen.globalCompositeOperation = 'source-atop';
  for (let i = 0; i < 900; i++) {
    const [cx, cy, r] = [px + (random() - 0.5) * s * 4.8, py + (random() ** 0.55 - 0.3) * s * 0.75, s * 0.0045 * (0.3 + random() * 1.8)];
    pen.fillStyle = `rgba(${random() < 0.6 ? '104,38,14' : '58,28,16'},${0.15 + random() * 0.45})`;
    pen.beginPath(); pen.arc(cx, cy, r, 0, 6.3); pen.fill();
  }
  for (let i = 0; i < 70; i++) {
    const [cx, cy, length] = [px + (random() - 0.5) * s * 4.8, py + (random() - 0.5) * s * 0.75, s * (0.05 + random() * 0.16)];
    Object.assign(pen, { strokeStyle: `rgba(${random() < 0.5 ? '255,250,235' : '70,30,14'},${0.15 + random() * 0.25})`, lineWidth: s * 0.004 });
    pen.beginPath(); pen.moveTo(cx, cy); pen.lineTo(cx + length, cy - length * (0.25 + random() * 0.2)); pen.stroke();
  }
  ctx.shadowColor = 'rgba(6,3,2,0.95)';
  ctx.shadowBlur = s * 0.16;
  ctx.shadowOffsetY = s * 0.05;
  ctx.drawImage(letters, 0, 0);
  ctx.shadowBlur = s * 0.02;
  ctx.drawImage(letters, 0, 0);
  ctx.shadowColor = 'transparent';
}
