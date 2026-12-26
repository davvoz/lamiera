import { type FigureOrder, sculptFigure, type Sculpture } from './catalogue';

export type Deliver = (order: FigureOrder, sculpture: Sculpture) => void;
const MOST_HANDS = 4;

/** Shares the sculptures among several workers and closes them when done. */
export function sculptAll(orders: readonly FigureOrder[], deliver: Deliver): void {
  const queue = [...orders];
  const hands = Math.min(MOST_HANDS, queue.length, Math.max(1, (navigator.hardwareConcurrency || 2) - 1));
  for (let i = 0; i < hands; i++) hire(queue, deliver);
}

function hire(queue: FigureOrder[], deliver: Deliver): void {
  const worker = new Worker(new URL('./sculpt.worker.ts', import.meta.url), { type: 'module' });
  let current: FigureOrder | undefined;
  const next = (): void => {
    current = queue.shift();
    if (current) worker.postMessage(current);
    else worker.terminate();
  };
  worker.onmessage = ({ data }: MessageEvent<Sculpture>): void => {
    if (current) deliver(current, data);
    next();
  };
  // If the browser does not grant the worker, the piece in hand is sculpted here: better a wait than an invisible character.
  worker.onerror = (): void => {
    worker.terminate();
    for (let order = current; order; order = queue.shift()) deliver(order, sculptFigure(order));
  };
  next();
}
