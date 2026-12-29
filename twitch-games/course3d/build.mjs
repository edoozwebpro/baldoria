import { build } from 'esbuild';
import { readFile, writeFile } from 'node:fs/promises';
// Tout tient dans une seule page : elle s'ouvre par double-clic, sans serveur ni autre fichier.
const { outputFiles } = await build({ entryPoints: ['src/atelier.js'], write: false, bundle: true, minify: true, format: 'iife', target: 'es2022', legalComments: 'inline' });
const page = await readFile('src/atelier.html', 'utf8');
await writeFile('personnage.html', page.replace('/*JEU*/', () => outputFiles[0].text));
