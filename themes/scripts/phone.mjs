// Short-lived LAN preview for a phone on a trusted network. Deliberately
// separate from the repo-wide localhost server. No upload or write endpoint.
import { randomBytes } from 'node:crypto';
import { readFile, realpath } from 'node:fs/promises';
import { createServer } from 'node:http';
import { networkInterfaces } from 'node:os';
import { extname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json',
};
const icons = 'apple-touch-icon.png icon-192.png icon-512.png manifest.webmanifest index.html';
const files = new Set();
for (const [dir, names] of [
  ['showcase/device/clock', 'index.html'],
  ['showcase/device/fit', icons + ' fit.css fit.js'],
  ['showcase/starter', 'offline.js rail.js'],
  [
    'showcase/starter/photos',
    icons +
      ' system.html system.webmanifest layout.css rail.css theme.css app.js sw.js library.html library-layout.css library-theme.css library.js',
  ],
  [
    'showcase/starter/photos/images',
    'matterhorn.jpg waves.jpg dusk.jpg woodland.jpg sandstone.jpg horizon.jpg valley.jpg forest.jpg',
  ],
  ['showcase/starter/mobile', icons + ' layout.css theme.css app.js style.js sw.js'],
  ['dist/css', 'juno.css juno-scaffold.css juno-fonts.css'],
  [
    'dist/fonts',
    'inter-latin.woff2 inter-latin-ext.woff2 b612-mono-400.woff2 b612-mono-700.woff2 b612-400.woff2 b612-700.woff2',
  ],
  ['dist/icons', 'inline-classic.js'],
  ['dist/js', 'viewport.js rail-edge.js'],
])
  for (const name of names.split(' ')) files.add(dir + '/' + name);

export function deviceFile(url, prefix) {
  if (!url.startsWith(prefix)) return;
  let path = url.split('?')[0].slice(prefix.length);
  if (path.endsWith('/')) path += 'index.html';
  if (files.has(path)) return path;
}

export async function servePhone(address, port) {
  const root = await realpath(process.cwd());
  const prefix = '/junoui-' + randomBytes(18).toString('hex') + '/';
  const host = address + ':' + port;
  const server = createServer(async (req, res) => {
    const file = deviceFile(req.url, prefix);
    if (file && (req.method === 'GET' || req.method === 'HEAD') && req.headers.host === host) {
      const path = resolve(root, file);
      try {
        if ((await realpath(path)) === path) {
          const data = await readFile(path);
          res
            .writeHead(200, {
              'Content-Type': types[extname(path)],
              'Cache-Control': 'no-store',
              'Referrer-Policy': 'no-referrer',
              'X-Content-Type-Options': 'nosniff',
            })
            .end(data);
          return;
        }
      } catch {
        /* Missing or unbuilt asset. */
      }
    }
    res.writeHead(404).end('Not found');
  });
  server.listen(port, address, () => {
    const base = 'http://' + host + prefix + 'showcase/';
    console.log('Temporary junoui preview on this network. Press Ctrl+C to stop.');
    console.log('Screen check    ' + base + 'device/fit/');
    console.log('Photos · scroll ' + base + 'starter/photos/library.html');
    console.log('Photos · edge   ' + base + 'starter/photos/');
    console.log('Photos · system ' + base + 'starter/photos/system.html');
    console.log('Flight log      ' + base + 'starter/mobile/');
    console.log('Clock test      ' + base + 'device/clock/');
  });
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const local = Object.values(networkInterfaces())
    .flat()
    .filter(
      (a) =>
        a.family === 'IPv4' &&
        !a.internal &&
        /^(?:10\.|192\.168\.|172\.(?:1[6-9]|2\d|3[01])\.)/.test(a.address),
    );
  const choice = process.argv[2];
  const address = choice ? local.find((a) => a.address === choice)?.address : local[0]?.address;
  if (!address)
    throw new Error('Connect to a private network or supply this machine’s private IPv4 address.');
  await servePhone(address, Number(process.env.PORT) || 8138);
}
