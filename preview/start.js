/* global __dirname, Buffer */
/**
 * yarn preview             the phone and this computer share a network (a hotspot of the phone counts, also while the VPN is on)
 * yarn preview:anywhere    any network, through Expo's tunnel: slower, and the code of the app travels over it
 */
const { spawn } = require('child_process');
const path = require('path');

const anywhere = process.argv.includes('--anywhere');
const env = { ...process.env, APP_VARIANT: 'development' };
delete env.EXPO_PUBLIC_PREVIEW;
if (anywhere) env.EXPO_UNSTABLE_TUNNEL_V2 = '1';
console.log(['', '  Connekyt Dev', '  1. Open the Connekyt Dev app on the phone.', '  2. Scan the code below with the camera, or tap the computer in the list.', '  3. Shake the phone and choose who you are.', ''].join('\n'));
const port = process.env.PORT ?? '8090';
const cli = path.join(__dirname, '..', 'node_modules', 'expo', 'bin', 'cli');
spawn(process.execPath, [cli, 'start', '--dev-client', '--scheme', 'connekytdev', anywhere ? '--tunnel' : '--lan', '--port', port, '--max-workers', '2'], { stdio: 'inherit', env, cwd: path.join(__dirname, '..') }).on('exit', (code) => process.exit(code ?? 0));

/**
 * The first build of the code takes minutes, and the tunnel hangs up after 30 silent seconds. So this computer asks for it first, and says
 * when a phone can come.
 */
const http = require('http');
const ask = (address, headers = {}) => new Promise((done, fail) => {
  http.get(address, { headers }, (r) => { let t = ''; r.on('data', (d) => { if (t.length < 1e6) t += d; }).on('end', () => done(t)).on('error', fail); }).on('error', fail);
});
const wait = (ms) => new Promise((done) => setTimeout(done, ms));
(async () => {
  const here = `http://localhost:${port}`;
  for (let i = 0; i < 200; i++) { try { if (/running/.test(await ask(`${here}/status`))) break; } catch { /* not up yet */ } await wait(2000); }
  for (const phone of (process.env.PHONES ?? 'ios').split(',')) {
    try {
      const said = await ask(`${here}/`, { 'expo-platform': phone, accept: 'application/expo+json,application/json' });
      const code = /"launchAsset":\{[^}]*?"url":"([^"]+)"/.exec(said)?.[1];
      if (!code) throw new Error('no address for the code');
      console.log(`\n  Preparing the ${phone === 'ios' ? 'iPhone' : 'Android'} code. The first time takes a few minutes.`);
      await ask(code.replace(/^https?:\/\/[^/]+/, here));
      console.log(`\n  READY for the ${phone === 'ios' ? 'iPhone' : 'Android phone'}. Scan the code above.\n`);
    } catch (e) { console.log(`\n  The ${phone} code could not be prepared: ${e.message}\n`); }
  }
})();
