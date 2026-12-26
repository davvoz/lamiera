export type Action = 'up' | 'down' | 'left' | 'right' | 'sprint' | 'dodge' | 'interact' | 'second' | 'build' | 'craft' | 'bag' | 'map' | 'rotate' | 'relocate' | 'dismantle' | 'mend' | 'torch' | 'turnLeft' | 'turnRight' | 'pause' | 'back'
  | 'eat' | 'drink' | 'heal' | 'slot1' | 'slot2' | 'slot3' | 'slot4' | 'slot5' | 'slot6';

/** Heights at which aim and pointed objects are read, and how close to the character the cursor does not count. */
export const AIM = { height: 0.95, pointHeight: 0.35, deadZone: 0.35 } as const;

/** Mouse orders: seconds and pixels within which two clicks mean "run", and how widely you can miss a zombie. */
export const ORDER_CLICK = { doubleSeconds: 0.35, doublePixels: 24, foeMargin: 16 } as const;

/** Heights at which the cursor can touch a usable object: low as a branch or tall as a wardrobe. */
export const TOUCH_HEIGHTS = [0, 0.4, 0.8, 1.2, 1.6] as const;

/** With a zombie within this distance a click strikes and does not use objects. */
export const CLICK_DANGER = 5;

/** View rotation: step of one tap, delay before continuous turning, its speed (rad/s) and radians per dragged pixel. */
export const VIEW_TURN = { step: Math.PI / 4, holdDelay: 0.28, holdSpeed: 1.9, perPixel: 0.006 } as const;

/**
 * Wheel and touchpad. `units`: pixels per pixel, line and page, the three ways browsers count.
 * `notch`: the most a single event can weigh. Below `fine` it is a touchpad, which sends many small steps: they weigh `fineGain`.
 * `pinch`: with this gain the map grows exactly as much as the fingers spread.
 */
export const WHEEL = { units: [1, 33, 400], notch: 120, fine: 40, fineGain: 0.6, pinch: 9, zoomPerPixel: 0.0011 } as const;

/** Physical key codes: they work with any keyboard layout. Esc is missing on purpose: in the browser it leaves full screen, and CrazyGames does not want games to use it. */
export const KEYS: Readonly<Record<string, Action>> = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint', Space: 'dodge', KeyE: 'interact', KeyG: 'second', KeyB: 'build', KeyC: 'craft', KeyI: 'bag', Tab: 'bag', KeyM: 'map', KeyR: 'rotate', KeyV: 'relocate', Delete: 'dismantle', KeyT: 'mend', KeyF: 'torch',
  KeyZ: 'turnLeft', KeyX: 'turnRight', KeyP: 'pause', KeyQ: 'back',
  Digit1: 'slot1', Digit2: 'slot2', Digit3: 'slot3', Digit4: 'slot4', Digit5: 'slot5', Digit6: 'slot6', Digit7: 'eat', Digit8: 'drink', Digit9: 'heal',
};
