// Les panneaux du décor sont dessinés avec la police du site : on l'attend un instant, puis on démarre.
const font = Promise.all(['italic 800 86px "Barlow Condensed"', '700 52px "Barlow Condensed"'].map(f => document.fonts.load(f))).catch(() => {});
Promise.race([font, new Promise(r => setTimeout(r, 2500))]).then(() => import('./course.js'));
