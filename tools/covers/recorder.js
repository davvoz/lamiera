// Runs inside the page of the game, served by `npm run dev`: takes the clock and the camera away from it, so that covers and videos come out the same on any computer.
import { GRAPHICS } from '/src/config/graphics.ts';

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
  // The best graphics allow fewer pixels than a still image can afford.
  view.stage.setQuality({ ...GRAPHICS.high, ratio });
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
