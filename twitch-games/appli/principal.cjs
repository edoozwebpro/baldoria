// L'application Windows : la même page que dans le navigateur, dans sa propre fenêtre, avec une sauvegarde dans un vrai fichier.
const { app, BrowserWindow, Menu, dialog, ipcMain, powerSaveBlocker, session, shell } = require('electron'), path = require('node:path'), fs = require('node:fs'), { pathToFileURL, fileURLToPath } = require('node:url');

const NOM = 'Chat Perché', ANCIEN = 'La Kermesse du chat'; app.setName(NOM);
app.commandLine.appendSwitch('force_high_performance_gpu'); // sur un portable, la vraie carte graphique
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
for (const s of ['disable-renderer-backgrounding', 'disable-background-timer-throttling', 'disable-backgrounding-occluded-windows']) app.commandLine.appendSwitch(s); // la course continue même cachée derrière OBS
if (process.env.KERMESSE_ESSAI) app.setPath('userData', path.join(process.env.KERMESSE_ESSAI, 'donnees')); // pour les tests

const JEU = path.join(__dirname, 'jeu'), chezNous = url => { try { return path.resolve(fileURLToPath(url)).toLowerCase().startsWith((JEU + path.sep).toLowerCase()); } catch { return false; } }; // on compare des dossiers, pas des adresses : accents et parenthèses s'y écrivent de plusieurs façons
const documents = () => process.env.KERMESSE_ESSAI || app.getPath('documents'), dossier = () => path.join(documents(), NOM), fichier = () => path.join(dossier(), 'sauvegarde.json'), avant = () => path.join(dossier(), 'sauvegarde précédente.json'), anciennes = () => path.join(dossier(), 'Anciennes sauvegardes');
const lireFichier = f => { try { const s = JSON.parse(fs.readFileSync(f, 'utf8')); return s && s.date > 0 && s.donnees && typeof s.donnees === 'object' ? s : null; } catch { return null; } };
const copies = () => { try { return fs.readdirSync(anciennes()).filter(f => /^\d{4}-\d\d-\d\d\.json$/.test(f)).sort(); } catch { return []; } };
// Si la sauvegarde est abîmée, on prend celle d'avant, sinon la copie la plus récente qui se lit.
const lire = () => lireFichier(fichier()) || lireFichier(avant()) || copies().reverse().map(f => lireFichier(path.join(anciennes(), f))).find(Boolean) || null;
function ecrire(donnees) { // d'abord à côté, puis à la place de l'ancienne : une coupure de courant n'abîme rien
  const date = Date.now(), jour = new Date(date).toLocaleDateString('sv'), copie = path.join(anciennes(), jour + '.json'), tmp = fichier() + '.tmp'; fs.mkdirSync(anciennes(), { recursive: true });
  const saine = lireFichier(fichier()); if (saine) fs.copyFileSync(fichier(), avant());
  if (!fs.existsSync(copie) && saine) { fs.copyFileSync(fichier(), copie); for (const f of copies().slice(0, -20)) fs.rmSync(path.join(anciennes(), f)); } // une copie par jour, les vingt dernières
  fs.writeFileSync(tmp, JSON.stringify({ kermesse: 'sauvegarde', date, donnees })); fs.renameSync(tmp, fichier()); return date;
}
// Le jeu a changé de nom : la première fois, on recopie les sauvegardes de l'ancien dossier. L'ancien n'est ni modifié ni effacé.
function demenager() {
  const vieux = path.join(documents(), ANCIEN); if (fs.existsSync(dossier()) || !fs.existsSync(vieux)) return;
  const tmp = dossier() + '.tmp', copier = (de, vers) => { fs.mkdirSync(vers, { recursive: true }); for (const f of fs.readdirSync(de, { withFileTypes: true })) if (f.isDirectory()) copier(path.join(de, f.name), path.join(vers, f.name)); else if (/\.json$/.test(f.name)) fs.copyFileSync(path.join(de, f.name), path.join(vers, f.name)); }; // fichier par fichier : la copie toute faite de Node se trompe parfois avec les accents sous Windows
  try { fs.rmSync(tmp, { recursive: true, force: true }); copier(vieux, tmp); fs.renameSync(tmp, dossier()); } catch { /* « lire » ira chercher dans l'ancien dossier */ }
}
const lireAncien = () => lireFichier(path.join(documents(), ANCIEN, 'sauvegarde.json'));
const permis = e => chezNous(e.senderFrame?.url);
let prevenu = false;
ipcMain.on('lire', e => { e.returnValue = permis(e) ? lire() || lireAncien() : null; });
ipcMain.on('garder', (e, donnees) => {
  let date = 0; if (permis(e) && donnees && typeof donnees === 'object') try { date = ecrire(donnees); } catch (x) { if (!prevenu) { prevenu = true; dialog.showMessageBox({ type: 'warning', title: NOM, message: 'La sauvegarde n’a pas pu être écrite.', detail: `Le jeu continue normalement. Vérifie qu’il reste de la place, et que ce dossier est accessible :\n${dossier()}\n\n${x.message}` }); } }
  e.returnValue = date; // une seule fois : la page attend cette réponse
});
ipcMain.on('dossier', e => { if (permis(e)) { fs.mkdirSync(dossier(), { recursive: true }); shell.openPath(dossier()); } });

ipcMain.on('ecran', (e, basculer) => { // plein écran : la page demande où on en est, ou change
  let plein = !!fenetre?.isFullScreen(); if (basculer && permis(e)) { plein = !plein; fenetre.setFullScreen(plein); } e.returnValue = plein;
});

let fenetre = null;
function ouvrir() {
  Menu.setApplicationMenu(null); fenetre = new BrowserWindow({ width: 1600, height: 900, minWidth: 900, minHeight: 560, show: false, backgroundColor: '#17131a', title: NOM, icon: path.join(__dirname, 'icone.png'), webPreferences: { preload: path.join(__dirname, 'pont.cjs'), contextIsolation: true, sandbox: true, nodeIntegration: false, backgroundThrottling: false } });
  const w = fenetre.webContents; fenetre.maximize(); fenetre.show(); fenetre.loadURL(pathToFileURL(path.join(JEU, 'course.html')).href); powerSaveBlocker.start('prevent-display-sleep');
  // Seules les pages du jeu s'ouvrent ici ; les autres liens vont dans le navigateur.
  const dehors = url => { if (/^https:\/\//.test(url)) shell.openExternal(url); }; w.setWindowOpenHandler(({ url }) => { dehors(url); return { action: 'deny' }; }); w.on('will-navigate', (e, url) => { if (!chezNous(url)) { e.preventDefault(); dehors(url); } });
  w.on('before-input-event', (e, k) => { if (k.type !== 'keyDown') return; if (k.key === 'F11') { e.preventDefault(); if (!k.isAutoRepeat) fenetre.setFullScreen(!fenetre.isFullScreen()); } }); // Échap appartient au jeu : c'est la pause
  fenetre.on('page-title-updated', e => e.preventDefault()); // toujours le même titre : OBS retrouve la fenêtre, course ou quiz
  w.on('render-process-gone', (e, d) => { if (d.reason !== 'clean-exit') w.reload(); });
  let sur = false; fenetre.on('close', async e => { // pas de fermeture par accident en pleine course
    if (sur) return; e.preventDefault(); const encours = await Promise.race([w.executeJavaScript("['survol', 'compte', 'course'].includes(window.course?.state) || (typeof current === 'object' && !!current)").catch(() => false), new Promise(r => setTimeout(r, 1000))]);
    if (encours && dialog.showMessageBoxSync(fenetre, { type: 'question', buttons: ['Rester', 'Quitter'], defaultId: 0, cancelId: 0, title: NOM, message: 'Une partie est en cours. Quitter quand même ?' }) === 0) return; sur = true; fenetre.close();
  });
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (fenetre) { if (fenetre.isMinimized()) fenetre.restore(); fenetre.focus(); } });
  app.whenReady().then(() => { demenager(); session.defaultSession.setPermissionRequestHandler((w, p, ok) => ok(false)); ouvrir(); }); app.on('window-all-closed', () => app.quit());
}
