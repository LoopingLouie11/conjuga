/*
 * English grammar texts: tense descriptions, tense explanations and special-case groups.
 * Mirrors the German texts in grammar.js (TENSE_INFO, GROUPS) and conjugate.js (TENSES.de).
 * Spanish signal words and examples are taken from grammar.js and are not repeated here.
 */
(function (root) {
  'use strict';

  const GRAMMAR_EN = {
    // Short English description per tense (replaces the field de from TENSES)
    tenses: {
      presente: 'Present',
      indefinido: 'Simple past (completed)',
      imperfecto: 'Imperfect',
      perfecto: 'Present perfect',
      pluscuamperfecto: 'Past perfect',
      futuro: 'Future',
      futuroPerfecto: 'Future perfect',
      condicional: 'Conditional',
      condicionalPerfecto: 'Conditional perfect',
      subjuntivo: 'Present subjunctive',
      subjuntivoImperfecto: 'Imperfect subjunctive',
      subjuntivoPerfecto: 'Present perfect subjunctive',
      imperativo: 'Affirmative imperative',
      imperativoNegativo: 'Negative imperative',
    },

    // Explanations per tense (HTML allowed)
    info: {
      presente: {
        form: 'Stem (infinitive minus -ar/-er/-ir) + ending.',
        use: 'The present, habits, general truths, fixed plans in the near future.',
      },
      indefinido: {
        form: 'Stem + ending. -er and -ir verbs share the same endings. In regular verbs, yo and él/ella carry an accent (hablé, habló).',
        use: 'Completed, one-off actions in the past; a sequence of events (“first …, then …”).',
        notes: ['<i>ser</i> and <i>ir</i> have identical forms in the preterite (fui, fuiste, fue …) – context tells you which one is meant.',
          'Stem-changing -ir verbs change only in the 3rd person: <i>pidió, pidieron; durmió, durmieron</i>.'],
      },
      imperfecto: {
        form: '-ar → -aba …, -er/-ir → -ía … There are only three irregular verbs: <i>ser</i> (era), <i>ir</i> (iba), <i>ver</i> (veía).',
        use: 'Descriptions, states and habits in the past (“used to …”, “was …ing”); the background to an action (“It was raining when …”).',
        notes: ['Rule of thumb, preterite vs. imperfect: the preterite tells what happened (the action), the imperfect describes how things were (the scenery).'],
      },
      perfecto: {
        form: 'Present of <i>haber</i> (he, has, ha, hemos, habéis, han) + past participle. Participle: <span class="nw">-ar → -ado</span>, <span class="nw">-er/-ir → -ido</span>. It never changes its ending.',
        use: 'Past actions connected to the present: within a time period that is still going on, life experiences (“ever”, “have you …?”).',
        notes: ['Nothing may come between haber and the participle. Pronouns go in front: <i>me he levantado</i>.'],
      },
      pluscuamperfecto: {
        form: 'Imperfect of <i>haber</i> (había, habías …) + past participle.',
        use: '“had done”: an action that was already completed before another past action.',
      },
      futuro: {
        form: 'Whole infinitive + ending (-é, -ás, -á, -emos, -éis, -án) – the same for all three conjugations.',
        use: 'The future, promises, predictions and guesses about the present (“he’s probably …”). In everyday speech often replaced by <i>ir a</i> + infinitive (“going to”).',
      },
      futuroPerfecto: {
        form: 'Future of <i>haber</i> (habré, habrás …) + past participle.',
        use: '“will have done”: an action that will be completed by a point in the future; a guess about something in the past (“he must have …”).',
      },
      condicional: {
        form: 'Whole infinitive + -ía, -ías, -ía, -íamos, -íais, -ían. Irregular stems are exactly the same as in the future.',
        use: '“would”: politeness, wishes, advice, hypothetical situations (often with <i>si</i> + imperfect subjunctive).',
      },
      condicionalPerfecto: {
        form: 'Conditional of <i>haber</i> (habría, habrías …) + past participle.',
        use: '“would have done / would have been”: unreal situations in the past.',
      },
      subjuntivo: {
        form: 'yo form of the present minus -o + the “opposite vowel”: -ar → -e, -er/-ir → -a (hablo → hable, tengo → tenga, conozco → conozca). Only these have forms of their own: <i>ser</i> (sea), <i>estar</i> (esté), <i>ir</i> (vaya), <i>haber</i> (haya), <i>saber</i> (sepa), <i>dar</i> (dé).',
        use: 'After wishes, requests, feelings, doubt and value judgements with <i>que</i>; after <i>cuando</i> referring to the future; after <i>para que, ojalá, antes de que</i>.',
        notes: ['Stem-changing -ir verbs also change in nosotros/vosotros: <i>sintamos, durmamos, pidamos</i>.'],
      },
      subjuntivoImperfecto: {
        form: '3rd person plural preterite minus -ron + -ra, -ras, -ra, -ramos, -rais, -ran (hablaron → hablara). nosotros takes an accent (habláramos). The -se form (hablase) is equally correct – both are accepted in practice.',
        use: 'Unreal conditions (<i>si</i> + …, “if I had …”), subjunctive triggers in the past, polite wishes (<i>quisiera</i>).',
        notes: ['Every irregularity of the preterite carries over: tuvieron → tuviera, fueron → fuera, pidieron → pidiera.'],
      },
      subjuntivoPerfecto: {
        form: 'Present subjunctive of <i>haber</i> (haya, hayas …) + past participle.',
        use: 'Subjunctive trigger + a completed action connected to the present.',
      },
      imperativo: {
        form: 'tú = 3rd person singular present (habla, come). vosotros = infinitive minus -r + -d (hablad). usted, nosotros, ustedes = present subjunctive (hable, hablemos, hablen).',
        use: 'Affirmative commands and requests. Pronouns are attached to the end, often adding an accent: <i>dímelo, levántate, siéntese</i>.',
        notes: ['Reflexive: nosotros drops the -s (levantémonos), vosotros drops the -d (levantaos; exception: idos).'],
      },
      imperativoNegativo: {
        form: '<i>no</i> + present subjunctive for all persons (no hables, no comáis). Pronouns go before the verb.',
        use: 'Prohibitions and negative commands (“don’t …”).',
      },
    },

    // Special-case groups (same IDs as GROUPS in grammar.js)
    groups: {
      // ——— Stem change ———
      'st-ie': {
        cat: 'Stem change', name: 'e → ie', short: 'pensar → pienso',
        desc: 'The stressed <b>e</b> in the stem becomes <b>ie</b> – in all persons except nosotros and vosotros (“boot verbs”). Affects the present, the present subjunctive and the imperative. -ir verbs also change <b>e → i</b> in the 3rd person preterite (sintió), in the gerund (sintiendo) and in nosotros/vosotros of the present subjunctive (sintamos).',
      },
      'st-ue': {
        cat: 'Stem change', name: 'o → ue', short: 'poder → puedo',
        desc: 'The stressed <b>o</b> in the stem becomes <b>ue</b> (in <i>jugar</i>: u → ue) – except in nosotros and vosotros. -ir verbs (dormir, morir) also change <b>o → u</b> in the 3rd person preterite (durmió), in the gerund (durmiendo) and in nosotros/vosotros of the present subjunctive (durmamos).',
      },
      'st-i': {
        cat: 'Stem change', name: 'e → i', short: 'pedir → pido',
        desc: 'Only in -ir verbs: <b>e → i</b> in all stem-stressed forms, and also in the 3rd person preterite (pidió, pidieron), throughout the present subjunctive (pidamos) and in the gerund (pidiendo).',
      },
      // ——— Irregular yo form ———
      'yo-go': {
        cat: 'Irregular yo form', name: 'yo ending in -go', short: 'tener → tengo',
        desc: 'The 1st person present ends in <b>-go</b>. Since the present subjunctive is built from the yo form, the <b>g</b> also appears throughout the subjunctive and in the imperative forms for usted/nosotros/ustedes (tenga, hagamos, digan).',
      },
      'yo-zco': {
        cat: 'Irregular yo form', name: 'yo ending in -zco', short: 'conocer → conozco',
        desc: 'Verbs ending in <b>vowel + -cer/-cir</b> form yo with <b>-zco</b> and the present subjunctive with <b>-zca</b>. Verbs ending in <b>-ducir</b> also have an irregular (strong) preterite: conduje, tradujo, produjeron.',
      },
      'cer-zo': {
        cat: 'Irregular yo form', name: 'consonant + -cer → -zo', short: 'vencer → venzo',
        desc: 'If a consonant comes before <b>-cer</b>, <b>c → z</b> before a and o: yo venzo, subjunctive venza.',
      },
      // ——— Spelling changes ———
      'car-gar-zar': {
        cat: 'Spelling changes', name: '-car / -gar / -zar', short: 'buscar → busqué',
        desc: 'To keep the pronunciation the same before <b>e</b>, the spelling changes: <b>c → qu</b>, <b>g → gu</b>, <b>z → c</b>. Affects yo in the preterite (busqué, llegué, empecé) and the whole present subjunctive (busque, llegue, empiece).',
      },
      'ger-gir': {
        cat: 'Spelling changes', name: '-ger / -gir', short: 'coger → cojo',
        desc: 'Before <b>a</b> and <b>o</b>, <b>g → j</b> so that the sound stays soft: yo in the present (cojo, elijo) and the whole present subjunctive (coja, elijamos).',
      },
      guir: {
        cat: 'Spelling changes', name: '-guir', short: 'seguir → sigo',
        desc: 'Before <b>a</b> and <b>o</b>, the silent <b>u</b> is dropped: <b>gu → g</b> (sigo, distinga).',
      },
      uir: {
        cat: 'Spelling changes', name: '-uir → y', short: 'construir → construyo',
        desc: 'Verbs ending in <b>-uir</b> insert a <b>y</b> before a, e, o (construyo, construyes, construya) and form the 3rd person preterite with <b>y</b> (construyó, construyeron). nosotros and vosotros stay regular.',
      },
      'vowel-stem': {
        cat: 'Spelling changes', name: 'Vowel stem (leer, caer)', short: 'leer → leyó',
        desc: 'If the stem ends in a vowel, an unstressed <b>i</b> between vowels becomes <b>y</b> (leyó, leyeron, leyendo, leyera). In the other forms the <b>i</b> takes an accent (leí, leíste, leímos, leído).',
      },
      acc: {
        cat: 'Spelling changes', name: 'Accent on í / ú', short: 'enviar → envío',
        desc: 'In some verbs ending in <b>-iar/-uar</b>, the i or u is stressed and takes an accent in the stem-stressed forms: envío, envías … but enviamos. This also applies in the present subjunctive (envíe).',
      },
      // ——— Irregular stems ———
      'pret-strong': {
        cat: 'Irregular stems', name: 'Strong preterite', short: 'tener → tuve',
        desc: 'New stem + special, <b>unstressed</b> endings: <b>-e, -iste, -o, -imos, -isteis, -ieron</b> – no accents! After <b>j</b> the ending is -eron (dijeron, trajeron). The same stem is used for the imperfect subjunctive (tuviera).',
      },
      fut: {
        cat: 'Irregular stems', name: 'Irregular future / conditional', short: 'tener → tendré',
        desc: 'A shortened stem is used instead of the infinitive. The endings stay regular. Three patterns: the vowel drops out (pod<b>r</b>-, sab<b>r</b>-, hab<b>r</b>-, quer<b>r</b>-, cab<b>r</b>-), the vowel becomes d (ten<b>d</b>r-, pon<b>d</b>r-, sal<b>d</b>r-, ven<b>d</b>r-, val<b>d</b>r-), or a completely different stem (<b>har</b>-, <b>dir</b>-).',
      },
      part: {
        cat: 'Irregular stems', name: 'Irregular past participle', short: 'hacer → hecho',
        desc: 'The participle does not end in -ado/-ido. This affects all compound tenses (he hecho, había dicho, habré vuelto). Derived verbs follow the same pattern: devolver → devuelto, componer → compuesto.',
      },
      impT: {
        cat: 'Irregular stems', name: 'Short imperative (tú)', short: 'hacer → haz',
        desc: 'Eight verbs (and their derivatives) have their own short tú imperative. Memory aid: <b>di, haz, ve, pon, sal, sé, ten, ven</b>. With an attached pronoun: dime, hazlo, ponte, vete.',
      },
      full: {
        cat: 'Irregular stems', name: 'Unique forms', short: 'ser, ir, estar …',
        desc: 'These verbs have completely unique forms in at least one tense that have to be learned individually (soy, voy, estoy, he, doy, veo, sé …). They are among the most common verbs of all.',
      },
      // ——— Other ———
      reflexive: {
        cat: 'Other', name: 'Reflexive verbs', short: 'levantarse → me levanto',
        desc: 'The pronoun <b>me, te, se, nos, os, se</b> goes before the conjugated verb (me levanto, nos hemos levantado). In the affirmative imperative, the infinitive and the gerund it is attached to the end, often with an accent: levántate, levantándose. The nosotros imperative drops the -s (levantémonos), vosotros drops the -d (levantaos).',
      },
      'reg-ar': {
        cat: 'Regular', name: 'Regular -ar verbs', short: 'hablar',
        desc: 'Follow the pattern of <i>hablar</i> without exception.',
      },
      'reg-er': {
        cat: 'Regular', name: 'Regular -er verbs', short: 'comer',
        desc: 'Follow the pattern of <i>comer</i> without exception.',
      },
      'reg-ir': {
        cat: 'Regular', name: 'Regular -ir verbs', short: 'vivir',
        desc: 'Follow the pattern of <i>vivir</i> without exception. They differ from -er verbs only in nosotros/vosotros of the present (vivimos, vivís) and in the vosotros imperative (vivid).',
      },
    },
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = GRAMMAR_EN;
  else root.GRAMMAR_EN = GRAMMAR_EN;
})(typeof self !== 'undefined' ? self : this);
