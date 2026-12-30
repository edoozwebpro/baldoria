import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
// Tout tient dans une seule page : elle s'ouvre par double-clic, sans serveur ni autre fichier.
const commun = (await Promise.all(['twitch', 'joueurs', 'rideau'].map(f => readFile(`../${f}.js`, 'utf8')))).join('\n'), menu = await readFile('src/menu.css', 'utf8'), { version } = JSON.parse(await readFile('../appli/package.json', 'utf8')), police = async (f, range) => `@font-face{font-family:Grandstander;font-weight:100 900;src:url(data:font/woff2;base64,${(await readFile('../police/' + f)).toString('base64')}) format('woff2');unicode-range:${range}}`;
const polices = await police('grandstander-latin-wght-normal.woff2', 'U+0-FF,U+131,U+152-153,U+2BB-2DC,U+2000-206F,U+20AC,U+2122,U+2191,U+2193') + await police('grandstander-latin-ext-wght-normal.woff2', 'U+100-130,U+132-151,U+154-2BA,U+1E00-1EFF,U+20A0-20AB');
// Le décor en 3D du quiz : le même théâtre que le menu, sans les images des circuits (elles pèsent 7 Mo et n'y servent pas).
const sansImages = { name: 'sans-images', setup(b) { b.onLoad({ filter: /src[\\/]images\.js$/ }, () => ({ resolveDir: 'src', contents: "import * as THREE from 'three'; const vide = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); vide.needsUpdate = true; export const T = new Proxy({}, { get: () => vide }), pret = Promise.resolve();" })); } };
await build({ entryPoints: ['src/quiz3d.js'], outfile: '../quiz3d.js', bundle: true, minify: true, format: 'iife', target: 'es2022', legalComments: 'inline', loader: { '.webp': 'dataurl', '.bin': 'binary' }, plugins: [sansImages] });
for (const [entry, name, page] of [['entree', 'course', '../course.html'], ['atelier', 'atelier', 'personnage.html']]) {
  const { outputFiles } = await build({ entryPoints: [`src/${entry}.js`], write: false, bundle: true, minify: true, format: 'iife', target: 'es2022', legalComments: 'inline', define: { VERSION: JSON.stringify(version.replace(/\.0$/, '')) }, loader: { '.webp': 'dataurl', '.bin': 'binary' } });
  const html = await readFile(`src/${name}.html`, 'utf8');
  await writeFile(page, html.replace('/*POLICE*/', () => polices).replace('/*COMMUN*/', () => commun).replace('/*MENU*/', () => menu).replace('/*JEU*/', () => outputFiles[0].text));
}
