import { type FigureOrder, sculptFigure } from './catalogue';

/** Scolpisce fuori dal filo principale: il gioco non si ferma mai ad aspettare un personaggio. */
self.onmessage = ({ data }: MessageEvent<FigureOrder>): void => {
  const sculpture = sculptFigure(data);
  const transfer = [sculpture.body, sculpture.shadow].flatMap(({ index, attributes }) => [index.buffer, ...Object.values(attributes).map((a) => a.buffer)]);
  self.postMessage(sculpture, { transfer });
};
