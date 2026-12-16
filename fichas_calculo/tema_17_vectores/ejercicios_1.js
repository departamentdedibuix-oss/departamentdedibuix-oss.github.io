'use strict';
/* HEXAPISTA · minijuego de infoGEOMETRIA³ᴰ · pistas de canicas sobre losetas hexagonales
   Módulo autónomo: new Function('API', src)(API) → { open, close } */
const VERSION_HP = '1.0';
const THREE = (typeof API !== 'undefined' && API && API.THREE) || null;
let LANG = (typeof API !== 'undefined' && API && API.lang) || 'es';
if (!['es', 'va', 'en'].includes(LANG)) LANG = 'es';

/* ---------- medidas (mm, Z arriba) ---------- */
const HEX = 600;              // entre caras
const HR = HEX / 2;           // apotema (300)
const RV = HEX / Math.sqrt(3);// radio a vértices (346,4)
const LV = 150;               // altura de un nivel
const TILE_T = 30;            // grosor de la loseta
const BR = 58;                // radio de la canica
const PZ = 105;               // altura del centro de la canica en una boca (sobre la base del nivel)
const G = 19620;              // gravedad de juego (2 g: aspecto de juguete)
const K57 = 5 / 7;            // esfera que rueda
const FR = 0.0125 * G;        // rozamiento de rodadura (mm/s²)
const VMAX = 5200;
const DT = 1 / 120;           // paso fijo
const D6 = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]];
const SQ3 = Math.sqrt(3);
const cellX = (q, r) => HEX * (q + r / 2);
const cellY = (q, r) => HEX * (r * SQ3 / 2);
const ckey = (q, r) => q + ',' + r;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const ease = t => t * t * (3 - 2 * t);
function worldToCell(x, y) {
  const rf = y / (HEX * SQ3 / 2), qf = x / HEX - rf / 2;
  // redondeo cúbico
  let xq = qf, zr = rf, yc = -xq - zr;
  let rx = Math.round(xq), rz = Math.round(zr), ry = Math.round(yc);
  const dx = Math.abs(rx - xq), dy = Math.abs(ry - yc), dz = Math.abs(rz - zr);
  if (dx > dy && dx > dz) rx = -ry - rz; else if (dy <= dz) rz = -rx - ry;
  return [rx, rz];
}
/* tablero: 11 × 9 celdas en «rectángulo» */
const BOARD = [];
const BOARD_SET = new Set();
for (let r = -4; r <= 4; r++) for (let c = -5; c <= 5; c++) {
  const q = c - Math.floor(r / 2); BOARD.push([q, r]); BOARD_SET.add(ckey(q, r));
}
const onBoard = (q, r) => BOARD_SET.has(ckey(q, r));

/* ---------- generador aleatorio con semilla ---------- */
function RNG(seed) {
  let s = (seed >>> 0) || 1;
  const f = () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  f.int = (a, b) => a + Math.floor(f() * (b - a + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  return f;
}

/* ---------- textos (es / va / en) ---------- */
const TX = {
  title: ['HEXAPISTA', 'HEXAPISTA', 'HEXATRACK'],
  sub: ['Pistas de canicas sobre losetas hexagonales', 'Pistes de bales sobre rajoles hexagonals', 'Marble runs on hexagonal tiles'],
  m_retos: ['Retos', 'Reptes', 'Challenges'],
  m_retos_d: ['12 pistas con piezas contadas. Gana estrellas.', '12 pistes amb peces comptades. Guanya estreles.', '12 tracks with counted pieces. Earn stars.'],
  m_sorp: ['Sorpréndeme', 'Sorprén-me', 'Surprise me'],
  m_sorp_d: ['Una pista al azar que arranca sola. ¡Mira y aprende!', 'Una pista a l\'atzar que arranca sola. Mira i aprén!', 'A random track that starts by itself. Watch and learn!'],
  m_libre: ['Libre', 'Lliure', 'Free build'],
  m_libre_d: ['Construye sin límites, prueba y guarda.', 'Construeix sense límits, prova i guarda.', 'Build without limits, test and save.'],
  m_carr: ['Carrera', 'Carrera', 'Race'],
  m_carr_d: ['Tres canicas. Apuesta por la que llegará antes.', 'Tres bales. Aposta per la que arribarà abans.', 'Three marbles. Bet on the one that arrives first.'],
  pause: ['Pausa', 'Pausa', 'Pause'], restart: ['Reiniciar', 'Reiniciar', 'Restart'], camera: ['Cámara', 'Càmera', 'Camera'],
  sound: ['Sonido', 'So', 'Sound'], music: ['Música', 'Música', 'Music'], keys: ['Teclas', 'Tecles', 'Keys'],
  full: ['Pantalla completa', 'Pantalla completa', 'Full screen'], exit: ['Salir', 'Eixir', 'Exit'], menu: ['Menú', 'Menú', 'Menu'],
  lang: ['Idioma', 'Idioma', 'Language'],
  t_pause: ['Pausa / continuar (P)', 'Pausa / continuar (P)', 'Pause / resume (P)'],
  t_restart: ['Reinicia: vuelve al editor con las canicas recogidas (R con la pista en marcha). Mantén Mayús para empezar el reto de cero.', 'Reinicia: torna a l\'editor amb les bales recollides (R amb la pista en marxa). Mantín Maj per a començar el repte de zero.', 'Restart: back to the editor with the marbles collected (R while running). Hold Shift to reset the whole challenge.'],
  t_camera: ['Cambia la cámara (C): editor · seguimiento · a bordo de la canica', 'Canvia la càmera (C): editor · seguiment · a bord de la bala', 'Switch camera (C): editor · follow · riding the marble'],
  t_sound: ['Sonido de efectos sí/no', 'So d\'efectes sí/no', 'Sound effects on/off'],
  t_music: ['Música suave sí/no (M)', 'Música suau sí/no (M)', 'Soft music on/off (M)'],
  t_keys: ['Muestra u oculta la tarjeta de teclas (H)', 'Mostra o amaga la targeta de tecles (H)', 'Show or hide the key card (H)'],
  t_full: ['Pantalla completa sí/no (F)', 'Pantalla completa sí/no (F)', 'Full screen on/off (F)'],
  t_exit: ['Cierra el juego y vuelve al programa', 'Tanca el joc i torna al programa', 'Close the game and return to the program'],
  t_menu: ['Vuelve al menú de modos', 'Torna al menú de modes', 'Back to the mode menu'],
  t_lang: ['Cambia el idioma', 'Canvia l\'idioma', 'Change the language'],
  go: ['¡Ya!', 'Ja!', 'Go!'], ready: ['¿Listo?', 'Preparat?', 'Ready?'],
  reto: ['Reto', 'Repte', 'Challenge'], level: ['Nivel', 'Nivell', 'Level'],
  metas: ['Metas', 'Metes', 'Goals'], marbles: ['Canicas', 'Bales', 'Marbles'], pieces: ['Piezas', 'Peces', 'Pieces'],
  points: ['PUNTOS', 'PUNTS', 'POINTS'], record: ['RÉCORD', 'RÈCORD', 'HIGH SCORE'], time: ['Tiempo', 'Temps', 'Time'],
  newrec: ['¡NUEVO RÉCORD!', 'NOU RÈCORD!', 'NEW HIGH SCORE!'],
  build: ['CONSTRUYE', 'CONSTRUEIX', 'BUILD'], running: ['EN MARCHA', 'EN MARXA', 'RUNNING'],
  launch: ['Soltar canicas', 'Soltar bales', 'Release marbles'],
  t_launch: ['Suelta las canicas de los lanzadores (Espacio)', 'Solta les bales dels llançadors (Espai)', 'Release the marbles from the launchers (Space)'],
  back_edit: ['Volver a construir', 'Tornar a construir', 'Back to building'],
  t_back_edit: ['Recoge las canicas y vuelve al editor (R)', 'Recull les bales i torna a l\'editor (R)', 'Collect the marbles and go back to the editor (R)'],
  won: ['¡RETO SUPERADO!', 'REPTE SUPERAT!', 'CHALLENGE COMPLETE!'],
  fail: ['¡Casi!', 'Quasi!', 'So close!'],
  again: ['Otra vez', 'Una altra vegada', 'Again'], next: ['Siguiente', 'Següent', 'Next'],
  t_again: ['Repite este reto', 'Repeteix aquest repte', 'Play this challenge again'],
  t_next: ['Pasa al reto siguiente', 'Passa al repte següent', 'Go to the next challenge'],
  t_exitcard: ['Vuelve al menú', 'Torna al menú', 'Back to the menu'],
  fix: ['Arreglar la pista', 'Arreglar la pista', 'Fix the track'],
  t_fix: ['Vuelve al editor; la pieza del fallo queda marcada en rojo', 'Torna a l\'editor; la peça de l\'error queda marcada en roig', 'Back to the editor; the failing piece stays marked in red'],
  why_stop: ['La canica se ha parado aquí: le falta pendiente (baja un nivel antes).', 'La bala s\'ha parat ací: li falta pendent (baixa un nivell abans).', 'The marble stopped here: it needs more slope (drop a level before).'],
  why_fall: ['La canica se ha salido aquí: la boca no casa con ninguna pieza.', 'La bala s\'ha eixit ací: la boca no casa amb cap peça.', 'The marble fell off here: this opening does not match any piece.'],
  why_crash: ['La canica ha chocado aquí.', 'La bala ha xocat ací.', 'The marble crashed here.'],
  why_loop: ['¡Le falta velocidad para el looping! Necesita v² ≥ g·r arriba.', 'Li falta velocitat per al looping! Necessita v² ≥ g·r dalt.', 'Not enough speed for the loop! It needs v² ≥ g·r at the top.'],
  why_jump: ['El salto no ha caído en la cesta: más velocidad o cambia la distancia.', 'El salt no ha caigut a la cistella: més velocitat o canvia la distància.', 'The jump missed the basket: more speed or change the distance.'],
  why_time: ['Ha llegado demasiado pronto: necesitas más de {n} s.', 'Ha arribat massa prompte: necessites més de {n} s.', 'It arrived too soon: you need more than {n} s.'],
  why_metas: ['Faltan metas por recibir canica.', 'Falten metes per rebre bala.', 'Some goals did not get a marble.'],
  why_pieces: ['Has usado demasiadas piezas (máximo {n}).', 'Has usat massa peces (màxim {n}).', 'Too many pieces used (max {n}).'],
  st1: ['Llega a todas las metas', 'Arriba a totes les metes', 'Reach every goal'],
  st2: ['Ninguna canica perdida', 'Cap bala perduda', 'No marble lost'],
  st3: ['Con las piezas justas ({n})', 'Amb les peces justes ({n})', 'With just {n} pieces'],
  bd_meta: ['Metas', 'Metes', 'Goals'], bd_marb: ['Canicas a meta', 'Bales a meta', 'Marbles home'], bd_eff: ['Piezas justas', 'Peces justes', 'Efficiency'], bd_time: ['Tiempo', 'Temps', 'Time'], bd_total: ['Total', 'Total', 'Total'],
  leg_ok: ['Boca que encaja', 'Boca que encaixa', 'Matching opening'],
  leg_open: ['Cabo suelto', 'Cap solt', 'Loose end'],
  leg_err: ['Aquí falló', 'Ací ha fallat', 'Failed here'],
  leg_lock: ['Pieza fija del reto', 'Peça fixa del repte', 'Fixed piece'],
  seed: ['Semilla', 'Llavor', 'Seed'],
  other: ['Otra pista', 'Una altra pista', 'Another track'], t_other: ['Genera otra pista al azar (N)', 'Genera una altra pista a l\'atzar (N)', 'Generate another random track (N)'],
  edit_this: ['Editar esta pista', 'Editar aquesta pista', 'Edit this track'], t_edit_this: ['Copia esta pista al modo Libre para cambiarla', 'Copia aquesta pista al mode Lliure per a canviar-la', 'Copy this track to Free build to change it'],
  save: ['Guardar', 'Guardar', 'Save'], load: ['Abrir', 'Obrir', 'Open'], clear: ['Vaciar', 'Buidar', 'Clear'],
  t_save: ['Guarda la pista en un archivo .json (y en este navegador)', 'Guarda la pista en un arxiu .json (i en aquest navegador)', 'Save the track to a .json file (and in this browser)'],
  t_load: ['Abre una pista guardada en archivo .json', 'Obri una pista guardada en arxiu .json', 'Open a track saved as .json'],
  t_clear: ['Quita todas las piezas', 'Lleva totes les peces', 'Remove every piece'],
  bet: ['¿Qué canica ganará?', 'Quina bala guanyarà?', 'Which marble will win?'],
  bet_hint: ['Mira la pista: altura → velocidad. Pulsa 1, 2 o 3 y apuesta.', 'Mira la pista: altura → velocitat. Prem 1, 2 o 3 i aposta.', 'Read the track: height → speed. Press 1, 2 or 3 to bet.'],
  red: ['Roja', 'Roja', 'Red'], blue: ['Azul', 'Blava', 'Blue'], gold: ['Oro', 'Or', 'Gold'],
  winner: ['Gana', 'Guanya', 'Winner'], youwin: ['¡Acertaste!', 'Has encertat!', 'You got it!'], youlose: ['¡Fallaste!', 'Has fallat!', 'Missed!'],
  round: ['Ronda', 'Ronda', 'Round'], race_end: ['FIN DE LA CARRERA', 'FI DE LA CARRERA', 'RACE OVER'], hits: ['Aciertos', 'Encerts', 'Hits'], streak: ['Racha', 'Ratxa', 'Streak'],
  lock: ['Bloqueado: supera el reto anterior', 'Bloquejat: supera el repte anterior', 'Locked: beat the previous challenge'],
  choose: ['Elige un reto', 'Tria un repte', 'Choose a challenge'],
  geo_rot: ['Giro de 60° · 6 giros = 360° (hexágono regular)', 'Gir de 60° · 6 girs = 360° (hexàgon regular)', '60° turn · 6 turns = 360° (regular hexagon)'],
  geo_lv: ['Nivel {n} · altura {h} mm', 'Nivell {n} · altura {h} mm', 'Level {n} · height {h} mm'],
  phys: ['altura → velocidad', 'altura → velocitat', 'height → speed'],
  holdpiece: ['Clic: colocar · R/rueda: girar 60° · Q/E: nivel · clic derecho: soltar', 'Clic: col·locar · R/roda: girar 60° · Q/E: nivell · clic dret: soltar', 'Click: place · R/wheel: rotate 60° · Q/E: level · right click: drop'],
  railhint: ['Raíl: pasa el ratón cerca de un cabo suelto; une con la pieza de enfrente (1-3 celdas)', 'Rail: passa el ratolí prop d\'un cap solt; uneix amb la peça d\'enfront (1-3 cel·les)', 'Rail: hover near a loose end; it joins the piece in front (1-3 cells)'],
  nomore: ['No quedan piezas de este tipo', 'No queden peces d\'aquest tipus', 'No pieces of this type left'],
  occupied: ['Celda ocupada', 'Cel·la ocupada', 'Cell taken'],
  fixedp: ['Esta pieza es fija en el reto', 'Aquesta peça és fixa en el repte', 'This piece is fixed in this challenge'],
  k_title: ['TECLAS Y RATÓN', 'TECLES I RATOLÍ', 'KEYS AND MOUSE'],
  restore: ['Restaurar posición', 'Restaurar posició', 'Restore position'], t_restore: ['Devuelve la tarjeta a su sitio inicial', 'Torna la targeta al seu lloc inicial', 'Put the card back in its initial place'],
  hide: ['Ocultar', 'Amagar', 'Hide'],
  cams: [['Editor', 'Seguimiento', 'A bordo'], ['Editor', 'Seguiment', 'A bord'], ['Editor', 'Follow', 'On board']],
  speed: ['velocidad', 'velocitat', 'speed'],
  hand: ['Mano', 'Mà', 'Hand'], t_hand: ['Mano: sin pieza. Pasa por encima de una pieza para girarla (R), cambiar su nivel (Q/E) o quitarla (Supr)', 'Mà: sense peça. Passa per damunt d\'una peça per a girar-la (R), canviar-ne el nivell (Q/E) o llevar-la (Supr)', 'Hand: no piece held. Hover a piece to rotate (R), change level (Q/E) or delete it (Del)'],
  undo: ['Deshacer', 'Desfer', 'Undo'], t_undo: ['Deshace el último cambio (Ctrl+Z)', 'Desfà l\'últim canvi (Ctrl+Z)', 'Undo the last change (Ctrl+Z)'],
  combo: ['Combo', 'Combo', 'Combo'],
  inf: ['∞', '∞', '∞'],
  free_goal: ['Construye y suelta canicas. Todo vale.', 'Construeix i solta bales. Tot val.', 'Build and release marbles. Anything goes.'],
  surprise_goal: ['Pista sorpresa · mira cómo baja', 'Pista sorpresa · mira com baixa', 'Surprise track · watch it go'],
  racebtn: ['¡Salida!', 'Eixida!', 'Start!'], t_racebtn: ['Suelta las tres canicas a la vez', 'Solta les tres bales alhora', 'Release the three marbles at once'],
  needbet: ['Primero apuesta (1, 2 o 3)', 'Primer aposta (1, 2 o 3)', 'Bet first (1, 2 or 3)'],
  stars: ['Estrellas', 'Estreles', 'Stars'],
  saved: ['Pista guardada', 'Pista guardada', 'Track saved'], loaded: ['Pista abierta', 'Pista oberta', 'Track opened'],
  minT: ['Más de {n} s', 'Més de {n} s', 'Over {n} s'], maxP: ['Máx. {n} piezas', 'Màx. {n} peces', 'Max {n} pieces'],
  touchtip: ['En el panel táctil: toca la celda para colocar; botones «Girar», «Subir», «Bajar» abajo', 'En el panell tàctil: toca la cel·la per a col·locar; botons «Girar», «Pujar», «Baixar» avall', 'On touch screens: tap a cell to place; «Rotate», «Up», «Down» buttons below'],
  k_space: ['Espacio', 'Espai', 'Space'],
  rot: ['Girar', 'Girar', 'Rotate'], up: ['Subir', 'Pujar', 'Up'], down: ['Bajar', 'Baixar', 'Down'], del: ['Quitar', 'Llevar', 'Delete'],
  t_rot: ['Gira la pieza 60° (R o rueda)', 'Gira la peça 60° (R o roda)', 'Rotate the piece 60° (R or wheel)'],
  t_up: ['Sube un nivel: +150 mm (E)', 'Puja un nivell: +150 mm (E)', 'One level up: +150 mm (E)'],
  t_down: ['Baja un nivel: −150 mm (Q)', 'Baixa un nivell: −150 mm (Q)', 'One level down: −150 mm (Q)'],
  t_del: ['Quita la pieza señalada (Supr)', 'Lleva la peça assenyalada (Supr)', 'Delete the hovered piece (Del)'],
};
const L = k => { const v = TX[k]; if (!v) return k; return v[LANG === 'va' ? 1 : LANG === 'en' ? 2 : 0]; };
const Lf = (k, o) => L(k).replace(/\{(\w+)\}/g, (_, n) => o[n]);

/* ---------- piezas ---------- */
const PDEF = {
  lanz: { n: ['Lanzador', 'Llançador', 'Launcher'], d: ['Guarda 1-3 canicas y las suelta con Espacio', 'Guarda 1-3 bales i les solta amb Espai', 'Holds 1-3 marbles, releases them with Space'], col: 0xff9127 },
  recta: { n: ['Recta', 'Recta', 'Straight'], d: ['Entra por una cara y sale por la opuesta', 'Entra per una cara i ix per l\'oposada', 'In one side, out the opposite side'], col: 0xd9d3c7 },
  c120: { n: ['Curva suave', 'Corba suau', 'Wide curve'], d: ['Sale dos caras más allá: gira 60°', 'Ix dues cares més enllà: gira 60°', 'Exits two sides along: turns 60°'], col: 0xd9d3c7 },
  c60: { n: ['Curva cerrada', 'Corba tancada', 'Tight curve'], d: ['Sale por la cara de al lado: gira 120°', 'Ix per la cara del costat: gira 120°', 'Exits the next side: turns 120°'], col: 0xd9d3c7 },
  rampa: { n: ['Rampa', 'Rampa', 'Ramp'], d: ['Recta que baja un nivel (150 mm): gana velocidad', 'Recta que baixa un nivell (150 mm): guanya velocitat', 'Straight that drops one level (150 mm): gains speed'], col: 0xd9d3c7 },
  cruce: { n: ['Cruce', 'Encreuament', 'Crossing'], d: ['Dos rectas que se cruzan sin mezclarse', 'Dues rectes que s\'encreuen sense mesclar-se', 'Two straights crossing without mixing'], col: 0xc8674f },
  union: { n: ['Unión', 'Unió', 'Junction'], d: ['Dos entradas, una salida', 'Dues entrades, una eixida', 'Two inputs, one output'], col: 0xc8674f },
  bif: { n: ['Bifurcador', 'Bifurcador', 'Switch'], d: ['Balancín: una canica a un lado y la siguiente al otro', 'Balancí: una bala a un costat i la següent a l\'altre', 'Rocker: one marble left, the next one right'], col: 0xc8674f },
  rail: { n: ['Raíl', 'Rail', 'Rail'], d: ['Puente entre dos losetas separadas 1-3 celdas, con desnivel', 'Pont entre dues rajoles separades 1-3 cel·les, amb desnivell', 'Bridge between tiles 1-3 cells apart, with a slope'], col: 0xa9b0b6 },
  meta: { n: ['Meta', 'Meta', 'Goal'], d: ['Recoge la canica, cuenta y celebra', 'Recull la bala, compta i celebra', 'Catches the marble, counts and celebrates'], col: 0xe2b94f },
  embudo: { n: ['Embudo', 'Embut', 'Vortex'], d: ['Espiral que baja dos niveles girando (hélice)', 'Espiral que baixa dos nivells girant (hèlix)', 'Spiral dropping two levels (helix)'], col: 0xff9127 },
  salto: { n: ['Salto', 'Salt', 'Jump'], d: ['Rampa de salto: la canica vuela en parábola', 'Rampa de salt: la bala vola en paràbola', 'Kicker: the marble flies in a parabola'], col: 0xff9127 },
  cesta: { n: ['Cesta', 'Cistella', 'Catcher'], d: ['Recoge canicas que caen del aire (radio 250 mm)', 'Recull bales que cauen de l\'aire (radi 250 mm)', 'Catches marbles falling from the air (250 mm radius)'], col: 0xff9127 },
  loop: { n: ['Looping', 'Looping', 'Loop'], d: ['Vuelta vertical: arriba necesita v² ≥ g·r', 'Volta vertical: dalt necessita v² ≥ g·r', 'Vertical loop: at the top it needs v² ≥ g·r'], col: 0xff9127 },
  turbo: { n: ['Impulsor', 'Impulsor', 'Booster'], d: ['Acelera la canica hacia la flecha', 'Accelera la bala cap a la fletxa', 'Speeds the marble up towards the arrow'], col: 0xff9127 },
};
const PORDER = ['lanz', 'recta', 'c120', 'c60', 'rampa', 'rail', 'cruce', 'union', 'bif', 'embudo', 'salto', 'cesta', 'loop', 'turbo', 'meta'];
const PN = t => PDEF[t].n[LANG === 'va' ? 1 : LANG === 'en' ? 2 : 0];
const PD = t => PDEF[t].d[LANG === 'va' ? 1 : LANG === 'en' ? 2 : 0];

/* ================= trazado de piezas (curvas 3D locales) ================= */
const U6 = f => [Math.cos(f * Math.PI / 3), Math.sin(f * Math.PI / 3)];
const FM = f => { const u = U6(f); return [u[0] * HR, u[1] * HR]; };
const STEP = 18; // mm entre muestras

function bez3(p0, p1, p2, p3, t) {
  const a = 1 - t;
  return [0, 1, 2].map(i => a * a * a * p0[i] + 3 * a * a * t * p1[i] + 3 * a * t * t * p2[i] + t * t * t * p3[i]);
}
function polyLen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2]); return L; }
function sampleFn(fn, approxLen) {
  const n = Math.max(4, Math.ceil(approxLen / STEP)); const out = [];
  for (let i = 0; i <= n; i++) out.push(fn(i / n));
  return out;
}
function zEase(za, zb) { return t => za + (zb - za) * ease(t); }

function pLine(fa, fb, za, zb) {
  const A = FM(fa), B = FM(fb), zf = zEase(za, zb);
  return sampleFn(t => [lerp(A[0], B[0], t), lerp(A[1], B[1], t), zf(t)], HEX);
}
function pArc(fa, fb, za, zb) {
  const A = FM(fa), B = FM(fb), ua = U6(fa), ub = U6(fb);
  // centro: intersección de las rectas de cara (perpendiculares a la normal)
  const pa = [-ua[1], ua[0]], pb = [-ub[1], ub[0]];
  const det = pa[0] * (-pb[1]) - pa[1] * (-pb[0]);
  const dx = B[0] - A[0], dy = B[1] - A[1];
  const s = (dx * (-pb[1]) - dy * (-pb[0])) / det;
  const C = [A[0] + pa[0] * s, A[1] + pa[1] * s];
  const R = Math.hypot(A[0] - C[0], A[1] - C[1]);
  let a0 = Math.atan2(A[1] - C[1], A[0] - C[0]), a1 = Math.atan2(B[1] - C[1], B[0] - C[0]);
  let d = a1 - a0; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
  const zf = zEase(za, zb);
  return sampleFn(t => [C[0] + R * Math.cos(a0 + d * t), C[1] + R * Math.sin(a0 + d * t), zf(t)], Math.abs(d) * R);
}
function pFace(fa, fb, za, zb) { return ((fb - fa + 6) % 6 === 3) ? pLine(fa, fb, za, zb) : pArc(fa, fb, za, zb); }

const PORT = (f, dh) => ({ port: { f, dh: dh || 0 } });
const TERM = t => ({ term: t });
const _lpCache = {};
function localPaths(type) {
  if (_lpCache[type]) return _lpCache[type];
  const Z0 = PZ, Z1 = PZ + LV, Z2 = PZ + 2 * LV;
  let P = [];
  switch (type) {
    case 'lanz': P = [{ pts: sampleFn(t => [lerp(-150, HR, t), 0, Z0 + 40 * (1 - ease(t))], 450), a: TERM('wall'), b: PORT(0) }]; break;
    case 'recta': P = [{ pts: pLine(0, 3, Z0, Z0), a: PORT(0), b: PORT(3) }]; break;
    case 'c120': P = [{ pts: pArc(0, 2, Z0, Z0), a: PORT(0), b: PORT(2) }]; break;
    case 'c60': P = [{ pts: pArc(0, 1, Z0, Z0), a: PORT(0), b: PORT(1), fr: 1.4 }]; break;
    case 'rampa': P = [{ pts: pLine(0, 3, Z1, Z0), a: PORT(0, 1), b: PORT(3) }]; break;
    case 'turbo': P = [{ pts: pLine(0, 3, Z0, Z0), a: PORT(0), b: PORT(3), boost: 1 }]; break;
    case 'cruce': P = [{ pts: pLine(0, 3, Z0, Z0), a: PORT(0), b: PORT(3) }, { pts: pLine(1, 4, Z0, Z0), a: PORT(1), b: PORT(4) }]; break;
    case 'union': P = [{ pts: pArc(1, 3, Z0, Z0), a: PORT(1), b: PORT(3) }, { pts: pArc(5, 3, Z0, Z0), a: PORT(5), b: PORT(3) }]; break;
    case 'bif': P = [{ pts: pArc(0, 2, Z0, Z0), a: PORT(0), b: PORT(2) }, { pts: pArc(0, 4, Z0, Z0), a: PORT(0), b: PORT(4) }]; break;
    case 'meta': for (let f = 0; f < 6; f++) { const A = FM(f); P.push({ pts: sampleFn(t => [A[0] * (1 - t), A[1] * (1 - t), Z0 - 12 * ease(t)], HR), a: PORT(f), b: TERM('meta'), meta: 1 }); } break;
    case 'cesta': P = [{ pts: sampleFn(t => [lerp(0, -HR, t), 0, Z0 + 46 * (1 - ease(t))], HR), a: TERM('catch'), b: PORT(3) }]; break;
    case 'salto': {
      const rk = 420, ang = 42 * Math.PI / 180, xs = -HR + rk * Math.sin(ang);
      const pts = [];
      const L1 = HR - xs; const n1 = Math.ceil(L1 / STEP);
      for (let i = 0; i <= n1; i++) pts.push([lerp(HR, xs, i / n1), 0, Z0]);
      const n2 = Math.ceil(rk * ang / STEP);
      for (let i = 1; i <= n2; i++) { const a = ang * i / n2; pts.push([xs - rk * Math.sin(a), 0, Z0 + rk * (1 - Math.cos(a))]); }
      P = [{ pts, a: PORT(0), b: TERM('air') }]; break;
    }
    case 'embudo': {
      const ZH = Z2, r0 = 236, r1 = 62, th0 = Math.PI / 2, turns = 2.75, th1 = th0 + turns * 2 * Math.PI, zs0 = ZH - 22, zs1 = Z0 + 64;
      const pts = [];
      const e1 = sampleFn(t => bez3([HR, 0, ZH], [HR - 160, 0, ZH], [140, r0, zs0], [0, r0, zs0], t), 380);
      pts.push(...e1);
      const sp = sampleFn(t => { const th = lerp(th0, th1, t), r = lerp(r0, r1, t); return [r * Math.cos(th), r * Math.sin(th), lerp(zs0, zs1, t)]; }, turns * 2 * Math.PI * 140);
      pts.push(...sp.slice(1));
      const pe = sp[sp.length - 1];
      const ex = sampleFn(t => bez3(pe, [pe[0], pe[1] - 70, pe[2] - 20], [-90, 0, Z0], [-150, 0, Z0], t), 200);
      pts.push(...ex.slice(1));
      pts.push(...sampleFn(t => [lerp(-150, -HR, t), 0, Z0], 150).slice(1));
      P = [{ pts, a: PORT(0, 2), b: PORT(3), fr: 2.0, vcap: 1050, funnel: { r0, r1, zs0, zs1 }, segs: [e1.length - 1, e1.length - 1 + sp.length - 1] }]; break;
    }
    case 'loop': {
      const rL = 150, w = 172, pts = [], ups = [], al = [];
      const n1 = 18;
      for (let i = 0; i <= n1; i++) { const t = i / n1; pts.push([lerp(HR, 0, t), -w / 2 * ease(t), Z0]); ups.push([0, 0, 1]); al.push(NaN); }
      const n2 = Math.ceil(2 * Math.PI * rL / 14);
      for (let i = 1; i <= n2; i++) {
        const f = 2 * Math.PI * i / n2, y = -w / 2 + w * ease(i / n2);
        const p = [-rL * Math.sin(f), y, Z0 + rL * (1 - Math.cos(f))];
        pts.push(p); const c = [0, y, Z0 + rL]; const l = Math.hypot(c[0] - p[0], c[2] - p[2]) || 1;
        ups.push([(c[0] - p[0]) / l, 0, (c[2] - p[2]) / l]); al.push(f);
      }
      for (let i = 1; i <= n1; i++) { const t = i / n1; pts.push([lerp(0, -HR, t), w / 2 * (1 - ease(t)), Z0]); ups.push([0, 0, 1]); al.push(NaN); }
      P = [{ pts, a: PORT(0), b: PORT(3), ups, alpha: al, rL }]; break;
    }
  }
  _lpCache[type] = P;
  return P;
}
/* bocas de cada pieza (para encajes y marcas) */
function portsOf(type) {
  const s = new Map();
  for (const p of localPaths(type)) for (const e of [p.a, p.b]) if (e.port) s.set(e.port.f + ':' + e.port.dh, e.port);
  return [...s.values()];
}
/* altura extra que ocupa la pieza (soportes) */
const PIECE_TOP = { embudo: 2, rampa: 1, loop: 2 };

/* ================= mundo: piezas colocadas → curvas del mundo ================= */
function xform(p, rot, cx, cy, cz) {
  const a = rot * Math.PI / 3, c = Math.cos(a), s = Math.sin(a);
  return [cx + p[0] * c - p[1] * s, cy + p[0] * s + p[1] * c, cz + p[2]];
}
function portKey(q, r, F, L) { return q + ',' + r + ',' + F + ',' + L; }
function partnerKey(q, r, F, L) { const d = D6[F]; return portKey(q + d[0], r + d[1], (F + 3) % 6, L); }
function portWorld(q, r, F, L) { const u = U6(F); return [cellX(q, r) + u[0] * HR, cellY(q, r) + u[1] * HR, L * LV + PZ]; }

function mkPath(pts, extra) {
  const n = pts.length, X = new Float64Array(n), Y = new Float64Array(n), Z = new Float64Array(n), C = new Float64Array(n);
  for (let i = 0; i < n; i++) { X[i] = pts[i][0]; Y[i] = pts[i][1]; Z[i] = pts[i][2]; if (i) C[i] = C[i - 1] + Math.hypot(X[i] - X[i - 1], Y[i] - Y[i - 1], Z[i] - Z[i - 1]); }
  return Object.assign({ X, Y, Z, C, len: C[n - 1], n }, extra);
}
/* layout = { pieces:[{t,q,r,rot,lv,n,fixed}], rails:[{a:[q,r,F], b:[q,r,F]}] } */
function railLevels(layout, rl) {
  const find = (q, r, F) => {
    const pc = layout.pieces.find(p => p.q === q && p.r === r); if (!pc) return null;
    for (const po of portsOf(pc.t)) if ((po.f + pc.rot) % 6 === F) return pc.lv + po.dh;
    return null;
  };
  return [find(rl.a[0], rl.a[1], rl.a[2]), find(rl.b[0], rl.b[1], rl.b[2])];
}
function buildWorld(layout) {
  const W = { pieces: [], paths: [], ends: [], catchers: [], cells: new Map(), launchers: [] };
  layout.pieces.forEach((pc, i) => {
    const cx = cellX(pc.q, pc.r), cy = cellY(pc.q, pc.r), cz = pc.lv * LV;
    const wp = { src: pc, idx: i, t: pc.t, q: pc.q, r: pc.r, rot: pc.rot, lv: pc.lv, cx, cy, cz, paths: [] };
    W.pieces.push(wp); W.cells.set(ckey(pc.q, pc.r), wp);
    for (const lp of localPaths(pc.t)) {
      const pts = lp.pts.map(p => xform(p, pc.rot, cx, cy, cz));
      const ends = [lp.a, lp.b].map(e => e.port ? { port: 1, F: (e.port.f + pc.rot) % 6, L: pc.lv + e.port.dh } : { term: e.term });
      ends.forEach(e => { if (e.port) e.key = portKey(pc.q, pc.r, e.F, e.L); });
      const path = mkPath(pts, { piece: i, ends, fr: lp.fr || 1, boost: lp.boost || 0, vcap: lp.vcap || 0, alpha: lp.alpha || null, rL: lp.rL || 0, meta: lp.meta || 0, local: lp });
      path.id = W.paths.length; W.paths.push(path); wp.paths.push(path.id);
    }
    if (pc.t === 'cesta') W.catchers.push({ x: cx, y: cy, z: cz + PZ + 150, r: 250, piece: i, kind: 'cesta', path: wp.paths[0] });
    if (pc.t === 'meta') W.catchers.push({ x: cx, y: cy, z: cz + PZ + 40, r: 170, piece: i, kind: 'meta' });
    if (pc.t === 'lanz') W.launchers.push(wp);
  });
  // raíles
  W.rails = [];
  (layout.rails || []).forEach((rl, k) => {
    const [La, Lb] = railLevels(layout, rl);
    if (La == null || Lb == null) return;
    const A = portWorld(rl.a[0], rl.a[1], rl.a[2], La), B = portWorld(rl.b[0], rl.b[1], rl.b[2], Lb);
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const pts = sampleFn(t => [lerp(A[0], B[0], t), lerp(A[1], B[1], t), A[2] + (B[2] - A[2]) * (t < 0.5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t)) * 1], len);
    // pendiente suave en los extremos (tangente horizontal) y recta en el centro
    for (let i = 0; i < pts.length; i++) { const t = i / (pts.length - 1); pts[i][2] = A[2] + (B[2] - A[2]) * railZ(t); }
    const pidx = layout.pieces.length + k;
    const ends = [{ rail: 1, key: portKey(rl.a[0], rl.a[1], rl.a[2], La) }, { rail: 1, key: portKey(rl.b[0], rl.b[1], rl.b[2], Lb) }];
    const path = mkPath(pts, { piece: pidx, ends, fr: 1, boost: 0, vcap: 0, alpha: null, rail: k });
    path.id = W.paths.length; W.paths.push(path);
    W.rails.push({ src: rl, idx: pidx, path: path.id, A, B, La, Lb });
  });
  // conexiones
  const byKey = new Map(), railByKey = new Map();
  for (const p of W.paths) p.ends.forEach((e, ei) => {
    if (e.port) { if (!byKey.has(e.key)) byKey.set(e.key, []); byKey.get(e.key).push([p.id, ei]); }
    if (e.rail) { if (!railByKey.has(e.key)) railByKey.set(e.key, []); railByKey.get(e.key).push([p.id, ei]); }
  });
  W.conn = new Map();
  for (const p of W.paths) p.ends.forEach((e, ei) => {
    let c = [];
    if (e.port) {
      const [q, r, F, Lq] = e.key.split(',').map(Number);
      c = (byKey.get(partnerKey(q, r, F, Lq)) || []).slice();
      c.push(...(railByKey.get(e.key) || []));
    } else if (e.rail) c = (byKey.get(e.key) || []).slice();
    W.conn.set(p.id * 2 + ei, c);
  });
  return W;
}
function railZ(t) { // perfil de raíl: arranque y llegada horizontales, centro con pendiente constante
  const k = 0.18;
  if (t <= 0) return 0; if (t >= 1) return 1;
  // integral de una pendiente trapezoidal
  const m = 1 / (1 - k);
  if (t < k) return m * t * t / (2 * k);
  if (t > 1 - k) { const u = 1 - t; return 1 - m * u * u / (2 * k); }
  return m * (k / 2 + (t - k));
}
/* estado de cada boca para el editor: 'ok' | 'open' */
function portStatus(W) {
  const out = [];
  for (const wp of W.pieces) {
    const seen = new Set();
    for (const pid of wp.paths) {
      const p = W.paths[pid];
      p.ends.forEach((e, ei) => {
        if (!e.port || seen.has(e.key)) return; seen.add(e.key);
        const ok = (W.conn.get(pid * 2 + ei) || []).length > 0;
        const pos = portWorld(wp.q, wp.r, e.F, e.L);
        out.push({ piece: wp.idx, key: e.key, F: e.F, L: e.L, ok, meta: wp.t === 'meta', pos });
      });
    }
  }
  return out;
}

/* ================= simulación determinista (paso fijo 120 Hz) ================= */
const MCOL = { steel: 0xcfd6dc, red: 0xe0463a, blue: 0x3f86e8, gold: 0xf2b630, glass: 0x9fe3d6, violet: 0xa27bf0 };
function pathAt(p, s, out) {
  const C = p.C; let lo = 0, hi = p.n - 1;
  if (s <= 0) { out[0] = p.X[0]; out[1] = p.Y[0]; out[2] = p.Z[0]; out[3] = 0; return 0; }
  if (s >= p.len) { const k = p.n - 1; out[0] = p.X[k]; out[1] = p.Y[k]; out[2] = p.Z[k]; out[3] = k - 1; return k - 1; }
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (C[m] <= s) lo = m; else hi = m; }
  const t = (s - C[lo]) / (C[hi] - C[lo] || 1);
  out[0] = p.X[lo] + (p.X[hi] - p.X[lo]) * t; out[1] = p.Y[lo] + (p.Y[hi] - p.Y[lo]) * t; out[2] = p.Z[lo] + (p.Z[hi] - p.Z[lo]) * t; out[3] = lo;
  return lo;
}
function segDir(p, i) {
  const j = Math.min(i + 1, p.n - 1), k = j === i ? i - 1 : i;
  const dx = p.X[j] - p.X[k], dy = p.Y[j] - p.Y[k], dz = p.Z[j] - p.Z[k], l = Math.hypot(dx, dy, dz) || 1;
  return [dx / l, dy / l, dz / l];
}
function Sim(W, opts) {
  opts = opts || {};
  const S = { W, t: 0, marbles: [], events: [], metaHits: new Map(), state: new Map(), queue: [], done: false, fails: [], firstFail: null, timeMax: opts.timeMax || 120 };
  const tmp = [0, 0, 0, 0];
  S.release = function () {
    let k = 0;
    for (const L of W.launchers) {
      const n = L.src.n || 1, cols = L.src.cols || null;
      for (let i = 0; i < n; i++) S.queue.push({ t: S.t + i * 0.85, L, col: cols ? cols[i % cols.length] : (['steel', 'glass', 'violet'][i % 3]), id: k++ });
    }
    S.queue.sort((a, b) => a.t - b.t || a.id - b.id);
    S.total = S.queue.length;
  };
  function enter(m, pid, end, over, speed) {
    const p = W.paths[pid];
    m.path = pid;
    if (end === 0) { m.s = Math.min(over, p.len); m.v = Math.abs(speed); } else { m.s = Math.max(p.len - over, 0); m.v = -Math.abs(speed); }
    m.piece = p.piece;
    S.events.push({ e: 'enter', m: m.id, piece: p.piece, col: m.col, v: Math.abs(speed) });
  }
  function toAir(m, reason) {
    const p = W.paths[m.path];
    const i = pathAt(p, m.s, tmp); const d = segDir(p, i);
    const sg = m.v >= 0 ? 1 : -1;
    m.mode = 'air'; m.px = tmp[0]; m.py = tmp[1]; m.pz = tmp[2];
    m.vx = d[0] * m.v; m.vy = d[1] * m.v; m.vz = d[2] * m.v;
    m.airFrom = p.piece; m.airReason = reason; m.airT = 0;
    S.events.push({ e: 'air', m: m.id, piece: p.piece, reason });
  }
  function lose(m, reason, piece, pos) {
    m.mode = 'lost'; m.lostReason = reason; m.lostPiece = piece;
    const f = { reason, piece, pos: pos || [m.px, m.py, m.pz], t: S.t, m: m.id };
    S.fails.push(f); if (!S.firstFail) S.firstFail = f;
    S.events.push({ e: 'lost', m: m.id, piece, reason });
  }
  function exitEnd(m, end, over) {
    const p = W.paths[m.path], e = p.ends[end];
    const speed = Math.abs(m.v);
    if (e.term === 'meta') { m.mode = 'done'; m.metaPiece = p.piece; S.metaHits.set(p.piece, (S.metaHits.get(p.piece) || 0) + 1); m.doneT = S.t; S.events.push({ e: 'meta', m: m.id, piece: p.piece, col: m.col }); return; }
    if (e.term === 'air') { m.s = end ? p.len : 0; toAir(m, 'jump'); S.events.push({ e: 'jump', m: m.id, piece: p.piece }); return; }
    if (e.term === 'wall' || e.term === 'catch') { m.s = end ? p.len : 0; m.v = -m.v * 0.35; S.events.push({ e: 'bump', m: m.id, piece: p.piece }); return; }
    const c = W.conn.get(m.path * 2 + end) || [];
    if (!c.length) { m.s = end ? p.len : 0; toAir(m, 'fall'); return; }
    let pick = c[0];
    if (c.length > 1) {
      const pc = W.paths[c[0][0]].piece; const st = S.state.get(pc) || 0;
      pick = c[st % c.length]; S.state.set(pc, st + 1);
      S.events.push({ e: 'switch', piece: pc, st: st + 1 });
    }
    S.events.push({ e: 'clac', m: m.id, piece: W.paths[pick[0]].piece, v: speed });
    enter(m, pick[0], pick[1], over, speed * 0.992);
  }
  function stepRail(m) {
    let p = W.paths[m.path];
    const i = pathAt(p, m.s, tmp);
    const dz = (p.Z[i + 1] - p.Z[i]) / ((p.C[i + 1] - p.C[i]) || 1);
    let a = -G * K57 * dz;
    const fr = FR * p.fr;
    if (p.boost) { if (m.v * p.boost < 4300) a += 16000 * p.boost; }
    if (Math.abs(m.v) > 1e-6) a -= Math.sign(m.v) * fr; else if (Math.abs(a) <= fr) a = 0; else a -= Math.sign(a) * fr;
    a -= 0.00004 * m.v * Math.abs(m.v);
    const v0 = m.v;
    m.v += a * DT;
    if (v0 !== 0 && Math.sign(m.v) !== Math.sign(v0) && Math.abs(G * K57 * dz) <= fr) m.v = 0;
    if (p.vcap && Math.abs(m.v) > p.vcap) m.v = Math.sign(m.v) * (p.vcap + (Math.abs(m.v) - p.vcap) * 0.9);
    if (Math.abs(m.v) > VMAX) m.v = Math.sign(m.v) * VMAX;
    m.s += m.v * DT;
    // looping: ¿se despega?
    if (p.alpha) {
      const al = p.alpha[i];
      if (al === al && al > 0.6 && al < 2 * Math.PI - 0.6) {
        if (m.v * m.v / p.rL + G * Math.cos(al) < 0) { toAir(m, 'loop'); return; }
      }
    }
    let guard = 0;
    while (m.mode === 'rail' && (m.s > p.len || m.s < 0) && guard++ < 6) {
      if (m.s > p.len) exitEnd(m, 1, m.s - p.len); else exitEnd(m, 0, -m.s);
      p = W.paths[m.path];
    }
    if (m.mode !== 'rail') return;
    pathAt(W.paths[m.path], m.s, tmp); m.px = tmp[0]; m.py = tmp[1]; m.pz = tmp[2];
    if (Math.abs(m.v) < 30) { m.slowT += DT; if (m.slowT > 3) lose(m, 'stop', W.paths[m.path].piece); } else m.slowT = 0;
  }
  function stepAir(m) {
    const z0 = m.pz;
    m.vz -= G * DT; m.px += m.vx * DT; m.py += m.vy * DT; m.pz += m.vz * DT; m.airT += DT;
    if (m.vz < 0) for (const c of W.catchers) {
      if (z0 >= c.z && m.pz <= c.z && Math.hypot(m.px - c.x, m.py - c.y) <= c.r) {
        S.events.push({ e: 'catch', m: m.id, piece: c.piece, kind: c.kind });
        if (c.kind === 'meta') { m.mode = 'done'; m.metaPiece = c.piece; S.metaHits.set(c.piece, (S.metaHits.get(c.piece) || 0) + 1); m.doneT = S.t; S.events.push({ e: 'meta', m: m.id, piece: c.piece, col: m.col }); return; }
        m.mode = 'rail'; enter(m, c.path, 0, 0, Math.max(500, Math.hypot(m.vx, m.vy) * 0.35)); m.slowT = 0; return;
      }
    }
    // choque con losetas/piezas
    const [cq, cr] = worldToCell(m.px, m.py);
    const wp = W.cells.get(ckey(cq, cr));
    if (wp && !(wp.idx === m.airFrom && m.airT < 0.25)) {
      const top = wp.cz + TILE_T + BR * 0.9;
      if (m.pz < top) { lose(m, m.airReason === 'jump' ? 'jump' : m.airReason === 'loop' ? 'loop' : 'crash', m.airReason === 'fall' ? m.airFrom : (m.airReason === 'jump' ? m.airFrom : wp.idx)); return; }
    }
    if (m.pz <= BR) { m.pz = BR; lose(m, m.airReason === 'jump' ? 'jump' : m.airReason === 'loop' ? 'loop' : 'fall', m.airFrom); }
  }
  S.step = function () {
    S.t += DT;
    while (S.queue.length && S.queue[0].t <= S.t + 1e-9) {
      const q = S.queue.shift();
      const m = { id: S.marbles.length, col: q.col, mode: 'rail', slowT: 0, launcher: q.L.idx, born: S.t };
      S.marbles.push(m);
      enter(m, q.L.paths[0], 0, 0, 1500);
      S.events.push({ e: 'launch', m: m.id, piece: q.L.idx });
      pathAt(W.paths[m.path], m.s, tmp); m.px = tmp[0]; m.py = tmp[1]; m.pz = tmp[2];
    }
    for (const m of S.marbles) {
      if (m.mode === 'rail') stepRail(m); else if (m.mode === 'air') stepAir(m);
    }
    if (!S.done && !S.queue.length && S.marbles.length && S.marbles.every(m => m.mode === 'done' || m.mode === 'lost')) { S.done = true; S.endT = S.t; S.events.push({ e: 'end' }); }
    if (!S.done && S.t > S.timeMax) { for (const m of S.marbles) if (m.mode === 'rail' || m.mode === 'air') lose(m, 'stop', m.piece); S.done = true; S.endT = S.t; S.events.push({ e: 'end' }); }
  };
  S.runToEnd = function (maxT) { let g = 0; const lim = (maxT || S.timeMax) / DT + 10; while (!S.done && g++ < lim) S.step(); S.events.length = 0; return S; };
  return S;
}

/* ================= retos ================= */
const P_ = (t, q, r, rot, lv, x) => Object.assign({ t, q, r, rot, lv }, x || {});
const RETOS = [
  { n: ['Recta y meta', 'Recta i meta', 'Straight to goal'],
    h: ['Une el lanzador con la meta con rectas.', 'Uneix el llançador amb la meta amb rectes.', 'Join the launcher and the goal with straights.'],
    fixed: [P_('lanz', -2, 0, 0, 0, { n: 1 }), P_('meta', 1, 0, 0, 0)], inv: { recta: 2 }, par: 2,
    sol: { pieces: [P_('recta', -1, 0, 0, 0), P_('recta', 0, 0, 0, 0)] } },
  { n: ['Primera curva', 'Primera corba', 'First curve'],
    h: ['Una curva suave gira 60°: la canica sale dos caras más allá.', 'Una corba suau gira 60°: la bala ix dues cares més enllà.', 'A wide curve turns 60°: the marble exits two sides along.'],
    fixed: [P_('lanz', -2, -1, 0, 0, { n: 1 }), P_('meta', 0, 0, 0, 0)], inv: { recta: 1, c120: 1, c60: 1 }, par: 2,
    sol: { pieces: [P_('recta', -1, -1, 0, 0), P_('c120', 0, -1, 1, 0)] } },
  { n: ['Baja un nivel', 'Baixa un nivell', 'Drop a level'],
    h: ['Cada rampa baja 150 mm. La altura se convierte en velocidad.', 'Cada rampa baixa 150 mm. L\'altura es converteix en velocitat.', 'Each ramp drops 150 mm. Height turns into speed.'],
    fixed: [P_('lanz', -3, 0, 0, 2, { n: 1 }), P_('meta', 1, 0, 0, 0)], inv: { recta: 2, rampa: 2 }, par: 3,
    sol: { pieces: [P_('rampa', -2, 0, 3, 1), P_('rampa', -1, 0, 3, 0), P_('recta', 0, 0, 0, 0)] } },
  { n: ['El cruce', 'L\'encreuament', 'The crossing'],
    h: ['Dos canicas, dos metas. Sus caminos se cruzan en el centro.', 'Dues bales, dues metes. Els seus camins s\'encreuen al centre.', 'Two marbles, two goals. Their paths cross in the middle.'],
    fixed: [P_('lanz', -2, 0, 0, 0, { n: 1 }), P_('meta', 2, 0, 0, 0), P_('lanz', 0, -2, 1, 0, { n: 1 }), P_('meta', 0, 2, 0, 0)], inv: { recta: 4, cruce: 1 }, par: 5,
    sol: { pieces: [P_('recta', -1, 0, 0, 0), P_('recta', 1, 0, 0, 0), P_('recta', 0, -1, 1, 0), P_('recta', 0, 1, 1, 0), P_('cruce', 0, 0, 0, 0)] } },
  { n: ['El bifurcador', 'El bifurcador', 'The switch'],
    h: ['El balancín manda una canica a cada lado. Dos metas.', 'El balancí envia una bala a cada costat. Dues metes.', 'The rocker sends one marble to each side. Two goals.'],
    fixed: [P_('lanz', -2, 0, 0, 0, { n: 2 }), P_('meta', -1, 2, 0, 0), P_('meta', 1, -2, 0, 0)], inv: { bif: 1, recta: 3, c120: 2 }, par: 3,
    sol: { pieces: [P_('bif', -1, 0, 3, 0), P_('recta', -1, 1, 1, 0), P_('recta', 0, -1, 2, 0)] } },
  { n: ['Dos lanzadores, una meta', 'Dos llançadors, una meta', 'Two launchers, one goal'],
    h: ['La unión junta dos caminos en uno. La meta quiere 2 canicas.', 'La unió ajunta dos camins en un. La meta vol 2 bales.', 'The junction merges two paths. The goal wants 2 marbles.'],
    fixed: [P_('lanz', -3, 1, 0, 0, { n: 1 }), P_('lanz', -3, -1, 0, 0, { n: 1 }), P_('meta', 1, 0, 0, 0, { need: 2 })], inv: { recta: 3, c120: 2, union: 1 }, par: 6,
    sol: { pieces: [P_('recta', -2, 1, 0, 0), P_('recta', -2, -1, 0, 0), P_('recta', -1, -1, 0, 0), P_('c120', -1, 1, 3, 0), P_('c120', 0, -1, 1, 0), P_('union', 0, 0, 3, 0)] } },
  { n: ['El raíl largo', 'El rail llarg', 'The long rail'],
    h: ['Elige «Raíl» y pasa el ratón junto a la salida del lanzador: salta el hueco bajando.', 'Tria «Rail» i passa el ratolí al costat de l\'eixida del llançador: salta el buit baixant.', 'Pick «Rail» and hover next to the launcher exit: bridge the gap going down.'],
    fixed: [P_('lanz', -3, 0, 0, 3, { n: 1 }), P_('meta', 2, 0, 0, 0)], inv: { rail: 1, recta: 2, rampa: 1 }, par: 3, block: [[-2, 0], [-1, 0]],
    sol: { pieces: [P_('recta', 0, 0, 0, 0), P_('recta', 1, 0, 0, 0)], rails: [{ a: [-3, 0, 0], b: [0, 0, 3] }] } },
  { n: ['Tres canicas, tres metas', 'Tres bales, tres metes', 'Three marbles, three goals'],
    h: ['Dos balancines encadenados. ¿Qué camino lleva cada canica?', 'Dos balancins encadenats. Quin camí porta cada bala?', 'Two chained rockers. Which way does each marble go?'],
    fixed: [P_('lanz', -3, 0, 0, 0, { n: 3 }), P_('meta', -2, 2, 0, 0), P_('meta', 1, -2, 0, 0), P_('meta', 0, -3, 0, 0)], inv: { bif: 2, recta: 3, c120: 2 }, par: 4,
    sol: { pieces: [P_('bif', -2, 0, 3, 0), P_('recta', -2, 1, 1, 0), P_('recta', -1, -1, 2, 0), P_('bif', 0, -2, 2, 0)] } },
  { n: ['Con solo cinco piezas', 'Amb només cinc peces', 'Only five pieces'],
    h: ['Hay mucha distancia: los raíles saltan celdas. Máximo 5 piezas.', 'Hi ha molta distància: els rails salten cel·les. Màxim 5 peces.', 'Long way: rails skip cells. Five pieces at most.'],
    fixed: [P_('lanz', -4, -2, 0, 3, { n: 1 }), P_('meta', 1, 1, 0, 0)], inv: { rail: 2, c120: 2, recta: 2, rampa: 2 }, par: 5, maxP: 5,
    sol: { pieces: [P_('c120', -1, -2, 1, 1), P_('c120', -1, 1, 4, 0), P_('recta', 0, 1, 0, 0)], rails: [{ a: [-4, -2, 0], b: [-1, -2, 3] }, { a: [-1, -2, 1], b: [-1, 1, 4] }] } },
  { n: ['El embudo', 'L\'embut', 'The vortex'],
    h: ['El embudo baja dos niveles girando en hélice. Sale por la cara opuesta a la entrada.', 'L\'embut baixa dos nivells girant en hèlix. Ix per la cara oposada a l\'entrada.', 'The vortex drops two levels spinning in a helix. It exits opposite the entrance.'],
    fixed: [P_('lanz', -3, 0, 0, 2, { n: 1 }), P_('meta', 1, -2, 0, 0)], inv: { embudo: 1, c120: 2, recta: 2, rampa: 2 }, par: 3,
    sol: { pieces: [P_('embudo', -2, 0, 3, 0), P_('c120', -1, 0, 3, 0), P_('recta', 0, -1, 2, 0)] } },
  { n: ['El salto', 'El salt', 'The jump'],
    h: ['Hay un foso. El impulsor da velocidad, el salto vuela en parábola y la cesta la recoge.', 'Hi ha un fossat. L\'impulsor dona velocitat, el salt vola en paràbola i la cistella la replega.', 'There is a pit. The booster gives speed, the jump flies a parabola, the catcher collects.'],
    fixed: [P_('lanz', -4, 0, 0, 0, { n: 2 }), P_('meta', 2, 0, 0, 0)], inv: { turbo: 1, salto: 1, cesta: 1, recta: 2 }, par: 4, block: [[-1, 0]],
    sol: { pieces: [P_('turbo', -3, 0, 3, 0), P_('salto', -2, 0, 3, 0), P_('cesta', 0, 0, 3, 0), P_('recta', 1, 0, 0, 0)] } },
  { n: ['Gran final: el looping', 'Gran final: el looping', 'Grand final: the loop'],
    h: ['Looping + más de 10 s. Arriba del rizo la canica necesita v² ≥ g·r.', 'Looping + més de 10 s. Dalt del rínxol la bala necessita v² ≥ g·r.', 'Loop + over 10 s. At the top the marble needs v² ≥ g·r.'],
    fixed: [P_('lanz', -4, -2, 0, 6, { n: 2 }), P_('meta', 3, 0, 0, 0), P_('loop', 1, -2, 3, 0, { fixed: 1 })], inv: { embudo: 3, turbo: 1, recta: 3, c120: 3, rampa: 2 }, par: 7, minT: 10,
    sol: { pieces: [P_('embudo', -3, -2, 3, 4), P_('embudo', -2, -2, 3, 2), P_('embudo', -1, -2, 3, 0), P_('turbo', 0, -2, 3, 0), P_('c120', 2, -2, 1, 0), P_('recta', 2, -1, 1, 0), P_('c120', 2, 0, 4, 0)] } },
];
function retoLayout(R, withSol) {
  const pieces = R.fixed.map(p => Object.assign({}, p, { fixed: 1 }));
  const rails = [];
  if (withSol && R.sol) { pieces.push(...R.sol.pieces.map(p => Object.assign({}, p))); rails.push(...(R.sol.rails || []).map(r => ({ a: r.a.slice(), b: r.b.slice() }))); }
  return { pieces, rails };
}
function evalReto(R, layout, S) {
  const metas = layout.pieces.map((p, i) => [p, i]).filter(([p]) => p.t === 'meta');
  const metasOK = metas.every(([p, i]) => (S.metaHits.get(i) || 0) >= (p.need || 1));
  const allHome = S.marbles.length > 0 && S.marbles.every(m => m.mode === 'done');
  const used = layout.pieces.filter(p => !p.fixed).length + (layout.rails || []).length;
  const tEnd = Math.max(0, ...S.marbles.filter(m => m.mode === 'done').map(m => m.doneT - (m.born || 0)));
  const timeOK = !R.minT || tEnd >= R.minT;
  const piecesOK = !R.maxP || used <= R.maxP;
  const ok = metasOK && timeOK && piecesOK;
  let stars = 0; if (ok) { stars = 1; if (allHome) stars++; if (used <= R.par) stars++; }
  let why = null;
  if (!ok) {
    if (S.firstFail) why = { k: S.firstFail.reason === 'stop' ? 'why_stop' : S.firstFail.reason === 'loop' ? 'why_loop' : S.firstFail.reason === 'jump' ? 'why_jump' : S.firstFail.reason === 'crash' ? 'why_crash' : 'why_fall', piece: S.firstFail.piece, pos: S.firstFail.pos };
    else if (!metasOK) why = { k: 'why_metas' };
    else if (!timeOK) why = { k: 'why_time', n: R.minT };
    else why = { k: 'why_pieces', n: R.maxP };
  }
  const home = S.marbles.filter(m => m.mode === 'done').length;
  const pts = ok ? { meta: metas.length * 500, marb: home * 300, eff: Math.round(1000 * Math.min(1, R.par / Math.max(1, used))), time: Math.round(Math.min(tEnd, 30) * 20), stars: stars * 1000 } : null;
  if (pts) pts.total = pts.meta + pts.marb + pts.eff + pts.time + pts.stars;
  return { ok, stars, metasOK, allHome, used, tEnd, timeOK, piecesOK, why, pts, home };
}

/* ================= generador de pistas (semilla) ================= */
function genWalk(rng, st, occ, pieces, rails, opt) {
  // st = {q,r,h,L}; devuelve true si acaba en meta
  let cur = Object.assign({}, st);
  let steps = 0, sinceDrop = 0;
  const free = (q, r) => onBoard(q, r) && !occ.has(ckey(q, r)) && (!opt.band || (r >= opt.band[0] && r <= opt.band[1]));
  const put = (p) => { pieces.push(p); occ.add(ckey(p.q, p.r)); };
  const maxSteps = opt.maxSteps || 12;
  while (steps < maxSteps) {
    const n = [cur.q + D6[cur.h][0], cur.r + D6[cur.h][1]];
    const e = (cur.h + 3) % 6;
    const ahead2 = [n[0] + D6[cur.h][0], n[1] + D6[cur.h][1]];
    if (!free(n[0], n[1])) return false;
    // ¿terminar?
    const wantEnd = steps >= (opt.minSteps || 6) && (opt.endX == null || cellX(n[0], n[1]) >= opt.endX) && rng() < (opt.endX != null ? 1 : 0.35);
    const nextFree = free(ahead2[0], ahead2[1]);
    if (wantEnd || !nextFree && steps >= 3) { put(P_('meta', n[0], n[1], 0, cur.L)); return true; }
    const opts = [];
    const allowedH = opt.headings || [0, 1, 2, 3, 4, 5];
    const ok = h => allowedH.includes(h);
    opts.push(['recta', 3]);
    if (cur.L >= 1) opts.push(['rampa', 2 + sinceDrop]);
    if (cur.L >= 2 && !opt.noEmb && rng() < 0.6) opts.push(['embudo', opt.embW != null ? opt.embW : 2]);
    if (cur.L >= 1) opts.push(['rail', 2 + sinceDrop * 0.5]);
    if (ok((e + 2) % 6) || ok((e + 4) % 6)) opts.push(['c120', 3]);
    if (!opt.band && (ok((e + 1) % 6) || ok((e + 5) % 6))) opts.push(['c60', 1]);
    if (!opt.noLoop && cur.L <= 1 && steps >= 1) opts.push(['loop', opt.loopW != null ? opt.loopW : 1.4]);
    if (!opt.noJump && steps >= 1) opts.push(['salto', opt.jumpW != null ? opt.jumpW : 1.2]);
    if (opt.bif && opt.bif.left > 0 && steps >= 1) opts.push(['bif', 2.5]);
    if (opt.lastSpecial === steps - 1) { for (const o of opts) if (['loop', 'salto', 'embudo', 'bif'].includes(o[0])) o[1] = 0; }
    let tot = opts.reduce((a, o) => a + o[1], 0), x = rng() * tot, kind = opts[0][0];
    for (const o of opts) { x -= o[1]; if (x <= 0) { kind = o[0]; break; } }
    if (kind === 'recta') { put(P_('recta', n[0], n[1], e % 3, cur.L)); cur.q = n[0]; cur.r = n[1]; sinceDrop++; }
    else if (kind === 'rampa') { put(P_('rampa', n[0], n[1], e, cur.L - 1)); cur.q = n[0]; cur.r = n[1]; cur.L--; sinceDrop = 0; }
    else if (kind === 'embudo') { put(P_('embudo', n[0], n[1], e, cur.L - 2)); cur.q = n[0]; cur.r = n[1]; cur.L -= 2; sinceDrop = 0; opt.lastSpecial = steps; }
    else if (kind === 'c120' || kind === 'c60') {
      const k = kind === 'c120' ? 2 : 1;
      const choices = [];
      if (ok((e + k) % 6)) choices.push([e, (e + k) % 6]);
      if (ok((e - k + 6) % 6)) choices.push([(e - k + 6) % 6, (e - k + 6) % 6]);
      const c = rng.pick(choices);
      put(P_(kind, n[0], n[1], c[0], cur.L)); cur.q = n[0]; cur.r = n[1]; cur.h = c[1]; sinceDrop++;
    }
    else if (kind === 'rail') {
      const gap = rng.int(1, 2);
      let okr = true; const cells = [];
      for (let g = 1; g <= gap; g++) { const c = [cur.q + D6[cur.h][0] * g, cur.r + D6[cur.h][1] * g]; if (!free(c[0], c[1])) okr = false; cells.push(c); }
      const t = [cur.q + D6[cur.h][0] * (gap + 1), cur.r + D6[cur.h][1] * (gap + 1)];
      if (!okr || !free(t[0], t[1])) { put(P_('recta', n[0], n[1], e % 3, cur.L)); cur.q = n[0]; cur.r = n[1]; sinceDrop++; }
      else {
        const L2 = cur.L - rng.int(1, Math.min(cur.L, 2));
        cells.forEach(c => occ.add(ckey(c[0], c[1])));
        // pieza de llegada: recta o curva
        let rot = e % 3, h2 = cur.h, kind2 = 'recta';
        if (rng() < 0.45) { const cs = []; if (ok((e + 2) % 6)) cs.push([e, (e + 2) % 6]); if (ok((e + 4) % 6)) cs.push([(e + 4) % 6, (e + 4) % 6]); if (cs.length) { const c = rng.pick(cs); kind2 = 'c120'; rot = c[0]; h2 = c[1]; } }
        put(P_(kind2, t[0], t[1], rot, L2));
        rails.push({ a: [cur.q, cur.r, cur.h], b: [t[0], t[1], e] });
        cur.q = t[0]; cur.r = t[1]; cur.L = L2; cur.h = h2; sinceDrop = 0;
      }
    }
    else if (kind === 'loop' || kind === 'salto') {
      // impulsor + pieza; el salto necesita hueco y cesta
      const c1 = n, c2 = ahead2;
      if (!free(c2[0], c2[1])) { put(P_('recta', n[0], n[1], e % 3, cur.L)); cur.q = n[0]; cur.r = n[1]; sinceDrop++; }
      else if (kind === 'loop') {
        put(P_('turbo', c1[0], c1[1], e, cur.L)); put(P_('loop', c2[0], c2[1], e, cur.L));
        cur.q = c2[0]; cur.r = c2[1]; opt.lastSpecial = steps; sinceDrop = 0;
      } else {
        const gapc = [c2[0] + D6[cur.h][0], c2[1] + D6[cur.h][1]], cc = [gapc[0] + D6[cur.h][0], gapc[1] + D6[cur.h][1]];
        if (!free(gapc[0], gapc[1]) || !free(cc[0], cc[1])) { put(P_('recta', n[0], n[1], e % 3, cur.L)); cur.q = n[0]; cur.r = n[1]; sinceDrop++; }
        else {
          put(P_('turbo', c1[0], c1[1], e, cur.L)); put(P_('salto', c2[0], c2[1], e, cur.L)); occ.add(ckey(gapc[0], gapc[1]));
          put(P_('cesta', cc[0], cc[1], e, cur.L));
          cur.q = cc[0]; cur.r = cc[1]; opt.lastSpecial = steps; sinceDrop = 0;
        }
      }
    }
    else if (kind === 'bif') {
      // ramas a e+2 y e+4
      const p = P_('bif', n[0], n[1], e, cur.L); put(p); opt.bif.left--; opt.bif.count++;
      const b1 = { q: n[0], r: n[1], h: (e + 2) % 6, L: cur.L }, b2 = { q: n[0], r: n[1], h: (e + 4) % 6, L: cur.L };
      const o1 = Object.assign({}, opt, { minSteps: 2, maxSteps: 6, lastSpecial: -5 });
      const ok1 = genWalk(rng, b1, occ, pieces, rails, o1);
      const ok2 = ok1 && genWalk(rng, b2, occ, pieces, rails, Object.assign({}, o1));
      return ok1 && ok2;
    }
    steps++;
  }
  const n = [cur.q + D6[cur.h][0], cur.r + D6[cur.h][1]];
  if (!free(n[0], n[1])) return false;
  put(P_('meta', n[0], n[1], 0, cur.L)); return true;
}
function genSurprise(seed) {
  for (let a = 0; a < 160; a++) {
    const rng = RNG(seed * 7919 + a * 104729 + 13);
    const pieces = [], rails = [], occ = new Set();
    const start = rng.pick(BOARD.filter(([q, r]) => Math.abs(cellX(q, r)) < 2600 && Math.abs(r) <= 3));
    const L0 = rng.int(4, 6);
    const h = rng.int(0, 5);
    pieces.push(P_('lanz', start[0], start[1], h, L0, { n: 1 })); occ.add(ckey(start[0], start[1]));
    const opt = { minSteps: 6, maxSteps: 13, bif: { left: rng() < 0.45 ? 1 : 0, count: 0 }, lastSpecial: -5 };
    if (!genWalk(rng, { q: start[0], r: start[1], h, L: L0 }, occ, pieces, rails, opt)) continue;
    const big = pieces.filter(p => ['embudo', 'loop', 'salto'].includes(p.t)).length;
    const drops = pieces.filter(p => ['rampa', 'embudo'].includes(p.t)).length + rails.length;
    if (pieces.length < 9 || big < 1 || drops < 2) continue;
    pieces[0].n = opt.bif.count ? 2 * opt.bif.count : rng.int(1, 3);
    const lay = { pieces, rails };
    const S = Sim(buildWorld(lay)); S.release(); S.runToEnd(90);
    const metas = pieces.map((p, i) => [p, i]).filter(([p]) => p.t === 'meta');
    if (S.fails.length || !metas.every(([p, i]) => S.metaHits.get(i) >= 1)) continue;
    lay.seed = seed; lay.tries = a; lay.time = S.endT;
    return lay;
  }
  return null;
}
function genRace(seed) {
  const lanesR = [-3, 0, 3], colors = ['red', 'blue', 'gold'];
  for (let a = 0; a < 200; a++) {
    const rng = RNG(seed * 4241 + a * 7727 + 5);
    const pieces = [], rails = [], occ = new Set();
    const L0 = rng.int(3, 4);
    let ok = true;
    const laneOf = [];
    for (let k = 0; k < 3; k++) {
      const r = lanesR[k], q = -5 - Math.floor(r / 2);
      pieces.push(P_('lanz', q, r, 0, L0, { n: 1, cols: [colors[k]], lane: k })); occ.add(ckey(q, r));
      const before = pieces.length;
      const opt = { band: [r - 1, r + 1], headings: [5, 0, 1], minSteps: 5, maxSteps: 16, endX: 2100 + rng.int(0, 1) * 300, noJump: rng() < 0.6, noLoop: rng() < 0.5, embW: 1, lastSpecial: -5 };
      if (!genWalk(rng, { q, r, h: 0, L: L0 }, occ, pieces, rails, opt)) { ok = false; break; }
      for (let i = before - 1; i < pieces.length; i++) laneOf[i] = k;
    }
    if (!ok) continue;
    const lay = { pieces, rails };
    const S = Sim(buildWorld(lay)); S.release(); S.runToEnd(60);
    if (S.fails.length || S.marbles.length !== 3 || !S.marbles.every(m => m.mode === 'done')) continue;
    const times = S.marbles.map(m => m.doneT);
    const sorted = times.slice().sort((x, y) => x - y);
    if (sorted[1] - sorted[0] < 0.12 || sorted[2] - sorted[1] < 0.05) continue;
    lay.seed = seed; lay.times = times; lay.winner = S.marbles[times.indexOf(sorted[0])].col;
    return lay;
  }
  return null;
}

/* ================= constructor de geometría (todo por código, colores por vértice) ================= */
const _cc = {};
function CL(hex, k) { // color lineal, k = factor de claroscuro
  const key = hex + ':' + (k || 1);
  if (_cc[key]) return _cc[key];
  const c = new THREE.Color(hex); if (k) { c.r *= k; c.g *= k; c.b *= k; }
  return (_cc[key] = [c.r, c.g, c.b]);
}
function mixC(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
const NOGLOW = 255;
function GB() { this.p = []; this.n = []; this.c = []; this.g = []; }
GB.prototype.v = function (p, n, c, g) { this.p.push(p[0], p[1], p[2]); this.n.push(n[0], n[1], n[2]); this.c.push(c[0], c[1], c[2]); this.g.push(g); };
GB.prototype.tri = function (a, b, c, col, g) {
  const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
  let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
  const n = [nx, ny, nz]; this.v(a, n, col, g); this.v(b, n, col, g); this.v(c, n, col, g);
};
GB.prototype.quad = function (a, b, c, d, col, g) { this.tri(a, b, c, col, g); this.tri(a, c, d, col, g); };
GB.prototype.squad = function (a, b, c, d, na, nb, nc, nd, ca, cb, cc, cd, g) { // con normales suaves
  const ux = c[0] - a[0], uy = c[1] - a[1], uz = c[2] - a[2], vx = d[0] - b[0], vy = d[1] - b[1], vz = d[2] - b[2];
  const gx = uy * vz - uz * vy, gy = uz * vx - ux * vz, gz = ux * vy - uy * vx;
  if (gx * (na[0] + nc[0]) + gy * (na[1] + nc[1]) + gz * (na[2] + nc[2]) < 0) { // invierte el orden para que la cara mire como su normal
    this.v(a, na, ca, g); this.v(d, nd, cd, g); this.v(c, nc, cc, g); this.v(a, na, ca, g); this.v(c, nc, cc, g); this.v(b, nb, cb, g); return;
  }
  this.v(a, na, ca, g); this.v(b, nb, cb, g); this.v(c, nc, cc, g); this.v(a, na, ca, g); this.v(c, nc, cc, g); this.v(d, nd, cd, g);
};
GB.prototype.geometry = function () {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
  g.setAttribute('pid', new THREE.Float32BufferAttribute(this.g, 1));
  g.computeBoundingSphere();
  return g;
};
GB.prototype.tris = function () { return this.p.length / 9; };
/* prisma hexagonal con chaflán en la arista de arriba */
GB.prototype.hexPrism = function (cx, cy, z0, z1, r, top, side, bev, g, bv, rotOff) {
  bv = bv == null ? 7 : bv; const ro = rotOff == null ? Math.PI / 6 : rotOff;
  const V = (rr, z, i) => [cx + rr * Math.cos(ro + i * Math.PI / 3), cy + rr * Math.sin(ro + i * Math.PI / 3), z];
  const ri = r - bv;
  for (let i = 0; i < 6; i++) {
    const j = (i + 1) % 6;
    this.tri([cx, cy, z1], V(ri, z1, i), V(ri, z1, j), top, g);
    this.quad(V(ri, z1, i), V(r, z1 - bv, i), V(r, z1 - bv, j), V(ri, z1, j), bev, g);
    this.quad(V(r, z1 - bv, i), V(r, z0, i), V(r, z0, j), V(r, z1 - bv, j), side, g);
  }
};
/* columna poligonal con franjas por nivel */
GB.prototype.column = function (cx, cy, z0, z1, r, sides, col, band, g, rot) {
  rot = rot || 0;
  const zs = [z0]; if (band) { for (let z = z0 + LV; z < z1 - 1; z += LV) zs.push(z - 6, z + 6); } zs.push(z1);
  for (let k = 0; k < zs.length - 1; k++) {
    const za = zs[k], zb = zs[k + 1], isBand = band && (k % 2 === 1);
    const rr = isBand ? r - 6 : r, cc = isBand ? band : col;
    for (let i = 0; i < sides; i++) {
      const a0 = rot + i * 2 * Math.PI / sides, a1 = rot + (i + 1) * 2 * Math.PI / sides;
      const p = (a, z) => [cx + rr * Math.cos(a), cy + rr * Math.sin(a), z];
      this.quad(p(a0, za), p(a1, za), p(a1, zb), p(a0, zb), cc, g);
    }
  }
};
GB.prototype.box = function (cx, cy, cz, sx, sy, sz, ang, col, g, topCol) {
  const c = Math.cos(ang || 0), s = Math.sin(ang || 0);
  const P = (x, y, z) => [cx + x * c - y * s, cy + x * s + y * c, cz + z];
  const x = sx / 2, y = sy / 2, z = sz / 2;
  const v = [P(-x, -y, -z), P(x, -y, -z), P(x, y, -z), P(-x, y, -z), P(-x, -y, z), P(x, -y, z), P(x, y, z), P(-x, y, z)];
  const sd = col, dk = mixC(col, [0, 0, 0], 0.25);
  this.quad(v[4], v[5], v[6], v[7], topCol || col, g);
  this.quad(v[0], v[1], v[5], v[4], dk, g); this.quad(v[1], v[2], v[6], v[5], sd, g);
  this.quad(v[2], v[3], v[7], v[6], dk, g); this.quad(v[3], v[0], v[4], v[7], sd, g);
  this.quad(v[3], v[2], v[1], v[0], dk, g);
};
/* torno: profile [[r,z,colorArr],...] */
GB.prototype.lathe = function (cx, cy, prof, seg, g, smooth) {
  for (let k = 0; k < prof.length - 1; k++) {
    const [r0, z0, c0] = prof[k], [r1, z1, c1] = prof[k + 1];
    // normal del perfil
    const dr = r1 - r0, dz = z1 - z0, l = Math.hypot(dr, dz) || 1; const nr = dz / l, nz = -dr / l;
    for (let i = 0; i < seg; i++) {
      const a0 = i * 2 * Math.PI / seg, a1 = (i + 1) * 2 * Math.PI / seg;
      const P = (r, z, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a), z];
      const N = a => [nr * Math.cos(a), nr * Math.sin(a), nz];
      this.squad(P(r0, z0, a0), P(r0, z0, a1), P(r1, z1, a1), P(r1, z1, a0), N(a0), N(a1), N(a1), N(a0), c0, c0, c1, c1, g);
    }
  }
};
/* barrido de un canal en U a lo largo de una curva */
const CH_RI = BR + 7, CH_RO = BR + 18;
function chProfile() {
  const A0 = 200 * Math.PI / 180, A1 = 340 * Math.PI / 180, N = 6;
  const inner = [], outer = [];
  for (let i = 0; i <= N; i++) { const a = A0 + (A1 - A0) * i / N; inner.push([CH_RI * Math.cos(a), CH_RI * Math.sin(a), -Math.cos(a), -Math.sin(a), Math.sin(a)]); }
  for (let i = N; i >= 0; i--) { const a = A0 + (A1 - A0) * i / N; outer.push([CH_RO * Math.cos(a), CH_RO * Math.sin(a), Math.cos(a), Math.sin(a), Math.sin(a)]); }
  const a0 = A0, a1 = A1;
  const lipR = [[CH_RI * Math.cos(a1), CH_RI * Math.sin(a1), 0, 1, 0], [CH_RO * Math.cos(a1), CH_RO * Math.sin(a1), 0, 1, 0]];
  const lipL = [[CH_RO * Math.cos(a0), CH_RO * Math.sin(a0), 0, 1, 0], [CH_RI * Math.cos(a0), CH_RI * Math.sin(a0), 0, 1, 0]];
  return { inner, outer, lipR, lipL };
}
const CHP = chProfile();
function frames(pts, ups) {
  const n = pts.length, F = [];
  for (let i = 0; i < n; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
    let t = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; let l = Math.hypot(t[0], t[1], t[2]) || 1; t = [t[0] / l, t[1] / l, t[2] / l];
    let u = ups ? ups[i] : [0, 0, 1];
    const d = u[0] * t[0] + u[1] * t[1] + u[2] * t[2]; u = [u[0] - t[0] * d, u[1] - t[1] * d, u[2] - t[2] * d]; l = Math.hypot(u[0], u[1], u[2]) || 1; u = [u[0] / l, u[1] / l, u[2] / l];
    const bb = [t[1] * u[2] - t[2] * u[1], t[2] * u[0] - t[0] * u[2], t[0] * u[1] - t[1] * u[0]];
    F.push({ p: pts[i], t, u, b: bb });
  }
  return F;
}
function pickRings(pts, keep) {
  const idx = [0]; let acc = 0, last = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const a = pts[last], b = pts[i], c = pts[i + 1];
    const d1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], d2 = [c[0] - b[0], c[1] - b[1], c[2] - b[2]];
    const l1 = Math.hypot(...d1) || 1, l2 = Math.hypot(...d2) || 1;
    const cs = (d1[0] * d2[0] + d1[1] * d2[1] + d1[2] * d2[2]) / (l1 * l2);
    acc += l2;
    if (cs < 0.9985 || acc > 160 || (keep && keep(i))) { idx.push(i); last = i; acc = 0; }
  }
  idx.push(pts.length - 1);
  return idx;
}
GB.prototype.channel = function (pts, ups, colIn, colOut, g, cut) {
  let use = pts, uu = ups;
  if (cut) { const keep = []; const ku = []; pts.forEach((p, i) => { if (!cut(p)) { keep.push(p); if (ups) ku.push(ups[i]); } }); use = keep; uu = ups ? ku : null; }
  if (use.length < 2) return;
  const F = frames(use, uu);
  const rings = pickRings(use);
  const inDark = mixC(colIn, CL(0x6a5f86), 0.22); // fondo del canal con un velo lila
  const strip = (prof, colTop, colBot) => {
    for (let k = 0; k < rings.length - 1; k++) {
      const A = F[rings[k]], B = F[rings[k + 1]];
      for (let j = 0; j < prof.length - 1; j++) {
        const P = (f, q) => [f.p[0] + f.b[0] * q[0] + f.u[0] * q[1], f.p[1] + f.b[1] * q[0] + f.u[1] * q[1], f.p[2] + f.b[2] * q[0] + f.u[2] * q[1]];
        const N = (f, q) => [f.b[0] * q[2] + f.u[0] * q[3], f.b[1] * q[2] + f.u[1] * q[3], f.b[2] * q[2] + f.u[2] * q[3]];
        const q0 = prof[j], q1 = prof[j + 1];
        const c0 = mixC(colBot, colTop, clamp(q0[4] + 1, 0, 1)), c1 = mixC(colBot, colTop, clamp(q1[4] + 1, 0, 1));
        this.squad(P(A, q0), P(B, q0), P(B, q1), P(A, q1), N(A, q0), N(B, q0), N(B, q1), N(A, q1), c0, c0, c1, c1, g);
      }
    }
  };
  strip(CHP.inner, colIn, inDark);
  strip(CHP.outer, colOut, mixC(colOut, [0, 0, 0], 0.35));
  strip(CHP.lipR, mixC(colIn, [1, 1, 1], 0.12), colIn);
  strip(CHP.lipL, mixC(colIn, [1, 1, 1], 0.12), colIn);
  // tapas en los extremos (para que no se vea hueco)
};

/* ================= dibujo de piezas, raíles y tablero ================= */
function pathPts(p, a, b) { const out = []; const i0 = a || 0, i1 = b == null ? p.n - 1 : b; for (let i = i0; i <= i1; i++) out.push([p.X[i], p.Y[i], p.Z[i]]); return out; }
function tileColors(lv, fixed) {
  return {
    top: mixC(CL(0x3f3f3c), CL(0x55544f), clamp(lv / 7, 0, 1)),
    side: CL(0x292927), bev: fixed ? CL(0xb86e22) : CL(0x6e6d68)
  };
}
function drawPiece(gb, wp, W, opt) {
  opt = opt || {};
  const g = opt.g != null ? opt.g : wp.idx;
  const { t, cx, cy, cz, rot, lv } = wp;
  const LW = (x, y, z) => xform([x, y, z], rot, cx, cy, cz);
  const ang = rot * Math.PI / 3;
  const tc = tileColors(lv, wp.src && wp.src.fixed);
  // loseta y pilar
  gb.hexPrism(cx, cy, cz, cz + TILE_T, RV - 7, tc.top, tc.side, tc.bev, NOGLOW, 7);
  if (lv > 0) {
    gb.hexPrism(cx, cy, 0, 12, 150, CL(0x2b2b29), CL(0x1f1f1e), CL(0x3c3c39), NOGLOW, 4);
    gb.column(cx, cy, 12, cz, 86, 6, CL(0x3a3a37), CL(0x5a5955), NOGLOW, Math.PI / 6);
  }
  const col = PDEF[t].col, cIn = CL(col), cOut = CL(col, 0.6);
  const paths = wp.paths.map(i => W.paths[i]);
  const hub = (t === 'cruce' || t === 'union' || t === 'bif');
  const cutR = hub ? 128 : t === 'meta' ? 150 : t === 'cesta' ? 70 : 0;
  const cut = cutR ? (p => Math.hypot(p[0] - cx, p[1] - cy) < cutR) : null;
  if (t === 'embudo') {
    const p = paths[0], sg = p.local.segs;
    gb.channel(pathPts(p, 0, sg[0]), null, cIn, cOut, g);
    gb.channel(pathPts(p, sg[1] + 2, p.n - 1), null, CL(0xd9d3c7), CL(0xd9d3c7, 0.6), g);
    const f = p.local.funnel, zs = r => cz + f.zs0 + (r - f.r0) / (f.r1 - f.r0) * (f.zs1 - f.zs0) - BR + 4;
    const prof = [], under = [];
    const rs = [276, 262, 236, 200, 165, 132, 104, 86];
    rs.forEach((r, i) => {
      const z = i === 0 ? zs(262) + 18 : zs(r);
      const k = clamp((r - 86) / 190, 0, 1);
      prof.push([r, z, mixC(CL(0xb85a12), CL(0xffa04a), k)]);
    });
    gb.lathe(cx, cy, prof, 28, g);
    rs.slice().reverse().forEach(r => under.push([r, (r === 276 ? zs(262) + 18 : zs(r)) - 14, CL(0x7a3f10)]));
    gb.lathe(cx, cy, under, 28, g);
    for (let k = 0; k < 3; k++) { const a = Math.PI / 6 + k * 2 * Math.PI / 3 + ang; gb.column(cx + 205 * Math.cos(a), cy + 205 * Math.sin(a), cz + TILE_T, zs(205) - 14, 16, 6, CL(0x4a4a47), null, NOGLOW); }
  } else if (t === 'loop') {
    const p = paths[0];
    const ups = p.local.ups.map(u => { const c = Math.cos(ang), s = Math.sin(ang); return [u[0] * c - u[1] * s, u[0] * s + u[1] * c, u[2]]; });
    gb.channel(pathPts(p), ups, cIn, cOut, g);
    const rL = p.local.rL, w = 172;
    const top = PZ + 2 * rL + CH_RO + 10;
    const c0 = LW(0, -w / 2 - 120, 0);
    gb.column(c0[0], c0[1], cz + TILE_T, cz + top + 14, 18, 6, CL(0x4a4a47), null, NOGLOW);
    const a1 = LW(0, -w / 2 - 60, 0);
    gb.box(a1[0], a1[1], cz + top + 6, 26, 130, 18, ang, CL(0x4a4a47), NOGLOW);
  } else {
    for (const p of paths) {
      if (t === 'meta' && !opt.allFaces && !(W.conn.get(p.id * 2) || []).length) continue; // en la meta solo se dibujan las bocas usadas
      gb.channel(pathPts(p), null, cIn, cOut, g, cut);
    }
  }
  if (hub) {
    const z = cz + PZ - BR - 8;
    gb.lathe(cx, cy, [[150, cz + PZ - 26, cOut], [158, cz + PZ - 26, cIn], [136, z + 2, cIn], [0, z, mixC(cIn, CL(0x6a5f86), 0.2)]], 24, g);
    gb.lathe(cx, cy, [[0, z - 4, cOut], [158, cz + PZ - 30, cOut], [160, cz + TILE_T, CL(col, 0.4)]], 24, g);
  }
  if (t === 'lanz') {
    const b = LW(-190, 0, 0); const h = PZ + 150;
    gb.box(b[0], b[1], cz + TILE_T + h / 2, 170, 210, h, ang, CL(0xff9127), g, CL(0x3a2a1a));
    const b2 = LW(-190, 0, 0);
    gb.box(b2[0], b2[1], cz + TILE_T + h + 6, 120, 178, 12, ang, CL(0x2a2a28), NOGLOW);
    const ar = LW(-60, 0, 0);
    gb.box(ar[0], ar[1], cz + TILE_T + 60, 40, 150, 22, ang, CL(0x2a2a28), NOGLOW);
  }
  if (t === 'meta') {
    const zb = cz + PZ - 12 - BR - 4;
    gb.lathe(cx, cy, [[168, cz + PZ - 22, CL(0xffd36b)], [150, cz + PZ - 30, CL(0xe2b94f)], [90, zb + 14, CL(0xc79a35)], [0, zb, CL(0x9a7426)]], 28, g);
    gb.lathe(cx, cy, [[0, zb - 4, CL(0x6a5018)], [172, cz + PZ - 26, CL(0x8a6a22)], [172, cz + TILE_T, CL(0x5a4416)]], 28, g);
    const fp = LW(-150, 210, 0);
    gb.column(fp[0], fp[1], cz + TILE_T, cz + PZ + 330, 9, 6, CL(0xb8b8b2), null, NOGLOW);
    const f1 = [fp[0], fp[1], cz + PZ + 330], f2 = [fp[0], fp[1], cz + PZ + 230], d = U6(rot + 1), f3 = [fp[0] + d[0] * 150, fp[1] + d[1] * 150, cz + PZ + 280];
    gb.tri(f1, f2, f3, CL(0xff9127), g); gb.tri(f1, f3, f2, CL(0xd86f12), g);
  }
  if (t === 'cesta') {
    const z0 = cz + PZ;
    gb.lathe(cx, cy, [[272, z0 + 112, CL(0xffb066)], [258, z0 + 98, CL(0xff9127)], [150, z0 + 40, CL(0xe07a1c)], [64, z0 - 8, CL(0x9a4f12)]], 28, g);
    gb.lathe(cx, cy, [[64, z0 - 20, CL(0x6a3a10)], [272, z0 + 98, CL(0x7a4512)]], 28, g);
    for (let k = 0; k < 3; k++) { const a = Math.PI / 2 + k * 2 * Math.PI / 3 + ang; gb.column(cx + 215 * Math.cos(a), cy + 215 * Math.sin(a), cz + TILE_T, z0 + 84, 14, 6, CL(0x4a4a47), null, NOGLOW); }
  }
  if (t === 'turbo') {
    for (const x of [-150, 0, 150]) {
      for (let k = 0; k <= 6; k++) {
        const a = Math.PI * k / 6, y = 104 * Math.cos(a), z = PZ - 20 + 104 * Math.sin(a);
        const pp = LW(x, y, 0);
        gb.box(pp[0], pp[1], cz + z, 22, 30, 30, ang, CL(0xff9127), g, CL(0xffb066));
      }
    }
    for (const sy of [-175, 175]) {
      const a = LW(-110, sy, 0), b = LW(70, sy - 38, 0), c = LW(70, sy + 38, 0);
      const z = cz + TILE_T + 2;
      gb.tri([a[0], a[1], z], [b[0], b[1], z], [c[0], c[1], z], CL(0xff9127, 0.85), g);
    }
  }
  if (t === 'salto') {
    const s1 = LW(-245, 0, 0);
    gb.box(s1[0], s1[1], cz + TILE_T + (PZ + 20 - TILE_T) / 2, 70, 150, PZ + 20 - TILE_T, ang, CL(0x4a4a47), NOGLOW);
  }
  if (t === 'rampa') {
    const s1 = LW(225, 0, 0);
    gb.column(s1[0], s1[1], cz + TILE_T, cz + PZ + LV - CH_RO + 4, 30, 6, CL(0x4a4a47), CL(0x5a5955), NOGLOW);
  }
}
function drawRail(gb, rl, W, g) {
  const p = W.paths[rl.path];
  gb.channel(pathPts(p), null, CL(0xb9c0c6), CL(0x7d858c), g);
  for (const E of [rl.A, rl.B]) gb.box(E[0], E[1], E[2] - CH_RO - 4, 46, 46, 12, 0, CL(0x5d646a), NOGLOW);
}
function drawBoard(gb, blocked) {
  for (const [q, r] of BOARD) {
    const x = cellX(q, r), y = cellY(q, r);
    const k = ((q - r) % 3 + 3) % 3;
    const top = [CL(0x242422), CL(0x272725), CL(0x212120)][k];
    if (blocked && blocked.has(ckey(q, r))) {
      gb.hexPrism(x, y, -60, -44, RV - 6, CL(0x0b0b0a), CL(0x151514), CL(0x151514), NOGLOW, 3);
      // borde del foso con franjas
      for (let i = 0; i < 6; i++) {
        const a0 = Math.PI / 6 + i * Math.PI / 3, a1 = a0 + Math.PI / 3, R1 = RV - 6, R2 = RV - 40;
        const P = (R, a, z) => [x + R * Math.cos(a), y + R * Math.sin(a), z];
        gb.quad(P(R2, a0, 0), P(R1, a0, 0), P(R1, a1, 0), P(R2, a1, 0), i % 2 ? CL(0x8a4a14) : CL(0x2a2a28), NOGLOW);
        gb.quad(P(R2, a1, 0), P(R2, a1, -44), P(R2, a0, -44), P(R2, a0, 0), CL(0x161615), NOGLOW);
      }
      continue;
    }
    gb.hexPrism(x, y, -16, 0, RV - 8, top, CL(0x1b1b1a), CL(0x30302e), NOGLOW, 4);
  }
  for (const [q, r] of BOARD) gb.hexPrism(cellX(q, r), cellY(q, r), -46, -16, RV + 3, CL(0x181817), CL(0x141413), CL(0x1d1d1c), NOGLOW, 2);
}

/* ================= sonido (WebAudio, todo medio-grave) ================= */
function Audio3(store) {
  const A = { on: store.get('snd', 1) === 1, mus: store.get('mus', 0) === 1 };
  let ctx = null, master, sfx, music, rollG, rollF, rumble, rumbleG, noiseBuf, musTimer = null, nextT = 0, step = 0;
  A.init = function () {
    if (ctx) return;
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { ctx = null; return; }
    master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
    sfx = ctx.createGain(); sfx.gain.value = A.on ? 0.9 : 0; sfx.connect(master);
    music = ctx.createGain(); music.gain.value = A.mus ? 0.32 : 0; music.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); let last = 0;
    for (let i = 0; i < d.length; i++) { const w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
    // rodadura continua
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    rollF = ctx.createBiquadFilter(); rollF.type = 'lowpass'; rollF.frequency.value = 200; rollF.Q.value = 0.7;
    rollG = ctx.createGain(); rollG.gain.value = 0;
    src.connect(rollF); rollF.connect(rollG); rollG.connect(sfx); src.start();
    rumble = ctx.createOscillator(); rumble.type = 'sine'; rumble.frequency.value = 55;
    rumbleG = ctx.createGain(); rumbleG.gain.value = 0; rumble.connect(rumbleG); rumbleG.connect(sfx); rumble.start();
    if (A.mus) startMusic();
  };
  const now = () => ctx ? ctx.currentTime : 0;
  function env(node, t, a, peak, dec) { node.gain.setValueAtTime(0.0001, t); node.gain.exponentialRampToValueAtTime(peak, t + a); node.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }
  function tone(f, type, peak, dec, when, dest, f2, a) {
    if (!ctx) return; const t = now() + (when || 0);
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dec);
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1400;
    o.connect(lp); lp.connect(g); g.connect(dest || sfx); env(g, t, a || 0.006, peak, dec); o.start(t); o.stop(t + dec + 0.05);
  }
  function noise(fc, q, peak, dec, when) {
    if (!ctx) return; const t = now() + (when || 0);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = fc; f.Q.value = q;
    const g = ctx.createGain(); s.connect(f); f.connect(g); g.connect(sfx); env(g, t, 0.003, peak, dec); s.start(t, Math.random()); s.stop(t + dec + 0.05);
  }
  A.btn = () => { tone(196, 'sine', 0.22, 0.16); tone(294, 'triangle', 0.07, 0.12); };
  A.place = () => { tone(150, 'sine', 0.35, 0.12, 0, null, 105); noise(700, 2, 0.25, 0.05); };
  A.remove = () => { tone(220, 'triangle', 0.15, 0.14, 0, null, 140); };
  A.rot = () => { noise(900, 4, 0.12, 0.04); tone(247, 'sine', 0.06, 0.06); };
  A.clac = v => { const k = clamp(v / 3000, 0.15, 1); noise(1100, 3, 0.16 * k, 0.035); tone(330, 'sine', 0.05 * k, 0.05); };
  A.sw = () => { noise(600, 5, 0.2, 0.06); tone(180, 'square', 0.04, 0.05); };
  A.launch = () => { tone(110, 'triangle', 0.3, 0.25, 0, null, 220); noise(400, 1, 0.12, 0.2); };
  A.jump = () => { if (!ctx) return; const t = now(); const s = ctx.createBufferSource(); s.buffer = noiseBuf; const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 2; f.frequency.setValueAtTime(300, t); f.frequency.exponentialRampToValueAtTime(900, t + 0.35); const g = ctx.createGain(); s.connect(f); f.connect(g); g.connect(sfx); env(g, t, 0.05, 0.3, 0.4); s.start(t); s.stop(t + 0.5); };
  A.catch_ = () => { tone(130, 'sine', 0.3, 0.2); noise(500, 2, 0.2, 0.08); };
  A.meta = (k) => { const b = [262, 330, 392, 523][Math.min(k || 0, 3)]; tone(b / 2, 'triangle', 0.22, 0.35); tone(b * 0.75, 'sine', 0.1, 0.4, 0.06); };
  A.fail = () => { tone(220, 'triangle', 0.25, 0.45, 0, null, 120); tone(165, 'sine', 0.2, 0.5, 0.12, null, 98); };
  A.win = () => { [131, 165, 196, 262, 330].forEach((f, i) => tone(f, 'triangle', 0.22, 0.5, i * 0.11)); tone(98, 'sine', 0.3, 1.4, 0.55); tone(196, 'sine', 0.12, 1.4, 0.55); };
  A.star = (i) => { tone([262, 330, 392][i] || 392, 'sine', 0.22, 0.5); tone(([262, 330, 392][i] || 392) / 2, 'triangle', 0.1, 0.5); };
  A.tick = () => { tone(175, 'sine', 0.18, 0.12); };
  A.go = () => { tone(262, 'triangle', 0.25, 0.4); tone(131, 'sine', 0.25, 0.5); };
  A.count = () => { noise(800, 6, 0.06, 0.03); };
  A.roll = (v, n) => {
    if (!ctx) return; const t = now(); const k = clamp(v / 3500, 0, 1) * (n ? 1 : 0);
    rollG.gain.setTargetAtTime(0.5 * k * k + (k > 0.02 ? 0.05 : 0), t, 0.05);
    rollF.frequency.setTargetAtTime(120 + 700 * k, t, 0.05);
    rumble.frequency.setTargetAtTime(45 + 60 * k, t, 0.05);
    rumbleG.gain.setTargetAtTime(0.12 * k, t, 0.08);
  };
  A.setOn = v => { A.on = v; store.set('snd', v ? 1 : 0); if (sfx) sfx.gain.setTargetAtTime(v ? 0.9 : 0, now(), 0.05); };
  A.setMus = v => { A.mus = v; store.set('mus', v ? 1 : 0); if (!ctx) return; music.gain.setTargetAtTime(v ? 0.32 : 0, now(), 0.3); if (v) startMusic(); };
  // música suave: acordes La m – Fa – Do – Sol, bajo y punteo pentatónico
  const CH = [[110, 131, 165], [87, 110, 131], [131, 165, 196], [98, 123, 147]];
  const PENT = [220, 262, 294, 330, 392];
  function startMusic() {
    if (musTimer || !ctx) return; nextT = now() + 0.1;
    musTimer = setInterval(() => {
      while (nextT < now() + 0.4) {
        const bar = Math.floor(step / 8) % 4, s8 = step % 8, ch = CH[bar], t0 = nextT - now();
        if (s8 === 0) { ch.forEach(f => tone(f, 'triangle', 0.05, 2.6, t0, music, null, 0.4)); tone(ch[0] / 2, 'sine', 0.16, 1.2, t0, music); }
        if (s8 === 4) tone(ch[0] / 2, 'sine', 0.1, 0.8, t0, music);
        if ((step * 7 + bar) % 3 === 0) tone(PENT[(step * 5 + bar * 3) % 5], 'sine', 0.035, 0.5, t0, music);
        nextT += 0.36; step++;
      }
    }, 120);
  }
  A.dispose = function () { if (musTimer) clearInterval(musTimer); musTimer = null; if (ctx) { try { ctx.close(); } catch (e) { } } ctx = null; };
  return A;
}

/* ================= interfaz: estilos e iconos ================= */
const CSS = `
.hxp{position:fixed;inset:0;z-index:100000;background:#141413;color:#e4e4e2;font:14px/1.3 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:none}
.hxp canvas{display:block;position:absolute;inset:0;outline:none}
.hxp *{box-sizing:border-box}
.hxp .bar{position:absolute;top:8px;left:50%;transform:translateX(-50%);display:flex;gap:4px;padding:5px;background:rgba(41,41,41,.92);border:1px solid #3e3e3d;border-radius:12px;box-shadow:0 6px 24px rgba(0,0,0,.45);z-index:32;align-items:center}
.hxp .bar .logo{font-weight:900;letter-spacing:.12em;font-size:13px;color:#ff9127;padding:0 10px 0 6px;display:flex;align-items:center;gap:6px}
.hxp .b{display:inline-flex;align-items:center;justify-content:center;gap:6px;height:36px;min-width:36px;padding:0 10px;border-radius:9px;border:1px solid #3e3e3d;background:#383835;color:#e4e4e2;cursor:pointer;font:600 12.5px system-ui,sans-serif;transition:transform .08s,background .15s,border-color .15s}
.hxp .b:hover{background:#43433f;border-color:#5a5a57}
.hxp .b:active,.hxp .b.press{transform:scale(.92)}
.hxp .b.on{border-color:#ff9127;color:#ffb066}
.hxp .b.acc{background:#ff9127;color:#1a1a18;border-color:#ffb066}
.hxp .b.acc:hover{background:#ffa043}
.hxp .b svg{width:18px;height:18px;flex:none;display:block}
.hxp .b.ico{padding:0;width:36px}
.hxp .b.big{height:52px;font-size:16px;padding:0 20px;border-radius:12px}
.hxp .b.big svg{width:24px;height:24px}
.hxp .tip{position:absolute;z-index:50;pointer-events:none;background:#1a1a18;border:1px solid #ff9127;color:#e4e4e2;padding:6px 9px;border-radius:7px;font-size:12.5px;max-width:300px;box-shadow:0 6px 18px rgba(0,0,0,.5);opacity:0;transition:opacity .12s}
.hxp .score{position:absolute;top:62px;left:12px;width:236px;background:linear-gradient(#1f1f1d,#1a1a18);border:1px solid #3e3e3d;border-radius:12px;padding:10px 12px;box-shadow:0 6px 24px rgba(0,0,0,.4);z-index:4}
.hxp .score .ttl{font-weight:800;font-size:12px;color:#a3a3a0;letter-spacing:.08em;text-transform:uppercase}
.hxp .score .nm{font-weight:800;font-size:16px;color:#e4e4e2;margin:2px 0 6px}
.hxp .score .row{display:flex;justify-content:space-between;font-size:13px;color:#a3a3a0;padding:2px 0}
.hxp .score .row b{color:#e4e4e2;font-variant-numeric:tabular-nums}
.hxp .score .row b.okv{color:#ffb066}
.hxp .digits{font:900 30px/1 ui-monospace,"Cascadia Mono",Consolas,monospace;letter-spacing:.06em;color:#ff9127;text-shadow:0 0 12px rgba(255,145,39,.45);margin-top:6px;font-variant-numeric:tabular-nums}
.hxp .rec{font:700 12px ui-monospace,Consolas,monospace;color:#a3a3a0;margin-top:3px}
.hxp .phase{display:inline-block;margin-top:6px;padding:3px 8px;border-radius:6px;background:#383835;font-weight:800;font-size:11px;letter-spacing:.1em}
.hxp .phase.run{background:#ff9127;color:#1a1a18}
.hxp .pal{position:absolute;bottom:10px;left:50%;transform:translateX(-50%);display:flex;gap:5px;padding:6px;background:rgba(41,41,41,.94);border:1px solid #3e3e3d;border-radius:14px;z-index:5;max-width:calc(100vw - 20px);overflow-x:auto;box-shadow:0 6px 24px rgba(0,0,0,.45)}
.hxp .pc{position:relative;width:66px;height:80px;border-radius:10px;border:1px solid #3e3e3d;background:#383835;cursor:pointer;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;transition:transform .08s,border-color .15s;flex:none}
.hxp .pc:hover{border-color:#6a6a66}
.hxp .pc:active{transform:scale(.93)}
.hxp .pc.sel{border-color:#ff9127;background:#46423c;box-shadow:0 0 0 1px #ff9127 inset}
.hxp .pc.dis{opacity:.35}
.hxp .pc svg{width:42px;height:42px;display:block}
.hxp .pc .pn{font-size:10.5px;font-weight:700;color:#e4e4e2;text-align:center;line-height:1.05;padding:0 2px}
.hxp .pc .cnt{position:absolute;top:3px;right:5px;font:800 11px ui-monospace,monospace;color:#ffb066}
.hxp .act{position:absolute;right:14px;bottom:112px;z-index:6;display:flex;flex-direction:column;gap:8px;align-items:flex-end}
.hxp .tbtns{position:absolute;left:12px;bottom:110px;display:flex;flex-direction:column;gap:5px;z-index:5}
.hxp .legend{position:absolute;left:12px;bottom:112px;background:rgba(26,26,24,.86);border:1px solid #3e3e3d;border-radius:10px;padding:8px 10px;font-size:12px;z-index:4;pointer-events:none}
.hxp .legend div{display:flex;align-items:center;gap:7px;padding:1px 0;color:#e4e4e2}
.hxp .dot{width:11px;height:11px;border-radius:50%;flex:none}
.hxp .keys{position:absolute;right:12px;top:62px;width:282px;background:rgba(31,31,29,.96);border:1px solid #3e3e3d;border-radius:12px;z-index:31;box-shadow:0 8px 28px rgba(0,0,0,.5);font-size:12px}
.hxp .keys .kh{display:flex;align-items:center;gap:6px;padding:7px 8px 7px 12px;border-bottom:1px solid #3e3e3d;cursor:move;font-weight:800;letter-spacing:.08em;color:#a3a3a0;font-size:11px}
.hxp .keys .kh span{flex:1}
.hxp .keys .kh .b{height:26px;min-width:26px;padding:0 6px;font-size:11px}
.hxp .keys .kh .b svg{width:14px;height:14px}
.hxp .keys .kb{padding:6px 10px 9px;max-height:calc(100vh - 430px);min-height:120px;overflow:auto}
.hxp .kr{display:flex;align-items:center;gap:6px;padding:2px 0;color:#e4e4e2;font-size:11.5px;line-height:1.2}
.hxp .kr .ks{display:flex;gap:3px;flex:none;width:108px;flex-wrap:wrap}
.hxp .kc{display:inline-flex;align-items:center;justify-content:center;min-width:24px;height:22px;padding:0 5px;border-radius:5px;background:#383835;border:1px solid #55554f;border-bottom-width:3px;font:700 11px ui-monospace,Consolas,monospace;color:#e4e4e2;cursor:pointer;transition:transform .06s}
.hxp .kc:hover{border-color:#ff9127}
.hxp .kc:active{transform:translateY(2px)}
.hxp .kc.ms{cursor:default;background:#2c2c2a;border-style:dashed;border-bottom-width:1px}
.hxp .ban{position:absolute;left:0;right:0;top:34%;text-align:center;pointer-events:none;z-index:20}
.hxp .ban .t1{font:900 64px/1 system-ui,sans-serif;letter-spacing:.04em;color:#e4e4e2;text-shadow:0 4px 30px rgba(0,0,0,.6),0 0 30px rgba(255,145,39,.35);transform:scale(.6);opacity:0;transition:transform .35s cubic-bezier(.2,1.6,.4,1),opacity .2s}
.hxp .ban .t2{font:700 22px system-ui,sans-serif;color:#ffb066;margin-top:10px;opacity:0;transition:opacity .3s}
.hxp .ban .t3{font:500 16px system-ui,sans-serif;color:#a3a3a0;margin-top:8px;opacity:0;transition:opacity .3s;max-width:640px;margin-left:auto;margin-right:auto}
.hxp .ban.show .t1{transform:scale(1);opacity:1}.hxp .ban.show .t2,.hxp .ban.show .t3{opacity:1}
.hxp .ban .t1.org{color:#ff9127}
.hxp .card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%) scale(.9);opacity:0;transition:transform .3s cubic-bezier(.2,1.4,.4,1),opacity .2s;background:linear-gradient(#2b2b29,#1f1f1d);border:1px solid #4a4a46;border-radius:18px;padding:22px 26px;min-width:420px;max-width:92vw;box-shadow:0 20px 60px rgba(0,0,0,.6);z-index:30;text-align:center}
.hxp .card.show{transform:translate(-50%,-50%) scale(1);opacity:1}
.hxp .card h2{margin:0 0 4px;font:900 30px system-ui,sans-serif;color:#ff9127;letter-spacing:.03em}
.hxp .card .sub{color:#a3a3a0;margin-bottom:12px}
.hxp .stars{display:flex;justify-content:center;gap:10px;margin:8px 0 12px}
.hxp .stars svg{width:58px;height:58px;transform:scale(0);transition:transform .35s cubic-bezier(.2,1.8,.4,1)}
.hxp .stars svg.in{transform:scale(1)}
.hxp .bd{margin:0 auto 14px;width:320px;font-size:14px}
.hxp .bd div{display:flex;justify-content:space-between;padding:3px 0;border-bottom:1px solid #3e3e3d;color:#a3a3a0}
.hxp .bd div b{color:#e4e4e2;font-variant-numeric:tabular-nums}
.hxp .bd div.tot{border:none;font-size:18px;color:#e4e4e2;padding-top:7px}.hxp .bd div.tot b{color:#ff9127;font-size:22px}
.hxp .card .btns{display:flex;gap:8px;justify-content:center;margin-top:6px}
.hxp .nr{color:#ffb066;font-weight:900;letter-spacing:.06em;animation:hxpPulse .6s ease-in-out infinite alternate;margin-bottom:6px}
@keyframes hxpPulse{from{transform:scale(1)}to{transform:scale(1.08)}}
.hxp .menu{position:absolute;inset:0;z-index:25;display:flex;flex-direction:column;align-items:center;justify-content:center;background:radial-gradient(ellipse at center,rgba(20,20,19,.55),rgba(20,20,19,.92) 75%);pointer-events:auto}
.hxp .menu .logo{display:flex;align-items:center;gap:16px;margin-bottom:6px}
.hxp .menu .logo h1{margin:0;font:900 68px/1 system-ui,sans-serif;letter-spacing:.08em;color:#e4e4e2;text-shadow:0 6px 30px rgba(0,0,0,.6)}
.hxp .menu .logo h1 span{color:#ff9127}
.hxp .menu .sub{color:#a3a3a0;font-size:17px;margin-bottom:26px}
.hxp .modes{display:flex;gap:14px;flex-wrap:wrap;justify-content:center}
.hxp .mode{width:210px;padding:16px 14px;border-radius:16px;background:rgba(41,41,41,.94);border:1px solid #4a4a46;cursor:pointer;text-align:left;transition:transform .12s,border-color .15s;color:#e4e4e2}
.hxp .mode:hover{transform:translateY(-4px);border-color:#ff9127}
.hxp .mode:active{transform:scale(.96)}
.hxp .mode svg{width:48px;height:48px;display:block;margin-bottom:8px}
.hxp .mode h3{margin:0 0 4px;font:800 19px system-ui,sans-serif}
.hxp .mode p{margin:0;color:#a3a3a0;font-size:13px}
.hxp .mode .k{float:right;font:700 11px ui-monospace,monospace;color:#a3a3a0;border:1px solid #55554f;border-radius:5px;padding:1px 5px}
.hxp .rmap{display:grid;grid-template-columns:repeat(6,92px);gap:10px;margin:10px 0 18px}
.hxp .rh{width:92px;height:100px;cursor:pointer;position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;transition:transform .1s;color:#e4e4e2}
.hxp .rh svg.hx{position:absolute;inset:0;width:100%;height:100%}
.hxp .rh:hover{transform:scale(1.07)}
.hxp .rh:active{transform:scale(.94)}
.hxp .rh .num{position:relative;font:900 26px system-ui,sans-serif}
.hxp .rh .st{position:relative;display:flex;gap:1px}
.hxp .rh .st svg{width:15px;height:15px}
.hxp .rh.lock{cursor:not-allowed;opacity:.5}
.hxp .hint{position:absolute;top:58px;left:50%;transform:translateX(-50%);background:rgba(26,26,24,.88);border:1px solid #3e3e3d;border-radius:9px;padding:6px 12px;font-size:13px;color:#e4e4e2;z-index:4;pointer-events:none;white-space:nowrap;max-width:70vw;overflow:hidden;text-overflow:ellipsis}
.hxp .hint b{color:#ffb066}
.hxp .toast{position:absolute;left:50%;top:104px;transform:translateX(-50%);background:#383835;border:1px solid #ff9127;border-radius:9px;padding:7px 14px;font-weight:700;z-index:40;pointer-events:none;opacity:0;transition:opacity .2s}
.hxp .lbl3d{position:absolute;z-index:6;pointer-events:none;transform:translate(-50%,-120%);background:#c0392b;color:#fff;font-weight:800;font-size:12px;padding:4px 8px;border-radius:7px;white-space:nowrap;box-shadow:0 4px 14px rgba(0,0,0,.5)}
.hxp .lbl3d.pts{background:none;color:#ffb066;font:900 20px system-ui,sans-serif;text-shadow:0 2px 8px rgba(0,0,0,.8);box-shadow:none;transition:transform 1s ease-out,opacity 1s}
.hxp .betp{position:absolute;right:14px;bottom:20px;z-index:6;background:rgba(31,31,29,.96);border:1px solid #4a4a46;border-radius:14px;padding:12px;width:300px}
.hxp .betp h4{margin:0 0 4px;font:800 16px system-ui,sans-serif}
.hxp .betp p{margin:0 0 10px;color:#a3a3a0;font-size:12.5px}
.hxp .betp .row{display:flex;gap:6px}
.hxp .betp .b{flex:1;flex-direction:column;height:64px;gap:3px}
.hxp .betp .b i{width:22px;height:22px;border-radius:50%;display:block;box-shadow:inset -4px -4px 6px rgba(0,0,0,.35),inset 3px 3px 5px rgba(255,255,255,.35)}
.hxp .speedo{position:absolute;left:12px;top:300px;z-index:4;background:rgba(26,26,24,.86);border:1px solid #3e3e3d;border-radius:10px;padding:8px 12px;font-size:12px;color:#a3a3a0;min-width:170px}
.hxp .speedo b{font:900 22px ui-monospace,Consolas,monospace;color:#e4e4e2}
.hxp .speedo .gb{height:6px;background:#383835;border-radius:3px;margin-top:5px;overflow:hidden}.hxp .speedo .gb i{display:block;height:100%;background:#ff9127;width:0}
.hxp .side{position:absolute;right:14px;bottom:84px;z-index:6;display:flex;flex-direction:column;gap:6px;align-items:flex-end}
.hxp .hid{display:none!important}
.hxp .tools{display:grid;grid-template-columns:repeat(3,38px);gap:4px;margin-left:6px;align-content:center}
.hxp .tools .b{width:38px;height:36px;padding:0}
`;
const ICO = {
  pause: '<path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" fill="currentColor"/>',
  play: '<path d="M7 4.5v15l12.5-7.5z" fill="currentColor"/>',
  restart: '<path d="M12 5a7 7 0 1 1-6.6 4.7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M4.2 4.5v5.4h5.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  camera: '<rect x="3" y="7" width="18" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M8.5 7l1.6-2.5h3.8L15.5 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.4" fill="none" stroke="currentColor" stroke-width="2"/>',
  sound: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a7.8 7.8 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  mute: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor"/><path d="M15.5 9.5l5 5M20.5 9.5l-5 5" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  music: '<path d="M9 17.5V6l10-2v11.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="6.8" cy="17.5" r="2.6" fill="currentColor"/><circle cx="16.8" cy="15.5" r="2.6" fill="currentColor"/>',
  keys: '<rect x="2.5" y="6" width="19" height="12" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M6 10h1.5M10 10h1.5M14 10h1.5M18 10h.5M7.5 14h9" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  full: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/>',
  menu: '<path d="M12 3.5l7.4 4.25v8.5L12 20.5l-7.4-4.25v-8.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8.5 10.5h7M8.5 13.5h7" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  lang: '<path d="M4 5.5h16a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5h-9l-4.5 3.5V17H4a1.5 1.5 0 0 1-1.5-1.5V7A1.5 1.5 0 0 1 4 5.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  launch: '<circle cx="8" cy="15" r="4" fill="currentColor"/><path d="M13 15h7M16.5 11.5L20 15l-3.5 3.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 4.5l4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  edit: '<path d="M12 3.5l7.4 4.25v8.5L12 20.5l-7.4-4.25v-8.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M12 8v8M8 12h8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  restore: '<rect x="4" y="4" width="16" height="16" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path d="M9 12h6M12 9v6" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M4 9h4V4" fill="none" stroke="currentColor" stroke-width="2"/>',
  hide: '<path d="M6 12h12" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  hand: '<path d="M8 12V6.5a1.5 1.5 0 0 1 3 0V11M11 10.5V5a1.5 1.5 0 0 1 3 0v6M14 10.5V6.5a1.5 1.5 0 0 1 3 0v6.5c0 4-2.5 6.5-6 6.5-2.6 0-4-1.2-5.2-3.2L4 13.2a1.4 1.4 0 0 1 2.2-1.7L8 13.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
  undo: '<path d="M9 7L4.5 11.5 9 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/><path d="M5 11.5h9a5.5 5.5 0 0 1 0 11h-2" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" transform="translate(0,-3)"/>',
  save: '<path d="M5 4h11l3 3v13H5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M8 4v5h7V4M8 20v-6h8v6" fill="none" stroke="currentColor" stroke-width="2"/>',
  open: '<path d="M3.5 7V18.5h17V9H11L9 7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  trash: '<path d="M5 7h14M10 4h4M7 7l1 13h8l1-13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  dice: '<rect x="4" y="4" width="16" height="16" rx="3.5" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.5" fill="currentColor"/><circle cx="8.5" cy="15.5" r="1.5" fill="currentColor"/>',
  rot: '<path d="M18.5 12a6.5 6.5 0 1 1-2-4.7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/><path d="M17.5 3.5v4.5H13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
  up: '<path d="M12 19V6M6.5 11.5L12 6l5.5 5.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  down: '<path d="M12 5v13M6.5 12.5L12 18l5.5-5.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>',
  next: '<path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>',
  flag: '<path d="M6 21V4M6 4.5h11l-2.5 4 2.5 4H6" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
};
const svg = (k, cls) => `<svg viewBox="0 0 24 24" ${cls ? 'class="' + cls + '"' : ''} aria-hidden="true">${ICO[k] || ''}</svg>`;
const STAR = (on) => `<svg viewBox="0 0 24 24"><path d="M12 2.8l2.75 5.9 6.45.75-4.8 4.4 1.3 6.35L12 17l-5.7 3.2 1.3-6.35-4.8-4.4 6.45-.75z" fill="${on ? '#ff9127' : '#3a3a37'}" stroke="${on ? '#ffb066' : '#55554f'}" stroke-width="1.2" stroke-linejoin="round"/></svg>`;
const hexPts = (cx, cy, r, off) => { const a = []; for (let i = 0; i < 6; i++) { const t = (off == null ? Math.PI / 6 : off) + i * Math.PI / 3; a.push((cx + r * Math.cos(t)).toFixed(1) + ',' + (cy + r * Math.sin(t)).toFixed(1)); } return a.join(' '); };
/* miniatura de pieza: planta de la loseta con su recorrido (dibujada desde las curvas reales) */
function pieceIcon(t) {
  const S = 24 / (RV * 1.08), C = 24;
  const X = x => (C + x * S).toFixed(1), Y = y => (C - y * S).toFixed(1);
  const col = '#' + PDEF[t].col.toString(16).padStart(6, '0');
  let s = `<svg viewBox="0 0 48 48"><polygon points="${hexPts(C, C, RV * S * 0.97)}" fill="#2a2a28" stroke="#6a6a66" stroke-width="1.4"/>`;
  if (t === 'rail') {
    s += `<rect x="6" y="20" width="36" height="8" rx="4" fill="#a9b0b6"/><circle cx="9" cy="24" r="3" fill="#5d646a"/><circle cx="39" cy="24" r="3" fill="#5d646a"/>`;
    return s + '</svg>';
  }
  const ps = localPaths(t);
  for (const p of ps) {
    const pts = (t === 'loop') ? p.pts.filter((_, i) => isNaN(p.alpha[i])) : p.pts;
    const d = pts.map((q, i) => (i ? 'L' : 'M') + X(q[0]) + ' ' + Y(q[1])).join('');
    s += `<path d="${d}" fill="none" stroke="#1a1a18" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
    s += `<path d="${d}" fill="none" stroke="${col}" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  if (t === 'embudo') s += `<circle cx="24" cy="24" r="12" fill="none" stroke="#ff9127" stroke-width="3"/><circle cx="24" cy="24" r="4" fill="#1a1a18"/>`;
  if (t === 'loop') s += `<ellipse cx="24" cy="24" rx="5" ry="9" fill="none" stroke="#ffb066" stroke-width="3"/>`;
  if (t === 'meta') s += `<circle cx="24" cy="24" r="8" fill="#e2b94f" stroke="#1a1a18" stroke-width="1.5"/><path d="M27 15v-9l7 3-7 3" fill="#ff9127"/>`;
  if (t === 'lanz') s += `<rect x="9" y="17" width="11" height="14" rx="2" fill="#ff9127" stroke="#1a1a18" stroke-width="1.2"/><circle cx="14.5" cy="24" r="3" fill="#cfd6dc"/>`;
  if (t === 'cesta') s += `<circle cx="24" cy="24" r="14" fill="none" stroke="#ff9127" stroke-width="3"/>`;
  if (t === 'salto') s += `<path d="M13 30q2-10 9-12" fill="none" stroke="#ffb066" stroke-width="2" stroke-dasharray="2 2.5"/>`;
  if (t === 'turbo') s += `<path d="M29 16l-8 8 8 8" fill="none" stroke="#1a1a18" stroke-width="3" stroke-linecap="round"/>`;
  if (t === 'rampa') s += `<path d="M34 18v12M30 22l4-4 4 4" fill="none" stroke="#ffb066" stroke-width="2" stroke-linecap="round" transform="rotate(-90 34 24)"/>`;
  if (t === 'bif') s += `<path d="M24 24l-6-5" stroke="#ff9127" stroke-width="3" stroke-linecap="round"/>`;
  return s + '</svg>';
}
function modeIcon(k) {
  const O = '#ff9127', W = '#e4e4e2';
  if (k === 'retos') return `<svg viewBox="0 0 48 48"><polygon points="${hexPts(24, 24, 20)}" fill="none" stroke="${O}" stroke-width="3"/><path d="M24 13l3.3 7 7.7.9-5.7 5.2 1.6 7.6L24 30l-6.9 3.7 1.6-7.6-5.7-5.2 7.7-.9z" fill="${W}"/></svg>`;
  if (k === 'sorp') return `<svg viewBox="0 0 48 48"><polygon points="${hexPts(24, 24, 20)}" fill="none" stroke="${O}" stroke-width="3"/><path d="M12 30c6 0 6-12 12-12s6 12 12 12" fill="none" stroke="${W}" stroke-width="3.5" stroke-linecap="round"/><circle cx="12" cy="30" r="4" fill="${O}"/></svg>`;
  if (k === 'libre') return `<svg viewBox="0 0 48 48"><polygon points="${hexPts(16, 18, 10)}" fill="#383835" stroke="${W}" stroke-width="2"/><polygon points="${hexPts(33, 18, 10)}" fill="#383835" stroke="${W}" stroke-width="2"/><polygon points="${hexPts(24.5, 32.7, 10)}" fill="${O}" stroke="${W}" stroke-width="2"/></svg>`;
  return `<svg viewBox="0 0 48 48"><path d="M6 14h30M6 24h36M6 34h26" stroke="#55554f" stroke-width="7" stroke-linecap="round"/><circle cx="36" cy="14" r="5" fill="#e0463a"/><circle cx="42" cy="24" r="5" fill="#3f86e8"/><circle cx="32" cy="34" r="5" fill="#f2b630"/></svg>`;
}

/* ================= juego: ventana, escena, bucle ================= */
const store = {
  get(k, d) { try { const v = localStorage.getItem('ig3d_mj_hexapista_' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('ig3d_mj_hexapista_' + k, JSON.stringify(v)); } catch (e) { } }
};
let GAME = null;
function createGame() {
  const listeners = [], timers = [], disposables = [];
  const on = (el, ev, fn, opt) => { el.addEventListener(ev, fn, opt); listeners.push([el, ev, fn, opt]); };
  const later = (fn, ms) => { const id = setTimeout(() => { const i = timers.indexOf(id); if (i >= 0) timers.splice(i, 1); fn(); }, ms); timers.push(id); return id; };
  const clearLater = id => { clearTimeout(id); const i = timers.indexOf(id); if (i >= 0) timers.splice(i, 1); };
  const D = (tag, cls, html, parent) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; if (parent) parent.appendChild(e); return e; };

  /* ---------- raíz y render ---------- */
  const root = D('div', 'hxp'); root.tabIndex = -1;
  const st = D('style', null, CSS, root);
  document.body.appendChild(root);
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  root.appendChild(renderer.domElement);
  const canvas = renderer.domElement;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x161615);
  scene.fog = new THREE.Fog(0x161615, 11000, 26000);
  const camera = new THREE.PerspectiveCamera(42, 1, 20, 60000); camera.up.set(0, 0, 1);
  const hemi = new THREE.HemisphereLight(0xe6e8ec, 0x2b2723, 1.05); hemi.position.set(0, 0, 1); scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff0db, 2.3); sun.position.set(-3200, -4200, 7600); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); const sc = sun.shadow.camera; sc.left = -4600; sc.right = 4600; sc.top = 4600; sc.bottom = -4600; sc.near = 1000; sc.far = 20000;
  sun.shadow.bias = -0.0004; sun.shadow.normalBias = 6; scene.add(sun); scene.add(sun.target);
  const fill = new THREE.DirectionalLight(0xbfc8ff, 0.35); fill.position.set(4000, 3500, 2500); scene.add(fill);
  // mapa de entorno para el brillo de las canicas
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const eb = new THREE.Mesh(new THREE.BoxGeometry(100, 100, 100), new THREE.MeshBasicMaterial({ color: 0x2a2a28, side: THREE.BackSide })); envScene.add(eb);
  const lamp = (x, y, z, sx, sy, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(sx, sy), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); envScene.add(m); };
  lamp(0, 0, 49, 50, 30, 0xffffff); lamp(-49, 10, 10, 30, 20, 0xffc890); lamp(45, -20, 15, 20, 30, 0x9fb4ff); lamp(10, 49, -5, 60, 8, 0x777777);
  const envRT = pmrem.fromScene(envScene, 0.02);
  envScene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  pmrem.dispose();

  /* ---------- material con brillo por pieza ---------- */
  const glowData = new Uint8Array(256 * 4);
  const glowTex = new THREE.DataTexture(glowData, 256, 1, THREE.RGBAFormat); glowTex.needsUpdate = true;
  const glowA = new Float32Array(256), glowC = new Float32Array(256 * 3), glowErr = new Uint8Array(256);
  const pieceMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.58, metalness: 0.06 });
  pieceMat.onBeforeCompile = sh => {
    sh.uniforms.glowTex = { value: glowTex };
    sh.vertexShader = 'attribute float pid;\nuniform sampler2D glowTex;\nvarying vec3 vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vGlow = texelFetch(glowTex, ivec2(int(pid + 0.5), 0), 0).rgb;');
    sh.fragmentShader = 'varying vec3 vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vGlow * 0.7;');
  };
  pieceMat.customProgramCacheKey = () => 'hxp_glow';
  const boardMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  const ghostMat = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false, roughness: 0.6, emissive: 0x332211 });
  disposables.push(pieceMat, boardMat, ghostMat, glowTex);

  const staticMesh = new THREE.Mesh(new THREE.BufferGeometry(), pieceMat); staticMesh.castShadow = true; staticMesh.receiveShadow = true; scene.add(staticMesh);
  const boardMesh = new THREE.Mesh(new THREE.BufferGeometry(), boardMat); boardMesh.receiveShadow = true; scene.add(boardMesh);
  const ghostMesh = new THREE.Mesh(new THREE.BufferGeometry(), ghostMat); ghostMesh.visible = false; ghostMesh.renderOrder = 5; scene.add(ghostMesh);
  // suelo con viñeta
  const fc = document.createElement('canvas'); fc.width = fc.height = 256; const fx = fc.getContext('2d');
  const grd = fx.createRadialGradient(128, 128, 10, 128, 128, 128); grd.addColorStop(0, '#2a2a28'); grd.addColorStop(0.55, '#1c1c1b'); grd.addColorStop(1, '#161615');
  fx.fillStyle = grd; fx.fillRect(0, 0, 256, 256);
  const floorTex = new THREE.CanvasTexture(fc); floorTex.colorSpace = THREE.SRGBColorSpace;
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40000, 40000), new THREE.MeshBasicMaterial({ map: floorTex })); floor.position.z = -47; scene.add(floor);
  disposables.push(floorTex);

  /* canicas */
  const marbleGeo = new THREE.SphereGeometry(BR, 28, 18);
  const marbleMat = new THREE.MeshStandardMaterial({ metalness: 0.78, roughness: 0.1, envMap: envRT.texture, envMapIntensity: 1.25 });
  const MAXM = 48;
  const marbles = new THREE.InstancedMesh(marbleGeo, marbleMat, MAXM); marbles.castShadow = true; marbles.count = 0; marbles.frustumCulled = false;
  marbles.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXM * 3), 3); scene.add(marbles);
  disposables.push(envRT);
  /* estelas */
  const TR_N = 30, TR_M = 16;
  const trPos = new Float32Array(TR_M * TR_N * 2 * 3), trCol = new Float32Array(TR_M * TR_N * 2 * 3);
  const trIdx = []; for (let m = 0; m < TR_M; m++) for (let i = 0; i < TR_N - 1; i++) { const a = (m * TR_N + i) * 2; trIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  const trGeo = new THREE.BufferGeometry(); trGeo.setAttribute('position', new THREE.BufferAttribute(trPos, 3)); trGeo.setAttribute('color', new THREE.BufferAttribute(trCol, 3)); trGeo.setIndex(trIdx);
  const trail = new THREE.Mesh(trGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
  trail.frustumCulled = false; scene.add(trail);
  const trails = []; // por canica: lista de puntos
  /* chispas */
  const SP_N = 700;
  const spPos = new Float32Array(SP_N * 3), spCol = new Float32Array(SP_N * 3), sp = [];
  const spGeo = new THREE.BufferGeometry(); spGeo.setAttribute('position', new THREE.BufferAttribute(spPos, 3)); spGeo.setAttribute('color', new THREE.BufferAttribute(spCol, 3));
  const sprC = document.createElement('canvas'); sprC.width = sprC.height = 64; const sx = sprC.getContext('2d');
  const sg = sx.createRadialGradient(32, 32, 0, 32, 32, 32); sg.addColorStop(0, 'rgba(255,255,255,1)'); sg.addColorStop(0.3, 'rgba(255,255,255,.6)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); sx.fillStyle = sg; sx.fillRect(0, 0, 64, 64);
  const sprTex = new THREE.CanvasTexture(sprC); disposables.push(sprTex);
  const sparks = new THREE.Points(spGeo, new THREE.PointsMaterial({ size: 46, map: sprTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
  sparks.frustumCulled = false; scene.add(sparks);
  for (let i = 0; i < SP_N; i++) sp.push({ l: 0 });
  /* confeti */
  const CF_N = 280;
  const conf = new THREE.InstancedMesh(new THREE.PlaneGeometry(46, 26), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CF_N);
  conf.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CF_N * 3), 3); conf.count = 0; conf.frustumCulled = false; scene.add(conf);
  const cf = [];
  /* marcas de bocas */
  const MK_N = 600;
  const marks = new THREE.InstancedMesh(new THREE.SphereGeometry(19, 12, 8), new THREE.MeshBasicMaterial(), MK_N);
  marks.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MK_N * 3), 3); marks.count = 0; marks.frustumCulled = false; marks.renderOrder = 6; scene.add(marks);
  /* celda señalada */
  const hp = []; for (let i = 0; i <= 6; i++) { const a = Math.PI / 6 + i * Math.PI / 3; hp.push(new THREE.Vector3(RV * 0.98 * Math.cos(a), RV * 0.98 * Math.sin(a), 0)); }
  const hoverLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints(hp), new THREE.LineBasicMaterial({ color: 0xff9127 })); hoverLine.visible = false; scene.add(hoverLine);
  /* marcador de fallo */
  const failRing = new THREE.Mesh(new THREE.TorusGeometry(300, 16, 8, 48), new THREE.MeshBasicMaterial({ color: 0xe0463a, transparent: true, opacity: 0.9 })); failRing.visible = false; scene.add(failRing);
  const failLbl = D('div', 'lbl3d hid', '', root);
  /* balancines */
  const rockerGeo = new THREE.BoxGeometry(170, 26, 46); rockerGeo.translate(85, 0, 0);
  const rockerMat = new THREE.MeshStandardMaterial({ color: 0xff9127, roughness: 0.5 });
  let rockers = [];
  disposables.push(rockerGeo, rockerMat);

  /* ---------- estado ---------- */
  const audio = Audio3(store);
  const S = {
    mode: 'menu', phase: 'build', reto: 0, layout: { pieces: [], rails: [] }, W: null, sim: null,
    tool: 'hand', rot: 0, lv: 0, lvManual: false, rotManual: false, hover: null, hoverPiece: -1, hoverRail: -1, ghostOK: false, railCand: null, lastCell: '',
    undo: [], paused: false, camMode: 0, timeScale: 1, slowT: 0, acc: 0, pts: 0, ptsShown: 0, combo: 1, lastMetaT: -9, fail: null, owner: null,
    keysVisible: store.get('keys', 1) === 1, cine: null, blocked: new Set(), seed: 0, race: null, lastClac: 0, launched: new Map()
  };
  const cam = { yaw: -Math.PI / 2 - 0.35, pitch: 0.82, dist: 9500, target: new THREE.Vector3(0, 0, 200), fpos: new THREE.Vector3(), fdir: new THREE.Vector3(1, 0, 0), flook: new THREE.Vector3() };

  /* ---------- reconstrucción ---------- */
  function rebuildBoard() {
    const gb = new GB(); drawBoard(gb, S.blocked);
    boardMesh.geometry.dispose(); boardMesh.geometry = gb.geometry();
  }
  function rebuild() {
    const W = buildWorld(S.layout); S.W = W;
    const gb = new GB(); gb.o = [];
    const ownerPush = (k, n0) => { for (let i = n0; i < gb.g.length; i++) gb.o.push(k); };
    for (const wp of W.pieces) { const n0 = gb.g.length; drawPiece(gb, wp, W); ownerPush(wp.idx, n0); }
    for (const rl of W.rails) { const n0 = gb.g.length; drawRail(gb, rl, W, rl.idx); ownerPush(rl.idx, n0); }
    staticMesh.geometry.dispose(); staticMesh.geometry = gb.geometry(); S.owner = gb.o;
    S.tris = gb.tris();
    // balancines
    rockers.forEach(r => scene.remove(r)); rockers = [];
    for (const wp of W.pieces) if (wp.t === 'bif') {
      const m = new THREE.Mesh(rockerGeo, rockerMat); m.position.set(wp.cx, wp.cy, wp.cz + PZ - BR + 8); m.castShadow = true;
      m.userData = { wp, ang: 0, target: 0 }; scene.add(m); rockers.push(m);
    }
    updateMarks(); updateRockers(true);
    refreshUI();
  }
  function updateMarks() {
    if (!S.W || S.phase !== 'build' || S.mode === 'menu') { marks.count = 0; return; }
    const ps = portStatus(S.W); let k = 0; const m4 = new THREE.Matrix4(), c = new THREE.Color();
    for (const p of ps) {
      if (p.meta && !p.ok) continue; if (k >= MK_N) break;
      m4.makeTranslation(p.pos[0], p.pos[1], p.pos[2] + (p.ok ? 26 : 30)); marks.setMatrixAt(k, m4);
      c.set(p.ok ? 0xffffff : 0xff9127); marks.setColorAt(k, c); k++;
    }
    marks.count = k; marks.instanceMatrix.needsUpdate = true; if (marks.instanceColor) marks.instanceColor.needsUpdate = true;
    S.openPorts = ps.filter(p => !p.ok && !p.meta).length;
  }
  function updateRockers(snap) {
    for (const r of rockers) {
      const wp = r.userData.wp; const stv = S.sim ? (S.sim.state.get(wp.idx) || 0) : 0;
      // siguiente salida: camino 0 (cara local 2) o camino 1 (cara local 4); el balancín tapa la otra
      const exitF = (stv % 2 === 0) ? 4 : 2;
      const a = (wp.rot + exitF) * Math.PI / 3 + (exitF === 4 ? 0.35 : -0.35);
      r.userData.target = a;
      if (snap) r.userData.ang = a;
    }
  }

  /* ---------- editor ---------- */
  const pieceAt = (q, r) => S.layout.pieces.findIndex(p => p.q === q && p.r === r);
  const isFixed = i => i >= 0 && S.layout.pieces[i] && S.layout.pieces[i].fixed;
  function invLeft(t) {
    if (S.mode !== 'reto') return Infinity;
    const R = RETOS[S.reto]; const tot = R.inv[t] || 0;
    const used = t === 'rail' ? S.layout.rails.length : S.layout.pieces.filter(p => !p.fixed && p.t === t).length;
    return tot - used;
  }
  function snapshot() { S.undo.push(JSON.stringify(S.layout)); if (S.undo.length > 80) S.undo.shift(); }
  function doUndo() { if (!S.undo.length || S.phase !== 'build') return; S.layout = JSON.parse(S.undo.pop()); clearFail(); rebuild(); audio.remove(); afterEdit(); }
  function afterEdit() { if (S.mode === 'libre') store.set('libre', S.layout); updateGhost(); }
  function openPortsOfPiece(idx) {
    if (!S.W) return [];
    return portStatus(S.W).filter(p => p.piece === idx && !p.ok && !p.meta);
  }
  // encaje automático del fantasma con las bocas sueltas vecinas
  function fitGhost(t, q, r, rotPref) {
    const inc = [];
    for (let F = 0; F < 6; F++) {
      const nq = q + D6[F][0], nr = r + D6[F][1]; const j = pieceAt(nq, nr); if (j < 0) continue;
      for (const p of openPortsOfPiece(j)) if (p.F === (F + 3) % 6) inc.push({ F, L: p.L });
    }
    if (!inc.length) return null;
    let best = null;
    for (let k = 0; k < 6; k++) {
      const rot = (rotPref + k) % 6;
      for (const po of portsOf(t)) {
        const wf = (po.f + rot) % 6;
        for (const ic of inc) if (ic.F === wf) {
          const lv = ic.L - po.dh; if (lv < 0 || lv > 9) continue;
          let score = 0; for (const p2 of portsOf(t)) for (const ic2 of inc) if ((p2.f + rot) % 6 === ic2.F && lv + p2.dh === ic2.L) score++;
          if (!best || score > best.score) best = { rot, lv, score };
        }
      }
    }
    return best;
  }
  const ghostCache = new Map();
  function ghostGeo(t, rot, lv) {
    const k = t + '|' + rot + '|' + lv;
    if (ghostCache.has(k)) return ghostCache.get(k);
    const W = buildWorld({ pieces: [{ t, q: 0, r: 0, rot, lv }], rails: [] });
    const gb = new GB(); drawPiece(gb, W.pieces[0], W, { g: NOGLOW });
    const g = gb.geometry(); ghostCache.set(k, g); if (ghostCache.size > 60) { const f = ghostCache.keys().next().value; ghostCache.get(f).dispose(); ghostCache.delete(f); }
    return g;
  }
  let railGhostGeo = null;
  function findRail(idx, hitPt) {
    const pc = S.layout.pieces[idx]; if (!pc) return null;
    const open = openPortsOfPiece(idx); if (!open.length) return null;
    const cx = cellX(pc.q, pc.r), cy = cellY(pc.q, pc.r);
    const ang = Math.atan2(hitPt.y - cy, hitPt.x - cx);
    open.sort((a, b) => { const da = Math.abs(Math.atan2(Math.sin(ang - a.F * Math.PI / 3), Math.cos(ang - a.F * Math.PI / 3))), db = Math.abs(Math.atan2(Math.sin(ang - b.F * Math.PI / 3), Math.cos(ang - b.F * Math.PI / 3))); return da - db; });
    for (const po of open) {
      for (let g = 1; g <= 3; g++) {
        const tq = pc.q + D6[po.F][0] * (g + 1), tr = pc.r + D6[po.F][1] * (g + 1);
        const j = pieceAt(tq, tr); if (j < 0) continue;
        const back = (po.F + 3) % 6;
        const tp = openPortsOfPiece(j).find(p => p.F === back);
        if (tp) return { a: [pc.q, pc.r, po.F], b: [tq, tr, back], from: po };
        break;
      }
    }
    return { a: null, from: open[0] };
  }
  function updateGhost() {
    ghostMesh.visible = false; hoverLine.visible = false; S.ghostOK = false; S.railCand = null;
    if (S.mode === 'menu' || S.phase !== 'build' || !S.hover || S.editLocked) { setHint(); return; }
    const [q, r] = S.hover.cell;
    const idx = pieceAt(q, r);
    const hz = idx >= 0 ? S.layout.pieces[idx].lv * LV + TILE_T + 3 : 3;
    hoverLine.position.set(cellX(q, r), cellY(q, r), hz); hoverLine.visible = onBoard(q, r);
    hoverLine.material.color.set(0xff9127);
    if (S.tool === 'hand') { if (idx >= 0 && isFixed(idx)) hoverLine.material.color.set(0x8a8a86); setHint(); return; }
    if (S.tool === 'rail') {
      if (idx >= 0 && S.hover.pt) {
        const rc = findRail(idx, S.hover.pt);
        if (rc && rc.a) {
          const pa = S.layout.pieces[idx], pb = S.layout.pieces[pieceAt(rc.b[0], rc.b[1])];
          const W = buildWorld({ pieces: [pa, pb], rails: [{ a: rc.a, b: rc.b }] });
          const gb = new GB(); if (W.rails[0]) drawRail(gb, W.rails[0], W, NOGLOW);
          if (railGhostGeo) railGhostGeo.dispose(); railGhostGeo = gb.geometry(); ghostMesh.geometry = railGhostGeo; ghostMesh.position.set(0, 0, 0);
          S.railCand = rc; S.ghostOK = invLeft('rail') > 0; ghostMesh.visible = true;
          ghostMat.color.set(S.ghostOK ? 0xffffff : 0xff5040); ghostMat.emissive.set(S.ghostOK ? 0x332211 : 0x400000);
        }
      }
      setHint(); return;
    }
    // pieza
    const key = q + ',' + r;
    if (key !== S.lastCell) {
      S.lastCell = key; S.lvManual = false; S.rotManual = false;
      if (idx < 0) { const f = fitGhost(S.tool, q, r, S.rot); if (f) { S.rot = f.rot; S.lv = f.lv; } }
    }
    const blocked = S.blocked.has(key);
    S.ghostOK = onBoard(q, r) && idx < 0 && !blocked && invLeft(S.tool) > 0;
    ghostMesh.geometry = ghostGeo(S.tool, S.rot, S.lv);
    ghostMesh.position.set(cellX(q, r), cellY(q, r), 0);
    ghostMesh.visible = onBoard(q, r) && idx < 0 && !blocked;
    ghostMat.color.set(S.ghostOK ? 0xffffff : 0xff5040); ghostMat.emissive.set(S.ghostOK ? 0x332211 : 0x400000);
    setHint();
  }
  function placeAt() {
    if (S.phase !== 'build' || !S.hover) return;
    if (S.tool === 'rail') {
      if (!S.railCand || !S.railCand.a) { toast(L('railhint')); return; }
      if (invLeft('rail') <= 0) { toast(L('nomore')); audio.fail(); return; }
      snapshot(); S.layout.rails.push({ a: S.railCand.a, b: S.railCand.b }); clearFail(); rebuild(); audio.place(); puff(S.hover.pt.x, S.hover.pt.y, S.hover.pt.z, 0xb9c0c6); afterEdit(); return;
    }
    const [q, r] = S.hover.cell, idx = pieceAt(q, r);
    if (S.tool === 'hand') {
      if (idx < 0) return;
      if (isFixed(idx)) { toast(L('fixedp')); return; }
      // coger la pieza
      snapshot(); const p = S.layout.pieces[idx]; removePiece(idx);
      S.tool = p.t; S.rot = p.rot; S.lv = p.lv; S.lastCell = q + ',' + r; S.lvManual = true; rebuild(); audio.remove(); afterEdit(); return;
    }
    if (idx >= 0) { toast(L('occupied')); return; }
    if (!onBoard(q, r) || S.blocked.has(q + ',' + r)) return;
    if (invLeft(S.tool) <= 0) { toast(L('nomore')); audio.fail(); return; }
    snapshot();
    const np = { t: S.tool, q, r, rot: S.rot, lv: S.lv }; if (S.tool === 'lanz') np.n = 1;
    S.layout.pieces.push(np); clearFail(); rebuild(); audio.place();
    puff(cellX(q, r), cellY(q, r), S.lv * LV + 60, 0xe4e4e2);
    S.lastCell = ''; afterEdit();
    if (invLeft(S.tool) <= 0) { S.tool = 'hand'; refreshPalette(); }
  }
  function removePiece(idx) {
    const p = S.layout.pieces[idx];
    S.layout.rails = S.layout.rails.filter(rl => !((rl.a[0] === p.q && rl.a[1] === p.r) || (rl.b[0] === p.q && rl.b[1] === p.r)));
    S.layout.pieces.splice(idx, 1);
  }
  function deleteHovered() {
    if (S.phase !== 'build' || !S.hover) return;
    if (S.hoverRail >= 0) { snapshot(); S.layout.rails.splice(S.hoverRail, 1); S.hoverRail = -1; clearFail(); rebuild(); audio.remove(); afterEdit(); return; }
    const idx = pieceAt(S.hover.cell[0], S.hover.cell[1]); if (idx < 0) return;
    if (isFixed(idx)) { toast(L('fixedp')); return; }
    snapshot(); removePiece(idx); clearFail(); rebuild(); audio.remove(); afterEdit();
  }
  function rotateAct(dir) {
    if (S.phase !== 'build') return;
    dir = dir || 1;
    if (S.tool !== 'hand' && S.tool !== 'rail') {
      S.rot = (S.rot + dir + 6) % 6; S.rotManual = true;
      if (S.hover && !S.lvManual) { const [q, r] = S.hover.cell; const f = fitGhost(S.tool, q, r, S.rot); if (f && f.rot === S.rot) S.lv = f.lv; }
      audio.rot(); flashHint(L('geo_rot') + ' · ' + (S.rot * 60) + '°'); updateGhost(); return;
    }
    if (S.hover) { const idx = pieceAt(S.hover.cell[0], S.hover.cell[1]); if (idx >= 0) { if (isFixed(idx)) { toast(L('fixedp')); return; } snapshot(); const p = S.layout.pieces[idx]; p.rot = (p.rot + dir + 6) % 6; clearFail(); rebuild(); audio.rot(); flashHint(L('geo_rot') + ' · ' + (p.rot * 60) + '°'); afterEdit(); } }
  }
  function levelAct(d) {
    if (S.phase !== 'build') return;
    if (S.tool !== 'hand' && S.tool !== 'rail') { S.lv = clamp(S.lv + d, 0, 9); S.lvManual = true; audio.rot(); flashHint(Lf('geo_lv', { n: S.lv, h: S.lv * LV })); updateGhost(); return; }
    if (S.hover) { const idx = pieceAt(S.hover.cell[0], S.hover.cell[1]); if (idx >= 0) { if (isFixed(idx)) { toast(L('fixedp')); return; } const p = S.layout.pieces[idx]; const nl = clamp(p.lv + d, 0, 9); if (nl === p.lv) return; snapshot(); p.lv = nl; clearFail(); rebuild(); audio.rot(); flashHint(Lf('geo_lv', { n: p.lv, h: p.lv * LV })); afterEdit(); } }
  }
  function setLaunchN(n) {
    if (S.phase !== 'build' || !S.hover || S.mode !== 'libre') return false;
    const idx = pieceAt(S.hover.cell[0], S.hover.cell[1]); if (idx < 0 || S.layout.pieces[idx].t !== 'lanz') return false;
    S.layout.pieces[idx].n = n; rebuild(); audio.rot(); toast(PN('lanz') + ': ' + n + ' ' + L('marbles').toLowerCase()); afterEdit(); return true;
  }
  /* ---------- selección con el ratón ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  function pick(cx, cy) {
    const rc = canvas.getBoundingClientRect();
    ndc.set((cx - rc.left) / rc.width * 2 - 1, -(cy - rc.top) / rc.height * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects([staticMesh, boardMesh], false);
    S.hoverRail = -1;
    for (const h of hits) {
      if (h.object === staticMesh && S.owner) {
        const o = S.owner[h.faceIndex * 3];
        if (o >= S.layout.pieces.length) { S.hoverRail = o - S.layout.pieces.length; const rl = S.layout.rails[S.hoverRail]; if (rl && S.tool !== 'rail') return { cell: [rl.a[0], rl.a[1]], pt: h.point, rail: true }; continue; }
        const p = S.layout.pieces[o]; if (p) return { cell: [p.q, p.r], pt: h.point };
      }
      if (h.object === boardMesh) return { cell: worldToCell(h.point.x, h.point.y), pt: h.point };
    }
    // plano z=0
    const t = -ray.ray.origin.z / ray.ray.direction.z;
    if (t > 0) { const p = ray.ray.origin.clone().addScaledVector(ray.ray.direction, t); return { cell: worldToCell(p.x, p.y), pt: p }; }
    return null;
  }

  /* ---------- efectos ---------- */
  const _c = new THREE.Color();
  function spawn(x, y, z, vx, vy, vz, life, col) {
    for (let i = 0; i < SP_N; i++) { const p = sp[(S.spI = ((S.spI || 0) + 1) % SP_N)]; if (p.l <= 0 || i > 40) { Object.assign(p, { x, y, z, vx, vy, vz, l: life, ml: life }); _c.set(col); p.r = _c.r; p.g = _c.g; p.b = _c.b; return; } }
  }
  function puff(x, y, z, col) { for (let i = 0; i < 18; i++) { const a = Math.random() * 6.283, s = 300 + Math.random() * 500; spawn(x, y, z, Math.cos(a) * s, Math.sin(a) * s, 200 + Math.random() * 500, 0.35 + Math.random() * 0.2, col); } }
  function burst(x, y, z, col, n, sp0) { for (let i = 0; i < (n || 40); i++) { const a = Math.random() * 6.283, b = Math.random() * 1.2 + 0.2, s = (sp0 || 1400) * (0.4 + Math.random() * 0.6); spawn(x, y, z, Math.cos(a) * Math.cos(b) * s, Math.sin(a) * Math.cos(b) * s, Math.sin(b) * s + 300, 0.6 + Math.random() * 0.6, col); } }
  function firework(x, y, z) {
    const cols = [0xff9127, 0xffb066, 0xffffff, 0xe2b94f];
    burst(x, y, z + 700, cols[(Math.random() * 4) | 0], 70, 1700);
    for (let i = 0; i < 12; i++) spawn(x, y, z + i * 50, (Math.random() - .5) * 60, (Math.random() - .5) * 60, 400, 0.4, 0xffb066);
  }
  function confetti(x, y, z, n) {
    const cols = [0xff9127, 0xffb066, 0xe4e4e2, 0xe2b94f, 0xc8674f, 0x9fb4c8];
    for (let i = 0; i < (n || 160); i++) {
      if (cf.length >= CF_N) cf.shift();
      const a = Math.random() * 6.283, s = 600 + Math.random() * 1600;
      cf.push({ x: x + (Math.random() - .5) * 400, y: y + (Math.random() - .5) * 400, z, vx: Math.cos(a) * s * 0.6, vy: Math.sin(a) * s * 0.6, vz: 1800 + Math.random() * 2200, rx: Math.random() * 6, ry: Math.random() * 6, wr: (Math.random() - .5) * 14, l: 3.5 + Math.random() * 1.5, c: cols[i % cols.length] });
    }
  }
  function floatPts(x, y, z, txt) {
    const d = D('div', 'lbl3d pts', txt, root); const v = new THREE.Vector3(x, y, z).project(camera);
    const rc = canvas.getBoundingClientRect();
    d.style.left = ((v.x + 1) / 2 * rc.width) + 'px'; d.style.top = ((1 - v.y) / 2 * rc.height) + 'px';
    requestAnimationFrame(() => { d.style.transform = 'translate(-50%,-260%)'; d.style.opacity = '0'; });
    later(() => d.remove(), 1100);
  }
  function setGlow(i, col, a) { if (i < 0 || i > 254) return; glowA[i] = Math.max(glowA[i], a); _c.set(col); glowC[i * 3] = _c.r; glowC[i * 3 + 1] = _c.g; glowC[i * 3 + 2] = _c.b; }
  function clearFail() { S.fail = null; failRing.visible = false; failLbl.classList.add('hid'); glowErr.fill(0); }
  function showFail(f) {
    if (!f || f.piece == null) return;
    S.fail = f;
    let x, y, z;
    if (f.piece < S.layout.pieces.length) { const p = S.layout.pieces[f.piece]; x = cellX(p.q, p.r); y = cellY(p.q, p.r); z = p.lv * LV + TILE_T + 6; }
    else { const rl = S.W.rails[f.piece - S.layout.pieces.length]; if (!rl) return; x = (rl.A[0] + rl.B[0]) / 2; y = (rl.A[1] + rl.B[1]) / 2; z = (rl.A[2] + rl.B[2]) / 2 - 60; }
    failRing.position.set(x, y, z); failRing.visible = true; glowErr[f.piece] = 1;
    failLbl.textContent = L('leg_err'); failLbl.classList.remove('hid');
    refreshLegend();
  }
  function shake(a) { S.shake = Math.max(S.shake || 0, a); }
  /* ---------- cámara ---------- */
  function frameAll(instant) {
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, z1 = 0;
    const ps = S.layout.pieces.length ? S.layout.pieces : BOARD.map(([q, r]) => ({ q, r, lv: 0 }));
    for (const p of ps) { const x = cellX(p.q, p.r), y = cellY(p.q, p.r); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z1 = Math.max(z1, (p.lv || 0) * LV); }
    const pad = S.mode === 'reto' || S.mode === 'libre' ? 1500 : 900;
    x0 -= pad; x1 += pad; y0 -= pad * 0.7; y1 += pad * 0.7;
    const span = Math.max(x1 - x0, (y1 - y0) * camera.aspect, 4200);
    cam.target.set((x0 + x1) / 2, (y0 + y1) / 2, z1 * 0.35);
    cam.dist = clamp(span / (2 * Math.tan(camera.fov * Math.PI / 360)) / Math.max(1, camera.aspect) * 1.05 + 300, 2200, 16000);
    if (instant) applyCam();
  }
  function applyCam() {
    const cp = Math.cos(cam.pitch), spn = Math.sin(cam.pitch);
    camera.position.set(cam.target.x + cam.dist * cp * Math.cos(cam.yaw), cam.target.y + cam.dist * cp * Math.sin(cam.yaw), cam.target.z + cam.dist * spn);
    camera.lookAt(cam.target);
  }
  function leadMarble() {
    if (!S.sim) return null; let best = null;
    for (const m of S.sim.marbles) if (m.mode === 'rail' || m.mode === 'air') { if (!best || m.id < best.id) best = m; }
    if (!best && S.sim.marbles.length) best = S.sim.marbles[S.sim.marbles.length - 1];
    if (S.mode === 'carrera' && S.sim) { // en carrera, la que va delante (más a la derecha)
      let bx = -1e9; for (const m of S.sim.marbles) if ((m.mode === 'rail' || m.mode === 'air') && m.px > bx) { bx = m.px; best = m; }
    }
    return best;
  }
  const _v = new THREE.Vector3(), _w = new THREE.Vector3();
  function updateCamera(dt) {
    let fov = 42;
    if (S.cine) {
      S.cine.t += dt; const c = S.cine;
      cam.yaw += dt * 0.45; cam.pitch = lerp(cam.pitch, 0.55, dt * 1.5); cam.dist = lerp(cam.dist, c.dist, dt * 1.2); cam.target.lerp(c.target, dt * 2.5); applyCam();
    } else if (S.phase !== 'build' && S.camMode > 0 && S.sim) {
      const m = leadMarble();
      if (m) {
        let fresh = false; if (!S.camPrev) { S.camPrev = new THREE.Vector3(m.px, m.py, m.pz); fresh = true; }
        _v.set(m.px - S.camPrev.x, m.py - S.camPrev.y, m.pz - S.camPrev.z); S.camPrev.set(m.px, m.py, m.pz);
        if (_v.lengthSq() > 4) { _v.normalize(); cam.fdir.lerp(_v, Math.min(1, dt * (S.camMode === 2 ? 6 : 2.5))).normalize(); }
        if (S.camMode === 1) {
          _w.set(m.px - cam.fdir.x * 1300, m.py - cam.fdir.y * 1300, m.pz + 750);
          if (fresh) { cam.fpos.copy(camera.position); cam.flook.set(m.px, m.py, m.pz); }
          cam.fpos.lerp(_w, Math.min(1, dt * 2.5)); camera.position.copy(cam.fpos);
          cam.flook.lerp(_v.set(m.px, m.py, m.pz), Math.min(1, dt * 6)); camera.lookAt(cam.flook);
        } else {
          const fd = cam.fdir; const h = Math.hypot(fd.x, fd.y) || 1;
          camera.position.set(m.px - fd.x / h * 330, m.py - fd.y / h * 330, m.pz + 190);
          camera.lookAt(m.px + fd.x * 900, m.py + fd.y * 900, m.pz + fd.z * 600 - 40); fov = 70;
        }
      } else applyCam();
    } else applyCam();
    if (S.shake > 0) { camera.position.x += (Math.random() - .5) * S.shake * 60; camera.position.y += (Math.random() - .5) * S.shake * 60; camera.position.z += (Math.random() - .5) * S.shake * 40; S.shake = Math.max(0, S.shake - dt * 3); }
    if (Math.abs(camera.fov - fov) > 0.1) { camera.fov = lerp(camera.fov, fov, Math.min(1, dt * 5)); camera.updateProjectionMatrix(); }
  }
  /* ---------- bucle ---------- */
  let raf = 0, last = performance.now(), frames = 0, fpsT = 0;
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), s4 = new THREE.Vector3(), p4 = new THREE.Vector3();
  function stepSim(dt) {
    if (!S.sim || S.phase !== 'run' || S.paused || S.counting) return;
    if (S.slowT > 0) { S.slowT -= dt; S.timeScale = lerp(S.timeScale, 0.3, Math.min(1, dt * 10)); } else S.timeScale = lerp(S.timeScale, 1, Math.min(1, dt * 4));
    S.acc += dt * S.timeScale; let n = 0;
    const t0 = performance.now();
    while (S.acc >= DT && n < 24) { S.sim.step(); S.acc -= DT; n++; }
    if (n) S.msStep = (performance.now() - t0) / n;
    if (n >= 24) S.acc = 0;
    handleEvents();
  }
  function handleEvents() {
    const sim = S.sim, W = S.W;
    for (const ev of sim.events) {
      const m = ev.m != null ? sim.marbles[ev.m] : null;
      const wp = ev.piece != null && ev.piece < W.pieces.length ? W.pieces[ev.piece] : null;
      switch (ev.e) {
        case 'enter': setGlow(ev.piece, MCOL[ev.col] || 0xffffff, 1); break;
        case 'clac': { const t = performance.now(); if (t - S.lastClac > 45) { audio.clac(ev.v); S.lastClac = t; } addPts(10); break; }
        case 'launch': audio.launch(); S.launched.set(ev.piece, (S.launched.get(ev.piece) || 0) + 1); if (wp) puff(wp.cx, wp.cy, wp.cz + PZ + 100, 0xffb066); break;
        case 'switch': audio.sw(); updateRockers(false); break;
        case 'jump': audio.jump(); S.slowT = Math.max(S.slowT, 0.5); addPts(250, m); break;
        case 'catch': audio.catch_(); if (m) burst(m.px, m.py, m.pz, 0xffb066, 30, 900); addPts(300, m); shake(0.4); break;
        case 'meta': {
          const tnow = sim.t; S.combo = (tnow - S.lastMetaT < 2.2) ? S.combo + 1 : 1; S.lastMetaT = tnow;
          audio.meta(S.combo - 1); if (wp) { burst(wp.cx, wp.cy, wp.cz + PZ + 40, 0xe2b94f, 60, 1500); firework(wp.cx, wp.cy, wp.cz + PZ); setGlow(ev.piece, 0xffd36b, 1.4); }
          addPts(500 * S.combo, m, S.combo > 1 ? '×' + S.combo + ' ' + L('combo') : null); shake(0.5);
          const left = sim.queue.length + sim.marbles.filter(x => x.mode === 'rail' || x.mode === 'air').length;
          if (left === 0) S.slowT = 0.9;
          if (S.mode === 'carrera' && !S.race.winner) raceWinner(m);
          break;
        }
        case 'lost': audio.fail(); if (m) burst(m.px, m.py, m.pz, 0xe0463a, 40, 900); shake(0.6); if (S.mode !== 'sorp') showFail(sim.fails[sim.fails.length - 1]); break;
        case 'end': { const s0 = sim; later(() => { if (S.sim === s0) finishRun(); }, 650); break; }
      }
    }
    sim.events.length = 0;
  }
  function addPts(n, m, extra) {
    S.pts += n;
    if (m && n >= 200) floatPts(m.px, m.py, m.pz + 100, '+' + n + (extra ? ' <small>' + extra + '</small>' : ''));
  }
  function updateMarbles() {
    let k = 0; const c = new THREE.Color();
    const sim = S.phase !== 'build' ? S.sim : null;
    if (sim) for (const m of sim.marbles) {
      if (m.mode === 'lost' && sim.t - (S.lostT || 0) > 99) continue;
      if (k >= MAXM) break;
      m4.makeTranslation(m.px, m.py, m.pz); marbles.setMatrixAt(k, m4); c.set(MCOL[m.col] || 0xffffff); marbles.setColorAt(k, c); k++;
    }
    // canicas en espera sobre los lanzadores
    if (S.W) for (const L0 of S.W.launchers) {
      const n = L0.src.n || 1, used = sim ? (S.launched.get(L0.idx) || 0) : 0;
      for (let i = used; i < n && k < MAXM; i++) {
        const y = (i - (n - 1) / 2) * 62; const p = xform([-190, y, 0], L0.rot, L0.cx, L0.cy, L0.cz);
        s4.set(0.5, 0.5, 0.5); p4.set(p[0], p[1], p[2] + TILE_T + PZ + 150 + 30); m4.compose(p4, q4, s4);
        marbles.setMatrixAt(k, m4);
        const cols = L0.src.cols; const cn = cols ? cols[i % cols.length] : ['steel', 'glass', 'violet'][i % 3];
        c.set(MCOL[cn]); marbles.setColorAt(k, c); k++;
      }
    }
    marbles.count = k; marbles.instanceMatrix.needsUpdate = true; if (marbles.instanceColor) marbles.instanceColor.needsUpdate = true;
  }
  function updateTrails() {
    const sim = S.phase !== 'build' ? S.sim : null;
    trPos.fill(0); trCol.fill(0);
    if (!sim) { trGeo.attributes.position.needsUpdate = true; trGeo.attributes.color.needsUpdate = true; return; }
    const cp = camera.position;
    sim.marbles.forEach((m, mi) => {
      if (mi >= TR_M) return;
      const tr = trails[mi] || (trails[mi] = []);
      if (m.mode === 'rail' || m.mode === 'air') { tr.unshift([m.px, m.py, m.pz]); if (tr.length > TR_N) tr.pop(); }
      else if (tr.length) tr.pop();
      if (tr.length) { const lp = tr[tr.length - 1]; for (let i = tr.length; i < TR_N; i++) { const o = (mi * TR_N + i) * 6; trPos[o] = trPos[o + 3] = lp[0]; trPos[o + 1] = trPos[o + 4] = lp[1]; trPos[o + 2] = trPos[o + 5] = lp[2]; } }
      else for (let i = 0; i < TR_N; i++) { const o = (mi * TR_N + i) * 6; trPos[o + 2] = trPos[o + 5] = -9999; }
      _c.set(MCOL[m.col] || 0xffffff);
      for (let i = 0; i < tr.length; i++) {
        const a = tr[i], b = tr[Math.min(i + 1, tr.length - 1)], a0 = tr[Math.max(i - 1, 0)];
        let dx = a0[0] - b[0], dy = a0[1] - b[1], dz = a0[2] - b[2];
        const vx = a[0] - cp.x, vy = a[1] - cp.y, vz = a[2] - cp.z;
        let sx = dy * vz - dz * vy, sy = dz * vx - dx * vz, sz = dx * vy - dy * vx; const l = Math.hypot(sx, sy, sz) || 1;
        const w = BR * 0.75 * (1 - i / TR_N); sx = sx / l * w; sy = sy / l * w; sz = sz / l * w;
        const o = (mi * TR_N + i) * 6;
        trPos[o] = a[0] + sx; trPos[o + 1] = a[1] + sy; trPos[o + 2] = a[2] + sz; trPos[o + 3] = a[0] - sx; trPos[o + 4] = a[1] - sy; trPos[o + 5] = a[2] - sz;
        const f = Math.pow(1 - i / TR_N, 1.6) * 0.8;
        trCol[o] = trCol[o + 3] = _c.r * f + 0.15 * f; trCol[o + 1] = trCol[o + 4] = _c.g * f + 0.1 * f; trCol[o + 2] = trCol[o + 5] = _c.b * f;
      }
    });
    trGeo.attributes.position.needsUpdate = true; trGeo.attributes.color.needsUpdate = true;
  }
  function updateParticles(dt) {
    let alive = 0;
    for (let i = 0; i < SP_N; i++) {
      const p = sp[i];
      if (p.l > 0) {
        p.l -= dt; p.vz -= 2400 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.vx *= 0.985; p.vy *= 0.985;
        const f = Math.max(0, p.l / p.ml);
        spPos[i * 3] = p.x; spPos[i * 3 + 1] = p.y; spPos[i * 3 + 2] = p.z; spCol[i * 3] = p.r * f; spCol[i * 3 + 1] = p.g * f; spCol[i * 3 + 2] = p.b * f; alive++;
      } else { spPos[i * 3 + 2] = -9999; spCol[i * 3] = spCol[i * 3 + 1] = spCol[i * 3 + 2] = 0; }
    }
    spGeo.attributes.position.needsUpdate = true; spGeo.attributes.color.needsUpdate = true;
    // confeti
    let k = 0; const e = new THREE.Euler();
    for (let i = cf.length - 1; i >= 0; i--) { const c = cf[i]; c.l -= dt; if (c.l <= 0 || c.z < -40) cf.splice(i, 1); }
    for (const c of cf) {
      c.vz -= 2600 * dt; c.vx *= 0.97; c.vy *= 0.97; if (c.vz < -500) c.vz = -500 + (c.vz + 500) * 0.9;
      c.x += c.vx * dt + Math.sin(c.rx * 3) * 4; c.y += c.vy * dt; c.z += c.vz * dt; c.rx += c.wr * dt; c.ry += c.wr * 0.7 * dt;
      e.set(c.rx, c.ry, 0); q4.setFromEuler(e); s4.set(1, 1, 1); p4.set(c.x, c.y, c.z); m4.compose(p4, q4, s4); conf.setMatrixAt(k, m4); _c.set(c.c); conf.setColorAt(k, _c); k++;
    }
    q4.identity();
    conf.count = k; conf.instanceMatrix.needsUpdate = true; if (conf.instanceColor) conf.instanceColor.needsUpdate = true;
  }
  function updateGlow(dt) {
    for (let i = 0; i < 256; i++) {
      let r = glowC[i * 3] * glowA[i], g = glowC[i * 3 + 1] * glowA[i], b = glowC[i * 3 + 2] * glowA[i];
      if (glowErr[i]) { const pu = 0.45 + 0.35 * Math.sin(performance.now() / 160); r = Math.max(r, 0.9 * pu); g = Math.max(g, 0.1 * pu); b = Math.max(b, 0.08 * pu); }
      glowData[i * 4] = clamp(r * 200, 0, 255); glowData[i * 4 + 1] = clamp(g * 200, 0, 255); glowData[i * 4 + 2] = clamp(b * 200, 0, 255);
      glowA[i] = Math.max(0, glowA[i] - dt * 0.9);
    }
    glowTex.needsUpdate = true;
  }
  function frame(now) {
    raf = requestAnimationFrame(frame);
    let dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (S.testFreeze) dt = 0;
    stepSim(dt);
    if (S.phase === 'run' && S.sim && !S.paused) {
      let vmax = 0, n = 0; for (const m of S.sim.marbles) if (m.mode === 'rail') { vmax = Math.max(vmax, Math.abs(m.v)); n++; }
      audio.roll(vmax, n); S.vmax = vmax;
    } else audio.roll(0, 0);
    for (const r of rockers) { r.userData.ang += (r.userData.target - r.userData.ang) * Math.min(1, dt * 14); r.rotation.z = r.userData.ang; }
    updateMarbles(); updateTrails(); updateParticles(dt); updateGlow(dt);
    if (failRing.visible) { const s = 1 + 0.08 * Math.sin(now / 150); failRing.scale.set(s, s, 1); placeLbl(failLbl, failRing.position, 60); }
    if (S.menuSpin && !S.cine) { cam.yaw += dt * 0.08; }
    updateCamera(dt);
    tickUI(dt);
    renderer.render(scene, camera);
    frames++; fpsT += dt; if (fpsT > 1) { S.fps = frames / fpsT; frames = 0; fpsT = 0; }
  }
  function placeLbl(el, pos, dz) {
    _v.set(pos.x, pos.y, pos.z + (dz || 0)).project(camera);
    if (_v.z > 1) { el.style.display = 'none'; return; } el.style.display = '';
    el.style.left = ((_v.x + 1) / 2 * canvas.clientWidth) + 'px'; el.style.top = ((1 - _v.y) / 2 * canvas.clientHeight) + 'px';
  }
  function resize() {
    const w = root.clientWidth || window.innerWidth, h = root.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false); canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
    camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  /* ---------- interfaz ---------- */
  const tip = D('div', 'tip', '', root);
  const bar = D('div', 'bar', '', root);
  const score = D('div', 'score', '', root);
  const speedo = D('div', 'speedo hid', '', root);
  const pal = D('div', 'pal', '', root);
  const act = D('div', 'act', '', root);
  const legend = D('div', 'legend', '', root);
  const keys = D('div', 'keys', '', root);
  const hint = D('div', 'hint', '', root);
  const ban = D('div', 'ban', '<div class="t1"></div><div class="t2"></div><div class="t3"></div>', root);
  const card = D('div', 'card hid', '', root);
  const menu = D('div', 'menu hid', '', root);
  const toastEl = D('div', 'toast', '', root);
  const betp = D('div', 'betp hid', '', root);
  const fileIn = D('input', null, null, root); fileIn.type = 'file'; fileIn.accept = '.json,application/json'; fileIn.style.display = 'none';
  function btn(icon, label, tipTxt, fn, cls) {
    const b = D('button', 'b' + (cls ? ' ' + cls : '') + (label ? '' : ' ico'), (icon ? svg(icon) : '') + (label ? '<span>' + label + '</span>' : ''));
    if (tipTxt) b.dataset.tip = tipTxt;
    b.onclick = e => { e.stopPropagation(); audio.init(); audio.btn(); b.classList.add('press'); later(() => b.classList.remove('press'), 110); fn(e); };
    return b;
  }
  on(root, 'pointerover', e => {
    const t = e.target.closest && e.target.closest('[data-tip]');
    if (!t || !root.contains(t)) { tip.style.opacity = 0; return; }
    tip.textContent = t.dataset.tip; tip.style.opacity = 1;
    const r = t.getBoundingClientRect(), rr = root.getBoundingClientRect();
    let x = r.left - rr.left + r.width / 2 - tip.offsetWidth / 2, y = r.bottom - rr.top + 8;
    if (y + tip.offsetHeight > rr.height - 4) y = r.top - rr.top - tip.offsetHeight - 8;
    tip.style.left = clamp(x, 4, rr.width - tip.offsetWidth - 4) + 'px'; tip.style.top = y + 'px';
  });
  on(root, 'pointerout', e => { if (!e.relatedTarget || !(e.relatedTarget.closest && e.relatedTarget.closest('[data-tip]'))) tip.style.opacity = 0; });
  let toastT = 0;
  function toast(m) { toastEl.textContent = m; toastEl.style.opacity = 1; if (toastT) clearLater(toastT); toastT = later(() => { toastEl.style.opacity = 0; toastT = 0; }, 1800); }
  let hintFlash = 0, hintMsg = '';
  function flashHint(m) { hintMsg = m; hintFlash = 1.8; hint.innerHTML = m; hint.classList.remove('hid'); }
  function setHint() {
    if (hintFlash > 0) return;
    let m = '';
    if (S.mode === 'menu') { hint.classList.add('hid'); return; }
    if (S.phase === 'build' && !S.editLocked) {
      if (S.tool === 'rail') m = L('railhint');
      else if (S.tool !== 'hand') m = '<b>' + PN(S.tool) + '</b> · ' + L('holdpiece') + ' · ' + Lf('geo_lv', { n: S.lv, h: S.lv * LV });
      else if (S.mode === 'reto') m = RETOS[S.reto].h[LANG === 'va' ? 1 : LANG === 'en' ? 2 : 0];
      else m = L('free_goal');
    } else if (S.mode === 'sorp') m = L('surprise_goal') + (S.nextIn > 0 ? ' · ' + L('next') + ' ' + Math.ceil(S.nextIn) + ' s' : '');
    else if (S.mode === 'carrera') m = S.phase === 'build' ? L('bet_hint') : L('phys');
    else if (S.mode === 'reto') m = RETOS[S.reto].h[LANG === 'va' ? 1 : LANG === 'en' ? 2 : 0];
    else m = L('free_goal');
    hint.innerHTML = m; hint.classList.toggle('hid', !m);
  }
  function banner(t1, t2, t3, ms, org) {
    const [a, b, c] = ban.children; a.textContent = t1 || ''; b.textContent = t2 || ''; c.textContent = t3 || ''; a.classList.toggle('org', !!org);
    ban.classList.remove('show'); void ban.offsetWidth; ban.classList.add('show');
    if (S.banT) clearLater(S.banT); S.banT = later(() => { ban.classList.remove('show'); S.banT = 0; }, ms || 1500);
  }
  const camNames = () => TX.cams[LANG === 'va' ? 1 : LANG === 'en' ? 2 : 0];
  function renderBar() {
    bar.innerHTML = '';
    const lg = D('div', 'logo', `<svg viewBox="0 0 24 24" width="18" height="18"><polygon points="${hexPts(12, 12, 10)}" fill="none" stroke="#ff9127" stroke-width="2.4"/><circle cx="12" cy="12" r="3.4" fill="#e4e4e2"/></svg>` + L('title'), bar);
    if (S.mode !== 'menu') bar.appendChild(btn('menu', L('menu'), L('t_menu'), () => showMenu()));
    if (S.mode !== 'menu') bar.appendChild(btn(S.paused ? 'play' : 'pause', L('pause'), L('t_pause'), togglePause, S.paused ? 'on' : ''));
    if (S.mode !== 'menu') bar.appendChild(btn('restart', L('restart'), L('t_restart'), e => restartAct(e && e.shiftKey)));
    if (S.mode !== 'menu') bar.appendChild(btn('camera', camNames()[S.camMode], L('t_camera'), cycleCam));
    bar.appendChild(btn(audio.on ? 'sound' : 'mute', '', L('sound') + ': ' + L('t_sound'), () => { audio.init(); audio.setOn(!audio.on); renderBar(); }, audio.on ? '' : ''));
    bar.appendChild(btn('music', '', L('t_music'), toggleMusic, audio.mus ? 'on' : ''));
    bar.appendChild(btn('keys', L('keys'), L('t_keys'), toggleKeys, S.keysVisible ? 'on' : ''));
    bar.appendChild(btn('lang', LANG.toUpperCase(), L('t_lang'), cycleLang));
    bar.appendChild(btn('full', '', L('t_full'), toggleFull));
    bar.appendChild(btn('close', L('exit'), L('t_exit'), () => closeGame()));
  }
  function renderPalette() {
    pal.innerHTML = '';
    const show = (S.mode === 'reto' || S.mode === 'libre') && S.phase === 'build';
    pal.classList.toggle('hid', !show); if (!show) return;
    const types = S.mode === 'reto' ? PORDER.filter(t => RETOS[S.reto].inv[t]) : PORDER;
    const mk = (t, html, name, cnt, tipTxt) => {
      const d = D('div', 'pc' + (S.tool === t ? ' sel' : '') + (cnt === 0 ? ' dis' : ''), html + `<div class="pn">${name}</div>` + (cnt != null && cnt !== Infinity ? `<div class="cnt">×${cnt}</div>` : ''), pal);
      d.dataset.tip = tipTxt;
      d.onclick = () => { audio.init(); audio.btn(); if (cnt === 0) { toast(L('nomore')); return; } S.tool = (S.tool === t && t !== 'hand') ? 'hand' : t; S.lastCell = ''; refreshPalette(); updateGhost(); };
    };
    mk('hand', `<svg viewBox="0 0 24 24" style="width:40px;height:40px;color:#e4e4e2">${ICO.hand}</svg>`, L('hand'), null, L('t_hand'));
    for (const t of types) mk(t, pieceIcon(t), PN(t), invLeft(t), PN(t) + ': ' + PD(t));
    const tools = D('div', 'tools', '', pal);
    tools.appendChild(btn('rot', '', L('t_rot'), () => rotateAct(1)));
    tools.appendChild(btn('up', '', L('t_up'), () => levelAct(1)));
    tools.appendChild(btn('undo', '', L('t_undo'), doUndo));
    tools.appendChild(btn('trash', '', L('t_del'), deleteHovered));
    tools.appendChild(btn('down', '', L('t_down'), () => levelAct(-1)));
    const kk = D('div', '', '', tools); kk.style.cssText = 'font:700 9.5px system-ui;color:#a3a3a0;display:flex;align-items:center;justify-content:center;text-align:center;line-height:1.05'; kk.textContent = L('rot') + ' · ' + L('up') + ' · ' + L('down');
  }
  const refreshPalette = renderPalette;
  function renderAct() {
    act.innerHTML = ''; betp.classList.add('hid');
    if (S.mode === 'menu') return;
    if (S.mode === 'libre' && S.phase === 'build') {
      const row = D('div', '', '', act); row.style.cssText = 'display:flex;gap:6px';
      row.appendChild(btn('save', L('save'), L('t_save'), saveFile)); row.appendChild(btn('open', L('load'), L('t_load'), () => fileIn.click())); row.appendChild(btn('trash', L('clear'), L('t_clear'), () => { snapshot(); S.layout = { pieces: [], rails: [] }; clearFail(); rebuild(); afterEdit(); }));
    }
    if (S.mode === 'sorp') {
      act.appendChild(btn('edit', L('edit_this'), L('t_edit_this'), () => { const lay = JSON.parse(JSON.stringify(S.layout)); startLibre(lay); }));
      act.appendChild(btn('dice', L('other') + ' · N', L('t_other'), () => startSorp(), 'acc big'));
    }
    if (S.mode === 'carrera') {
      if (S.phase === 'build') renderBet();
      return;
    }
    if (S.mode === 'reto' || S.mode === 'libre') {
      if (S.phase === 'build') act.appendChild(btn('launch', L('launch') + ' · ' + L('k_space'), L('t_launch'), () => startRun(), 'acc big'));
      else act.appendChild(btn('restart', L('back_edit') + ' · R', L('t_back_edit'), () => backToBuild(), 'big'));
    }
  }
  function renderBet() {
    betp.classList.remove('hid'); betp.innerHTML = `<h4>${L('bet')}</h4><p>${L('bet_hint')}</p>`;
    const row = D('div', 'row', '', betp);
    ['red', 'blue', 'gold'].forEach((c, i) => {
      const b = btn(null, '', L(c) + ' (' + (i + 1) + ')', () => bet(i)); b.innerHTML = `<i style="background:#${MCOL[c].toString(16).padStart(6, '0')}"></i><span>${i + 1} · ${L(c)}</span>`;
      if (S.race && S.race.bet === i) b.classList.add('on'); row.appendChild(b);
    });
    const go = btn('flag', L('racebtn') + ' · ' + L('k_space'), L('t_racebtn'), () => startRun(), 'acc big'); go.style.cssText = 'width:100%;margin-top:8px'; betp.appendChild(go);
  }
  function renderLegend() {
    const show = S.mode !== 'menu' && (S.phase === 'build' || S.fail);
    legend.classList.toggle('hid', !show); if (!show) return;
    let h = '';
    if (S.phase === 'build' && !S.editLocked) h += `<div><i class="dot" style="background:#fff"></i>${L('leg_ok')}</div><div><i class="dot" style="background:#ff9127"></i>${L('leg_open')}</div>`;
    if (S.fail) h += `<div><i class="dot" style="background:none;border:3px solid #e0463a"></i>${L('leg_err')}</div>`;
    if (S.mode === 'reto' && S.phase === 'build') h += `<div><i class="dot" style="border-radius:3px;background:#a8641f"></i>${L('leg_lock')}</div>`;
    if (S.blocked.size && S.phase === 'build') h += `<div><i class="dot" style="border-radius:3px;background:repeating-linear-gradient(45deg,#8a4a14 0 3px,#0b0b0a 3px 6px)"></i>${LANG === 'en' ? 'Pit: no pieces' : LANG === 'va' ? 'Fossat: sense peces' : 'Foso: sin piezas'}</div>`;
    legend.innerHTML = h; legend.classList.toggle('hid', !h);
  }
  const refreshLegend = renderLegend;
  function keyRows() {
    const k = (s, fn) => `<span class="kc${fn ? '' : ' ms'}" data-k="${fn || ''}">${s}</span>`;
    const es = LANG === 'es', va = LANG === 'va';
    const t3 = (a, b, c) => es ? a : va ? b : c;
    return [
      [k(t3('Clic izq.', 'Clic esq.', 'Left click')), t3('Colocar pieza · con la mano: cogerla', 'Col·locar peça · amb la mà: agafar-la', 'Place piece · with the hand: pick it up')],
      [k(t3('Clic der.', 'Clic dret', 'Right click')), t3('Soltar la pieza (mano) · arrastrar: orbitar', 'Soltar la peça (mà) · arrossegar: orbitar', 'Drop the piece (hand) · drag: orbit')],
      [k(t3('Rueda', 'Roda', 'Wheel')), t3('Con pieza: girar 60° · sin pieza: zoom', 'Amb peça: girar 60° · sense peça: zoom', 'Holding a piece: rotate 60° · otherwise: zoom')],
      [k('Ctrl') + k(t3('Rueda', 'Roda', 'Wheel')), 'Zoom'],
      [k(t3('Rueda puls.', 'Roda prem.', 'Wheel drag')), t3('Desplazar · doble clic: encuadrar todo', 'Desplaçar · doble clic: enquadrar-ho tot', 'Pan · double click: frame all')],
      [k('R', 'r'), t3('Girar 60° · en marcha: volver al editor', 'Girar 60° · en marxa: tornar a l\'editor', 'Rotate 60° · running: back to editor')],
      [k('Q', 'q') + k('E', 'e'), t3('Bajar / subir un nivel (150 mm)', 'Baixar / pujar un nivell (150 mm)', 'Level down / up (150 mm)')],
      [k(t3('Supr', 'Supr', 'Del'), 'Delete'), t3('Quitar la pieza señalada', 'Llevar la peça assenyalada', 'Delete the hovered piece')],
      [k('Ctrl', 'z') + k('Z', 'z'), t3('Deshacer', 'Desfer', 'Undo')],
      [k(t3('Espacio', 'Espai', 'Space'), ' '), t3('Soltar canicas · carrera: ¡salida!', 'Soltar bales · carrera: eixida!', 'Release marbles · race: start!')],
      [k('1', '1') + k('2', '2') + k('3', '3'), t3('Carrera: apuesta · Libre: canicas del lanzador', 'Carrera: aposta · Lliure: bales del llançador', 'Race: bet · Free: launcher marbles')],
      [k('C', 'c'), t3('Cámara: editor · seguimiento · a bordo', 'Càmera: editor · seguiment · a bord', 'Camera: editor · follow · on board')],
      [k(t3('Inicio', 'Inici', 'Home'), 'Home'), t3('Encuadrar todo', 'Enquadrar-ho tot', 'Frame all')],
      [k('N', 'n'), t3('Sorpréndeme: otra pista', 'Sorprén-me: una altra pista', 'Surprise: another track')],
      [k('P', 'p'), t3('Pausa', 'Pausa', 'Pause')],
      [k('M', 'm'), t3('Música', 'Música', 'Music')],
      [k('H', 'h'), t3('Mostrar / ocultar esta tarjeta', 'Mostrar / amagar aquesta targeta', 'Show / hide this card')],
      [k('F', 'f'), t3('Pantalla completa', 'Pantalla completa', 'Full screen')],
      [k('Esc', 'Escape'), t3('Soltar pieza · volver al menú', 'Soltar peça · tornar al menú', 'Drop piece · back to menu')],
    ];
  }
  function renderKeys() {
    keys.innerHTML = '';
    const h = D('div', 'kh', `<span>${L('k_title')}</span>`, keys);
    h.appendChild(btn('restore', '', L('t_restore'), () => { keys.style.left = ''; keys.style.top = ''; keys.style.right = ''; store.set('keysPos', null); }));
    h.appendChild(btn('hide', L('hide'), L('t_keys'), toggleKeys));
    const b = D('div', 'kb', '', keys);
    for (const [ks, t] of keyRows()) D('div', 'kr', `<span class="ks">${ks}</span><span>${t}</span>`, b);
    b.querySelectorAll('.kc[data-k]').forEach(el => { if (!el.dataset.k) return; el.dataset.tip = el.textContent; el.onclick = e => { e.stopPropagation(); audio.init(); keyAction(el.dataset.k, { ctrlKey: el.dataset.k === 'z' && el.parentNode.textContent.includes('Ctrl') }); }; });
    keys.classList.toggle('hid', !S.keysVisible);
    const kp = store.get('keysPos', null); if (kp) { keys.style.left = kp[0] + 'px'; keys.style.top = kp[1] + 'px'; keys.style.right = 'auto'; }
    // arrastrar la tarjeta
    h.onpointerdown = e => {
      if (e.target.closest('.b')) return;
      const r = keys.getBoundingClientRect(), rr = root.getBoundingClientRect(); const ox = e.clientX - r.left, oy = e.clientY - r.top;
      const mv = ev => { const x = clamp(ev.clientX - rr.left - ox, 0, rr.width - 80), y = clamp(ev.clientY - rr.top - oy, 0, rr.height - 40); keys.style.left = x + 'px'; keys.style.top = y + 'px'; keys.style.right = 'auto'; store.set('keysPos', [x, y]); };
      const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
    };
  }
  let scoreHTML = '';
  function scoreContent() {
    const es = LANG;
    const row = (a, b, ok) => `<div class="row"><span>${a}</span><b class="${ok ? 'okv' : ''}">${b}</b></div>`;
    let h = '';
    const tm = S.sim && S.phase !== 'build' ? S.sim.t : 0;
    if (S.mode === 'reto') {
      const R = RETOS[S.reto];
      const metas = S.layout.pieces.map((p, i) => [p, i]).filter(([p]) => p.t === 'meta');
      const mh = S.sim && S.phase !== 'build' ? metas.filter(([p, i]) => (S.sim.metaHits.get(i) || 0) >= (p.need || 1)).length : 0;
      const tot = S.W ? S.W.launchers.reduce((a, l) => a + (l.src.n || 1), 0) : 0;
      const home = S.sim && S.phase !== 'build' ? S.sim.marbles.filter(m => m.mode === 'done').length : 0;
      const used = S.layout.pieces.filter(p => !p.fixed).length + S.layout.rails.length;
      h += `<div class="ttl">${L('reto')} ${S.reto + 1} / ${RETOS.length}</div><div class="nm">${R.n[LANG === 'va' ? 1 : LANG === 'en' ? 2 : 0]}</div>`;
      h += row(L('metas'), mh + ' / ' + metas.length, mh === metas.length && mh) + row(L('marbles'), home + ' / ' + tot, home === tot && home) + row(L('pieces'), used + ' · par ' + R.par + (R.maxP ? ' · máx ' + R.maxP : ''), used && used <= R.par);
      h += row(L('time'), tm.toFixed(1) + ' s' + (R.minT ? ' · ' + Lf('minT', { n: R.minT }) : ''), R.minT && tm >= R.minT);
    } else if (S.mode === 'libre') {
      h += `<div class="ttl">${L('m_libre')}</div><div class="nm">${L('pieces')}: ${S.layout.pieces.length + S.layout.rails.length}</div>`;
      const home = S.sim && S.phase !== 'build' ? S.sim.marbles.filter(m => m.mode === 'done').length : 0;
      h += row(L('marbles'), home) + row(L('time'), tm.toFixed(1) + ' s');
    } else if (S.mode === 'sorp') {
      h += `<div class="ttl">${L('m_sorp')}</div><div class="nm">${L('seed')} ${S.seed}</div>` + row(L('pieces'), S.layout.pieces.length + S.layout.rails.length) + row(L('time'), tm.toFixed(1) + ' s');
    } else if (S.mode === 'carrera' && S.race) {
      h += `<div class="ttl">${L('m_carr')}</div><div class="nm">${L('round')} ${S.race.round} / ${S.race.total}</div>` + row(L('hits'), S.race.hits) + row(L('streak'), S.race.streak) + row(L('time'), tm.toFixed(2) + ' s');
    }
    const ph = S.phase === 'build' ? (S.mode === 'carrera' ? L('bet').toUpperCase() : L('build')) : L('running');
    h += `<div class="digits">${String(Math.floor(S.ptsShown)).padStart(6, '0')}</div><div class="rec">${L('record')} ${String(recordNow()).padStart(6, '0')}</div><span class="phase ${S.phase === 'build' ? '' : 'run'}">${ph}</span>`;
    return h;
  }
  function recKey() { return S.mode === 'reto' ? 'rec_r' + S.reto : 'rec_' + S.mode; }
  function recordNow() { return store.get(recKey(), 0); }
  let uiT = 0;
  function tickUI(dt) {
    if (S.ptsShown < S.pts) S.ptsShown = Math.min(S.pts, S.ptsShown + Math.max(3, (S.pts - S.ptsShown) * dt * 5)); else S.ptsShown = S.pts;
    if (hintFlash > 0) { hintFlash -= dt; if (hintFlash <= 0) setHint(); }
    if (S.nextIn > 0) { S.nextIn -= dt; if (S.nextIn <= 0) { S.nextIn = 0; if (S.mode === 'sorp') startSorp(); } }
    uiT += dt; if (uiT < 0.08) return; uiT = 0;
    score.classList.toggle('hid', S.mode === 'menu');
    if (S.mode !== 'menu') { const h = scoreContent(); if (h !== scoreHTML) { score.innerHTML = h; scoreHTML = h; } }
    const sv = S.phase === 'run' && S.sim && S.mode !== 'menu';
    speedo.classList.toggle('hid', !sv);
    if (sv) {
      const m = leadMarble(); const v = m ? (m.mode === 'air' ? Math.hypot(m.vx, m.vy, m.vz) : Math.abs(m.v || 0)) : 0; const z = m ? m.pz - PZ : 0;
      speedo.innerHTML = `${L('speed')}<br><b>${(v / 1000).toFixed(2).replace('.', LANG === 'en' ? '.' : ',')}</b> m/s · ${Math.max(0, Math.round(z))} mm<div class="gb"><i style="width:${clamp(v / 50, 0, 100)}%"></i></div><div style="margin-top:4px;font-size:11px">${L('phys')} · v² = v₀² + 2·(5/7)·g·h</div>`;
    }
    if (S.mode === 'sorp' && S.nextIn > 0) setHint();
  }
  function refreshUI() { renderBar(); renderPalette(); renderAct(); renderLegend(); setHint(); scoreHTML = ''; }
  function fullRefresh() { renderKeys(); refreshUI(); if (S.mode === 'menu') renderMenu(); }
  /* ---------- acciones de la barra ---------- */
  function togglePause() { if (S.mode === 'menu') return; S.paused = !S.paused; renderBar(); toast(S.paused ? L('pause') : '▶'); }
  function toggleMusic() { audio.init(); audio.setMus(!audio.mus); renderBar(); }
  function toggleKeys() { S.keysVisible = !S.keysVisible; store.set('keys', S.keysVisible ? 1 : 0); keys.classList.toggle('hid', !S.keysVisible); renderBar(); }
  function cycleLang() { LANG = LANG === 'es' ? 'va' : LANG === 'va' ? 'en' : 'es'; fullRefresh(); }
  function cycleCam() { S.camMode = (S.camMode + 1) % 3; S.camPrev = null; if (S.camMode === 0) S.cine = null; renderBar(); toast(L('camera') + ': ' + camNames()[S.camMode]); }
  function toggleFull() { try { if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen && root.requestFullscreen(); } catch (e) { } }
  function restartAct(hard) {
    if (S.mode === 'reto') { if (hard || S.phase === 'build') startReto(S.reto, !hard); else backToBuild(); }
    else if (S.mode === 'sorp') startSorp(S.seed);
    else if (S.mode === 'carrera') startCarrera();
    else if (S.mode === 'libre') { if (S.phase !== 'build') backToBuild(); }
  }
  function saveFile() {
    store.set('libre', S.layout);
    try {
      const blob = new Blob([JSON.stringify({ hexapista: VERSION_HP, layout: S.layout }, null, 1)], { type: 'application/json' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'hexapista_pista.json'; root.appendChild(a); a.click(); later(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
    } catch (e) { }
    toast(L('saved'));
  }
  on(fileIn, 'change', () => {
    const f = fileIn.files && fileIn.files[0]; if (!f) return;
    const fr = new FileReader(); fr.onload = () => { try { const j = JSON.parse(fr.result); const lay = j.layout || j; if (!Array.isArray(lay.pieces)) throw 0; lay.rails = lay.rails || []; lay.pieces = lay.pieces.filter(p => PDEF[p.t] && onBoard(p.q, p.r)); snapshot(); S.layout = lay; clearFail(); rebuild(); afterEdit(); frameAll(); toast(L('loaded')); } catch (e) { toast('JSON ✗'); } }; fr.readAsText(f); fileIn.value = '';
  });
  /* ---------- modos ---------- */
  function resetRunState() {
    S.sim = null; S.launched = new Map(); trails.length = 0; S.acc = 0; S.slowT = 0; S.timeScale = 1; S.counting = false; S.cine = null; S.combo = 1; S.lastMetaT = -9; S.nextIn = 0; S.camPrev = null; S.paused = false;
    glowA.fill(0); cf.length = 0;
  }
  function setLayout(lay, blocked) {
    S.layout = { pieces: lay.pieces.map(p => Object.assign({}, p)), rails: (lay.rails || []).map(r => ({ a: r.a.slice(), b: r.b.slice() })) };
    S.blocked = new Set((blocked || []).map(c => ckey(c[0], c[1]))); rebuildBoard();
    clearFail(); resetRunState(); S.phase = 'build'; S.undo = []; S.tool = 'hand'; rebuild();
  }
  function hideOverlays() { menu.classList.add('hid'); card.classList.remove('show'); card.classList.add('hid'); S.menuSpin = false; }
  function showMenu() {
    hideOverlays(); S.mode = 'menu'; S.editLocked = true;
    const lay = genSurprise((Math.random() * 1e6) | 0) || retoLayout(RETOS[11], true);
    setLayout(lay); S.pts = S.ptsShown = 0; frameAll(true); cam.dist *= 0.95; S.menuSpin = true;
    S.phase = 'run'; S.sim = Sim(S.W); S.sim.release(); refreshUI(); renderMenu();
  }
  function renderMenu() {
    menu.classList.remove('hid'); menu.innerHTML = '';
    const lg = D('div', 'logo', `<svg viewBox="0 0 64 64" width="74" height="74"><polygon points="${hexPts(32, 32, 28)}" fill="#292929" stroke="#ff9127" stroke-width="4"/><path d="M14 40c8 0 8-16 18-16s10 16 18 16" fill="none" stroke="#e4e4e2" stroke-width="5" stroke-linecap="round"/><circle cx="14" cy="40" r="6" fill="#ff9127"/></svg><h1>HEXA<span>${LANG === 'en' ? 'TRACK' : 'PISTA'}</span></h1>`, menu);
    D('div', 'sub', L('sub') + ' · v' + VERSION_HP, menu);
    const ms = D('div', 'modes', '', menu);
    const mk = (k, t, d, fn, key) => { const e = D('div', 'mode', `<span class="k">${key}</span>${modeIcon(k)}<h3>${t}</h3><p>${d}</p>`, ms); e.dataset.tip = d; e.onclick = () => { audio.init(); audio.btn(); fn(); }; };
    mk('retos', L('m_retos'), L('m_retos_d'), showRetosMap, '1');
    mk('sorp', L('m_sorp'), L('m_sorp_d'), () => startSorp(), '2');
    mk('libre', L('m_libre'), L('m_libre_d'), () => startLibre(), '3');
    mk('carr', L('m_carr'), L('m_carr_d'), () => startCarrera(), '4');
    const stars = store.get('stars', []); const tot = stars.reduce((a, b) => a + (b || 0), 0);
    D('div', 'sub', `${L('stars')}: ${tot} / ${RETOS.length * 3}`, menu).style.marginTop = '18px';
  }
  function showRetosMap() {
    menu.classList.remove('hid'); menu.innerHTML = '';
    D('div', 'logo', `<h1 style="font-size:44px">${L('choose')}</h1>`, menu);
    const stars = store.get('stars', []);
    const g = D('div', 'rmap', '', menu);
    RETOS.forEach((R, i) => {
      const lock = i > 0 && !(stars[i - 1] > 0) && !(stars[i] > 0);
      const s = stars[i] || 0;
      const e = D('div', 'rh' + (lock ? ' lock' : ''), `<svg class="hx" viewBox="0 0 92 100"><polygon points="${hexPts(46, 50, 46, Math.PI / 2)}" fill="${s ? '#383835' : '#292929'}" stroke="${s === 3 ? '#ff9127' : '#55554f'}" stroke-width="3"/></svg><div class="num">${lock ? '<svg viewBox="0 0 24 24" width="26" height="26"><rect x="5" y="11" width="14" height="10" rx="2" fill="#a3a3a0"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="#a3a3a0" stroke-width="2.4"/></svg>' : (i + 1)}</div><div class="st">${STAR(s > 0)}${STAR(s > 1)}${STAR(s > 2)}</div>`, g);
      e.dataset.tip = lock ? L('lock') : (i + 1) + ' · ' + R.n[LANG === 'va' ? 1 : LANG === 'en' ? 2 : 0];
      e.onclick = () => { audio.init(); if (lock) { audio.fail(); toast(L('lock')); return; } audio.btn(); startReto(i); };
    });
    const bk = btn('menu', L('menu'), L('t_menu'), () => renderMenu()); menu.appendChild(bk);
  }
  function startReto(i, keepPres) {
    hideOverlays(); S.mode = 'reto'; S.reto = i; S.editLocked = false; S.camMode = 0;
    const R = RETOS[i]; setLayout(retoLayout(R, false), R.block); S.pts = S.ptsShown = 0;
    frameAll(true); refreshUI();
    const nm = R.n[LANG === 'va' ? 1 : LANG === 'en' ? 2 : 0], hh = R.h[LANG === 'va' ? 1 : LANG === 'en' ? 2 : 0];
    banner(L('reto').toUpperCase() + ' ' + (i + 1), nm, hh, 2600); audio.go();
  }
  function startLibre(lay) {
    hideOverlays(); S.mode = 'libre'; S.editLocked = false; S.camMode = 0;
    const saved = lay || store.get('libre', null);
    setLayout(saved && saved.pieces ? saved : { pieces: [P_('lanz', -3, 0, 0, 2, { n: 1 }), P_('meta', 2, 0, 0, 0)], rails: [] });
    S.pts = S.ptsShown = 0; frameAll(true); refreshUI(); banner(L('m_libre').toUpperCase(), L('m_libre_d'), '', 1600);
    if (lay) store.set('libre', S.layout);
  }
  function startSorp(seed) {
    hideOverlays(); S.mode = 'sorp'; S.editLocked = true;
    S.seed = seed || (1 + ((Math.random() * 99999) | 0));
    let lay = null; for (let k = 0; k < 12 && !lay; k++) { lay = genSurprise(S.seed + k); if (!lay) S.seed++; } const tok = S.runTok = (S.runTok || 0) + 1;
    setLayout(lay); S.pts = S.ptsShown = 0; frameAll(true); refreshUI();
    banner(L('m_sorp').toUpperCase(), L('seed') + ' ' + S.seed, '', 1300, true);
    S.camMode = 0; renderBar();
    later(() => { if (S.mode === 'sorp' && S.phase === 'build' && S.runTok === tok) startRun(true); }, 1400);
  }
  function startCarrera() {
    hideOverlays(); S.mode = 'carrera'; S.editLocked = true;
    S.race = { round: 1, total: 5, hits: 0, streak: 0, bet: null, winner: null, seed: 1 + ((Math.random() * 99999) | 0) };
    S.pts = S.ptsShown = 0; newRaceRound();
  }
  function newRaceRound() {
    hideOverlays();
    const r = S.race; r.bet = null; r.winner = null;
    const lay = genRace(r.seed + r.round * 31) || genRace(r.seed + r.round * 31 + 7);
    setLayout(lay); S.camMode = 0; frameAll(true); refreshUI();
    banner(L('round').toUpperCase() + ' ' + r.round, L('bet'), L('bet_hint'), 2200);
  }
  function bet(i) { if (S.mode !== 'carrera' || S.phase !== 'build') return; S.race.bet = i; audio.tick(); renderBet(); toast(L('bet') + ' → ' + L(['red', 'blue', 'gold'][i])); }
  function startRun(auto) {
    if (S.phase !== 'build' || S.mode === 'menu') return;
    if (S.mode === 'carrera' && S.race.bet == null) { toast(L('needbet')); audio.fail(); return; }
    if (!S.W.launchers.length) { toast(PN('lanz') + ' ✗'); audio.fail(); return; }
    audio.init();
    clearFail(); resetRunState();
    S.sim = Sim(S.W); S.phase = 'run'; S.counting = true; S.pts = S.mode === 'carrera' ? S.pts : 0; if (S.mode !== 'carrera') S.ptsShown = 0;
    ghostMesh.visible = false; hoverLine.visible = false; marks.count = 0;
    if (S.mode === 'sorp') S.camMode = 1;
    if (S.mode === 'carrera') S.camMode = 0;
    refreshUI();
    banner(L('ready'), '', '', 600); audio.tick();
    const s1 = S.sim;
    later(() => { if (!S.sim || S.sim !== s1 || S.phase !== 'run' || !S.counting) return; banner(L('go'), '', '', 700, true); audio.go(); S.counting = false; S.sim.release(); if (S.mode === 'sorp') S.cineSwap = later(sorpCams, 3500); }, 650);
  }
  function sorpCams() { if (S.mode !== 'sorp' || S.phase !== 'run') return; S.camMode = (S.camMode % 2) + 1; S.camPrev = null; renderBar(); S.cineSwap = later(sorpCams, S.camMode === 2 ? 2600 : 4200); }
  function backToBuild() {
    if (S.mode === 'menu' || S.mode === 'sorp' || S.mode === 'carrera') return;
    card.classList.remove('show'); card.classList.add('hid');
    const keepFail = S.fail; resetRunState(); S.phase = 'build'; S.camMode = 0;
    updateRockers(true); updateMarks(); refreshUI(); updateGhost();
    if (keepFail) showFail(keepFail);
  }
  function metasCenter() {
    const ms = S.W.pieces.filter(p => p.t === 'meta'); if (!ms.length) return new THREE.Vector3(0, 0, 0);
    const v = new THREE.Vector3(); ms.forEach(p => v.add(_w.set(p.cx, p.cy, p.cz))); return v.multiplyScalar(1 / ms.length);
  }
  function finishRun() {
    if (!S.sim || S.phase !== 'run') return;
    const sim = S.sim;
    if (S.mode === 'menu') { later(() => { if (S.mode === 'menu') { const lay = genSurprise((Math.random() * 1e6) | 0); if (lay) { setLayout(lay); S.editLocked = true; frameAll(true); S.phase = 'run'; S.sim = Sim(S.W); S.sim.release(); } } }, 1200); return; }
    if (S.mode === 'reto') {
      const R = RETOS[S.reto], ev = evalReto(R, S.layout, sim);
      S.phase = 'result'; refreshUI();
      if (ev.ok) {
        const c = metasCenter(); S.cine = { t: 0, target: c, dist: 3800 };
        confetti(c.x, c.y, c.z + 200, 220); S.W.pieces.filter(p => p.t === 'meta').forEach((p, k) => { later(() => firework(p.cx, p.cy, p.cz), 200 + k * 260); later(() => firework(p.cx, p.cy, p.cz), 900 + k * 260); });
        audio.win(); banner(L('won'), '', '', 1900, true);
        const s0 = sim; later(() => { if (S.sim === s0 && S.mode === 'reto') showResult(R, ev); }, 2000);
      } else {
        audio.fail(); shake(0.5);
        if (ev.why && ev.why.piece != null) showFail({ piece: ev.why.piece, reason: '' });
        const s0 = sim; later(() => { if (S.sim === s0 && S.mode === 'reto') showFailCard(ev); }, 700);
      }
      return;
    }
    if (S.mode === 'libre') {
      const home = sim.marbles.filter(m => m.mode === 'done').length;
      toast(home + ' / ' + sim.marbles.length + ' ' + L('marbles').toLowerCase() + ' → ' + L('metas').toLowerCase());
      if (home === sim.marbles.length && home) { const c = metasCenter(); confetti(c.x, c.y, c.z + 200, 140); audio.win(); }
      if (S.pts > store.get(recKey(), 0)) { store.set(recKey(), S.pts); banner(L('newrec'), '', '', 1500, true); }
      return;
    }
    if (S.mode === 'sorp') {
      const c = metasCenter(); confetti(c.x, c.y, c.z + 200, 160); audio.win();
      S.cine = { t: 0, target: c, dist: 4200 }; if (S.cineSwap) clearLater(S.cineSwap);
      if (S.pts > store.get(recKey(), 0)) store.set(recKey(), S.pts);
      S.nextIn = 6; return;
    }
    if (S.mode === 'carrera') {
      const r = S.race;
      later(() => {
        if (S.mode !== 'carrera') return;
        if (r.round >= r.total) { showRaceEnd(); return; }
        r.round++; newRaceRound();
      }, 2600);
    }
  }
  function raceWinner(m) {
    const r = S.race; r.winner = m.col; const idx = ['red', 'blue', 'gold'].indexOf(m.col);
    const ok = idx === r.bet;
    if (ok) { r.hits++; r.streak++; const g = 1000 * r.streak; S.pts += g; floatPts(m.px, m.py, m.pz + 150, '+' + g); confetti(m.px, m.py, m.pz + 200, 120); audio.win(); }
    else { r.streak = 0; audio.fail(); }
    banner(L('winner') + ': ' + L(m.col), ok ? L('youwin') : L('youlose'), '', 2200, ok);
    S.slowT = 0.8;
  }
  function showResult(R, ev) {
    card.classList.remove('hid'); card.innerHTML = '';
    const prev = store.get('rec_r' + S.reto, 0), total = S.pts + ev.pts.total, isRec = total > prev;
    const stars = store.get('stars', []); stars[S.reto] = Math.max(stars[S.reto] || 0, ev.stars); store.set('stars', stars);
    if (isRec) store.set('rec_r' + S.reto, total);
    D('h2', null, L('won'), card);
    D('div', 'sub', L('reto') + ' ' + (S.reto + 1) + ' · ' + R.n[LANG === 'va' ? 1 : LANG === 'en' ? 2 : 0], card);
    const stE = D('div', 'stars', STAR(ev.stars > 0) + STAR(ev.stars > 1) + STAR(ev.stars > 2), card);
    const crit = D('div', 'sub', `${ev.stars > 0 ? '★' : '☆'} ${L('st1')} · ${ev.stars > 1 ? '★' : '☆'} ${L('st2')} · ${ev.stars > 2 ? '★' : '☆'} ${Lf('st3', { n: R.par })}`, card); crit.style.fontSize = '12px';
    if (isRec) D('div', 'nr', L('newrec'), card);
    const bd = D('div', 'bd', '', card);
    const rows = [[L('points') + ' (' + L('running').toLowerCase() + ')', S.pts], [L('bd_meta'), ev.pts.meta], [L('bd_marb'), ev.pts.marb], [L('bd_eff') + ' (' + ev.used + '/' + R.par + ')', ev.pts.eff], [L('bd_time') + ' (' + ev.tEnd.toFixed(1) + ' s)', ev.pts.time], [L('stars') + ' ×' + ev.stars, ev.pts.stars]];
    const els = rows.map(([a, v]) => { const d = D('div', '', `<span>${a}</span><b>0</b>`, bd); return [d.querySelector('b'), v]; });
    const tE = D('div', 'tot', `<span>${L('bd_total')}</span><b>000000</b>`, bd).querySelector('b');
    const bt = D('div', 'btns', '', card);
    bt.appendChild(btn('restart', L('again'), L('t_again'), () => startReto(S.reto)));
    if (S.reto < RETOS.length - 1) bt.appendChild(btn('next', L('next'), L('t_next'), () => startReto(S.reto + 1), 'acc'));
    bt.appendChild(btn('menu', L('menu'), L('t_exitcard'), () => { showMenu(); later(showRetosMap, 50); }));
    requestAnimationFrame(() => card.classList.add('show'));
    stE.querySelectorAll('svg').forEach((s, k) => later(() => { s.classList.add('in'); if (k < ev.stars) audio.star(k); }, 350 + k * 330));
    const t0 = performance.now(), dur = 1400;
    const cnt = () => { const f = Math.min(1, (performance.now() - t0) / dur); els.forEach(([e, v]) => e.textContent = Math.round(v * f)); tE.textContent = String(Math.round(total * f)).padStart(6, '0'); if (f < 1 && card.classList.contains('show')) S.cntRaf = requestAnimationFrame(cnt); else if (f >= 1) audio.count(); };
    later(cnt, 900);
    S.pts = total;
  }
  function showFailCard(ev) {
    card.classList.remove('hid'); card.innerHTML = '';
    D('h2', null, L('fail'), card);
    const why = ev.why ? Lf(ev.why.k, { n: ev.why.n }) : '';
    D('div', 'sub', why, card).style.cssText = 'font-size:16px;color:#e4e4e2;max-width:460px;margin:6px auto 14px';
    const bt = D('div', 'btns', '', card);
    bt.appendChild(btn('edit', L('fix'), L('t_fix'), () => { card.classList.remove('show'); card.classList.add('hid'); S.phase = 'run'; backToBuild(); }, 'acc'));
    bt.appendChild(btn('menu', L('menu'), L('t_exitcard'), () => showMenu()));
    requestAnimationFrame(() => card.classList.add('show'));
  }
  function showRaceEnd() {
    const r = S.race; const key = 'rec_carrera', prev = store.get(key, 0), isRec = S.pts > prev; if (isRec) store.set(key, S.pts);
    card.classList.remove('hid'); card.innerHTML = '';
    D('h2', null, L('race_end'), card);
    const st = r.hits >= 4 ? 3 : r.hits >= 3 ? 2 : r.hits >= 1 ? 1 : 0;
    const stE = D('div', 'stars', STAR(st > 0) + STAR(st > 1) + STAR(st > 2), card);
    if (isRec) D('div', 'nr', L('newrec'), card);
    D('div', 'bd', `<div><span>${L('hits')}</span><b>${r.hits} / ${r.total}</b></div><div class="tot"><span>${L('points')}</span><b>${String(S.pts).padStart(6, '0')}</b></div>`, card);
    const bt = D('div', 'btns', '', card);
    bt.appendChild(btn('restart', L('again'), L('t_again'), () => startCarrera(), 'acc'));
    bt.appendChild(btn('menu', L('menu'), L('t_exitcard'), () => showMenu()));
    requestAnimationFrame(() => card.classList.add('show'));
    stE.querySelectorAll('svg').forEach((s, k) => later(() => { s.classList.add('in'); if (k < st) audio.star(k); }, 300 + k * 300));
    confetti(0, 0, 600, 200); audio.win();
  }

  /* ---------- entrada ---------- */
  const drag = { b: -1, x: 0, y: 0, moved: 0, lastMid: 0 };
  const touches = new Map(); let pinch = null;
  on(canvas, 'contextmenu', e => e.preventDefault());
  on(canvas, 'pointerdown', e => {
    audio.init(); canvas.focus && canvas.focus();
    if (e.pointerType === 'touch') {
      touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (touches.size === 2) { const [a, b] = [...touches.values()]; pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2, dist: cam.dist }; drag.b = -1; }
      else { drag.b = 9; drag.x = e.clientX; drag.y = e.clientY; drag.moved = 0; }
      return;
    }
    drag.b = e.button; drag.x = e.clientX; drag.y = e.clientY; drag.moved = 0;
    if (e.button === 1) { e.preventDefault(); const t = performance.now(); if (t - drag.lastMid < 380) { frameAll(); drag.lastMid = 0; } else drag.lastMid = t; }
    try { canvas.setPointerCapture(e.pointerId); } catch (er) { }
  });
  function orbit(dx, dy) { cam.yaw -= dx * 0.0065; cam.pitch = clamp(cam.pitch + dy * 0.005, 0.1, 1.5); if (S.phase !== 'build' && S.camMode) { S.camMode = 0; renderBar(); } S.cine = null; S.menuSpin = false; }
  function pan(dx, dy) {
    const k = cam.dist * 0.0011, sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
    cam.target.x += (sy * dx - cy * dy) * k; cam.target.y += (-cy * dx - sy * dy) * k;
    S.cine = null;
  }
  on(canvas, 'pointermove', e => {
    if (e.pointerType === 'touch') {
      if (!touches.has(e.pointerId)) return; touches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pinch && touches.size === 2) { const [a, b] = [...touches.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y); cam.dist = clamp(pinch.dist * pinch.d / Math.max(20, d), 1200, 20000); const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; pan(mx - pinch.mx, my - pinch.my); pinch.mx = mx; pinch.my = my; return; }
      if (drag.b === 9) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); if (drag.moved > 10) orbit(dx, dy); drag.x = e.clientX; drag.y = e.clientY; }
      return;
    }
    if (drag.b >= 0) {
      const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.moved += Math.abs(dx) + Math.abs(dy); drag.x = e.clientX; drag.y = e.clientY;
      if (drag.b === 2) orbit(dx, dy); else if (drag.b === 1) pan(dx, dy);
      if (drag.b !== 0) return;
    }
    if (S.mode === 'menu') return;
    S.hover = pick(e.clientX, e.clientY); updateGhost();
  });
  on(canvas, 'pointerup', e => {
    if (e.pointerType === 'touch') {
      touches.delete(e.pointerId); if (touches.size < 2) pinch = null;
      if (drag.b === 9 && drag.moved <= 10 && S.mode !== 'menu') { S.hover = pick(e.clientX, e.clientY); updateGhost(); placeAt(); }
      drag.b = -1; return;
    }
    const b = drag.b; drag.b = -1;
    if (b === 0 && drag.moved < 6 && S.mode !== 'menu') { S.hover = pick(e.clientX, e.clientY); placeAt(); updateGhost(); }
    if (b === 2 && drag.moved < 6 && S.tool !== 'hand') { S.tool = 'hand'; refreshPalette(); updateGhost(); }
  });
  on(canvas, 'pointerleave', () => { if (drag.b < 0) { S.hover = null; updateGhost(); } });
  on(canvas, 'wheel', e => {
    e.preventDefault();
    if (S.phase === 'build' && S.tool !== 'hand' && S.tool !== 'rail' && !e.ctrlKey && S.mode !== 'menu' && !S.editLocked) { rotateAct(e.deltaY > 0 ? 1 : -1); return; }
    cam.dist = clamp(cam.dist * Math.exp(e.deltaY * 0.0011), 1200, 20000); S.menuSpin = S.mode === 'menu';
  }, { passive: false });
  function keyAction(k, e) {
    e = e || {};
    const kl = k.length === 1 ? k.toLowerCase() : k;
    if ((e.ctrlKey || e.metaKey) && kl === 'z') { doUndo(); return true; }
    if (S.mode === 'menu') {
      if (kl === '1') showRetosMap(); else if (kl === '2') startSorp(); else if (kl === '3') startLibre(); else if (kl === '4') startCarrera();
      else if (kl === 'm') toggleMusic(); else if (kl === 'h') toggleKeys(); else if (kl === 'f') toggleFull(); else if (kl === 'Escape') { if (!menu.querySelector('.modes')) renderMenu(); } else return false;
      return true;
    }
    switch (kl) {
      case ' ': if (S.phase === 'build') startRun(); else if (S.phase === 'run' && S.sim && S.sim.done && S.mode !== 'carrera' && S.mode !== 'sorp') backToBuild(); return true;
      case 'r': if (S.phase === 'build') rotateAct(e.shiftKey ? -1 : 1); else backToBuild(); return true;
      case 'q': levelAct(-1); return true;
      case 'e': levelAct(1); return true;
      case 'Delete': case 'Backspace': deleteHovered(); return true;
      case 'c': cycleCam(); return true;
      case 'p': togglePause(); return true;
      case 'm': toggleMusic(); return true;
      case 'h': toggleKeys(); return true;
      case 'f': toggleFull(); return true;
      case 'n': if (S.mode === 'sorp') startSorp(); return true;
      case 'Home': frameAll(); return true;
      case '1': case '2': case '3': { const n = +kl; if (S.mode === 'carrera') bet(n - 1); else setLaunchN(n); return true; }
      case 'Escape': if (S.tool !== 'hand') { S.tool = 'hand'; refreshPalette(); updateGhost(); } else if (card.classList.contains('show')) { /* nada */ } else showMenu(); return true;
    }
    return false;
  }
  on(window, 'keydown', e => {
    if (!GAME || e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (e.repeat && !['q', 'e', 'Q', 'E'].includes(e.key)) { if (e.key === ' ') e.preventDefault(); return; }
    audio.init();
    if (keyAction(e.key, e)) { e.preventDefault(); e.stopPropagation(); }
  }, true);
  on(window, 'resize', resize);
  on(document, 'fullscreenchange', () => later(resize, 60));

  /* ---------- cierre ---------- */
  function closeGame() { close(); }
  function destroy() {
    cancelAnimationFrame(raf);
    if (S.cntRaf) cancelAnimationFrame(S.cntRaf);
    timers.forEach(id => clearTimeout(id)); timers.length = 0;
    listeners.forEach(([el, ev, fn, opt]) => el.removeEventListener(ev, fn, opt)); listeners.length = 0;
    try { if (document.fullscreenElement === root) document.exitFullscreen(); } catch (e) { }
    audio.dispose();
    ghostCache.forEach(g => g.dispose()); ghostCache.clear(); if (railGhostGeo) railGhostGeo.dispose();
    scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(m => m.dispose()); } });
    disposables.forEach(d => d && d.dispose && d.dispose());
    renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) { }
    root.remove();
    if (typeof window !== 'undefined' && window.__test && window.__test.S === S) delete window.__test;
  }
  /* ---------- arranque ---------- */
  resize(); rebuildBoard(); renderKeys(); showMenu();
  raf = requestAnimationFrame(frame);
  const G = { destroy, S };
  if (API && API.test && typeof window !== 'undefined') {
    window.__test = {
      S, RETOS, retoLayout, buildWorld, Sim, evalReto, genSurprise, genRace, portStatus,
      startReto, startLibre, startSorp, startCarrera, showMenu, showRetosMap, startRun, backToBuild, finishRun, bet, keyAction, setLayout, frameAll, rebuild, placeAt, rotateAct, levelAct, deleteHovered, doUndo, cycleLang,
      pickCell(q, r) { S.hover = { cell: [q, r], pt: new THREE.Vector3(cellX(q, r), cellY(q, r), 0) }; updateGhost(); },
      hoverPt(x, y, z) { S.hover = { cell: worldToCell(x, y), pt: new THREE.Vector3(x, y, z || 0) }; updateGhost(); },
      tool(t) { S.tool = t; S.lastCell = ''; refreshPalette(); updateGhost(); },
      ff(sec) { // avanza la simulación por código (sin depender de los fps)
        if (S.counting) { S.counting = false; S.sim.release(); }
        const n = Math.round(sec / DT); for (let i = 0; i < n && S.sim && !S.sim.done; i++) S.sim.step(); handleEvents();
      },
      info() { const i = renderer.info; return { tris: i.render.triangles, calls: i.render.calls, geos: i.memory.geometries, tex: i.memory.textures, fps: S.fps, msStep: S.msStep, staticTris: S.tris }; },
      render() { updateMarbles(); updateTrails(); updateCamera(0.016); renderer.render(scene, camera); },
      cam, camera, audio
    };
  }
  return G;
}
function open() {
  if (GAME) close(true);
  GAME = createGame();
}
function close(silent) {
  if (!GAME) return;
  const g = GAME; GAME = null;
  try { g.destroy(); } catch (e) { console.warn('hexapista close', e); }
  if (!silent && API && typeof API.onClose === 'function') { try { API.onClose(); } catch (e) { } }
}
return { open, close };
