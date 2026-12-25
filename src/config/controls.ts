export type Action = 'up' | 'down' | 'left' | 'right' | 'sprint' | 'dodge' | 'interact' | 'second' | 'build' | 'craft' | 'bag' | 'map' | 'rotate' | 'relocate' | 'dismantle' | 'mend' | 'torch' | 'turnLeft' | 'turnRight' | 'pause' | 'back' | 'menu'
  | 'eat' | 'drink' | 'heal' | 'slot1' | 'slot2' | 'slot3' | 'slot4' | 'slot5' | 'slot6';

/** Quote a cui si leggono mira e oggetti indicati, e quanto vicino al personaggio il cursore non conta. */
export const AIM = { height: 0.95, pointHeight: 0.35, deadZone: 0.35 } as const;

/** Ordini col mouse: secondi e pixel entro cui due clic valgono "di corsa", e quanto largo si può mancare uno zombie. */
export const ORDER_CLICK = { doubleSeconds: 0.35, doublePixels: 24, foeMargin: 16 } as const;

/** Quote a cui il cursore può toccare un oggetto da usare: basso come un ramo o alto come un armadio. */
export const TOUCH_HEIGHTS = [0, 0.4, 0.8, 1.2, 1.6] as const;

/** Con uno zombie entro questa distanza il clic colpisce e non usa gli oggetti. */
export const CLICK_DANGER = 5;

/** Rotazione della visuale: scatto di un tocco, attesa prima del giro continuo, sua velocità (rad/s) e radianti per pixel trascinato. */
export const VIEW_TURN = { step: Math.PI / 4, holdDelay: 0.28, holdSpeed: 1.9, perPixel: 0.006 } as const;

/** Codici fisici dei tasti: funzionano con ogni disposizione di tastiera. */
export const KEYS: Readonly<Record<string, Action>> = {
  KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right',
  ShiftLeft: 'sprint', ShiftRight: 'sprint', Space: 'dodge', KeyE: 'interact', KeyG: 'second', KeyB: 'build', KeyC: 'craft', KeyI: 'bag', Tab: 'bag', KeyM: 'map', KeyR: 'rotate', KeyV: 'relocate', Delete: 'dismantle', KeyT: 'mend', KeyF: 'torch',
  KeyZ: 'turnLeft', KeyX: 'turnRight', KeyP: 'pause', KeyQ: 'back', Escape: 'menu',
  Digit1: 'slot1', Digit2: 'slot2', Digit3: 'slot3', Digit4: 'slot4', Digit5: 'slot5', Digit6: 'slot6', Digit7: 'eat', Digit8: 'drink', Digit9: 'heal',
};
