import { spawnSync } from 'node:child_process';

const isWin = process.platform === 'win32';
const env = { ...process.env, CAPACITOR_BUILD: '1' };

const run = (cmd, args) => {
  const result = spawnSync(cmd, args, {
    stdio: 'inherit',
    env,
    shell: isWin,
  });
  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
};

run(isWin ? 'npx.cmd' : 'npx', ['tsc', '-b']);
run(isWin ? 'npx.cmd' : 'npx', ['vite', 'build']);
