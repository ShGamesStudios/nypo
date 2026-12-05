const { spawn } = require('child_process');
const path = require('path');

const isWin = process.platform === 'win32';
const npmCmd = isWin ? 'npm.cmd' : 'npm';

function run(name, args, cwd) {
  const proc = spawn(npmCmd, args, {
    cwd,
    stdio: 'inherit',
    shell: isWin
  });
  proc.on('exit', (code) => {
    if (code !== 0 && code !== null) {
      console.error(`[${name}] exited with code ${code}`);
    }
  });
  return proc;
}

const serverProc = run('server', ['run', 'dev'], path.join(__dirname, '..', 'server'));
const clientProc = run('client', ['run', 'dev'], path.join(__dirname, '..', 'client'));

function shutdown() {
  serverProc.kill();
  clientProc.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
