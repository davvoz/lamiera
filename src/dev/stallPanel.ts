import type { Stall } from './stallLog';
import type { Culprit } from './StallWitness';

const ROWS = 8;
/** In Italian, like its only reader. */
const NAMES: Record<Culprit, string> = { game: 'GIOCO', computer: 'PC', page: 'CHROME (pagina ferma)', graphics: 'SCHEDA VIDEO' };

function describe(stall: Stall): string {
  const slowest = Object.entries(stall.parts).sort(([, a], [, b]) => b - a)[0];
  const during = [slowest?.[1] ? `${slowest[0]} ${slowest[1]}` : '', stall.screen, stall.graphics, `g${stall.day} h${stall.hour}`, `z${stall.zombies}`, ...stall.events, ...stall.scripts, ...stall.notes];
  return `${new Date(stall.at).toLocaleTimeString('it-IT')}  ${stall.ms} ms  ${NAMES[stall.culprit]}  (gioco ${stall.work}, pagina ${stall.page}, pc ${stall.computer})  ${during.filter(Boolean).join(' | ')}`;
}

/** Only in the diagnostic build: the latest stutters on the screen, for whoever can only send a picture of it. */
export function stallPanel(): (stall: Stall) => void {
  const panel = document.createElement('pre');
  panel.style.cssText = 'position:fixed;left:8px;top:150px;margin:0;padding:6px 8px;background:#000c;color:#ffd27a;font:12px/1.5 monospace;pointer-events:none;z-index:9;max-width:70vw;white-space:pre-wrap';
  document.body.append(panel);
  const rows: string[] = [];
  let count = 0;
  let longest = 0;
  const paint = (): void => { panel.textContent = [`DIAGNOSI  scatti: ${count}  il più lungo: ${longest} ms`, ...rows].join('\n'); };
  paint();
  return (stall) => {
    count++;
    longest = Math.max(longest, stall.ms);
    rows.unshift(describe(stall));
    rows.length = Math.min(rows.length, ROWS);
    paint();
  };
}
