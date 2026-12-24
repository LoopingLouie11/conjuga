/*
 * Grammar overview: explanations of the tenses and special-case groups (English).
 * Groups are computed automatically from the verb data (test function).
 */
(function (root) {
  'use strict';

  // Explanations per tense (HTML allowed)
  const TENSE_INFO = {
    presente: {
      form: 'Stem (infinitive minus -ar/-er/-ir) + ending.',
      use: 'The present, habits, general truths, fixed plans in the near future.',
      signal: 'hoy, ahora, siempre, normalmente, cada día, los lunes',
      examples: ['Normalmente <b>como</b> a las dos.', 'Mañana <b>salgo</b> temprano.'],
      groups: ['st-ie', 'st-ue', 'st-i', 'yo-go', 'yo-zco', 'ger-gir', 'guir', 'uir', 'acc', 'full'],
    },
    indefinido: {
      form: 'Stem + ending. -er and -ir verbs share the same endings. In regular verbs, yo and él/ella carry an accent (hablé, habló).',
      use: 'Completed, one-off actions in the past; a sequence of events (“first …, then …”).',
      signal: 'ayer, anoche, anteayer, el año pasado, la semana pasada, en 2019, hace dos días, de repente',
      examples: ['Ayer <b>hablé</b> con Ana.', 'En 2019 <b>vivimos</b> en Madrid.'],
      notes: ['<i>ser</i> and <i>ir</i> have identical forms in the preterite (fui, fuiste, fue …) – context tells you which one is meant.',
        'Stem-changing -ir verbs change only in the 3rd person: <i>pidió, pidieron; durmió, durmieron</i>.'],
      groups: ['pret-strong', 'car-gar-zar', 'st-ie', 'st-ue', 'st-i', 'vowel-stem', 'uir', 'full'],
    },
    imperfecto: {
      form: '-ar → -aba …, -er/-ir → -ía … There are only three irregular verbs: <i>ser</i> (era), <i>ir</i> (iba), <i>ver</i> (veía).',
      use: 'Descriptions, states and habits in the past (“used to …”, “was …ing”); the background to an action (“It was raining when …”).',
      signal: 'antes, siempre, a menudo, todos los días, de niño, mientras, cada verano',
      examples: ['De niño <b>jugaba</b> al fútbol.', '<b>Llovía</b> cuando salí de casa.'],
      notes: ['Rule of thumb, preterite vs. imperfect: the preterite tells what happened (the action), the imperfect describes how things were (the scenery).'],
      groups: [],
    },
    perfecto: {
      form: 'Present of <i>haber</i> (he, has, ha, hemos, habéis, han) + past participle. Participle: <span class="nw">-ar → -ado</span>, <span class="nw">-er/-ir → -ido</span>. It never changes its ending.',
      use: 'Past actions connected to the present: within a time period that is still going on, life experiences (“ever”, “have you …?”). This is the usage of Spain; in most of Latin America (and parts of northern Spain and the Canary Islands) the preterite is often used instead: <i>Hoy trabajé mucho.</i>',
      signal: 'hoy, esta mañana, esta semana, este año, ya, todavía no, nunca, alguna vez',
      examples: ['Hoy <b>he trabajado</b> mucho.', '¿<b>Has estado</b> alguna vez en México?'],
      notes: ['Nothing may come between haber and the participle. Pronouns go in front: <i>me he levantado</i>.'],
      groups: ['part'],
    },
    pluscuamperfecto: {
      form: 'Imperfect of <i>haber</i> (había, habías …) + past participle.',
      use: '“had done”: an action that was already completed before another past action.',
      signal: 'ya, antes, todavía no, nunca antes',
      examples: ['Cuando llegué, la película ya <b>había empezado</b>.'],
      groups: ['part'],
    },
    futuro: {
      form: 'Whole infinitive + ending (-é, -ás, -á, -emos, -éis, -án) – the same for all three conjugations.',
      use: 'The future, promises, predictions and guesses about the present (“he’s probably …”). In everyday speech often replaced by <i>ir a</i> + infinitive (“going to”).',
      signal: 'mañana, pasado mañana, el próximo año, dentro de dos días, algún día',
      examples: ['Mañana <b>lloverá</b>.', '¿Dónde está Juan? – <b>Estará</b> en casa.'],
      groups: ['fut'],
    },
    futuroPerfecto: {
      form: 'Future of <i>haber</i> (habré, habrás …) + past participle.',
      use: '“will have done”: an action that will be completed by a point in the future; a guess about something in the past (“he must have …”).',
      signal: 'para entonces, para junio, dentro de un año',
      examples: ['Para junio <b>habré terminado</b> el curso.', 'No contesta. <b>Habrá salido</b>.'],
      groups: ['part'],
    },
    condicional: {
      form: 'Whole infinitive + -ía, -ías, -ía, -íamos, -íais, -ían. Irregular stems are exactly the same as in the future.',
      use: '“would”: politeness, wishes, advice, hypothetical situations (often with <i>si</i> + imperfect subjunctive).',
      signal: 'me gustaría, yo que tú, en tu lugar, si …',
      examples: ['Me <b>gustaría</b> un café.', 'Yo que tú, <b>hablaría</b> con ella.'],
      groups: ['fut'],
    },
    condicionalPerfecto: {
      form: 'Conditional of <i>haber</i> (habría, habrías …) + past participle.',
      use: '“would have done / would have been”: unreal situations in the past.',
      signal: 'si hubiera …',
      examples: ['Si hubiera tenido tiempo, te <b>habría llamado</b>.'],
      groups: ['part'],
    },
    subjuntivo: {
      form: 'yo form of the present minus -o + the “opposite vowel”: -ar → -e, -er/-ir → -a (hablo → hable, tengo → tenga, conozco → conozca). Only these have forms of their own: <i>ser</i> (sea), <i>estar</i> (esté), <i>ir</i> (vaya), <i>haber</i> (haya), <i>saber</i> (sepa), <i>dar</i> (dé).',
      use: 'After wishes, requests, feelings, doubt and value judgements with <i>que</i>; after <i>cuando</i> referring to the future; after <i>para que, ojalá, antes de que</i>.',
      signal: 'quiero que, espero que, ojalá, es importante que, me alegra que, no creo que, cuando, para que',
      examples: ['Espero que <b>tengas</b> suerte.', 'Cuando <b>llegues</b>, llámame.'],
      notes: ['Stem changes (e → ie, o → ue) follow the boot pattern: -ar/-er verbs go back to the infinitive stem in nosotros/vosotros (<i>pensemos, podáis</i>), not the yo stem. Stem-changing -ir verbs change to i/u there instead: <i>sintamos, durmamos, pidamos</i>.'],
      groups: ['yo-go', 'yo-zco', 'car-gar-zar', 'ger-gir', 'st-ie', 'st-ue', 'st-i', 'full'],
    },
    subjuntivoImperfecto: {
      form: '3rd person plural preterite minus -ron + -ra, -ras, -ra, -ramos, -rais, -ran (hablaron → hablara). nosotros takes an accent (habláramos). The -se form (hablase) is equally correct – both are accepted in practice.',
      use: 'Unreal conditions (<i>si</i> + …, “if I had …”), subjunctive triggers in the past, polite wishes (<i>quisiera</i>).',
      signal: 'si, ojalá, como si, quería que, era importante que',
      examples: ['Si <b>tuviera</b> tiempo, viajaría más.', 'Quería que me <b>ayudaras</b>.'],
      notes: ['Every irregularity of the preterite carries over: tuvieron → tuviera, fueron → fuera, pidieron → pidiera.'],
      groups: ['pret-strong'],
    },
    subjuntivoPerfecto: {
      form: 'Present subjunctive of <i>haber</i> (haya, hayas …) + past participle.',
      use: 'Subjunctive trigger + a completed action connected to the present.',
      signal: 'espero que, no creo que, me alegra que …',
      examples: ['Espero que <b>hayas dormido</b> bien.', 'No creo que <b>hayan llegado</b>.'],
      groups: ['part'],
    },
    imperativo: {
      form: 'tú = 3rd person singular present (habla, come). vosotros = infinitive minus -r + -d (hablad). usted, nosotros, ustedes = present subjunctive (hable, hablemos, hablen).',
      use: 'Affirmative commands and requests. Pronouns are attached to the end, often adding an accent: <i>dímelo, levántate, siéntese</i>.',
      signal: '¡…!, por favor',
      examples: ['¡<b>Habla</b> más despacio!', '<b>Siéntese</b>, por favor.'],
      notes: ['Reflexive: nosotros drops the -s (levantémonos), vosotros drops the -d (levantaos; exception: idos).'],
      groups: ['impT', 'reflexive'],
    },
    imperativoNegativo: {
      form: '<i>no</i> + present subjunctive for all persons (no hables, no comáis). Pronouns go before the verb.',
      use: 'Prohibitions and negative commands (“don’t …”).',
      signal: 'no …, nunca …',
      examples: ['¡No <b>hables</b> tan alto!', 'No <b>te preocupes</b>.'],
      groups: [],
    },
  };

  const pres0 = (c) => c.tenses.presente[0];
  const RX = {
    zco: /[aeiouáéíóú]c[eií]r$/,
    cgz: /(car|gar|zar)$/,
    gj: /g[eií]r$/,
    guir: /guir$/,
    uir: /[^gq]uir$/,
    vowel: /[aeo][eí]r$/,
  };

  const GROUPS = [
    // ——— Stammwechsel ———
    {
      id: 'st-ie', cat: 'Stem change', name: 'e → ie', short: 'pensar → pienso',
      desc: 'The stressed <b>e</b> in the stem becomes <b>ie</b> – in all persons except nosotros and vosotros (“boot verbs”). Affects the present, the present subjunctive and the imperative. -ir verbs also change <b>e → i</b> in the 3rd person preterite (sintió), in the gerund (sintiendo) and in nosotros/vosotros of the present subjunctive (sintamos).',
      test: (g) => g.st === 'ie', examples: [['pensar', 'presente'], ['sentir', 'indefinido']], show: pres0,
    },
    {
      id: 'st-ue', cat: 'Stem change', name: 'o → ue', short: 'poder → puedo',
      desc: 'The stressed <b>o</b> in the stem becomes <b>ue</b> (in <i>jugar</i>: u → ue) – except in nosotros and vosotros. -ir verbs (dormir, morir) also change <b>o → u</b> in the 3rd person preterite (durmió), in the gerund (durmiendo) and in nosotros/vosotros of the present subjunctive (durmamos).',
      test: (g) => g.st === 'ue', examples: [['poder', 'presente'], ['dormir', 'indefinido']], show: pres0,
    },
    {
      id: 'st-i', cat: 'Stem change', name: 'e → i', short: 'pedir → pido',
      desc: 'Only in -ir verbs: <b>e → i</b> in all stem-stressed forms, and also in the 3rd person preterite (pidió, pidieron), throughout the present subjunctive (pidamos) and in the gerund (pidiendo).',
      test: (g) => g.st === 'i', examples: [['pedir', 'presente'], ['pedir', 'indefinido']], show: pres0,
    },
    // ——— Irregular yo form ———
    {
      id: 'yo-go', cat: 'Irregular yo form', name: 'yo ending in -go', short: 'tener → tengo',
      desc: 'The 1st person present ends in <b>-go</b>. Since the present subjunctive is built from the yo form, the <b>g</b> also appears throughout the present subjunctive and in the imperative forms for usted/nosotros/ustedes (tenga, hagamos, digan).',
      test: (g) => !!(g.yo && g.yo.endsWith('go')), examples: [['hacer', 'presente'], ['tener', 'subjuntivo']], show: pres0,
    },
    {
      id: 'yo-zco', cat: 'Irregular yo form', name: 'yo ending in -zco', short: 'conocer → conozco',
      desc: 'Most verbs ending in <b>vowel + -cer/-cir</b> form yo with <b>-zco</b> and the present subjunctive with <b>-zca</b> (exceptions: hacer → hago, decir → digo, cocer → cuezo, mecer → mezo). Verbs ending in <b>-ducir</b> also have an irregular (strong) preterite: conduje, tradujo, produjeron.',
      test: (g, b) => RX.zco.test(b) && !g.yo, examples: [['conocer', 'presente'], ['conducir', 'indefinido']], show: pres0,
    },
    // ——— Rechtschreibung ———
    {
      id: 'car-gar-zar', cat: 'Spelling changes', name: '-car / -gar / -zar', short: 'buscar → busqué',
      desc: 'To keep the pronunciation the same before <b>e</b>, the spelling changes: <b>c → qu</b>, <b>g → gu</b>, <b>z → c</b>. Affects yo in the preterite (busqué, llegué, empecé) and the whole present subjunctive (busque, llegue, empiece). Verbs with only spelling changes count as <b>regular</b>.',
      test: (g, b) => RX.cgz.test(b), examples: [['buscar', 'indefinido'], ['llegar', 'subjuntivo']], show: (c) => c.tenses.indefinido[0],
    },
    {
      id: 'ger-gir', cat: 'Spelling changes', name: '-ger / -gir', short: 'coger → cojo',
      desc: 'Before <b>a</b> and <b>o</b>, <b>g → j</b> so that the sound stays the same (the Spanish “j” sound, like German “ach”): yo in the present (cojo, elijo) and the whole present subjunctive (coja, elijamos). Note: in much of Latin America <i>coger</i> is vulgar – use <i>tomar</i> or <i>agarrar</i> there.',
      test: (g, b) => RX.gj.test(b), examples: [['coger', 'presente'], ['escoger', 'subjuntivo']], show: pres0,
    },
    {
      id: 'cer-zo', cat: 'Spelling changes', name: 'consonant + -cer → -zo', short: 'vencer → venzo',
      desc: 'If a consonant comes before <b>-cer</b>, <b>c → z</b> before a and o: yo venzo, subjunctive venza.',
      test: (g, b) => /[^aeiouáéíóú]cer$/.test(b), examples: [['vencer', 'presente']], show: pres0,
    },
    {
      id: 'guir', cat: 'Spelling changes', name: '-guir', short: 'seguir → sigo',
      desc: 'Before <b>a</b> and <b>o</b>, the silent <b>u</b> is dropped: <b>gu → g</b> (sigo, distinga).',
      test: (g, b) => RX.guir.test(b), examples: [['seguir', 'presente']], show: pres0,
    },
    {
      id: 'uir', cat: 'Spelling changes', name: '-uir → y', short: 'construir → construyo',
      desc: 'Verbs ending in <b>-uir</b> insert a <b>y</b> before a, e, o (construyo, construyes, construya) and form the 3rd person preterite and the gerund with <b>y</b> (construyó, construyeron, construyendo). In the present indicative, nosotros and vosotros stay regular (construimos, construís), but the present subjunctive has the y in all persons (construyamos, construyáis). Because the y is also heard, these verbs count as <b>irregular</b>.',
      test: (g, b) => RX.uir.test(b), examples: [['construir', 'presente'], ['construir', 'indefinido']], show: pres0,
    },
    {
      id: 'vowel-stem', cat: 'Spelling changes', name: 'Vowel stem (leer, caer)', short: 'leer → leyó',
      desc: 'If the stem ends in a vowel, an unstressed <b>i</b> between vowels becomes <b>y</b> (leyó, leyeron, leyendo, leyera). In the other forms the <b>i</b> takes an accent (leí, leíste, leímos, leído). Not <i>reír/freír/sonreír</i>: they are e → i verbs (rio, rieron, riendo). Verbs with only spelling changes count as <b>regular</b>.',
      test: (g, b) => RX.vowel.test(b) && !/eír$/.test(b), examples: [['leer', 'indefinido']], show: (c) => c.tenses.indefinido[2],
    },
    {
      id: 'acc', cat: 'Spelling changes', name: 'Accent on í / ú', short: 'enviar → envío',
      desc: 'In some verbs ending in <b>-iar/-uar</b>, the i or u is stressed and takes an accent in the stem-stressed forms: envío, envías … but enviamos. This also applies in the present subjunctive (envíe). They are regular verbs – only the written accent changes.',
      test: (g) => !!g.acc, examples: [['enviar', 'presente'], ['continuar', 'presente']], show: pres0,
    },
    // ——— Irregular stems ———
    {
      id: 'pret-strong', cat: 'Irregular stems', name: 'Strong preterite', short: 'tener → tuve',
      desc: 'New stem + special, <b>unstressed</b> endings: <b>-e, -iste, -o, -imos, -isteis, -ieron</b> – no accents! After <b>j</b> the ending is -eron (dijeron, trajeron). The same stem is used for the imperfect subjunctive (tuviera).',
      test: (g) => !!g.pret, examples: [['tener', 'indefinido'], ['decir', 'indefinido']], show: (c) => c.tenses.indefinido[0],
    },
    {
      id: 'fut', cat: 'Irregular stems', name: 'Irregular future / conditional', short: 'tener → tendré',
      desc: 'A shortened stem is used instead of the infinitive. The endings stay regular. Three patterns: the vowel drops out (pod<b>r</b>-, sab<b>r</b>-, hab<b>r</b>-, quer<b>r</b>-, cab<b>r</b>-), the vowel becomes d (ten<b>d</b>r-, pon<b>d</b>r-, sal<b>d</b>r-, ven<b>d</b>r-, val<b>d</b>r-), or a completely different stem (<b>har</b>-, <b>dir</b>-).',
      test: (g) => !!g.fut, examples: [['tener', 'futuro'], ['hacer', 'condicional']], show: (c) => c.tenses.futuro[0],
    },
    {
      id: 'part', cat: 'Irregular stems', name: 'Irregular past participle', short: 'hacer → hecho',
      desc: 'The participle does not end in -ado/-ido. This affects all compound tenses (he hecho, había dicho, habré vuelto). Derived verbs follow the same pattern: devolver → devuelto, componer → compuesto.',
      test: (g) => !!g.part, examples: [['hacer', 'perfecto']], show: (c) => c.participio,
    },
    {
      id: 'impT', cat: 'Irregular stems', name: 'Short imperative (tú)', short: 'hacer → haz',
      desc: 'Eight verbs have their own short tú imperative. Memory aid: <b>di, haz, ve, pon, sal, sé, ten, ven</b>. Derivatives of tener, poner, venir, hacer take an accent: <i>detén, propón, prevén, deshaz</i> (but decir derivatives are regular: <i>predice, bendice</i>). With an attached pronoun: dime, hazlo, ponte, vete.',
      test: (g) => !!g.impT, examples: [['hacer', 'imperativo']], show: (c) => c.tenses.imperativo[1],
    },
    {
      id: 'full', cat: 'Irregular stems', name: 'Unique forms', short: 'ser, ir, estar …',
      desc: 'These verbs have completely unique forms in at least one tense that have to be learned individually (soy, voy, estoy, he, doy, veo, sé …). They are among the most common verbs of all.',
      test: (g) => !!(g.o && (g.o.presente || g.o.subjuntivo || g.o.imperfecto)), examples: [['ser', 'presente'], ['ir', 'presente']], show: pres0,
    },
    // ——— Weitere ———
    {
      id: 'reflexive', cat: 'Other', name: 'Reflexive verbs', short: 'levantarse → me levanto',
      desc: 'The pronoun <b>me, te, se, nos, os, se</b> goes before the conjugated verb (me levanto, nos hemos levantado). In the affirmative imperative it is attached to the end, and with the infinitive and the gerund it can be (voy a levantarme = me voy a levantar), often with an accent: levántate, levantándose. The nosotros imperative drops the -s (levantémonos), vosotros drops the -d (levantaos).',
      test: (g, b, r) => r, examples: [['levantarse', 'presente'], ['levantarse', 'imperativo']], show: pres0,
    },
    {
      id: 'reg-ar', cat: 'Regular', name: 'Regular -ar verbs', short: 'hablar',
      desc: 'Follow the pattern of <i>hablar</i> without exception.',
      test: (g, b, r, irr, cls, spell) => !irr && !spell && cls === 'ar', examples: [['hablar', 'presente']],
    },
    {
      id: 'reg-er', cat: 'Regular', name: 'Regular -er verbs', short: 'comer',
      desc: 'Follow the pattern of <i>comer</i> without exception.',
      test: (g, b, r, irr, cls, spell) => !irr && !spell && cls === 'er', examples: [['comer', 'presente']],
    },
    {
      id: 'reg-ir', cat: 'Regular', name: 'Regular -ir verbs', short: 'vivir',
      desc: 'Follow the pattern of <i>vivir</i> without exception. They differ from -er verbs only in nosotros/vosotros of the present (vivimos, vivís) and in the vosotros imperative (vivid).',
      test: (g, b, r, irr, cls, spell) => !irr && !spell && cls === 'ir', examples: [['vivir', 'presente']],
    },
  ];

  // Determine the groups of a verb
  function groupsOf(inf, db, Conj) {
    const { g, base, reflexive, cls } = Conj.grammarOf(inf, db);
    const irr = Conj.isIrregular(inf, db);
    const spell = !irr && !!(Conj.hasSpellingChange && Conj.hasSpellingChange(inf, db));
    return GROUPS.filter((gr) => gr.test(g, base, reflexive, irr, cls, spell)).map((gr) => gr.id);
  }

  const api = { TENSE_INFO, GROUPS, groupsOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Grammar = api;
})(typeof self !== 'undefined' ? self : this);
