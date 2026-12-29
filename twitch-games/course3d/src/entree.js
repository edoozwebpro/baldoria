// Les panneaux du décor sont dessinés avec la police du site : on l'attend un instant, puis on démarre.
const font = Promise.all(['86px "Bowlby One"', '800 52px Rubik'].map(f => document.fonts.load(f))).catch(() => {});
Promise.race([font, new Promise(r => setTimeout(r, 2500))]).then(() => import('./course.js'));
