// Prepares the third-party runtimes for the build (run once, or after updating a library): node tools/vendor.mjs
//  src/vendor/fastnoise.js  FastNoiseLite (MIT), minified, as one global-style const
//  assets/fx.pack           Effekseer for WebGL (MIT): runtime, wasm, the sample effects the game uses and their textures
//  assets/rx100.glb, rider.glb are packed with meshoptimizer (gltf-transform meshopt); see README
import fs from 'fs'; import path from 'path'; import { execSync } from 'child_process';
const root = new URL('../', import.meta.url).pathname;
const src = fs.readFileSync(root + 'node_modules/fastnoise-lite/FastNoiseLite.js', 'utf8').replace(/export default class FastNoiseLite/, 'class FastNoiseLite');
fs.writeFileSync('/tmp/fnl.js', src + '\n;globalThis.__K = FastNoiseLite;');
let min = execSync('npx --yes esbuild@0.25.9 /tmp/fnl.js --minify --format=iife --target=es2020', { maxBuffer: 1e8 }).toString().trim();
min = min.replace(/globalThis\.__K\s*=\s*([A-Za-z_$][\w$]*);?\s*\}\)\(\);?$/, 'return $1})();'); if (/globalThis/.test(min)) throw new Error('fnl export not rewritten');
fs.mkdirSync(root + 'src/vendor', { recursive: true });
fs.writeFileSync(root + 'src/vendor/fastnoise.js', '/* FastNoiseLite 1.1.1, MIT License, Copyright (c) 2023 Jordan Peck, Contributors. https://github.com/Auburn/FastNoiseLite */\nconst FastNoiseLite = ' + min + '\n');
const base = root + 'assets/fx_src/', files = []; (function walk(d) { for (const f of fs.readdirSync(base + d)) { const p = d + f; if (fs.statSync(base + p).isDirectory()) walk(p + '/'); else if (f !== 'LICENSE') files.push(p); } })('');
const head = {}, bufs = []; let off = 0;
for (const f of files) { let b = fs.readFileSync(base + f);
  if (f === 'effekseer.js') { let s = b.toString(); const a = 'var _initalize_wasm = function _initalize_wasm(url) {'; if (!s.includes(a)) throw new Error('effekseer.js changed');   // take the wasm as bytes: no network request
    s = s.replace(a, a + ' if (typeof url !== "string") { effekseer_native({ wasmBinary: url }).then(function (module) { Module = module; _onRuntimeInitialized(); }, function () { _onerrorAssembly(); }); return; }'); b = Buffer.from(s); }
  head[f] = [off, b.length]; bufs.push(b); off += b.length; }
const h = Buffer.from(JSON.stringify(head)), n = Buffer.alloc(4); n.writeUInt32LE(h.length);
fs.writeFileSync(root + 'assets/fx.pack', Buffer.concat([n, h, ...bufs]));
console.log('fastnoise', fs.statSync(root + 'src/vendor/fastnoise.js').size, 'fx.pack', fs.statSync(root + 'assets/fx.pack').size, files.length, 'files');
