import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
// Tout tient dans une seule page : elle s'ouvre par double-clic, sans serveur ni autre fichier.
const twitch = await readFile('../twitch.js', 'utf8');
for (const [entry, name, page] of [['entree', 'course', '../course.html'], ['atelier', 'atelier', 'personnage.html']]) {
  const { outputFiles } = await build({ entryPoints: [`src/${entry}.js`], write: false, bundle: true, minify: true, format: 'iife', target: 'es2022', legalComments: 'inline', loader: { '.webp': 'dataurl', '.bin': 'binary' } });
  const html = await readFile(`src/${name}.html`, 'utf8');
  await writeFile(page, html.replace('/*TWITCH*/', () => twitch).replace('/*JEU*/', () => outputFiles[0].text));
}
