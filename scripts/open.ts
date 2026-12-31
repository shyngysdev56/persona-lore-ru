/** «Открыть сайт.cmd»: ставит зависимости, собирает сайт и открывает его в браузере. */
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

const run = (command: string) => {
  const { status } = spawnSync(command, { stdio: 'inherit', shell: true });
  if (status) {
    console.error(`\nНе получилось: ${command}`);
    process.exit(status);
  }
};

if (!existsSync('node_modules')) {
  console.log('Первый запуск: ставлю всё нужное...');
  run('npm ci');
}
console.log('Собираю сайт...');
run('npx astro build --silent');
run('npx astro build --config astro.config.en.mjs --silent');
console.log('Готово. Чтобы закончить, закройте это окно.');
run(`npx astro preview --port ${process.env.PORT ?? 4321}${process.env.PORT ? '' : ' --open'}`);
