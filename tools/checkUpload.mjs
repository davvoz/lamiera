// Checks the folder to upload against CrazyGames' limits. Usage: node tools/checkUpload.mjs  (after the build)
// https://docs.crazygames.com/requirements/technical/, read on 26 December 2026.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const FOLDER = 'dist-crazygames';
const MB = 1024 * 1024;
/** 20 MB is the stricter limit, the one for the home page on phones; the whole game is loaded at once. */
const LIMITS = { files: 1500, bytes: 20 * MB };

const files = readdirSync(FOLDER, { recursive: true, withFileTypes: true }).filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name));
const bytes = files.reduce((sum, file) => sum + statSync(file).size, 0);
const page = readFileSync(join(FOLDER, 'index.html'), 'utf8');
const texts = files.filter((file) => /\.(html|css)$/.test(file)).map((file) => readFileSync(file, 'utf8')).join('\n');

const errors = [
  files.length > LIMITS.files && `troppi file: ${files.length}`,
  bytes > LIMITS.bytes && `troppo pesante: ${(bytes / MB).toFixed(1)} MB`,
  !page.includes('https://sdk.crazygames.com/crazygames-sdk-v3.js') && 'manca lo script dell\'SDK',
  page.indexOf('crazygames-sdk') > page.indexOf('type="module"') && 'l\'SDK viene dopo il gioco',
  /(?:src|href)=["']\/(?!\/)|url\(["']?\/(?!\/)/.test(texts) && 'c\'è un percorso assoluto',
].filter(Boolean);
errors.forEach((error) => console.error(`FAIL ${error}`));
if (errors.length === 0) console.log(`Cartella da caricare: ${FOLDER} (${files.length} file, ${(bytes / MB).toFixed(1)} MB)`);
process.exitCode = errors.length === 0 ? 0 : 1;
