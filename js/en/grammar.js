/*
 * Grammar overview (English for Spanish speakers): tense explanations and special-case groups.
 * Texts in Spanish (HTML allowed), examples in English. Groups are computed from the verb data.
 */
(function (root) {
  'use strict';

  const TENSE_INFO = {
    presentSimple: {
      form: 'Forma base del verbo en todas las personas; solo <b>he/she/it</b> añade <span class="nw">-s</span> (<i>-es</i> tras s, sh, ch, x, z, o; <i>-y → -ies</i>). Verbos especiales: <i>be</i> (am, are, is), <i>have</i> → <i>has</i>.',
      use: 'Hábitos y rutinas, hechos y verdades generales, horarios fijos. Para preguntar y negar se usa <i>do/does</i>, pero aquí practicas solo la forma afirmativa.',
      signal: 'always, usually, often, sometimes, never, every day, on Mondays, once a week',
      examples: ['I <b>work</b> in a bank.', 'She <b>studies</b> English every day.', 'My brother <b>goes</b> to school by bus.'],
      notes: ['La <b>-s</b> de la tercera persona es el error más típico de los hispanohablantes: <i>he work</i> ✗ → <i>he work<b>s</b></i> ✓.',
        'En inglés el sujeto es obligatorio: <i>It rains a lot</i>, no <i>Rains a lot</i>.'],
      groups: ['irr-3sg', 'sp-es', 'sp-y', 'be'],
    },
    presentContinuous: {
      form: '<i>am / is / are</i> + verbo en <span class="nw">-ing</span>. Ortografía del <i>-ing</i>: pierde la <i>-e</i> final (<i>make → making</i>), <i>ie → ying</i> (<i>lie → lying</i>), duplica la consonante en verbos cortos (<i>stop → stopping</i>).',
      use: 'Lo que ocurre <b>ahora mismo</b> o alrededor de ahora, situaciones temporales y planes ya acordados para el futuro cercano.',
      signal: 'now, right now, at the moment, today, this week, currently, look!',
      examples: ['I <b>am studying</b> right now.', 'They <b>are watching</b> a movie.', 'We <b>are meeting</b> Tom tomorrow.'],
      notes: ['Se corresponde con «estar + gerundio», pero en inglés es obligatorio para lo que pasa ahora: <i>I work now</i> ✗ → <i>I am working now</i> ✓.',
        'Verbos de estado (<i>know, like, want, need, love</i>) casi nunca van en continuo: <i>I know</i>, no <i>I am knowing</i>.'],
      groups: ['sp-dbl', 'sp-e', 'sp-ie', 'be'],
    },
    presentPerfect: {
      form: '<i>have / has</i> + participio pasado (<i>-ed</i> o forma irregular: <i>spoken, gone, seen</i>). <i>has</i> solo con he/she/it.',
      use: 'Una acción pasada con <b>relación con el presente</b>: experiencias vitales, resultados actuales, algo que empezó antes y continúa (con <i>for/since</i>). No se usa con un momento concreto del pasado.',
      signal: 'already, yet, just, ever, never, so far, recently, for, since, how long',
      examples: ['I <b>have seen</b> that film.', 'She <b>has lived</b> here for ten years.', 'We <b>have just finished</b>.'],
      notes: ['Cuidado: <i>I have lived here since 2015</i> = vivo aquí desde 2015 (en español: presente).',
        'Con <i>yesterday, last week, in 2019, ago</i> se usa el <b>past simple</b>, nunca el present perfect.'],
      groups: ['irr-aaa', 'irr-aba', 'irr-abb', 'irr-abc', 'irr-aab', 'dual'],
    },
    pastSimple: {
      form: 'Verbos regulares: <span class="nw">infinitivo + -ed</span> (<i>-d</i> si acaba en -e; <i>-y → -ied</i>; consonante doble: <i>stopped</i>). Los irregulares tienen una forma propia (<i>went, saw, bought</i>) igual para todas las personas. Única excepción: <i>be</i> (was / were).',
      use: 'Acciones terminadas en un momento concreto del pasado, series de hechos pasados y hábitos pasados.',
      signal: 'yesterday, last week, last year, in 2019, two days ago, when I was young, then',
      examples: ['I <b>worked</b> late yesterday.', 'He <b>bought</b> a new car last month.', 'We <b>were</b> in Paris in 2019.'],
      notes: ['No hay diferencia entre «pretérito indefinido» e «imperfecto»: el past simple sirve para ambos (<i>I lived there</i> = viví / vivía allí).',
        'La pronunciación de <b>-ed</b> cambia: /t/ (<i>worked</i>), /d/ (<i>played</i>), /ɪd/ (<i>wanted</i>).'],
      groups: ['irr-aaa', 'irr-aba', 'irr-abb', 'irr-abc', 'irr-aab', 'irr-ought', 'irr-iau', 'irr-ew', 'irr-t', 'sp-dbl', 'sp-y', 'be', 'dual'],
    },
    pastContinuous: {
      form: '<i>was / were</i> + verbo en <span class="nw">-ing</span>: <i>was</i> con I, he/she/it; <i>were</i> con you, we, they.',
      use: 'Acción en desarrollo en un momento del pasado, el escenario de otra acción, o dos acciones simultáneas. Equivale a «estaba + gerundio».',
      signal: 'while, when, at 8 o’clock yesterday, all day, as',
      examples: ['I <b>was sleeping</b> when you called.', 'They <b>were playing</b> football at six.'],
      notes: ['Típico: acción larga en continuo + acción corta interrumpiéndola en past simple: <i>I was cooking when the phone rang.</i>'],
      groups: ['sp-dbl', 'sp-e', 'sp-ie', 'be'],
    },
    pastPerfect: {
      form: '<i>had</i> + participio pasado, igual para todas las personas.',
      use: 'Una acción pasada <b>anterior a otra acción pasada</b> («había hecho»).',
      signal: 'before, after, already, by the time, when, never … before',
      examples: ['When I arrived, the film <b>had</b> already <b>started</b>.', 'She <b>had never seen</b> snow before.'],
      groups: ['irr-abc', 'irr-aba', 'irr-abb', 'dual'],
    },
    future: {
      form: '<span class="nw">will</span> + infinitivo sin <i>to</i>, igual para todas las personas. Contracción: <i>I’ll, she’ll, we’ll</i>.',
      use: 'Decisiones tomadas en el momento de hablar, promesas, ofrecimientos y predicciones o suposiciones sobre el futuro.',
      signal: 'tomorrow, next week, soon, probably, I think, I promise, perhaps',
      examples: ['I <b>will call</b> you tomorrow.', 'It <b>will</b> probably <b>rain</b> tonight.', 'Don’t worry, I <b>will help</b> you.'],
      notes: ['Después de <i>will</i> el verbo nunca lleva -s ni to: <i>she will go</i>.',
        'En oraciones con <i>if / when</i> el futuro se expresa con presente: <i>If it rains, we will stay.</i>'],
      groups: [],
    },
    goingTo: {
      form: '<i>am / is / are</i> + <span class="nw">going to</span> + infinitivo sin <i>to</i>.',
      use: 'Planes e intenciones ya decididos antes de hablar, y predicciones basadas en pruebas que se ven ahora («va a …»).',
      signal: 'tonight, next year, this weekend, look at those clouds!, I’ve decided',
      examples: ['I <b>am going to visit</b> my aunt on Sunday.', 'Look at the sky! It <b>is going to rain</b>.'],
      notes: ['En el habla se pronuncia <i>gonna</i>, pero se escribe <i>going to</i>.',
        '<i>will</i> = decisión espontánea; <i>going to</i> = plan previo o evidencia.'],
      groups: ['be'],
    },
    conditional: {
      form: '<span class="nw">would</span> + infinitivo sin <i>to</i>, igual para todas las personas. Contracción: <i>I’d, she’d</i>.',
      use: 'Situaciones hipotéticas («haría»): consecuencia en frases con <i>if</i> + past simple, peticiones corteses (<i>I would like …</i>) y consejos (<i>I would go</i>).',
      signal: 'if I were …, if I had …, I would like, would you …?, I wish',
      examples: ['If I had money, I <b>would buy</b> a house.', 'I <b>would like</b> a coffee, please.'],
      notes: ['Esquema: <i>If + past simple, … would + infinitivo</i>. Con <i>be</i> se acepta <i>If I were</i> para todas las personas.'],
      groups: [],
    },
    conditionalPerfect: {
      form: '<span class="nw">would have</span> + participio pasado, igual para todas las personas.',
      use: 'Situaciones hipotéticas en el pasado que no ocurrieron («habría hecho»): <i>If I had known, I would have come.</i>',
      signal: 'if I had …, I wish I had …, otherwise',
      examples: ['If I had studied, I <b>would have passed</b>.', 'She <b>would have come</b>, but she was ill.'],
      groups: ['irr-abc', 'irr-aba', 'irr-abb', 'dual'],
    },
    imperative: {
      form: 'La <b>forma base</b> del verbo, sin sujeto: <i>Speak!</i>. Para proponer algo conjunto: <span class="nw">let’s</span> + base (<i>Let’s go!</i>). La forma es la misma para «tú» y «vosotros/ustedes».',
      use: 'Órdenes, instrucciones, consejos e invitaciones. Con <i>please</i> suena más cortés.',
      signal: '!, please, let’s',
      examples: ['<b>Open</b> your books, please.', '<b>Let’s go</b> to the beach!', '<b>Be</b> careful!'],
      notes: ['El imperativo de <i>be</i> es <i>Be quiet!</i> (no <i>Are quiet</i>).'],
      groups: ['be'],
    },
    imperativeNegative: {
      form: '<span class="nw">don’t</span> + base (o <i>do not</i>, más formal). Para «no hagamos»: <span class="nw">let’s not</span> + base.',
      use: 'Prohibiciones y consejos negativos («no …»). Siempre con <i>don’t</i>, también con <i>be</i>: <i>Don’t be late!</i>',
      signal: 'don’t …, never …, do not …',
      examples: ['<b>Don’t forget</b> your keys!', '<b>Let’s not wait</b>.', '<b>Don’t be</b> late.'],
      groups: ['be'],
    },
  };

  const past0 = (c) => c.tenses.pastSimple[0] + ' / ' + c.participio;
  const ppOf = (g) => g.PP;
  const irrPattern = (g, cls) => cls === 'irregular' && !g.pres;

  const GROUPS = [
    // ——— Irregular verbs: patterns ———
    {
      id: 'irr-aaa', cat: 'Verbos irregulares', name: 'A-A-A: forma igual (cut, put)', short: 'cut – cut – cut',
      desc: 'Base, pasado y participio son <b>idénticos</b>: <i>cut – cut – cut</i>. Solo se distingue por el contexto (<i>I cut it today / yesterday</i>). Ojo con <i>read</i>: se escribe igual pero en pasado se pronuncia «red».',
      test: (g, b, r, irr, cls) => irrPattern(g, cls) && g.P === b && g.PP === b, examples: [['cut', 'pastSimple'], ['put', 'presentPerfect']], show: past0,
    },
    {
      id: 'irr-abb', cat: 'Verbos irregulares', name: 'A-B-B: pasado = participio (buy)', short: 'buy – bought – bought',
      desc: 'El pasado y el participio son la <b>misma forma</b> y distinta de la base: <i>buy – bought – bought, make – made – made, send – sent – sent</i>. Es el grupo más grande: basta con aprender dos formas.',
      test: (g, b, r, irr, cls) => irrPattern(g, cls) && g.P === g.PP && g.P !== b, examples: [['buy', 'pastSimple'], ['make', 'presentPerfect']], show: past0,
    },
    {
      id: 'irr-aba', cat: 'Verbos irregulares', name: 'A-B-A: participio = base (come)', short: 'come – came – come',
      desc: 'El participio es igual que el infinitivo: <i>come – came – come, become – became – become, run – ran – run, overcome</i>. Solo cambia el pasado.',
      test: (g, b, r, irr, cls) => irrPattern(g, cls) && g.PP === b && g.P !== b, examples: [['come', 'pastSimple'], ['run', 'presentPerfect']], show: past0,
    },
    {
      id: 'irr-abc', cat: 'Verbos irregulares', name: 'A-B-C: tres formas distintas (speak)', short: 'speak – spoke – spoken',
      desc: 'Base, pasado y participio son <b>tres formas diferentes</b>: <i>speak – spoke – spoken, see – saw – seen, go – went – gone, write – wrote – written</i>. No confundas pasado y participio: <i>I have saw</i> ✗ → <i>I have seen</i> ✓.',
      test: (g, b, r, irr, cls) => irrPattern(g, cls) && g.P !== b && g.PP !== b && g.P !== g.PP, examples: [['speak', 'pastSimple'], ['speak', 'presentPerfect']], show: past0,
    },
    {
      id: 'irr-aab', cat: 'Verbos irregulares', name: 'A-A-B: base = pasado (beat)', short: 'beat – beat – beaten',
      desc: 'Base y pasado son iguales, solo el participio cambia: <i>beat – beat – beaten</i>.',
      test: (g, b, r, irr, cls) => irrPattern(g, cls) && g.P === b && g.PP !== b, examples: [['beat', 'pastSimple'], ['beat', 'presentPerfect']], show: past0,
    },
    {
      id: 'irr-ought', cat: 'Familias de sonidos', name: '-ought / -aught (buy, think)', short: 'buy → bought, catch → caught',
      desc: 'Un grupo con la misma terminación en pasado y participio: <b>-ought</b> (<i>buy, bring, think, fight, seek</i>) y <b>-aught</b> (<i>catch, teach</i>). Se pronuncia /ɔːt/.',
      test: (g, b, r, irr, cls) => irrPattern(g, cls) && /(ought|aught)$/.test(g.P), examples: [['think', 'pastSimple'], ['teach', 'pastSimple']], show: past0,
    },
    {
      id: 'irr-iau', cat: 'Familias de sonidos', name: 'i – a – u (sing, drink)', short: 'sing – sang – sung',
      desc: 'La vocal cambia <b>i → a → u</b>: <i>sing – sang – sung, drink – drank – drunk, swim – swam – swum, begin – began – begun, ring, sink</i>.',
      test: (g, b, r, irr, cls) => irrPattern(g, cls) && /i[^i]{1,3}$/.test(b) && g.P === b.replace(/i([^i]*)$/, 'a$1') && g.PP === b.replace(/i([^i]*)$/, 'u$1'),
      examples: [['sing', 'pastSimple'], ['drink', 'presentPerfect']], show: past0,
    },
    {
      id: 'irr-ew', cat: 'Familias de sonidos', name: '-ew / -own (know, grow)', short: 'know – knew – known',
      desc: 'Pasado en <b>-ew</b>, participio en <b>-own / -awn</b>: <i>know – knew – known, grow – grew – grown, throw, blow, fly – flew – flown, draw – drew – drawn</i>.',
      test: (g, b, r, irr, cls) => irrPattern(g, cls) && /ew$/.test(g.P) && /wn$/.test(g.PP), examples: [['know', 'pastSimple'], ['fly', 'presentPerfect']], show: past0,
    },
    {
      id: 'irr-t', cat: 'Familias de sonidos', name: 'Pasado en -t (build, send)', short: 'build – built, feel – felt',
      desc: 'La <b>d</b> final pasa a <b>t</b> (<i>build – built, send – sent, spend – spent, lend, bend</i>) o la vocal se acorta y se añade <b>-t</b> (<i>feel – felt, keep – kept, sleep – slept, leave – left, mean – meant</i>).',
      test: (g, b, r, irr, cls) => irrPattern(g, cls) && g.P === g.PP && /t$/.test(g.P) && g.P !== b && !/(ought|aught)$/.test(g.P),
      examples: [['build', 'pastSimple'], ['sleep', 'pastSimple']], show: past0,
    },
    // ——— Special verbs ———
    {
      id: 'be', cat: 'Verbos especiales', name: 'be (am, is, are, was, were)', short: 'be',
      desc: '<b>be</b> es el único verbo con formas distintas en cada persona: <i>I am, you are, he is</i>; pasado <i>was / were</i>; participio <i>been</i>; gerundio <i>being</i>. Se usa también como auxiliar en todos los tiempos continuos. Equivale a «ser» y «estar»: <i>I am a teacher / I am tired</i>.',
      test: (g) => !!g.pres, examples: [['be', 'presentSimple'], ['be', 'pastSimple']], show: (c) => c.tenses.presentSimple[0] + ' / ' + c.tenses.pastSimple[0],
    },
    {
      id: 'irr-3sg', cat: 'Verbos especiales', name: 'has, does, goes', short: 'have → has, do → does, go → goes',
      desc: 'Tercera persona irregular del presente: <b>have → has</b> (no <i>haves</i>), <b>do → does</b> y <b>go → goes</b> (con <i>-es</i> tras -o, y <i>does</i> se pronuncia /dʌz/). Son tres de los verbos más frecuentes.',
      test: (g, b) => !!g.s || /^(go|do)$/.test(b), examples: [['have', 'presentSimple'], ['go', 'presentSimple']], show: (c) => c.tenses.presentSimple[2],
    },
    {
      id: 'dual', cat: 'Verbos especiales', name: 'Dos formas correctas (learned / learnt)', short: 'learned = learnt',
      desc: 'Algunos verbos aceptan <b>dos formas</b>: <i>learn → learned / learnt, dream → dreamed / dreamt, burn, smell, spell</i>; el inglés americano prefiere <i>-ed</i>. También <i>get → gotten / got</i> y <i>show → shown / showed</i>. Se aceptan ambas al practicar.',
      test: (g) => !!(g.past2 || g.pp2), examples: [['learn', 'pastSimple'], ['show', 'presentPerfect']], show: (c) => c.tenses.pastSimple[0] + ' / ' + c.participio,
    },
    {
      id: 'phrasal', cat: 'Verbos especiales', name: 'Phrasal verbs (get up)', short: 'get up, turn off, look for',
      desc: 'Verbo + partícula (<i>up, down, off, for…</i>) con significado propio. Se conjuga <b>solo el primer verbo</b> y la partícula se queda detrás: <i>he gets up, she is turning off the light</i>.',
      test: (g) => g.phrasal, examples: [['get up', 'presentSimple'], ['get up', 'pastSimple']], show: (c) => c.tenses.pastSimple[0],
    },
    // ——— Spelling ———
    {
      id: 'sp-es', cat: 'Ortografía', name: '-es (watch → watches)', short: 'watch → watches, go → goes',
      desc: 'Los verbos que terminan en <b>-s, -sh, -ch, -x, -z, -o</b> añaden <b>-es</b> en la tercera persona: <i>watch → watches, wash → washes, fix → fixes, go → goes</i>. Se pronuncia /ɪz/.',
      test: (g, b) => !g.pres && (/(s|sh|ch|x|z)$/.test(b) || /[^aeiou]o$/.test(b)), examples: [['watch', 'presentSimple'], ['wash', 'presentSimple']], show: (c) => c.tenses.presentSimple[2],
    },
    {
      id: 'sp-y', cat: 'Ortografía', name: '-y → -ies / -ied (study)', short: 'study → studies, studied',
      desc: 'Tras <b>consonante + y</b>, la <i>y</i> pasa a <b>-ies</b> en la tercera persona y a <b>-ied</b> en pasado y participio: <i>study → studies, studied; carry → carries, carried</i>. Tras vocal + y no cambia: <i>play → plays, played</i>. El <i>-ing</i> mantiene la y: <i>studying</i>.',
      test: (g, b) => /[^aeiou]y$/.test(b), examples: [['study', 'presentSimple'], ['study', 'pastSimple']], show: (c) => c.tenses.pastSimple[0],
    },
    {
      id: 'sp-e', cat: 'Ortografía', name: 'Verbos en -e (make → making)', short: 'make → making, liked',
      desc: 'Los verbos que terminan en <b>-e</b> pierden la <i>e</i> antes de <b>-ing</b> (<i>make → making, write → writing</i>) y solo añaden <b>-d</b> en el pasado regular (<i>like → liked</i>). Excepciones: <i>-ee</i> (<i>see → seeing, agree → agreeing</i>) y <i>be → being</i>.',
      test: (g, b) => !g.pres && /[^e]e$/.test(b) && !/ie$/.test(b), examples: [['make', 'presentContinuous'], ['like', 'pastSimple']], show: (c) => c.gerundio,
    },
    {
      id: 'sp-ie', cat: 'Ortografía', name: '-ie → -ying (lie, die)', short: 'lie → lying, die → dying',
      desc: 'Los verbos en <b>-ie</b> cambian a <b>-ying</b> antes de <i>-ing</i>: <i>lie → lying, die → dying, tie → tying</i>. En pasado solo añaden <i>-d</i> (<i>died, tied</i>).',
      test: (g, b) => /ie$/.test(b), examples: [['die', 'presentContinuous'], ['tie', 'presentContinuous']], show: (c) => c.gerundio,
    },
    {
      id: 'sp-dbl', cat: 'Ortografía', name: 'Consonante doble (stop → stopping)', short: 'stop → stopping, stopped',
      desc: 'Un verbo <b>corto</b> (una sílaba) acabado en <b>consonante-vocal-consonante</b> duplica la última consonante ante <i>-ing</i> y <i>-ed</i>: <i>stop → stopping, stopped; plan → planning; sit → sitting</i>. También los de varias sílabas con acento en la última: <i>begin → beginning, prefer → preferred, admit → admitted</i>. <b>No</b> se duplica si no está acentuada (<i>visit → visiting, open → opened</i>), ni con <i>w, x, y</i> (<i>fix → fixing</i>).',
      test: (g) => !!g.dbl, examples: [['stop', 'presentContinuous'], ['stop', 'pastSimple']], show: (c) => c.gerundio,
    },
    // ——— Regular ———
    {
      id: 'reg-ed', cat: 'Regulares', name: 'Regular (-ed)', short: 'work → worked',
      desc: 'Siguen el patrón <i>work – worked – worked</i> sin excepciones de forma: pasado y participio llevan <b>-ed</b> (con las reglas de ortografía de arriba). La inmensa mayoría de los verbos ingleses son regulares.',
      test: (g, b, r, irr, cls) => cls === 'regular', examples: [['work', 'pastSimple']],
    },
  ];

  function groupsOf(inf, db, Conj) {
    const { g, base, reflexive, cls } = Conj.grammarOf(inf, db);
    const irr = Conj.isIrregular(inf, db);
    return GROUPS.filter((gr) => gr.test(g, base, reflexive, irr, cls)).map((gr) => gr.id);
  }

  const api = { TENSE_INFO, GROUPS, groupsOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Grammar = api;
})(typeof self !== 'undefined' ? self : this);
