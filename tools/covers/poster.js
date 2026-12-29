// Runs inside the page: what makes a poster out of a scene of the game. Finer bodies, stage lights, a painted sky, the blast of the gun, the title.
import { CanvasTexture, Matrix4, PointLight, SRGBColorSpace, Vector3 } from 'three';
import { FIGURES } from '/src/view/figures/catalogue.ts';
import { Sculptor } from '/src/view/figures/Sculptor.ts';

const { game, view } = window.lamiera;
const { stage } = view;
const TURN = Math.PI * 2;

/** Always the same numbers, so that the images come out the same every time. */
function dice(seed) {
  let n = seed;
  return () => { n = (n * 16807) % 2147483647; return n / 2147483647; };
}

/** Sculpts some bodies again with a finer mesh: the one of the game is meant to be seen from afar. To be called before the scene is built. */
export function refine(bodies) {
  const { figures, crowd } = view.characters;
  bodies.forEach(([kind, coarse]) => FIGURES[kind].forEach(({ build, sculpt }, variant) => {
    const id = `${kind}${variant}`;
    const sculptor = new Sculptor(build, variant + 1, { coarse });
    sculpt(sculptor);
    const { shadow } = figures.ready.get(id);
    const body = sculptor.build();
    figures.ready.set(id, { ...figures.assemble({ kind, variant }, { body, shadow: body }), shadow });
    const group = crowd.crowds.get(id);
    if (group) { stage.scene.remove(group.body, group.shadow); crowd.crowds.delete(id); }
  }));
}

/** Where the weapon in the hands of the survivor is drawn. */
const weapon = new Matrix4();

/** The survivor stays where they are and aims at `facing`. */
export function strikePose(facing) {
  const { world } = game;
  const { player } = world;
  const step = world.step.bind(world);
  const { gear } = view.characters;
  const push = gear.push.bind(gear);
  gear.push = (id, matrix, ...rest) => { weapon.copy(matrix); push(id, matrix, ...rest); };
  const { x, y } = player;
  world.step = (...args) => { step(...args); Object.assign(player, { x, y, vx: 0, vy: 0, facing, guard: 99, swing: 1 }); };
}

const toWorld = ([x, y, z]) => new Vector3(game.world.player.x + x, y, game.world.player.y + z);

/** Lights of a stage in place of those of the sky. `key` and `rims`: colour, strength and where they come from. `lamps`: colour, strength, reach and place. */
export function relight({ key, rims, lamps, sky, ground, ambient }) {
  const { sun, hemi } = view.atmosphere;
  const point = (light, [color, power, from]) => {
    light.color.set(color);
    light.intensity = power;
    light.position.copy(sun.target.position).add(new Vector3(...from).setLength(40));
  };
  point(sun, key);
  hemi.color.set(sky);
  hemi.groundColor.set(ground);
  hemi.intensity = ambient;
  rims.forEach((rim) => {
    const light = sun.clone(false);
    light.castShadow = false;
    light.target = sun.target;
    point(light, rim);
    stage.scene.add(light);
  });
  lamps.forEach(([color, power, reach, at]) => {
    const light = new PointLight(color, power, reach, 1.6);
    light.position.copy(toWorld(at));
    stage.scene.add(light);
  });
}

function rays(pen, x, y, reach, count, random, tone) {
  const glow = pen.createRadialGradient(x, y, 0, x, y, reach);
  glow.addColorStop(0, tone(1));
  glow.addColorStop(1, tone(0));
  pen.fillStyle = glow;
  for (let i = 0; i < count; i++) {
    const [angle, width] = [((i + random() * 0.6) / count) * TURN, (TURN / count) * (0.2 + random() * 0.3)];
    pen.beginPath();
    pen.moveTo(x, y);
    pen.lineTo(x + Math.cos(angle - width) * reach, y + Math.sin(angle - width) * reach);
    pen.lineTo(x + Math.cos(angle + width) * reach, y + Math.sin(angle + width) * reach);
    pen.fill();
  }
}

/** A burning sky: `stops` from the top to the bottom, `sun` as centre and radius in shares of the width, `fog` the colour of what is far away. */
export function paintSky({ stops, sun: [sx, sy, radius], fog, thickness, saturation, exposure }) {
  const canvas = document.createElement('canvas');
  const [w, h] = [canvas.width, canvas.height] = [stage.width * 2, stage.height * 2];
  const pen = canvas.getContext('2d');
  const random = dice(11);
  const sky = pen.createLinearGradient(0, 0, 0, h);
  stops.forEach(([at, color]) => sky.addColorStop(at, color));
  pen.fillStyle = sky;
  pen.fillRect(0, 0, w, h);
  const [x, y, r] = [sx * w, sy * h, radius * w];
  rays(pen, x, y, Math.max(w, h), 22, random, (a) => `rgba(255,205,90,${a * 0.42})`);
  const halo = pen.createRadialGradient(x, y, r * 0.9, x, y, r * 2.6);
  halo.addColorStop(0, 'rgba(255,190,70,0.85)');
  halo.addColorStop(1, 'rgba(255,140,40,0)');
  pen.fillStyle = halo;
  pen.fillRect(0, 0, w, h);
  pen.fillStyle = '#ffdf6a';
  pen.beginPath(); pen.arc(x, y, r, 0, TURN); pen.fill();
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  stage.scene.background = texture;
  stage.scene.fog.color.set(fog);
  stage.scene.fog.density = thickness;
  const { uniforms } = stage.grade;
  uniforms.uSaturation.value = saturation;
  uniforms.uExposure.value = exposure;
}

/** A tongue of fire: it starts at the origin and points to the right. */
function tongue(pen, angle, length, width, fill) {
  pen.save();
  pen.rotate(angle);
  pen.fillStyle = fill;
  pen.beginPath();
  pen.moveTo(-width * 0.4, 0);
  pen.bezierCurveTo(length * 0.1, -width, length * 0.45, -width * 0.7, length, 0);
  pen.bezierCurveTo(length * 0.45, width * 0.7, length * 0.1, width, -width * 0.4, 0);
  pen.fill();
  pen.restore();
}

/** The blast out of the barrel: a glow, tongues of fire and the pellets flying away. */
function blast(pen, x, y, size, [ax, ay]) {
  const random = dice(5);
  const away = Math.atan2(ay, ax);
  const glow = pen.createRadialGradient(x, y, 0, x, y, size * 3.4);
  [[0, 'rgba(255,240,190,0.95)'], [0.18, 'rgba(255,180,60,0.5)'], [0.5, 'rgba(255,90,20,0.14)'], [1, 'rgba(255,60,0,0)']].forEach(([at, color]) => glow.addColorStop(at, color));
  pen.fillStyle = glow;
  pen.fillRect(x - size * 4, y - size * 4, size * 8, size * 8);
  // Long ones forwards, short ones all around: the same flames three times, smaller and brighter.
  const flames = Array.from({ length: 13 }, (_, i) => { const side = (i / 13) * TURN; return [away + side + (random() - 0.5) * 0.3, size * (0.75 + random() * 0.4 + 1.5 * Math.max(0, Math.cos(side)) ** 3)]; });
  pen.save();
  pen.translate(x, y);
  [[1, 'rgba(255,90,16,0.6)', 0.3], [0.8, 'rgba(255,170,44,0.85)', 0.22], [0.52, 'rgba(255,250,215,1)', 0.16]].forEach(([scale, fill, soft]) => {
    Object.assign(pen, { shadowColor: fill, shadowBlur: size * soft * 2 });
    flames.forEach(([angle, length]) => tongue(pen, angle, length * scale, size * 0.34 * scale, fill));
  });
  pen.restore();
  pen.lineCap = 'round';
  for (let i = 0; i < 26; i++) {
    const [angle, from] = [away + (random() - 0.5) * 1.5, size * (1.1 + random() * 2.2)];
    const length = size * (0.25 + random() * 0.7);
    Object.assign(pen, { strokeStyle: `rgba(255,${190 + random() * 60},${90 + random() * 100},0.95)`, lineWidth: size * (0.02 + random() * 0.045) });
    pen.beginPath();
    pen.moveTo(x + Math.cos(angle) * from, y + Math.sin(angle) * from);
    pen.lineTo(x + Math.cos(angle) * (from + length), y + Math.sin(angle) * (from + length));
    pen.stroke();
  }
}

function embers(pen, w, h, count) {
  const random = dice(23);
  for (let i = 0; i < count; i++) {
    const [x, y, r] = [random() * w, h * (0.25 + random() * 0.75), Math.max(w, h) * (0.0007 + random() ** 3 * 0.0032)];
    const glow = pen.createRadialGradient(x, y, 0, x, y, r * 3);
    glow.addColorStop(0, 'rgba(255,225,140,1)');
    glow.addColorStop(0.35, 'rgba(255,140,30,0.8)');
    glow.addColorStop(1, 'rgba(255,60,0,0)');
    pen.fillStyle = glow;
    pen.beginPath(); pen.arc(x, y, r * 3, 0, TURN); pen.fill();
  }
}

/** The title as thick cut metal: bright face, burnt side, dark outline that keeps it readable over anything. */
function lettering(pen, x, y, size, tilt) {
  const face = document.createElement('canvas');
  const [w, h] = [face.width, face.height] = [Math.ceil(size * 5.4), Math.ceil(size * 1.7)];
  const ink = face.getContext('2d');
  const style = { font: `${size}px "Saira Stencil One"`, textAlign: 'center', textBaseline: 'middle' };
  Object.assign(ink, style);
  const metal = ink.createLinearGradient(0, h / 2 - size * 0.38, 0, h / 2 + size * 0.36);
  [[0, '#ffffff'], [0.42, '#fff0b8'], [0.5, '#ffc62e'], [1, '#ff7a12']].forEach(([at, color]) => metal.addColorStop(at, color));
  ink.fillStyle = metal;
  ink.fillText('LAMIERA', w / 2, h / 2);
  ink.globalCompositeOperation = 'source-atop';
  const random = dice(7);
  for (let i = 0; i < 260; i++) {
    ink.fillStyle = `rgba(120,40,10,${0.2 + random() * 0.4})`;
    ink.beginPath(); ink.arc(random() * w, h / 2 + (random() ** 0.5 - 0.35) * size * 0.6, size * 0.006 * (0.4 + random() * 1.8), 0, TURN); ink.fill();
  }
  pen.save();
  pen.translate(x, y);
  pen.rotate(tilt);
  Object.assign(pen, style, { lineJoin: 'round', strokeStyle: '#1a0710', lineWidth: size * 0.15, shadowColor: 'rgba(10,0,10,0.8)', shadowBlur: size * 0.2 });
  const depth = size * 0.085;
  pen.strokeText('LAMIERA', 0, depth);
  pen.shadowColor = 'transparent';
  pen.strokeText('LAMIERA', 0, 0);
  pen.fillStyle = '#8c1f12';
  for (let i = 12; i > 0; i--) pen.fillText('LAMIERA', 0, (depth * i) / 12);
  pen.drawImage(face, -w / 2, -h / 2);
  pen.restore();
}

/** Draws the scene and everything painted over it. `barrel`: how far the muzzle is from the grip. */
export function develop({ barrel, blast: size, title: [tx, ty, letters, tilt], sparks }) {
  view.render();
  const canvas = document.createElement('canvas');
  const [w, h] = [canvas.width, canvas.height] = [stage.canvas.width, stage.canvas.height];
  Object.assign(canvas.style, { position: 'fixed', inset: 0, width: '100%', height: '100%', zIndex: 99 });
  const pen = canvas.getContext('2d');
  pen.drawImage(stage.canvas, 0, 0);
  const onImage = (distance) => { const p = new Vector3(0, 0.03, distance).applyMatrix4(weapon).project(stage.camera); return [(p.x + 1) * 0.5 * w, (1 - p.y) * 0.5 * h]; };
  const [[mx, my], [ax, ay]] = [onImage(barrel), onImage(barrel + 0.5)];
  pen.globalCompositeOperation = 'lighter';
  embers(pen, w, h, sparks);
  pen.globalCompositeOperation = 'source-over';
  blast(pen, mx, my, size * w, [ax - mx, ay - my]);
  lettering(pen, tx * w, ty * h, letters * w, tilt);
  document.body.append(canvas);
}
