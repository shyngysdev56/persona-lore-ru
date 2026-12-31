/**
 * Рядом с каждой WebP кладёт AVIF, готовит маленькие портреты и обложки для соцсетей,
 * обновляет список размеров. Делает только недостающее; всё заново: npm run images -- --force
 */
import { mkdir, readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, join, relative } from 'node:path';
import sharp from 'sharp';

const ROOT = 'public';
const force = process.argv.includes('--force');
const started = Date.now();
sharp.concurrency(2);

// После git clone даты файлов почти одинаковы, поэтому небольшая разница не в счёт.
const fresh = async (src: string, out: string) =>
  !force && (await stat(out).then(async (o) => o.mtimeMs >= (await stat(src)).mtimeMs - 600_000, () => false));
const files = (await readdir(join(ROOT, 'img'), { recursive: true })).map((f) => join('img', f));
const webp = files.filter((f) => f.endsWith('.webp') && !/[\\/]face-s[\\/]/.test(f));

async function pool<T>(items: T[], work: (x: T) => Promise<void>, size = 6) {
  const queue = [...items];
  await Promise.all(Array.from({ length: size }, async () => { for (let x = queue.shift(); x !== undefined; x = queue.shift()) await work(x); }));
}

let made = 0;
async function avif(src: string, out: string, start: number) {
  const limit = (await stat(src)).size * 0.9;
  let data: Buffer | undefined;
  // Качество снижаем, только если AVIF не получился легче исходника.
  for (const quality of [start, start - 8, start - 16]) {
    data = await sharp(src).avif({ quality, effort: 4, chromaSubsampling: '4:4:4' }).toBuffer();
    if (data.length < limit) break;
  }
  await writeFile(out, data!);
  made++;
}

// Маленькие портреты для карты и списков.
await pool(webp.filter((f) => /[\\/]face[\\/]/.test(f)), async (f) => {
  const src = join(ROOT, f);
  const out = join(ROOT, f.replace(/([\\/])face[\\/]/, '$1face-s$1'));
  await mkdir(dirname(out), { recursive: true });
  if (!(await fresh(src, out))) { await sharp(src).resize(120, 120).webp({ quality: 84 }).toFile(out); made++; }
  const small = out.replace('.webp', '.avif');
  if (!(await fresh(src, small))) { await sharp(src).resize(120, 120).avif({ quality: 62, effort: 4, chromaSubsampling: '4:4:4' }).toFile(small); made++; }
});

const table: Record<string, [number, number]> = {};
await pool(webp, async (f) => {
  const src = join(ROOT, f);
  const out = src.replace('.webp', '.avif');
  if (!(await fresh(src, out))) await avif(src, out, /album|thumb/.test(f) ? 58 : 65);
  const m = await sharp(src).metadata();
  table['/' + relative('.', f).replace(/\\/g, '/').replace('.webp', '')] = [m.width!, m.height!];
});
const list = 'src/assets/images.json';
const next = `{\n${Object.keys(table).sort().map((k) => `  ${JSON.stringify(k)}: [${table[k]!.join(', ')}]`).join(',\n')}\n}\n`;
if ((await readFile(list, 'utf8').catch(() => '')) !== next) await writeFile(list, next);

console.log(`Картинок: ${webp.length}, сделано файлов: ${made}, секунд: ${((Date.now() - started) / 1000).toFixed(0)}`);
