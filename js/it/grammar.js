/*
 * Italian grammar overview: tense explanations and special-case groups (English texts).
 * Groups are computed automatically from the verb data (test function).
 */
(function (root) {
  'use strict';

  const TENSE_INFO = {
    presente: {
      form: 'Stem (infinitive minus -are/-ere/-ire) + ending: <span class="nw">-o, -i, -a, -iamo, -ate, -ano</span> (-are), <span class="nw">-o, -i, -e, -iamo, -ete, -ono</span> (-ere), <span class="nw">-o, -i, -e, -iamo, -ite, -ono</span> (-ire). Many -ire verbs insert <i>-isc-</i> (capisco).',
      use: 'The present, habits, general truths, and fixed plans in the near future. Also used for “have been doing” with <i>da</i> (<i>Abito qui da due anni</i>).',
      signal: 'oggi, adesso, ora, sempre, di solito, ogni giorno, il lunedì, domani (plans)',
      examples: ['Di solito <b>mangio</b> alle una.', 'Domani <b>parto</b> presto.'],
      notes: ['The subject pronoun is usually dropped: <i>Parlo italiano</i>, not <i>Io parlo italiano</i> (use it only for emphasis or contrast).'],
      groups: ['isc', 'presente-irr', 'io-stem', 'boot', 'contracted', 'care-gare', 'ciare-giare', 'iare', 'ii-stress'],
    },
    passatoProssimo: {
      form: 'Present of <i>avere</i> or <i>essere</i> + past participle. Participle: <span class="nw">-are → -ato</span>, <span class="nw">-ere → -uto</span>, <span class="nw">-ire → -ito</span>.',
      use: 'Completed actions in the past, especially when they matter now or happened recently. In everyday speech (especially in the north) it is the normal past tense for single events.',
      signal: 'ieri, stamattina, stasera, la settimana scorsa, l\'anno scorso, già, non ancora, mai, una volta, due giorni fa',
      examples: ['Ieri <b>ho mangiato</b> la pizza.', 'Maria <b>è andata</b> al mare.'],
      notes: [
        '<b>avere or essere?</b> Most verbs take <i>avere</i> (transitive verbs and many intransitive ones). <i>Essere</i> is used with verbs of motion and change of state (andare, venire, partire, arrivare, nascere, morire, restare), with all reflexive verbs, and with impersonal verbs like <i>piacere, succedere, sembrare</i>.',
        '<b>Agreement:</b> with <i>essere</i>, the participle agrees with the subject in gender and number (<i>sono andato / andata, siamo andati / andate</i>). With <i>avere</i> it stays the same, except that it agrees with a direct-object pronoun before the verb (<i>le ho viste</i>, <i>li ho comprati</i>).',
        'Some verbs accept both (<i>ho / sono corso, ho / sono finito</i>); the app accepts both where it is correct.',
        '<b>Passato prossimo vs. imperfetto:</b> the passato prossimo says what happened (the event), the imperfetto describes how things were (the scene, habits).'],
      groups: ['aux-essere', 'aux-both', 'reflexive', 'part-irr'],
    },
    imperfetto: {
      form: 'Stem + <span class="nw">-avo, -avi, -ava, -avamo, -avate, -avano</span> (-are), <span class="nw">-evo …</span> (-ere), <span class="nw">-ivo …</span> (-ire). Almost all verbs are regular; the irregular ones use a Latin stem: <i>essere</i> (ero), <i>fare</i> (facevo), <i>dire</i> (dicevo), <i>bere</i> (bevevo), <i>porre</i> (ponevo), <i>tradurre</i> (traducevo).',
      use: 'Habits and repeated actions in the past (“used to …”), descriptions, ongoing actions and states (“was …ing”), the background to another event, age, time and weather in the past.',
      signal: 'di solito, sempre, spesso, ogni giorno, da bambino, mentre, una volta, allora, d\'estate',
      examples: ['Da bambino <b>giocavo</b> sempre a calcio.', '<b>Pioveva</b> quando sono uscito.'],
      notes: ['Rule of thumb: passato prossimo = the action that happened, imperfetto = the scenery (<i>Mentre mangiavo, è arrivato Luca</i>).'],
      groups: ['contracted', 'presente-irr'],
    },
    trapassatoProssimo: {
      form: 'Imperfetto of <i>avere</i> or <i>essere</i> (avevo, eri …) + past participle.',
      use: '“Had done”: an action that was already completed before another event in the past.',
      signal: 'già, prima, non ancora, mai, quando, dopo che',
      examples: ['Quando sono arrivato, il film <b>era</b> già <b>iniziato</b>.', 'Non <b>avevo</b> mai <b>visto</b> il mare.'],
      notes: ['The auxiliary and participle agreement are the same as in the passato prossimo.'],
      groups: ['aux-essere', 'aux-both', 'reflexive', 'part-irr'],
    },
    passatoRemoto: {
      form: 'Stem + <span class="nw">-ai, -asti, -ò, -ammo, -aste, -arono</span> (-are), <span class="nw">-ei/-etti, -esti, -é/-ette, -emmo, -este, -erono/-ettero</span> (-ere), <span class="nw">-ii, -isti, -ì, -immo, -iste, -irono</span> (-ire). Many -ere verbs have a strong stem in io, lui and loro (ebbi, ebbe, ebbero).',
      use: 'A completed action in the distant past or one with no link to the present. Mainly used in writing (novels, history, fairy tales) and in speech in southern Italy; in the north the passato prossimo is used instead.',
      signal: 'nel 1492, un giorno, allora, c\'era una volta …, anni fa (in narration)',
      examples: ['Dante <b>nacque</b> a Firenze nel 1265.', 'Nel 1969 l\'uomo <b>arrivò</b> sulla Luna.'],
      notes: ['Learn to recognise it when reading; you do not need to use it much when speaking.',
        'Strong verbs are irregular only in io, lui/lei and loro (<i>presi, prese, presero</i>); tu, noi and voi are regular (<i>prendesti, prendemmo, prendeste</i>).'],
      groups: ['pr-strong', 'presente-irr', 'contracted'],
    },
    futuro: {
      form: 'Infinitive without the final -e + <span class="nw">-ò, -ai, -à, -emo, -ete, -anno</span>. For -are verbs, a becomes e: <i>parlare → parlerò</i>. Irregular stems are shortened (andr-, avr-, vorr-, verr-, sar-).',
      use: 'The future, promises, predictions, and guesses about the present (“he’s probably …”). In everyday speech the present tense is often used instead for planned events.',
      signal: 'domani, dopodomani, l\'anno prossimo, tra due giorni, un giorno, presto',
      examples: ['Domani <b>pioverà</b>.', 'Dov\'è Gianni? – <b>Sarà</b> a casa.'],
      notes: ['-care/-gare keep the hard sound (<i>cercherò, pagherò</i>); -ciare/-giare lose the i (<i>mangerò, comincerò</i>).'],
      groups: ['fut-irr', 'care-gare', 'ciare-giare', 'contracted'],
    },
    futuroAnteriore: {
      form: 'Future of <i>avere</i> or <i>essere</i> (avrò, sarò …) + past participle.',
      use: 'An action that will be completed before another point in the future; a guess about something in the past (“he must have …”).',
      signal: 'quando, dopo che, appena, entro giugno, per allora',
      examples: ['Quando <b>avrò finito</b>, ti chiamerò.', 'Non risponde. <b>Sarà uscito</b>.'],
      groups: ['aux-essere', 'aux-both', 'reflexive', 'part-irr'],
    },
    condizionale: {
      form: 'Same stem as the future + <span class="nw">-ei, -esti, -ebbe, -emmo, -este, -ebbero</span>. Irregular stems are exactly the same as in the future.',
      use: '“Would”: polite requests, wishes, advice, hypothetical situations (often with <i>se</i> + congiuntivo imperfetto), and reported future (“he said he would come”).',
      signal: 'vorrei, mi piacerebbe, al tuo posto, se …, potresti …?',
      examples: ['<b>Vorrei</b> un caffè, per favore.', 'Al tuo posto, <b>parlerei</b> con lei.'],
      notes: ['Typical pattern: <i>Se avessi tempo, viaggerei di più</i> (se + congiuntivo imperfetto, condizionale).'],
      groups: ['fut-irr', 'care-gare', 'ciare-giare', 'contracted'],
    },
    condizionalePassato: {
      form: 'Condizionale of <i>avere</i> or <i>essere</i> (avrei, sarei …) + past participle.',
      use: '“Would have done”: unreal situations in the past, regrets, and reported future seen from the past (<i>Ha detto che sarebbe venuto</i>).',
      signal: 'se avessi …, avrei voluto, sarei andato',
      examples: ['Se avessi avuto tempo, ti <b>avrei chiamato</b>.', '<b>Sarei venuto</b>, ma ero malato.'],
      groups: ['aux-essere', 'aux-both', 'reflexive', 'part-irr'],
    },
    congiuntivoPresente: {
      form: 'io-form of the presente minus -o + <span class="nw">-i, -i, -i, -iamo, -iate, -ino</span> (-are) or <span class="nw">-a, -a, -a, -iamo, -iate, -ano</span> (-ere/-ire). The first three persons are identical, so the pronoun is often kept (<i>che io parli, che tu parli</i>). Own forms: <i>essere</i> (sia), <i>avere</i> (abbia), <i>andare</i> (vada), <i>dare</i> (dia), <i>stare</i> (stia), <i>sapere</i> (sappia), <i>dovere</i> (debba).',
      use: 'After expressions of opinion, wish, doubt, feeling or necessity, followed by <i>che</i>, when the subject changes; also after <i>benché, affinché, prima che, a meno che, senza che</i>.',
      signal: 'penso che, credo che, spero che, voglio che, è importante che, è possibile che, benché, affinché, prima che',
      examples: ['Penso che Marco <b>sia</b> stanco.', 'Voglio che tu <b>venga</b> con noi.'],
      notes: ['If the subject stays the same, use di + infinitive: <i>Penso di essere stanco</i>.',
        'Verbs with an irregular io stem keep it everywhere: <i>vengo → venga, vengano</i>, but <i>veniamo, veniate</i>.'],
      groups: ['io-stem', 'boot', 'isc', 'cong-irr', 'care-gare', 'ciare-giare', 'iare', 'contracted'],
    },
    congiuntivoImperfetto: {
      form: 'Stem + <span class="nw">-assi, -assi, -asse, -assimo, -aste, -assero</span> (-are), <span class="nw">-essi …</span> (-ere), <span class="nw">-issi …</span> (-ire). Irregular: <i>essere</i> (fossi), <i>fare</i> (facessi), <i>dire</i> (dicessi), <i>bere</i> (bevessi), <i>dare</i> (dessi), <i>stare</i> (stessi).',
      use: 'After <i>se</i> in unreal or improbable conditions in the present, after the same triggers as the congiuntivo presente when the main verb is in the past or conditional, and for polite wishes.',
      signal: 'se, come se, magari, pensavo che, vorrei che, volevo che',
      examples: ['Se <b>avessi</b> più tempo, viaggerei di più.', 'Volevo che tu <b>venissi</b> con me.'],
      notes: ['Standard pattern: <i>Se + congiuntivo imperfetto, condizionale</i> – <i>Se fossi ricco, comprerei una casa</i>.'],
      groups: ['contracted', 'presente-irr', 'cong-irr'],
    },
    congiuntivoPassato: {
      form: 'Congiuntivo presente of <i>avere</i> or <i>essere</i> (abbia, sia …) + past participle.',
      use: 'Same triggers as the congiuntivo presente, but for an action that is already completed.',
      signal: 'penso che, credo che, spero che, dubito che, benché',
      examples: ['Spero che <b>abbiate dormito</b> bene.', 'Credo che Anna <b>sia partita</b>.'],
      groups: ['aux-essere', 'aux-both', 'reflexive', 'part-irr'],
    },
    congiuntivoTrapassato: {
      form: 'Congiuntivo imperfetto of <i>avere</i> or <i>essere</i> (avessi, fossi …) + past participle.',
      use: 'Unreal conditions in the past (<i>se</i> + congiuntivo trapassato, condizionale passato), and subjunctive triggers in the past about an earlier action.',
      signal: 'se, come se, magari, pensavo che, avrei voluto che',
      examples: ['Se <b>avessi studiato</b>, avrei passato l\'esame.', 'Pensavo che tu <b>fossi</b> già <b>partito</b>.'],
      groups: ['aux-essere', 'aux-both', 'reflexive', 'part-irr'],
    },
    imperativo: {
      form: 'tu: the 3rd person present for -are verbs (<i>parla!</i>), the 2nd person present for -ere/-ire (<i>prendi!, dormi!</i>). noi and voi: same as the presente (<i>parliamo!, parlate!</i>). Lei and Loro (formal): the congiuntivo presente (<i>parli!, parlino!</i>).',
      use: 'Commands, instructions, requests and invitations. The formal Lei form is common with strangers (<i>Scusi, mi dica!</i>).',
      signal: 'per favore, dai, forza, su, scusi, senti, aspetta',
      examples: ['<b>Aspetta</b> un attimo!', '<b>Venga</b> con me, signora.'],
      notes: ['Short irregular tu forms: <i>va\', fa\', da\', sta\', di\'</i> (also <i>vai, fai, dai, stai</i>). Other irregular: <i>sii, abbi, sappi, vogli</i>.',
        'Pronouns attach to the end of tu/noi/voi forms (<i>dimmi, alziamoci, alzatevi</i>), but stay in front of Lei forms (<i>si accomodi</i>). After a short form the consonant doubles: <i>dammi, dimmelo, fallo</i>.'],
      groups: ['imp-irr', 'reflexive', 'cong-irr', 'care-gare', 'io-stem'],
    },
    imperativoNegativo: {
      form: 'tu: <i>non</i> + infinitive (<i>non parlare!</i>). All other persons: <i>non</i> + the affirmative form (<i>non parli, non parliamo, non parlate, non parlino</i>).',
      use: 'Prohibitions and negative requests.',
      signal: 'non …, mai, per favore non …',
      examples: ['<b>Non parlare</b> così forte!', '<b>Non andate</b> via!'],
      notes: ['The tu form is the one exception: it uses the infinitive, not the imperative (<i>non mangiare</i>, not <i>non mangia</i>).',
        'Pronouns can go before or after the infinitive: <i>non ti preoccupare</i> or <i>non preoccuparti</i>.'],
      groups: ['reflexive'],
    },
  };

  const pres0 = (c) => c.tenses.presente[0];
  const pp0 = (c) => c.tenses.passatoProssimo[0];
  const pr0 = (c) => c.tenses.passatoRemoto[0];

  const GROUPS = [
    // ——— Auxiliary ———
    {
      id: 'aux-essere', cat: 'Auxiliary', name: 'Verbs with essere', short: 'andare → sono andato',
      desc: 'These verbs form all compound tenses with <b>essere</b> (passato prossimo, trapassato, futuro anteriore, condizionale passato, congiuntivo passato/trapassato). The participle then agrees with the subject: <i>Maria è andata, siamo andati</i>. Typical are verbs of motion and change (andare, venire, arrivare, partire, nascere, morire, diventare, restare) and all reflexive verbs.',
      test: (g, b, r) => g.aux === 'e' || r, examples: [['andare', 'passatoProssimo'], ['arrivare', 'trapassatoProssimo']], show: pp0,
    },
    {
      id: 'aux-both', cat: 'Auxiliary', name: 'Both essere and avere', short: 'finire → ho / sono finito',
      desc: 'These verbs can take either auxiliary, often depending on meaning: <b>avere</b> when there is a direct object or the action itself is stressed (<i>Ho finito il lavoro</i>), <b>essere</b> when the subject undergoes the change (<i>Il film è finito</i>). The app accepts both forms.',
      test: (g, b, r) => !!g.aux2 && !r, examples: [['finire', 'passatoProssimo'], ['salire', 'passatoProssimo']], show: pp0,
    },
    // ——— Reflexive ———
    {
      id: 'reflexive', cat: 'Reflexive', name: 'Reflexive verbs', short: 'alzarsi → mi alzo',
      desc: 'The pronoun <b>mi, ti, si, ci, vi, si</b> stands in front of the conjugated verb (<i>mi alzo, ci siamo alzati</i>). It is attached to the infinitive, gerund and affirmative imperative (<i>alzarsi, alzandosi, alzati!</i>). All compound tenses use <b>essere</b>, so the participle agrees with the subject: <i>Lei si è svegliata</i>.',
      test: (g, b, r) => r, examples: [['alzarsi', 'presente'], ['alzarsi', 'passatoProssimo'], ['alzarsi', 'imperativo']], show: pres0,
    },
    // ——— -isc- ———
    {
      id: 'isc', cat: '-isc- verbs', name: '-ire verbs with -isc-', short: 'capire → capisco',
      desc: 'Many -ire verbs insert <b>-isc-</b> between the stem and the ending in io, tu, lui/lei and loro: <i>capisco, capisci, capisce, capiamo, capite, capiscono</i>. noi and voi are regular. The same stem is used in the congiuntivo presente (<i>capisca</i>) and the imperative (<i>capisci!</i>). There is no rule: check the dictionary (finire, preferire, pulire, spedire …).',
      test: (g) => !!g.isc, examples: [['capire', 'presente'], ['finire', 'congiuntivoPresente']], show: pres0,
    },
    // ——— Spelling ———
    {
      id: 'care-gare', cat: 'Spelling', name: '-care / -gare', short: 'cercare → cerchi',
      desc: 'To keep the hard <b>k</b> and <b>g</b> sound before <b>i</b> and <b>e</b>, an <b>h</b> is added: <i>cerchi, cerchiamo, cercherò, cercherei, che io cerchi</i>; <i>pago → paghi, pagheremo, paghino</i>.',
      test: (g, b) => /[cg]are$/.test(b) && !/[cg]iare$/.test(b), examples: [['cercare', 'presente'], ['pagare', 'futuro']], show: (c) => c.tenses.presente[1],
    },
    {
      id: 'ciare-giare', cat: 'Spelling', name: '-ciare / -giare / -sciare', short: 'mangiare → mangi',
      desc: 'The <b>i</b> only shows the soft sound. Before another <b>i</b> or <b>e</b> it is not written twice: <i>mangio, mangi</i> (not mangii), <i>mangiamo, mangerò, mangerei, che io mangi</i>. Same for cominciare, lasciare, viaggiare.',
      test: (g, b) => /(c|g|sc)iare$/.test(b) && !g.ii, examples: [['mangiare', 'presente'], ['cominciare', 'futuro']], show: (c) => c.tenses.presente[1],
    },
    {
      id: 'iare', cat: 'Spelling', name: '-iare (unstressed i)', short: 'studiare → studi',
      desc: 'Verbs in -iare with an unstressed <b>i</b> (studiare, cambiare, sbagliare, ringraziare) lose it before another <b>i</b>: <i>studio, studi</i> (not studii), <i>che tu studi</i>. The future/conditional is regular: <i>studierò</i>.',
      test: (g, b) => /[^cg]iare$/.test(b) && !/(sc)iare$/.test(b) && !g.ii, examples: [['studiare', 'presente'], ['cambiare', 'congiuntivoPresente']], show: (c) => c.tenses.presente[1],
    },
    {
      id: 'ii-stress', cat: 'Spelling', name: '-iare with stressed i', short: 'inviare → invii',
      desc: 'When the <b>i</b> of the stem is stressed (inviare, sciare), it stays before the ending: <i>io invio, tu invii, voi inviate, che tu invii</i>; <i>scii, sciino</i>. Because the i carries the stress, it is kept also before <i>-e-</i>: <i>sc<b>i</b>erò</i>.',
      test: (g) => !!g.ii, examples: [['inviare', 'presente'], ['sciare', 'presente']], show: (c) => c.tenses.presente[1],
    },
    // ——— Irregular stems ———
    {
      id: 'presente-irr', cat: 'Irregular stems', name: 'Own present forms', short: 'andare → vado, vai, va',
      desc: 'These verbs have completely irregular presente forms that must be learnt one by one (sono, ho, vado, faccio, do, sto, posso, voglio, devo, so, piaccio …). Most are among the most frequent verbs of the language.',
      test: (g) => !!(g.o && g.o.presente), examples: [['essere', 'presente'], ['andare', 'presente']], show: pres0,
    },
    {
      id: 'io-stem', cat: 'Irregular stems', name: 'Irregular io / loro stem', short: 'venire → vengo',
      desc: 'The stem of io and loro changes (often adding a <b>g</b>): <i>vengo, vengono; salgo; rimango; pongo; scelgo; tolgo; spengo</i>. noi, voi (and tu, lui/lei) use the regular stem. This stem is also used for the whole congiuntivo presente (<i>venga, vengano</i>) and the Lei/Loro imperative (<i>venga!</i>).',
      test: (g) => !!g.io, examples: [['venire', 'presente'], ['venire', 'congiuntivoPresente']], show: pres0,
    },
    {
      id: 'boot', cat: 'Irregular stems', name: 'Stem change under stress', short: 'uscire → esco',
      desc: 'The stressed stem of io, tu, lui/lei and loro differs from the infinitive (“boot” pattern), while noi and voi keep the infinitive stem: <i>esco, esci, esce, usciamo, uscite, escono</i>; <i>vieni, tiene, siedo, muoio</i>.',
      test: (g) => !!g.boot, examples: [['uscire', 'presente'], ['venire', 'presente']], show: pres0,
    },
    {
      id: 'contracted', cat: 'Irregular stems', name: 'Contracted infinitives', short: 'fare → facevo',
      desc: 'Verbs such as <i>fare, dire, bere, porre, trarre, tradurre</i> come from longer Latin infinitives (facere, dicere, bibere, ponere, traducere). All forms except the future/conditional use the Latin stem: <i>facevo, dicevo, bevevo, ponevo, traducevo; facendo, dicendo</i>. Their present, imperfetto and congiuntivo are therefore irregular, but the endings follow the -ere pattern.',
      test: (g, b) => !!g.stem || /(durre|orre|arre)$/.test(b), examples: [['fare', 'imperfetto'], ['tradurre', 'presente']], show: (c) => c.tenses.imperfetto[0],
    },
    {
      id: 'cong-irr', cat: 'Irregular stems', name: 'Own congiuntivo forms', short: 'essere → sia',
      desc: 'A few verbs do not build the congiuntivo from the io form: <i>essere</i> (sia), <i>avere</i> (abbia), <i>andare</i> (vada), <i>dare</i> (dia), <i>stare</i> (stia), <i>sapere</i> (sappia), <i>dovere</i> (debba). Essere and fare also have their own congiuntivo imperfetto stems (fossi, facessi).',
      test: (g) => !!(g.o && (g.o.congiuntivoPresente || g.o.congiuntivoImperfetto)), examples: [['essere', 'congiuntivoPresente'], ['dare', 'congiuntivoImperfetto']], show: (c) => c.tenses.congiuntivoPresente[0],
    },
    {
      id: 'imp-irr', cat: 'Irregular stems', name: 'Irregular imperative', short: 'fare → fa\' / fai',
      desc: 'Short tu forms for <b>andare, dare, fare, stare, dire</b>: <i>va\', da\', fa\', sta\', di\'</i> (the forms vai, dai, fai, stai are also correct, except di\'). A few verbs borrow the congiuntivo: <i>sii, abbi, sappi, vogli</i> and <i>siate, abbiate, sappiate</i>. Pronouns double the consonant: <i>dammi, dimmi, fammi, vattene</i>.',
      test: (g) => !!(g.impT || g.impV), examples: [['andare', 'imperativo'], ['essere', 'imperativo']], show: (c) => c.tenses.imperativo[1],
    },
    // ——— Strong passato remoto ———
    {
      id: 'pr-strong', cat: 'Strong passato remoto', name: 'Strong passato remoto', short: 'prendere → presi',
      desc: 'Many -ere verbs (and all -durre verbs) have an irregular stem in <b>io, lui/lei and loro</b>: <b>-i, -e, -ero</b> (presi, prese, presero). tu, noi and voi are regular (prendesti, prendemmo, prendeste). Frequent patterns: <b>-s-</b> (chiudere → chiusi, scrivere → scrissi, mettere → misi), <b>-bb-/-pp-/-cqu-</b> (ebbi, seppi, piacqui, nacqui) and <b>-ss-</b> after c/g/d (dissi, feci, tradussi).',
      test: (g, b) => !!g.pr || /durre$/.test(b), examples: [['prendere', 'passatoRemoto'], ['avere', 'passatoRemoto']], show: pr0,
    },
    // ——— Irregular future ———
    {
      id: 'fut-irr', cat: 'Irregular future', name: 'Irregular future / conditional', short: 'andare → andrò',
      desc: 'A shortened stem is used instead of the infinitive; the endings stay regular. Three patterns: the vowel drops (and<b>r</b>-, av<b>r</b>-, sap<b>r</b>-, pot<b>r</b>-, dov<b>r</b>-, ved<b>r</b>-, viv<b>r</b>-, cad<b>r</b>-), the consonant doubles (ve<b>rr</b>-, te<b>rr</b>-, vo<b>rr</b>-, be<b>rr</b>-, rima<b>rr</b>-) or the stem is quite different (<b>sar</b>-, <b>far</b>-, <b>dar</b>-, <b>star</b>-). The same stem is used in the conditional: <i>andrei, avrei, vorrei</i>.',
      test: (g) => !!g.fut, examples: [['andare', 'futuro'], ['volere', 'condizionale']], show: (c) => c.tenses.futuro[0],
    },
    // ——— Participles ———
    {
      id: 'part-irr', cat: 'Participles', name: 'Irregular past participle', short: 'fare → fatto',
      desc: 'The participle does not end in -ato/-uto/-ito. It is used in all compound tenses (ho fatto, avevo detto, avrò scritto). Many are formed with <b>-to</b> (fatto, detto, scritto, rotto, letto, aperto), <b>-so</b> (preso, chiuso, deciso, riso) or <b>-sto</b> (visto, chiesto, risposto, posto). Prefix verbs follow the base verb: <i>permesso, descritto, riaperto</i>.',
      test: (g, b) => !!g.part || /durre$/.test(b), examples: [['fare', 'passatoProssimo'], ['scrivere', 'trapassatoProssimo']], show: (c) => c.participio,
    },
    // ——— Other ———
    {
      id: 'impers', cat: 'Other', name: 'Weather verbs', short: 'piovere → piove',
      desc: 'Weather verbs are normally used only in the 3rd person singular (<i>piove, nevica, pioveva, è piovuto</i>). They can take <b>essere</b> or <b>avere</b> in compound tenses: <i>ha / è piovuto</i>.',
      test: (g) => !!g.impers, examples: [['piovere', 'presente'], ['nevicare', 'passatoProssimo']], show: (c) => c.tenses.presente[2],
    },
    // ——— Regular ———
    {
      id: 'reg-are', cat: 'Regular', name: 'Regular -are verbs', short: 'parlare',
      desc: 'Follow the pattern of <i>parlare</i> without exception. The future/conditional stem changes a → e: <i>parlerò, parlerei</i>.',
      test: (g, b, r, irr, cls) => !irr && cls === 'are', examples: [['parlare', 'presente']],
    },
    {
      id: 'reg-ere', cat: 'Regular', name: 'Regular -ere verbs', short: 'credere',
      desc: 'Follow the pattern of <i>credere</i> without exception. Many -ere verbs are irregular in the passato remoto and participle, so only the fully regular ones are listed here.',
      test: (g, b, r, irr, cls) => !irr && cls === 'ere', examples: [['credere', 'presente']],
    },
    {
      id: 'reg-ire', cat: 'Regular', name: 'Regular -ire verbs (without -isc-)', short: 'dormire',
      desc: 'Follow the pattern of <i>dormire</i> without exception. The only difference from -ere verbs is in noi/voi (dormiamo, dormite), the imperfetto and the passato remoto. Compare the -isc- verbs (capire), which have the same endings but insert <i>-isc-</i>.',
      test: (g, b, r, irr, cls) => !irr && cls === 'ire' && !g.isc, examples: [['dormire', 'presente']],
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
