/*
 * Grammatik-Übersicht: Erklärungen zu den Zeitformen und Sonderfall-Gruppen.
 * Gruppen werden automatisch aus den Verbdaten berechnet (test-Funktion).
 */
(function (root) {
  'use strict';

  // Erklärungen pro Zeitform (HTML erlaubt)
  const TENSE_INFO = {
    presente: {
      form: 'Stamm (Infinitiv ohne -ar/-er/-ir) + Endung.',
      use: 'Gegenwart, Gewohnheiten, allgemeine Wahrheiten, feste Pläne in naher Zukunft.',
      signal: 'hoy, ahora, siempre, normalmente, cada día, los lunes',
      examples: ['Normalmente <b>como</b> a las dos.', 'Mañana <b>salgo</b> temprano.'],
      groups: ['st-ie', 'st-ue', 'st-i', 'yo-go', 'yo-zco', 'ger-gir', 'guir', 'uir', 'acc', 'full'],
    },
    indefinido: {
      form: 'Stamm + Endung. -er und -ir haben dieselben Endungen. yo und él/ella tragen bei regelmäßigen Verben einen Akzent (hablé, habló).',
      use: 'Abgeschlossene, einmalige Handlungen in der Vergangenheit; Abfolge von Ereignissen („zuerst …, dann …“).',
      signal: 'ayer, anoche, anteayer, el año pasado, la semana pasada, en 2019, hace dos días, de repente',
      examples: ['Ayer <b>hablé</b> con Ana.', 'En 2019 <b>vivimos</b> en Madrid.'],
      notes: ['<i>ser</i> und <i>ir</i> haben im Indefinido dieselben Formen (fui, fuiste, fue …) – der Kontext entscheidet.',
        '-ir-Verben mit Stammwechsel ändern nur in der 3. Person: <i>pidió, pidieron; durmió, durmieron</i>.'],
      groups: ['pret-strong', 'car-gar-zar', 'st-ie', 'st-ue', 'st-i', 'vowel-stem', 'uir', 'full'],
    },
    imperfecto: {
      form: '-ar → -aba …, -er/-ir → -ía … Es gibt nur drei unregelmäßige Verben: <i>ser</i> (era), <i>ir</i> (iba), <i>ver</i> (veía).',
      use: 'Beschreibungen, Zustände und Gewohnheiten in der Vergangenheit; Hintergrund einer Handlung („Es regnete, als …“).',
      signal: 'antes, siempre, a menudo, todos los días, de niño, mientras, cada verano',
      examples: ['De niño <b>jugaba</b> al fútbol.', '<b>Llovía</b> cuando salí de casa.'],
      notes: ['Faustregel Indefinido vs. Imperfecto: Indefinido = was passierte (Handlung), Imperfecto = wie es war (Kulisse).'],
      groups: [],
    },
    perfecto: {
      form: 'Präsens von <i>haber</i> (he, has, ha, hemos, habéis, han) + Partizip. Partizip: <span class="nw">-ar → -ado</span>, <span class="nw">-er/-ir → -ido</span>. Es ist unveränderlich.',
      use: 'Vergangene Handlungen mit Bezug zur Gegenwart: im noch laufenden Zeitraum, Erfahrungen („schon mal“).',
      signal: 'hoy, esta mañana, esta semana, este año, ya, todavía no, nunca, alguna vez',
      examples: ['Hoy <b>he trabajado</b> mucho.', '¿<b>Has estado</b> alguna vez en México?'],
      notes: ['Zwischen haber und Partizip darf nichts stehen. Pronomen kommen davor: <i>me he levantado</i>.'],
      groups: ['part'],
    },
    pluscuamperfecto: {
      form: 'Imperfecto von <i>haber</i> (había, habías …) + Partizip.',
      use: 'Vorvergangenheit: Handlung, die vor einer anderen vergangenen Handlung bereits abgeschlossen war.',
      signal: 'ya, antes, todavía no, nunca antes',
      examples: ['Cuando llegué, la película ya <b>había empezado</b>.'],
      groups: ['part'],
    },
    futuro: {
      form: 'Ganzer Infinitiv + Endung (-é, -ás, -á, -emos, -éis, -án) – für alle drei Konjugationen gleich.',
      use: 'Zukunft, Versprechen, Vorhersagen und Vermutungen über die Gegenwart („wird wohl …“). Im Alltag oft ersetzt durch <i>ir a</i> + Infinitiv.',
      signal: 'mañana, pasado mañana, el próximo año, dentro de dos días, algún día',
      examples: ['Mañana <b>lloverá</b>.', '¿Dónde está Juan? – <b>Estará</b> en casa.'],
      groups: ['fut'],
    },
    futuroPerfecto: {
      form: 'Futuro von <i>haber</i> (habré, habrás …) + Partizip.',
      use: 'Handlung, die zu einem Zeitpunkt in der Zukunft abgeschlossen sein wird; Vermutung über Vergangenes.',
      signal: 'para entonces, para junio, dentro de un año',
      examples: ['Para junio <b>habré terminado</b> el curso.', 'No contesta. <b>Habrá salido</b>.'],
      groups: ['part'],
    },
    condicional: {
      form: 'Ganzer Infinitiv + -ía, -ías, -ía, -íamos, -íais, -ían. Unregelmäßige Stämme genau wie im Futuro.',
      use: '„würde“: Höflichkeit, Wünsche, Ratschläge, hypothetische Situationen (oft mit <i>si</i> + Subjuntivo Imperfecto).',
      signal: 'me gustaría, yo que tú, en tu lugar, si …',
      examples: ['Me <b>gustaría</b> un café.', 'Yo que tú, <b>hablaría</b> con ella.'],
      groups: ['fut'],
    },
    condicionalPerfecto: {
      form: 'Condicional von <i>haber</i> (habría, habrías …) + Partizip.',
      use: '„hätte … getan / wäre … gewesen“: irreale Vergangenheit.',
      signal: 'si hubiera …',
      examples: ['Si hubiera tenido tiempo, te <b>habría llamado</b>.'],
      groups: ['part'],
    },
    subjuntivo: {
      form: 'yo-Form des Presente ohne -o + „Gegenvokal“: -ar → -e, -er/-ir → -a (hablo → hable, tengo → tenga, conozco → conozca). Eigene Formen haben nur: <i>ser</i> (sea), <i>estar</i> (esté), <i>ir</i> (vaya), <i>haber</i> (haya), <i>saber</i> (sepa), <i>dar</i> (dé).',
      use: 'Nach Wünschen, Aufforderungen, Gefühlen, Zweifel und Wertungen mit <i>que</i>; nach <i>cuando</i> mit Zukunftsbezug; nach <i>para que, ojalá, antes de que</i>.',
      signal: 'quiero que, espero que, ojalá, es importante que, me alegra que, no creo que, cuando, para que',
      examples: ['Espero que <b>tengas</b> suerte.', 'Cuando <b>llegues</b>, llámame.'],
      notes: ['-ir-Verben mit Stammwechsel ändern zusätzlich nosotros/vosotros: <i>sintamos, durmamos, pidamos</i>.'],
      groups: ['yo-go', 'yo-zco', 'car-gar-zar', 'ger-gir', 'st-ie', 'st-ue', 'st-i', 'full'],
    },
    subjuntivoImperfecto: {
      form: '3. Person Plural Indefinido ohne -ron + -ra, -ras, -ra, -ramos, -rais, -ran (hablaron → hablara). nosotros bekommt einen Akzent (habláramos). Gleichwertig ist die Form auf -se (hablase) – beide werden beim Üben akzeptiert.',
      use: 'Irreale Bedingungen (<i>si</i> + …), Subjuntivo-Auslöser in der Vergangenheit, höfliche Wünsche (<i>quisiera</i>).',
      signal: 'si, ojalá, como si, quería que, era importante que',
      examples: ['Si <b>tuviera</b> tiempo, viajaría más.', 'Quería que me <b>ayudaras</b>.'],
      notes: ['Jede Unregelmäßigkeit des Indefinido überträgt sich: tuvieron → tuviera, fueron → fuera, pidieron → pidiera.'],
      groups: ['pret-strong'],
    },
    subjuntivoPerfecto: {
      form: 'Subjuntivo von <i>haber</i> (haya, hayas …) + Partizip.',
      use: 'Subjuntivo-Auslöser + abgeschlossene Handlung mit Gegenwartsbezug.',
      signal: 'espero que, no creo que, me alegra que …',
      examples: ['Espero que <b>hayas dormido</b> bien.', 'No creo que <b>hayan llegado</b>.'],
      groups: ['part'],
    },
    imperativo: {
      form: 'tú = 3. Person Singular Presente (habla, come). vosotros = Infinitiv ohne -r + -d (hablad). usted, nosotros, ustedes = Subjuntivo (hable, hablemos, hablen).',
      use: 'Bejahte Aufforderungen und Bitten. Pronomen werden angehängt und es kommt oft ein Akzent dazu: <i>dímelo, levántate, siéntese</i>.',
      signal: '¡…!, por favor',
      examples: ['¡<b>Habla</b> más despacio!', '<b>Siéntese</b>, por favor.'],
      notes: ['Reflexiv: nosotros verliert das -s (levantémonos), vosotros das -d (levantaos; Ausnahme: idos).'],
      groups: ['impT', 'reflexive'],
    },
    imperativoNegativo: {
      form: '<i>no</i> + Subjuntivo für alle Personen (no hables, no comáis). Pronomen stehen vor dem Verb.',
      use: 'Verbote und verneinte Aufforderungen.',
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
      id: 'st-ie', cat: 'Stammwechsel', name: 'e → ie', short: 'pensar → pienso',
      desc: 'Das betonte <b>e</b> im Stamm wird zu <b>ie</b> – in allen Personen außer nosotros und vosotros („Stiefel-Verben“). Betrifft Presente, Subjuntivo und Imperativ. -ir-Verben ändern zusätzlich <b>e → i</b> in der 3. Person Indefinido (sintió), im Gerundium (sintiendo) und bei nosotros/vosotros im Subjuntivo (sintamos).',
      test: (g) => g.st === 'ie', examples: [['pensar', 'presente'], ['sentir', 'indefinido']], show: pres0,
    },
    {
      id: 'st-ue', cat: 'Stammwechsel', name: 'o → ue', short: 'poder → puedo',
      desc: 'Das betonte <b>o</b> im Stamm wird zu <b>ue</b> (bei <i>jugar</i>: u → ue) – außer bei nosotros und vosotros. -ir-Verben (dormir, morir) ändern zusätzlich <b>o → u</b> in der 3. Person Indefinido (durmió), im Gerundium (durmiendo) und bei nosotros/vosotros im Subjuntivo (durmamos).',
      test: (g) => g.st === 'ue', examples: [['poder', 'presente'], ['dormir', 'indefinido']], show: pres0,
    },
    {
      id: 'st-i', cat: 'Stammwechsel', name: 'e → i', short: 'pedir → pido',
      desc: 'Nur bei -ir-Verben: <b>e → i</b> in allen stammbetonten Formen und zusätzlich in der 3. Person Indefinido (pidió, pidieron), im ganzen Subjuntivo (pidamos) und im Gerundium (pidiendo).',
      test: (g) => g.st === 'i', examples: [['pedir', 'presente'], ['pedir', 'indefinido']], show: pres0,
    },
    // ——— Unregelmäßige yo-Form ———
    {
      id: 'yo-go', cat: 'Unregelmäßige yo-Form', name: 'yo auf -go', short: 'tener → tengo',
      desc: 'Die 1. Person Presente endet auf <b>-go</b>. Weil der Subjuntivo von der yo-Form abgeleitet wird, steckt das <b>g</b> auch im ganzen Subjuntivo und in den Imperativformen für usted/nosotros/ustedes (tenga, hagamos, digan).',
      test: (g) => !!(g.yo && g.yo.endsWith('go')), examples: [['hacer', 'presente'], ['tener', 'subjuntivo']], show: pres0,
    },
    {
      id: 'yo-zco', cat: 'Unregelmäßige yo-Form', name: 'yo auf -zco', short: 'conocer → conozco',
      desc: 'Verben auf <b>Vokal + -cer/-cir</b> bilden yo mit <b>-zco</b> und den Subjuntivo mit <b>-zca</b>. Verben auf <b>-ducir</b> haben außerdem einen starken Indefinido: conduje, tradujo, produjeron.',
      test: (g, b) => RX.zco.test(b) && !g.yo, examples: [['conocer', 'presente'], ['conducir', 'indefinido']], show: pres0,
    },
    {
      id: 'cer-zo', cat: 'Unregelmäßige yo-Form', name: 'Konsonant + -cer → -zo', short: 'vencer → venzo',
      desc: 'Steht vor <b>-cer</b> ein Konsonant, wird <b>c → z</b> vor a und o: yo venzo, Subjuntivo venza.',
      test: (g, b) => /[^aeiouáéíóú]cer$/.test(b), examples: [['vencer', 'presente']], show: pres0,
    },
    // ——— Rechtschreibung ———
    {
      id: 'car-gar-zar', cat: 'Rechtschreibung', name: '-car / -gar / -zar', short: 'buscar → busqué',
      desc: 'Damit die Aussprache vor <b>e</b> gleich bleibt, ändert sich die Schreibung: <b>c → qu</b>, <b>g → gu</b>, <b>z → c</b>. Betrifft yo im Indefinido (busqué, llegué, empecé) und den ganzen Subjuntivo (busque, llegue, empiece).',
      test: (g, b) => RX.cgz.test(b), examples: [['buscar', 'indefinido'], ['llegar', 'subjuntivo']], show: (c) => c.tenses.indefinido[0],
    },
    {
      id: 'ger-gir', cat: 'Rechtschreibung', name: '-ger / -gir', short: 'coger → cojo',
      desc: 'Vor <b>a</b> und <b>o</b> wird <b>g → j</b>, damit der Laut weich bleibt: yo im Presente (cojo, elijo) und der ganze Subjuntivo (coja, elijamos).',
      test: (g, b) => RX.gj.test(b), examples: [['coger', 'presente'], ['escoger', 'subjuntivo']], show: pres0,
    },
    {
      id: 'guir', cat: 'Rechtschreibung', name: '-guir', short: 'seguir → sigo',
      desc: 'Vor <b>a</b> und <b>o</b> fällt das stumme <b>u</b> weg: <b>gu → g</b> (sigo, distinga).',
      test: (g, b) => RX.guir.test(b), examples: [['seguir', 'presente']], show: pres0,
    },
    {
      id: 'uir', cat: 'Rechtschreibung', name: '-uir → y', short: 'construir → construyo',
      desc: 'Verben auf <b>-uir</b> schieben vor a, e, o ein <b>y</b> ein (construyo, construyes, construya) und bilden die 3. Person Indefinido mit <b>y</b> (construyó, construyeron). nosotros und vosotros bleiben regelmäßig.',
      test: (g, b) => RX.uir.test(b), examples: [['construir', 'presente'], ['construir', 'indefinido']], show: pres0,
    },
    {
      id: 'vowel-stem', cat: 'Rechtschreibung', name: 'Vokal-Stamm (leer, caer)', short: 'leer → leyó',
      desc: 'Endet der Stamm auf einen Vokal, wird ein unbetontes <b>i</b> zwischen Vokalen zu <b>y</b> (leyó, leyeron, leyendo, leyera). In den übrigen Formen bekommt das <b>i</b> einen Akzent (leí, leíste, leímos, leído).',
      test: (g, b) => RX.vowel.test(b), examples: [['leer', 'indefinido']], show: (c) => c.tenses.indefinido[2],
    },
    {
      id: 'acc', cat: 'Rechtschreibung', name: 'Akzent auf í / ú', short: 'enviar → envío',
      desc: 'Bei einigen Verben auf <b>-iar/-uar</b> wird das i bzw. u betont und bekommt in den stammbetonten Formen einen Akzent: envío, envías … aber enviamos. Gilt auch im Subjuntivo (envíe).',
      test: (g) => !!g.acc, examples: [['enviar', 'presente'], ['continuar', 'presente']], show: pres0,
    },
    // ——— Unregelmäßige Stämme ———
    {
      id: 'pret-strong', cat: 'Unregelmäßige Stämme', name: 'Starker Indefinido', short: 'tener → tuve',
      desc: 'Neuer Stamm + eigene, <b>unbetonte</b> Endungen: <b>-e, -iste, -o, -imos, -isteis, -ieron</b> – ohne Akzent! Nach <b>j</b> heißt es -eron (dijeron, trajeron). Der Stamm gilt auch für den Subjuntivo Imperfecto (tuviera).',
      test: (g) => !!g.pret, examples: [['tener', 'indefinido'], ['decir', 'indefinido']], show: (c) => c.tenses.indefinido[0],
    },
    {
      id: 'fut', cat: 'Unregelmäßige Stämme', name: 'Unregelmäßiges Futuro / Condicional', short: 'tener → tendré',
      desc: 'Statt des Infinitivs dient ein verkürzter Stamm. Die Endungen bleiben regelmäßig. Drei Muster: Vokal fällt weg (pod<b>r</b>-, sab<b>r</b>-, hab<b>r</b>-, quer<b>r</b>-, cab<b>r</b>-), Vokal wird zu d (ten<b>d</b>r-, pon<b>d</b>r-, sal<b>d</b>r-, ven<b>d</b>r-, val<b>d</b>r-) oder ganz eigener Stamm (<b>har</b>-, <b>dir</b>-).',
      test: (g) => !!g.fut, examples: [['tener', 'futuro'], ['hacer', 'condicional']], show: (c) => c.tenses.futuro[0],
    },
    {
      id: 'part', cat: 'Unregelmäßige Stämme', name: 'Unregelmäßiges Partizip', short: 'hacer → hecho',
      desc: 'Das Partizip endet nicht auf -ado/-ido. Es betrifft alle zusammengesetzten Zeiten (he hecho, había dicho, habré vuelto). Auch abgeleitete Verben folgen dem Muster: devolver → devuelto, componer → compuesto.',
      test: (g) => !!g.part, examples: [['hacer', 'perfecto']], show: (c) => c.participio,
    },
    {
      id: 'impT', cat: 'Unregelmäßige Stämme', name: 'Kurzer Imperativ (tú)', short: 'hacer → haz',
      desc: 'Acht Verben (und ihre Ableitungen) haben einen eigenen, kurzen tú-Imperativ. Merkspruch: <b>di, haz, ve, pon, sal, sé, ten, ven</b>. Mit angehängtem Pronomen: dime, hazlo, ponte, vete.',
      test: (g) => !!g.impT, examples: [['hacer', 'imperativo']], show: (c) => c.tenses.imperativo[1],
    },
    {
      id: 'full', cat: 'Unregelmäßige Stämme', name: 'Eigene Formen', short: 'ser, ir, estar …',
      desc: 'Diese Verben haben in mindestens einer Zeitform ganz eigene Formen, die man einzeln lernen muss (soy, voy, estoy, he, doy, veo, sé …). Sie gehören zu den häufigsten Verben überhaupt.',
      test: (g) => !!(g.o && (g.o.presente || g.o.subjuntivo || g.o.imperfecto)), examples: [['ser', 'presente'], ['ir', 'presente']], show: pres0,
    },
    // ——— Weitere ———
    {
      id: 'reflexive', cat: 'Weitere', name: 'Reflexive Verben', short: 'levantarse → me levanto',
      desc: 'Das Pronomen <b>me, te, se, nos, os, se</b> steht vor dem konjugierten Verb (me levanto, nos hemos levantado). Beim bejahten Imperativ, Infinitiv und Gerundium wird es angehängt, oft mit Akzent: levántate, levantándose. Imperativ nosotros verliert das -s (levantémonos), vosotros das -d (levantaos).',
      test: (g, b, r) => r, examples: [['levantarse', 'presente'], ['levantarse', 'imperativo']], show: pres0,
    },
    {
      id: 'reg-ar', cat: 'Regelmäßig', name: 'Regelmäßig auf -ar', short: 'hablar',
      desc: 'Folgen ohne Ausnahme dem Muster von <i>hablar</i>.',
      test: (g, b, r, irr, cls) => !irr && cls === 'ar', examples: [['hablar', 'presente']],
    },
    {
      id: 'reg-er', cat: 'Regelmäßig', name: 'Regelmäßig auf -er', short: 'comer',
      desc: 'Folgen ohne Ausnahme dem Muster von <i>comer</i>.',
      test: (g, b, r, irr, cls) => !irr && cls === 'er', examples: [['comer', 'presente']],
    },
    {
      id: 'reg-ir', cat: 'Regelmäßig', name: 'Regelmäßig auf -ir', short: 'vivir',
      desc: 'Folgen ohne Ausnahme dem Muster von <i>vivir</i>. Unterschied zu -er nur bei nosotros/vosotros im Presente (vivimos, vivís) und im Imperativ vosotros (vivid).',
      test: (g, b, r, irr, cls) => !irr && cls === 'ir', examples: [['vivir', 'presente']],
    },
  ];

  // Gruppen eines Verbs bestimmen
  function groupsOf(inf, db, Conj) {
    const { g, base, reflexive, cls } = Conj.grammarOf(inf, db);
    const irr = Conj.isIrregular(inf, db);
    return GROUPS.filter((gr) => gr.test(g, base, reflexive, irr, cls)).map((gr) => gr.id);
  }

  const api = { TENSE_INFO, GROUPS, groupsOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Grammar = api;
})(typeof self !== 'undefined' ? self : this);
