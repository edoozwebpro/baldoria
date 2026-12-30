// Entre la page et l'ordinateur : recopie tout ce que le jeu retient dans le fichier de sauvegarde, et le reprend s'il est plus récent.
const { contextBridge, ipcRenderer } = require('electron'), DATE = 'appli.date', NOTRE = /^kermesse\./;
const ranger = o => JSON.stringify(Object.fromEntries(Object.entries(o).filter(([k, v]) => NOTRE.test(k) && typeof v === 'string').sort(([a], [b]) => a < b ? -1 : 1))), tout = () => ranger({ ...localStorage });
let garde = '{}';
{
  const s = ipcRenderer.sendSync('lire'), locale = +localStorage.getItem(DATE) || 0;
  if (s && (s.date > locale || tout() === '{}')) { // nouvel ordinateur, données effacées, ou fichier venu d'ailleurs
    for (const k of Object.keys(JSON.parse(tout()))) localStorage.removeItem(k); for (const [k, v] of Object.entries(JSON.parse(ranger(s.donnees)))) localStorage.setItem(k, v); localStorage.setItem(DATE, s.date);
  }
  if (s) garde = ranger(s.donnees); // ce qui n'avait pas eu le temps d'être écrit le sera tout de suite
}
function sauver() { const t = tout(); if (t === garde || t === '{}') return; const date = ipcRenderer.sendSync('garder', JSON.parse(t)); if (date) { garde = t; localStorage.setItem(DATE, date); } }
setInterval(sauver, 4000); addEventListener('pagehide', sauver);
contextBridge.exposeInMainWorld('appli', { dossier: () => ipcRenderer.send('dossier'), ecran: basculer => ipcRenderer.sendSync('ecran', !!basculer), sauver });
