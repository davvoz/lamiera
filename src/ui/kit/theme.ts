export const C = {
  night: '#15100d', plate: '#2b231c', plateLight: '#3a3027', line: '#5b4836', cream: '#efe2c4', muted: '#ad9b7f', faint: '#75654f',
  amber: '#f2a83b', rust: '#c4562c', red: '#e0452c', green: '#97b766', blue: '#62acc9', violet: '#c58bc0',
} as const;
export const VITAL_COLORS = { health: C.red, hunger: C.amber, thirst: C.blue, energy: C.green, morale: C.violet } as const;
export const DISPLAY = '"Saira Stencil One"';
export const BODY = '"Barlow Semi Condensed"';
