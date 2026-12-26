import { type FigureOrder, sculptFigure } from './catalogue';

/** Sculpts off the main thread: the game never stops to wait for a character. */
self.onmessage = ({ data }: MessageEvent<FigureOrder>): void => {
  const sculpture = sculptFigure(data);
  const transfer = [sculpture.body, sculpture.shadow].flatMap(({ index, attributes }) => [index.buffer, ...Object.values(attributes).map((a) => a.buffer)]);
  self.postMessage(sculpture, { transfer });
};
