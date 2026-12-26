// The two preview videos for CrazyGames: 15-20 s, no sound, 1080p landscape and 2:3 portrait, opening on the cover.
// Usage: node tools/covers/video.mjs [--draft]  (needs `npm run dev`, ffmpeg and the covers). `--draft`: one image per clip in shots/video/.
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { launch, openGame } from '../lib.mjs';

const OUT = 'marketing/videos';
const FPS = 30;
const COVER_SECONDS = 0.6;
const VIEWS = [
  { name: 'landscape', width: 1920, height: 1080, cover: 'marketing/covers/cover-1920x1080.png' },
  { name: 'portrait', width: 1080, height: 1620, cover: 'marketing/covers/cover-800x1200.png' },
];
const CLIPS = [['gather', 2.6], ['raise', 3.2], ['evening', 2.6], ['horde', 5], ['colossus', 3.6]];
const draft = process.argv.includes('--draft');

async function record(browser, { name, width, height }, folder) {
  const page = await openGame(browser, name, { width, height }, 'en-US');
  await page.evaluate(async () => { window.clips = await import('/tools/covers/clips.js'); });
  let frame = 0;
  for (const [clip, seconds] of CLIPS) {
    await page.evaluate(([c, w, h]) => window.clips.start(c, w, h), [clip, width, height]);
    const total = Math.round(seconds * FPS);
    for (let i = 0; i < total; i++) {
      await page.evaluate(() => window.clips.step());
      if (draft && i !== Math.round(total * 0.7)) continue;
      const image = await page.screenshot({ type: 'jpeg', quality: 93 });
      writeFileSync(draft ? `shots/video/${name}-${clip}.jpg` : join(folder, `f${String(frame).padStart(4, '0')}.jpg`), image);
      frame += 1;
    }
  }
  const { problems } = page;
  await page.context().close();
  if (problems.length > 0) throw new Error(`${name}: errori di pagina`);
}

function encode({ name, width, height, cover }, folder) {
  const out = `${OUT}/preview-${name}.mp4`;
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-loop', '1', '-t', String(COVER_SECONDS), '-framerate', String(FPS), '-i', cover, '-framerate', String(FPS), '-i', join(folder, 'f%04d.jpg'),
    '-filter_complex', `[0:v]scale=${width}:${height}:flags=lanczos,setsar=1,format=yuv420p[a];[1:v]setsar=1,format=yuv420p[b];[a][b]concat=n=2:v=1:a=0[v]`,
    '-map', '[v]', '-an', '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-movflags', '+faststart', out], { stdio: 'inherit' });
  console.log(out);
}

mkdirSync(draft ? 'shots/video' : OUT, { recursive: true });
const browser = await launch();
await Promise.all(VIEWS.map(async (view) => {
  const folder = mkdtempSync(join(tmpdir(), 'lamiera-video-'));
  try { await record(browser, view, folder); if (!draft) encode(view, folder); } finally { rmSync(folder, { recursive: true, force: true }); }
}));
await browser.close();
