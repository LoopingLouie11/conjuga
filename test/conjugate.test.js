// Ausführen mit: node test/conjugate.test.js
const C = require('../js/conjugate.js');
const V = require('../js/verbs.js');

const cases = {
  hablar: {
    presente: 'hablo hablas habla hablamos habláis hablan',
    indefinido: 'hablé hablaste habló hablamos hablasteis hablaron',
    imperfecto: 'hablaba hablabas hablaba hablábamos hablabais hablaban',
    futuro: 'hablaré hablarás hablará hablaremos hablaréis hablarán',
    subjuntivo: 'hable hables hable hablemos habléis hablen',
    subjuntivoImperfecto: 'hablara hablaras hablara habláramos hablarais hablaran',
    imperativo: '- habla hable hablemos hablad hablen',
  },
  comer: { presente: 'como comes come comemos coméis comen', indefinido: 'comí comiste comió comimos comisteis comieron' },
  vivir: { presente: 'vivo vives vive vivimos vivís viven', subjuntivo: 'viva vivas viva vivamos viváis vivan' },
  ser: {
    presente: 'soy eres es somos sois son',
    subjuntivoImperfecto: 'fuera fueras fuera fuéramos fuerais fueran',
    imperativo: '- sé sea seamos sed sean',
  },
  ir: { imperativo: '- ve vaya vamos id vayan', futuro: 'iré irás irá iremos iréis irán' },
  tener: {
    presente: 'tengo tienes tiene tenemos tenéis tienen',
    indefinido: 'tuve tuviste tuvo tuvimos tuvisteis tuvieron',
    futuro: 'tendré tendrás tendrá tendremos tendréis tendrán',
    subjuntivo: 'tenga tengas tenga tengamos tengáis tengan',
  },
  hacer: { indefinido: 'hice hiciste hizo hicimos hicisteis hicieron', perfecto: 'he hecho|has hecho|ha hecho|hemos hecho|habéis hecho|han hecho' },
  decir: { presente: 'digo dices dice decimos decís dicen', indefinido: 'dije dijiste dijo dijimos dijisteis dijeron', imperativo: '- di diga digamos decid digan' },
  poder: { presente: 'puedo puedes puede podemos podéis pueden' },
  dar: { subjuntivo: 'dé des dé demos deis den', subjuntivoImperfecto: 'diera dieras diera diéramos dierais dieran' },
  ver: { presente: 'veo ves ve vemos veis ven', subjuntivo: 'vea veas vea veamos veáis vean', imperfecto: 'veía veías veía veíamos veíais veían' },
  oír: {
    presente: 'oigo oyes oye oímos oís oyen',
    indefinido: 'oí oíste oyó oímos oísteis oyeron',
    futuro: 'oiré oirás oirá oiremos oiréis oirán',
    subjuntivo: 'oiga oigas oiga oigamos oigáis oigan',
    imperativo: '- oye oiga oigamos oíd oigan',
  },
  leer: { indefinido: 'leí leíste leyó leímos leísteis leyeron' },
  caer: { indefinido: 'caí caíste cayó caímos caísteis cayeron', subjuntivo: 'caiga caigas caiga caigamos caigáis caigan' },
  construir: {
    presente: 'construyo construyes construye construimos construís construyen',
    indefinido: 'construí construiste construyó construimos construisteis construyeron',
    subjuntivo: 'construya construyas construya construyamos construyáis construyan',
  },
  jugar: { presente: 'juego juegas juega jugamos jugáis juegan', indefinido: 'jugué jugaste jugó jugamos jugasteis jugaron', subjuntivo: 'juegue juegues juegue juguemos juguéis jueguen' },
  empezar: { indefinido: 'empecé empezaste empezó empezamos empezasteis empezaron', subjuntivo: 'empiece empieces empiece empecemos empecéis empiecen' },
  buscar: { indefinido: 'busqué buscaste buscó buscamos buscasteis buscaron' },
  pedir: { presente: 'pido pides pide pedimos pedís piden', indefinido: 'pedí pediste pidió pedimos pedisteis pidieron', subjuntivo: 'pida pidas pida pidamos pidáis pidan' },
  dormir: { indefinido: 'dormí dormiste durmió dormimos dormisteis durmieron', subjuntivo: 'duerma duermas duerma durmamos durmáis duerman' },
  sentir: { subjuntivo: 'sienta sientas sienta sintamos sintáis sientan' },
  seguir: { presente: 'sigo sigues sigue seguimos seguís siguen', subjuntivo: 'siga sigas siga sigamos sigáis sigan', indefinido: 'seguí seguiste siguió seguimos seguisteis siguieron' },
  elegir: { presente: 'elijo eliges elige elegimos elegís eligen', subjuntivo: 'elija elijas elija elijamos elijáis elijan' },
  conocer: { presente: 'conozco conoces conoce conocemos conocéis conocen' },
  vencer: { presente: 'venzo vences vence vencemos vencéis vencen' },
  conducir: { presente: 'conduzco conduces conduce conducimos conducís conducen', indefinido: 'conduje condujiste condujo condujimos condujisteis condujeron' },
  coger: { presente: 'cojo coges coge cogemos cogéis cogen' },
  enviar: { presente: 'envío envías envía enviamos enviáis envían', subjuntivo: 'envíe envíes envíe enviemos enviéis envíen' },
  continuar: { presente: 'continúo continúas continúa continuamos continuáis continúan' },
  almorzar: { indefinido: 'almorcé almorzaste almorzó almorzamos almorzasteis almorzaron' },
  traer: { indefinido: 'traje trajiste trajo trajimos trajisteis trajeron' },
  mantener: { presente: 'mantengo mantienes mantiene mantenemos mantenéis mantienen', imperativo: '- mantén mantenga mantengamos mantened mantengan' },
  proponer: { imperativo: '- propón proponga propongamos proponed propongan' },
  saber: { presente: 'sé sabes sabe sabemos sabéis saben' },
  levantarse: {
    presente: 'me levanto|te levantas|se levanta|nos levantamos|os levantáis|se levantan',
    imperativo: '-|levántate|levántese|levantémonos|levantaos|levántense',
    imperativoNegativo: '-|no te levantes|no se levante|no nos levantemos|no os levantéis|no se levanten',
  },
  vestirse: { imperativo: '-|vístete|vístase|vistámonos|vestíos|vístanse' },
  irse: { imperativo: '-|vete|váyase|vámonos|idos|váyanse' },
  ponerse: { imperativo: '-|ponte|póngase|pongámonos|poneos|pónganse' },
  sentarse: { imperativo: '-|siéntate|siéntese|sentémonos|sentaos|siéntense' },
  acostarse: { presente: 'me acuesto|te acuestas|se acuesta|nos acostamos|os acostáis|se acuestan' },
  quedarse: { imperativo: '-|quédate|quédese|quedémonos|quedaos|quédense' },
};

const extra = {
  'hacer.participio': 'hecho', 'leer.participio': 'leído', 'caer.gerundio': 'cayendo', 'ir.gerundio': 'yendo',
  'dormir.gerundio': 'durmiendo', 'decir.gerundio': 'diciendo', 'venir.gerundio': 'viniendo',
  'levantarse.gerundio': 'levantándose', 'construir.participio': 'construido', 'oír.participio': 'oído',
};

let fail = 0, total = 0;
for (const [verb, tenses] of Object.entries(cases)) {
  const r = C.conjugate(verb, V);
  for (const [tense, exp] of Object.entries(tenses)) {
    const expected = (exp.includes('|') ? exp.split('|') : exp.split(' ')).map((x) => (x === '-' ? null : x));
    const got = r.tenses[tense];
    total++;
    if (JSON.stringify(got) !== JSON.stringify(expected)) {
      fail++;
      console.log(`✗ ${verb} ${tense}\n   erwartet: ${expected.join(', ')}\n   erhalten: ${got.join(', ')}`);
    }
  }
}
for (const [k, exp] of Object.entries(extra)) {
  const [verb, field] = k.split('.');
  const got = C.conjugate(verb, V)[field];
  total++;
  if (got !== exp) { fail++; console.log(`✗ ${k}: erwartet ${exp}, erhalten ${got}`); }
}
// Alle Verben der Datenbank müssen ohne Fehler konjugierbar sein
for (const inf of Object.keys(V)) {
  const r = C.conjugate(inf, V);
  total++;
  // defektive Verben (soler): die ausgelassenen Zeitformen sind absichtlich leer
  const skip = new Set(V[inf].defective || []);
  if (!r || Object.entries(r.tenses).some(([k, a]) => a.length !== 6 || (!skip.has(k) && a.slice(1).some((f) => !f || /undefined|null/.test(f))))) {
    fail++; console.log('✗ Datenbank-Verb fehlerhaft:', inf);
  }
}
// Einstufung: reine Rechtschreibänderungen sind regelmäßig, echte Abweichungen unregelmäßig
const kinds = {
  regular: 'hablar comer vivir levantarse',
  spelling: 'buscar llegar cruzar coger dirigir vencer distinguir leer creer equivocarse enviar continuar actuar',
  irregular: 'ser ir tener pensar empezar conocer conducir construir escribir seguir elegir sentarse reír soler',
};
for (const [kind, list] of Object.entries(kinds)) {
  for (const v of list.split(' ')) {
    const r = C.conjugate(v, V);
    const got = r.irregular ? 'irregular' : r.spelling ? 'spelling' : 'regular';
    total++;
    if (got !== kind) { fail++; console.log(`✗ Einstufung ${v}: erwartet ${kind}, erhalten ${got}`); }
  }
}
// Einzelfälle aus der Prüfung: riais ohne Akzent (Ortografía 2010), soler ohne Futur/Konditional/Imperativ
{
  const chk = (got, exp, what) => { total++; if (JSON.stringify(got) !== JSON.stringify(exp)) { fail++; console.log(`✗ ${what}: erwartet ${exp}, erhalten ${got}`); } };
  chk(C.conjugate('reír', V).tenses.subjuntivo[4], 'riais', 'reír subjuntivo vosotros');
  chk(C.conjugate('reírse', V).tenses.imperativoNegativo[4], 'no os riais', 'reírse imperativo negativo vosotros');
  chk(C.conjugate('sonreír', V).tenses.subjuntivo[4], 'sonriáis', 'sonreír subjuntivo vosotros');
  const so = C.conjugate('soler', V);
  chk(so.tenses.futuro.every((f) => f == null) && so.tenses.imperativo.every((f) => f == null), true, 'soler ohne Futur/Imperativ');
  chk(so.tenses.presente.join(' '), 'suelo sueles suele solemos soléis suelen', 'soler presente');
}
// Endungen für die Markierung
const endings = { 'comer.imperfecto': 'ía ías ía íamos íais ían', 'hablar.condicional': 'ía ías ía íamos íais ían', 'vivir.imperativo': '- e a amos id an' };
for (const [k, exp] of Object.entries(endings)) {
  const [v, tn] = k.split('.');
  const got = [0, 1, 2, 3, 4, 5].map((i) => C.endingOf(v, tn, i) || '-').join(' ');
  total++;
  if (got !== exp) { fail++; console.log(`✗ Endung ${k}: erwartet ${exp}, erhalten ${got}`); }
}
console.log(`\n${total - fail}/${total} Tests bestanden`);
process.exit(fail ? 1 : 0);
