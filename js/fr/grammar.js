/*
 * French grammar overview: tense explanations and special-case groups (English texts).
 * Groups are computed automatically from the verb data (test function).
 */
(function (root) {
  'use strict';

  const TENSE_INFO = {
    present: {
      form: 'Stem (infinitive minus -er/-ir/-re) + ending: <span class="nw">-e, -es, -e, -ons, -ez, -ent</span> (-er), <span class="nw">-is, -is, -it, -issons, -issez, -issent</span> (-ir, 2nd group), <span class="nw">-s, -s, – , -ons, -ez, -ent</span> (-re). Many 3rd-group verbs have their own stems (je pars, nous partons; je viens, nous venons).',
      use: 'The present, habits, general truths, and plans in the near future. Also used for “have been doing” with <i>depuis</i> (<i>J’habite ici depuis deux ans</i>).',
      signal: 'aujourd’hui, maintenant, toujours, d’habitude, chaque jour, le lundi, demain (plans)',
      examples: ['D’habitude, je <b>mange</b> à une heure.', 'Demain, nous <b>partons</b> tôt.'],
      notes: ['The subject pronoun is <b>always</b> required in French: <i>Je parle français</i>, never just <i>Parle français</i>.',
        '<i>je</i> becomes <i>j’</i> before a vowel or mute h: <i>j’aime, j’habite</i>.',
        'Negation wraps around the verb: <i>Je <b>ne</b> parle <b>pas</b> anglais</i>.'],
      groups: ['aux-etre', 'cer', 'ger', 'e-grave', 'e-aigu', 'eler-eter', 'yer', 'iss', 'partir', 'enir', 'prendre', 'mettre', 'indre', 'aitre', 'uire', 'crire', 'vrir', 'oir', 'irr-top', 'pronominal', 'hasp'],
    },
    passeCompose: {
      form: 'Present of <i>avoir</i> (or <i>être</i>) + past participle: <i>j’ai parlé, tu as fini, il a vendu</i>. Participles: -er → <span class="nw">-é</span>, -ir → <span class="nw">-i</span>, -re → <span class="nw">-u</span>; many irregular ones (fait, pris, eu, dit, écrit, ouvert).',
      use: 'Completed actions in the past, especially when they happened at a specific time or are still relevant. It is the normal past tense of spoken French and of everyday writing.',
      signal: 'hier, ce matin, la semaine dernière, il y a deux jours, soudain, une fois, déjà, tout à coup',
      examples: ['Hier, j’<b>ai mangé</b> une pizza.', 'Elle <b>est arrivée</b> à huit heures.'],
      notes: ['<b>être</b> is used with about 15 verbs of motion or change (aller, venir, arriver, partir, entrer, sortir, monter, descendre, rester, tomber, naître, mourir, devenir, retourner, passer) and with <b>all pronominal verbs</b>. Everything else takes <b>avoir</b>.',
        'With <i>être</i> the participle agrees with the subject: <i>elle est allée, ils sont partis, elles se sont levées</i>.',
        'With <i>avoir</i> the participle agrees only with a direct object placed <i>before</i> the verb: <i>les fleurs que j’ai achetées</i>.',
        'Compare imparfait: the passé composé says what <i>happened</i>, the imparfait describes the background (<i>Il pleuvait quand je suis sorti</i>).'],
      groups: ['aux-etre', 'pronominal', 'pronominal-noagr', 'irr-pp', 'irr-top'],
    },
    imparfait: {
      form: 'Nous-form of the present, minus <i>-ons</i>, + <span class="nw">-ais, -ais, -ait, -ions, -iez, -aient</span>: <i>nous parlons → je parlais</i>. Only <i>être</i> is irregular (<i>j’étais</i>).',
      use: 'Ongoing or repeated actions in the past, descriptions, states, and background scenes. No clear beginning or end is stressed.',
      signal: 'd’habitude, souvent, toujours, autrefois, chaque jour, quand j’étais petit, pendant que, à cette époque',
      examples: ['Quand j’étais petit, nous <b>habitions</b> à Lyon.', 'Il <b>pleuvait</b> et je <b>lisais</b> un livre.'],
      notes: ['Spelling is kept soft before -a-: <i>je mangeais, il commençait</i>.',
        'The nous and vous forms of -yer verbs keep both letters: <i>nous payions, vous nettoyiez</i>.',
        'Typical contrast: <i>Je lisais</i> (background) when <i>le téléphone a sonné</i> (event, passé composé).'],
      groups: ['cer', 'ger', 'yer', 'iss', 'irr-top'],
    },
    plusQueParfait: {
      form: 'Imparfait of <i>avoir</i> or <i>être</i> + past participle: <i>j’avais fini, elle était partie, nous nous étions levés</i>.',
      use: 'An action that was already completed before another past action or moment.',
      signal: 'déjà, avant, ne … pas encore, quand, parce que, après que, la veille',
      examples: ['Quand je suis arrivé, le film <b>avait</b> déjà <b>commencé</b>.', 'Elle <b>était</b> déjà <b>partie</b>.'],
      notes: ['The choice of avoir / être and the agreement rules are the same as in the passé composé.'],
      groups: ['aux-etre', 'pronominal', 'pronominal-noagr', 'irr-pp'],
    },
    passeSimple: {
      form: '-er: <span class="nw">-ai, -as, -a, -âmes, -âtes, -èrent</span>; -ir/-re: <span class="nw">-is, -is, -it, -îmes, -îtes, -irent</span>; many verbs use <span class="nw">-us, -ins</span> (il eut, il fut, il vint).',
      use: 'A completed past action in <b>literary and historical writing</b> (novels, fairy tales, biographies). It replaces the passé composé there.',
      signal: 'il y eut, alors, puis, soudain, en 1789 …; fairy tales: <i>Il était une fois …</i>',
      examples: ['Napoléon <b>naquit</b> en 1769.', 'Elle <b>ouvrit</b> la porte et <b>sortit</b>.'],
      notes: ['In speech and normal writing it is never used: you only need to <b>recognise</b> it, mostly the il/elle and ils/elles forms (<i>il parla, ils parlèrent</i>).'],
      groups: ['enir', 'prendre', 'mettre', 'oir', 'irr-top', 'irr-pp'],
    },
    futur: {
      form: 'Infinitive (final -e of -re dropped) + <span class="nw">-ai, -as, -a, -ons, -ez, -ont</span>: <i>je parlerai, il finira, nous vendrons</i>. Irregular stems: <i>ser-, aur-, ir-, fer-, viendr-, pourr-, voudr-, devr-, verr-</i>.',
      use: 'Future actions, predictions, promises. After <i>quand</i> and <i>dès que</i> French uses the future where English uses the present (<i>Quand il viendra, …</i>).',
      signal: 'demain, bientôt, l’année prochaine, plus tard, dans deux jours, un jour, quand, dès que',
      examples: ['Demain, nous <b>irons</b> à la plage.', 'Je te <b>téléphonerai</b> ce soir.'],
      notes: ['<b>Futur proche</b>: <i>aller</i> in the present + infinitive (<i>je vais partir, il va pleuvoir</i>) is the usual way to speak about the near future in conversation.',
        'The stem changes of the present return in -yer and e/é verbs: <i>je paierai, j’achèterai, j’appellerai</i> (but <i>je préférerai</i>).'],
      groups: ['irr-fut', 'yer', 'e-grave', 'e-aigu', 'eler-eter', 'enir', 'oir', 'irr-top'],
    },
    futurAnterieur: {
      form: 'Futur simple of <i>avoir</i> or <i>être</i> + past participle: <i>j’aurai fini, elle sera partie</i>.',
      use: 'An action that will be completed before another future action or a deadline. Used after <i>quand, dès que, après que, lorsque</i> when the main verb is in the future.',
      signal: 'quand, dès que, aussitôt que, après que, d’ici demain, avant de',
      examples: ['Dès que j’<b>aurai fini</b>, je t’appellerai.', 'À huit heures, ils <b>seront</b> déjà <b>partis</b>.'],
      notes: ['It can also express a guess about the past: <i>Il ne répond pas, il aura oublié.</i>'],
      groups: ['aux-etre', 'pronominal', 'irr-pp'],
    },
    conditionnel: {
      form: 'Same stem as the futur simple + the imparfait endings <span class="nw">-ais, -ais, -ait, -ions, -iez, -aient</span>: <i>je parlerais, il viendrait, nous voudrions</i>.',
      use: 'Polite requests and wishes (<i>Je voudrais …</i>), advice (<i>Tu devrais …</i>), hypotheses, and the result of an unlikely condition: <i>si</i> + imparfait → conditionnel.',
      signal: 'si + imparfait, à ta place, je voudrais, pourriez-vous, ce serait, selon (reported news)',
      examples: ['Je <b>voudrais</b> un café, s’il vous plaît.', 'Si j’avais le temps, je <b>voyagerais</b> plus.'],
      notes: ['Never use the conditionnel after <i>si</i> itself: <i>Si j’avais de l’argent, j’achèterais …</i> (not <i>si j’aurais</i>).'],
      groups: ['irr-fut', 'yer', 'e-grave', 'e-aigu', 'eler-eter', 'enir', 'oir', 'irr-top'],
    },
    conditionnelPasse: {
      form: 'Conditionnel of <i>avoir</i> or <i>être</i> + past participle: <i>j’aurais fini, elle serait partie</i>.',
      use: 'Regrets and missed opportunities, the result of an unreal condition in the past (<i>si</i> + plus-que-parfait), and unconfirmed reports in the news.',
      signal: 'si + plus-que-parfait, j’aurais voulu, j’aurais dû, à ta place, selon la presse',
      examples: ['Si j’avais su, je <b>serais venu</b> plus tôt.', 'Tu <b>aurais dû</b> me prévenir.'],
      groups: ['aux-etre', 'pronominal', 'irr-pp'],
    },
    subjonctif: {
      form: 'Ils-form of the present minus <i>-ent</i> + <span class="nw">-e, -es, -e, -ions, -iez, -ent</span>: <i>ils parlent → que je parle</i>. nous/vous equal the imparfait for most verbs. Irregular: <i>être</i> (sois), <i>avoir</i> (aie), <i>aller</i> (aille), <i>faire</i> (fasse), <i>pouvoir</i> (puisse), <i>savoir</i> (sache), <i>vouloir</i> (veuille).',
      use: 'After expressions of necessity, wish, emotion, doubt, and certain conjunctions, when the subject of the two clauses differs: <i>il faut que, je veux que, bien que, pour que, avant que, il est possible que</i>.',
      signal: 'il faut que, je veux que, bien que, pour que, avant que, afin que, à moins que, il est important que, je doute que',
      examples: ['Il faut que tu <b>finisses</b> tes devoirs.', 'Je veux que vous <b>veniez</b> avec nous.'],
      notes: ['<b>Same subject</b> → use the infinitive instead: <i>Je veux partir</i> (not <i>que je parte</i>).',
        'Always introduced by <i>que</i> (or <i>qu’</i>): <i>Il faut qu’il parte</i>.'],
      groups: ['irr-top', 'irr-subj', 'enir', 'oir', 'cer', 'ger', 'yer', 'e-grave'],
    },
    subjonctifPasse: {
      form: 'Subjonctif of <i>avoir</i> or <i>être</i> + past participle: <i>que j’aie fini, qu’elle soit partie</i>.',
      use: 'Same triggers as the subjonctif présent, but for an action that is already completed before the main verb.',
      signal: 'bien que, je suis content que, il est dommage que, je doute que, avant que (+ ne), après que (usually indicatif)',
      examples: ['Je suis content que tu <b>aies réussi</b>.', 'Bien qu’il <b>soit arrivé</b> tard, il a dîné avec nous.'],
      groups: ['aux-etre', 'pronominal', 'irr-pp'],
    },
    imperatif: {
      form: 'Same as the present tense forms for tu, nous and vous, but <b>without the subject pronoun</b>: <i>parle ! parlons ! parlez !</i> -er verbs drop the -s of tu (<i>tu parles → parle</i>, <i>tu vas → va</i>, <i>tu ouvres → ouvre</i>). Irregular: <i>sois, soyons, soyez</i>; <i>aie, ayons, ayez</i>; <i>sache</i>; <i>veuille</i>.',
      use: 'Commands, instructions, advice, invitations (<i>Allons-y !</i>).',
      signal: 's’il te plaît, s’il vous plaît, vite, allez, viens, écoute, regarde',
      examples: ['<b>Attends</b> un moment, s’il te plaît !', '<b>Ouvrez</b> vos livres à la page dix.'],
      notes: ['Pronouns follow the verb with hyphens: <i>Lève-toi ! Dis-moi ! Donne-le-lui !</i> <i>me / te</i> become <i>moi / toi</i> after the verb.',
        'Before <i>y</i> and <i>en</i> the tu form of -er verbs keeps the s: <i>Vas-y ! Manges-en !</i>'],
      groups: ['irr-imp', 'pronominal', 'irr-top', 'vrir', 'cer', 'ger'],
    },
    imperatifNegatif: {
      form: '<i>ne</i> + imperative + <i>pas</i> (or <i>jamais, plus</i>): <i>Ne parle pas ! Ne partons pas ! N’ayez pas peur !</i>',
      use: 'Prohibitions and negative advice.',
      signal: 'ne … pas, ne … jamais, ne … plus, surtout',
      examples: ['<b>Ne mange pas</b> trop vite !', '<b>Ne partez pas</b> maintenant !'],
      notes: ['Pronouns go back <i>before</i> the verb in the negative: <i>Ne te lève pas ! Ne me dis rien !</i> (affirmative: <i>Lève-toi ! Dis-moi !</i>).'],
      groups: ['pronominal', 'irr-imp'],
    },
  };

  const pres0 = (c) => c.tenses.present[0];
  const pres1 = (c) => c.tenses.present[1];
  const pc0 = (c) => c.tenses.passeCompose[0];


  const GROUPS = [
    // ——— Auxiliary ———
    {
      id: 'aux-etre', cat: 'Auxiliary', name: 'Verbs with être', short: 'aller → je suis allé',
      desc: 'These verbs form all compound tenses (passé composé, plus-que-parfait, futur antérieur, conditionnel passé, subjonctif passé) with <b>être</b> instead of <i>avoir</i>. The participle then agrees with the subject: <i>elle est allée, ils sont partis</i>. Typical are verbs of motion and change (aller, venir, arriver, partir, entrer, sortir, monter, descendre, rester, tomber, naître, mourir, devenir) and all pronominal verbs. Memory aid: “Dr &amp; Mrs Vandertramp”.',
      test: (g, b, r) => !!g.e || r, examples: [['aller', 'passeCompose'], ['partir', 'plusQueParfait']], show: pc0,
    },
    // ——— Spelling ———
    {
      id: 'cer', cat: 'Spelling', name: '-cer verbs', short: 'commencer → nous commençons',
      desc: 'The <b>c</b> becomes <b>ç</b> before <b>a</b> and <b>o</b> to keep the soft [s] sound: <i>nous commençons, je commençais, commençant</i>. Before e and i it stays c: <i>je commence, ils commenceront</i>.',
      test: (g, b) => b.endsWith('cer'), examples: [['commencer', 'present'], ['prononcer', 'imparfait']], show: (c) => c.tenses.present[3],
    },
    {
      id: 'ger', cat: 'Spelling', name: '-ger verbs', short: 'manger → nous mangeons',
      desc: 'An <b>e</b> is inserted after g before <b>a</b> and <b>o</b> to keep the soft [ʒ] sound: <i>nous mangeons, je mangeais, mangeant</i>. Before e and i no extra e is needed: <i>je mange, ils mangeront</i>.',
      test: (g, b) => b.endsWith('ger'), examples: [['manger', 'present'], ['voyager', 'imparfait']], show: (c) => c.tenses.present[3],
    },
    {
      id: 'e-grave', cat: 'Spelling', name: 'e → è before a mute e', short: 'acheter → j’achète',
      desc: 'In verbs with <b>e</b> in the last syllable of the stem (lever, acheter, mener, geler, promener), the e becomes <b>è</b> when the ending is silent (-e, -es, -ent) and in the future/conditional: <i>je lève, ils achètent, il mènera</i>. nous and vous keep the e: <i>nous levons, vous achetez</i>.',
      test: (g, b, r, irr, cls) => cls === 'er' && !g.dbl && /^(.*)e(ch|gn|ph|th|[bcdfgptv][lr]|[bcdfglmnprstv])er$/.test(b), examples: [['acheter', 'present'], ['lever', 'futur']], show: pres0,
    },
    {
      id: 'e-aigu', cat: 'Spelling', name: 'é → è before a mute e', short: 'préférer → je préfère',
      desc: 'In verbs with <b>é</b> in the last syllable of the stem (préférer, espérer, répéter, protéger, inquiéter), the é becomes <b>è</b> before a silent ending: <i>je préfère, ils espèrent</i>. nous and vous keep é: <i>nous préférons</i>. In the future and conditional the é is kept in spoken French (<i>je préférerai</i>); the new spelling <i>préfèrerai</i> is also accepted.',
      test: (g, b, r, irr, cls) => cls === 'er' && /^(.*)é(ch|gn|ph|th|[bcdfgptv][lr]|[bcdfglmnprstv])er$/.test(b), examples: [['préférer', 'present'], ['espérer', 'subjonctif']], show: pres0,
    },
    {
      id: 'eler-eter', cat: 'Spelling', name: '-eler / -eter with double consonant', short: 'appeler → j’appelle',
      desc: 'Some verbs in <b>-eler</b> and <b>-eter</b> double the l or t before a silent ending instead of using è: <i>j’appelle, ils jettent, il appellera, je jetterai</i>. nous and vous stay regular: <i>nous appelons, vous jetez</i>. Compare acheter / geler, which take è (<i>j’achète, il gèle</i>). There is no rule: learn each verb.',
      test: (g, b, r, irr, cls) => cls === 'er' && !!g.dbl, examples: [['appeler', 'present'], ['jeter', 'futur']], show: pres0,
    },
    {
      id: 'yer', cat: 'Spelling', name: '-yer verbs', short: 'nettoyer → je nettoie',
      desc: 'The <b>y</b> becomes <b>i</b> before a silent e: <i>je nettoie, ils emploient, il ennuiera, je nettoierais</i>. nous and vous keep y: <i>nous nettoyons, vous employez</i>. With <b>-ayer</b> (payer, essayer) both are correct: <i>je paie / je paye</i>.',
      test: (g, b) => /[aou]yer$/.test(b), examples: [['nettoyer', 'present'], ['payer', 'futur']], show: pres0,
    },
    {
      id: 'hasp', cat: 'Spelling', name: 'Aspirated h', short: 'haïr → je hais',
      desc: 'A verb with an <b>aspirated h</b> does not elide or link: <i>je hais</i> (not j’hais), <i>ne hais pas</i>, <i>se hâter → je me hâte</i>. Compare the mute h: <i>j’habite, j’hésite</i>.',
      test: (g) => !!g.hasp, examples: [['haïr', 'present'], ['haïr', 'passeCompose']], show: pres0,
    },
    // ——— 2nd group ———
    {
      id: 'iss', cat: '2nd group (-iss-)', name: '2nd group: -ir with -iss-', short: 'finir → nous finissons',
      desc: 'Regular -ir verbs insert <b>-iss-</b> in the plural of the present, in the imparfait, in the subjonctif and in the participle: <i>je finis, nous finissons, ils finissent, je finissais, finissant, que je finisse</i>. Typical: finir, choisir, réussir, remplir, grandir, réfléchir, guérir. Many come from adjectives (grand → grandir, vieux → vieillir).',
      test: (g, b, r, irr, cls) => cls === 'ir', examples: [['finir', 'present'], ['choisir', 'subjonctif']], show: (c) => c.tenses.present[3],
    },
    // ——— 3rd group families ———
    {
      id: 'partir', cat: '3rd group families', name: 'partir type (-tir, -mir, -vir)', short: 'partir → je pars',
      desc: 'The final consonant of the stem drops in the singular: <i>je pars, tu pars, il part</i> but <i>nous partons, ils partent</i>. Same pattern: sortir (sors), dormir (dors), sentir (sens), servir (sers), mentir (ments). No -iss-. Most compounds follow too: <i>s’endormir</i>, <i>repartir</i>.',
      test: (g, b) => /(partir|sortir|dormir|sentir|servir|mentir)$/.test(b), examples: [['partir', 'present'], ['dormir', 'present']], show: pres0,
    },
    {
      id: 'enir', cat: '3rd group families', name: '-enir (venir, tenir)', short: 'venir → je viens',
      desc: 'Stem <b>vien-</b> (je viens, il vient, ils viennent), <b>ven-</b> (nous venons), passé simple <i>vins</i>, future <b>viendr-</b>, participle <i>venu</i>. Same for tenir, devenir, revenir, obtenir, retenir, se souvenir. venir, devenir and revenir take <b>être</b> (<i>je suis venu</i>); tenir, obtenir, retenir and most other compounds take <b>avoir</b>.',
      test: (g, b) => /enir$/.test(b), examples: [['venir', 'present'], ['tenir', 'futur']], show: pres0,
    },
    {
      id: 'prendre', cat: '3rd group families', name: '-prendre', short: 'prendre → je prends',
      desc: '<b>prends, prends, prend</b>, <b>prenons, prenez</b>, but <b>prennent</b>; participle <i>pris</i>, subjonctif <i>que je prenne</i>. Same for apprendre, comprendre, reprendre, surprendre.',
      test: (g, b) => /prendre$/.test(b), examples: [['prendre', 'present'], ['comprendre', 'passeCompose']], show: pres0,
    },
    {
      id: 'mettre', cat: '3rd group families', name: '-mettre / -battre', short: 'mettre → je mets',
      desc: 'The singular loses one t: <b>mets, mets, met</b> (battre: <i>bats, bats, bat</i>), plural <i>mettons, mettez, mettent</i>. Participle <i>mis</i> (mettre) but <i>battu</i> (battre). Same for permettre, promettre, se mettre.',
      test: (g, b) => /ttre$/.test(b), examples: [['mettre', 'present'], ['permettre', 'passeCompose']], show: pres0,
    },
    {
      id: 'indre', cat: '3rd group families', name: '-indre', short: 'craindre → je crains',
      desc: 'Singular <b>-ins</b> / <b>-int</b> (<i>je crains, il peint</i>), plural with <b>-gn-</b> (<i>nous craignons, ils craignent, je craignais</i>). Participle in <b>-int</b> (<i>craint, peint, joint, éteint</i>). Same for peindre, joindre, éteindre, se plaindre.',
      test: (g, b) => /indre$/.test(b), examples: [['craindre', 'present'], ['peindre', 'passeCompose']], show: (c) => c.tenses.present[3],
    },
    {
      id: 'aitre', cat: '3rd group families', name: '-aître', short: 'connaître → je connais',
      desc: 'Singular <b>-ais, -ais, -aît</b>, plural <b>-aissons</b>; participle <i>connu</i>. The circumflex stays only before a t: <i>il connaît</i>, <i>connaître</i> (the reform spelling without ^ is accepted). Same for paraître, apparaître, disparaître; naître has <i>né</i> and takes être.',
      test: (g, b) => /aître$/.test(b), examples: [['connaître', 'present'], ['naître', 'passeCompose']], show: pres0,
    },
    {
      id: 'uire', cat: '3rd group families', name: '-uire', short: 'conduire → je conduis',
      desc: 'Singular <b>-uis, -uit</b>, plural <b>-uisons</b>; participle in <b>-uit</b> (<i>conduit, construit, traduit</i>). Same for produire, détruire, traduire, construire. Exception: <i>nuire → nui</i>.',
      test: (g, b) => /uire$/.test(b), examples: [['conduire', 'present'], ['traduire', 'passeCompose']], show: pres0,
    },
    {
      id: 'crire', cat: '3rd group families', name: '-crire', short: 'écrire → j’écris',
      desc: 'Singular <b>-is, -it</b>, plural with <b>-v-</b>: <i>nous écrivons, ils écrivent, j’écrivais</i>. Participle <i>écrit</i>. Same for décrire, s’inscrire, souscrire.',
      test: (g, b) => /crire$/.test(b), examples: [['écrire', 'present'], ['décrire', 'passeCompose']], show: pres0,
    },
    {
      id: 'vrir', cat: '3rd group families', name: '-vrir / -frir (-ir verbs like -er)', short: 'ouvrir → j’ouvre',
      desc: 'These -ir verbs take the endings of an -er verb in the present: <b>j’ouvre, tu ouvres, il ouvre</b> (also the imperative <i>ouvre !</i>), and the participle ends in <b>-ert</b>: <i>ouvert, offert, souffert, découvert</i>. Same for cueillir (<i>je cueille</i>) and accueillir.',
      test: (g, b) => /(vrir|frir|cueillir)$/.test(b), examples: [['ouvrir', 'present'], ['offrir', 'passeCompose']], show: pres0,
    },
    {
      id: 'oir', cat: '3rd group families', name: '-oir verbs', short: 'devoir → je dois',
      desc: 'Verbs in <b>-oir</b> (devoir, recevoir, pouvoir, vouloir, savoir, voir, valoir, falloir) are all irregular. Common pattern: three different stems (<i>je dois, nous devons, ils doivent</i>), future in <b>-r-</b> (<i>je devrai</i>) and participle in <b>-u</b> (<i>dû, reçu, voulu, pu, su, vu</i>). <i>recevoir</i> adds a cedilla before o and u: <i>je reçois, reçu</i>.',
      test: (g, b, r, irr, cls) => cls === 'oir', examples: [['devoir', 'present'], ['recevoir', 'passeCompose']], show: pres0,
    },
    // ——— Irregular ———
    {
      id: 'irr-top', cat: 'Irregular', name: 'Very irregular verbs', short: 'être → je suis',
      desc: 'The most common verbs of the language have forms that must be learnt one by one: <i>être</i> (je suis, nous sommes, ils sont), <i>avoir</i> (j’ai, nous avons), <i>aller</i> (je vais, ils vont), <i>faire</i> (vous faites), <i>dire</i> (vous dites), <i>pouvoir</i> (je peux), <i>vouloir</i> (je veux), <i>savoir</i> (je sais), <i>devoir</i> (je dois), <i>falloir</i> (il faut).',
      test: (g, b) => /^(re)?(être|avoir|aller|faire|dire|pouvoir|vouloir|savoir|devoir|falloir|valoir)$/.test(b), examples: [['être', 'present'], ['aller', 'present'], ['faire', 'present']], show: pres0,
    },
    {
      id: 'irr-pp', cat: 'Irregular', name: 'Irregular past participle', short: 'faire → fait',
      desc: 'The participle does not end in -é/-i/-u in the usual way. It is used in all compound tenses (<i>j’ai fait, il avait dit, nous aurons pris</i>). Common patterns: <b>-u</b> (eu, vu, pu, su, lu, connu, vécu), <b>-is</b> (pris, mis, assis), <b>-it</b> (dit, écrit, conduit), <b>-ert</b> (ouvert, offert), <b>-int</b> (peint, craint). Prefix verbs follow the base: <i>compris, permis, décrit, redit</i>.',
      test: (g, b, r, irr, cls) => !!g.pp && cls !== 'er', examples: [['faire', 'passeCompose'], ['écrire', 'plusQueParfait']], show: (c) => c.participio,
    },
    {
      id: 'irr-fut', cat: 'Irregular', name: 'Irregular future / conditional stem', short: 'aller → j’irai',
      desc: 'The future and conditional are not formed from the infinitive. The endings stay regular, but the stem is special: <b>ir-</b> (aller), <b>ser-</b> (être), <b>aur-</b> (avoir), <b>fer-</b> (faire), <b>viendr-</b> (venir), <b>pourr-</b> (pouvoir), <b>voudr-</b> (vouloir), <b>devr-</b> (devoir), <b>saur-</b> (savoir), <b>verr-</b> (voir), <b>enverr-</b> (envoyer), <b>faudr-</b> (falloir). Note the double <b>rr</b> in verr-, pourr-, courr-, enverr-.',
      test: (g) => !!g.fut, examples: [['aller', 'futur'], ['voir', 'conditionnel']], show: (c) => c.tenses.futur[0],
    },
    {
      id: 'irr-subj', cat: 'Irregular', name: 'Own subjunctive stem', short: 'faire → que je fasse',
      desc: 'A few verbs do not form the subjonctif from the ils-form: <i>être</i> (sois), <i>avoir</i> (aie), <i>faire</i> (fasse), <i>pouvoir</i> (puisse), <i>savoir</i> (sache), <i>aller</i> (aille, but <i>nous allions</i>), <i>vouloir</i> (veuille, <i>nous voulions</i>), <i>valoir</i> (vaille), <i>falloir</i> (il faille).',
      test: (g) => !!g.subj || !!(g.o && g.o.subjonctif), examples: [['faire', 'subjonctif'], ['aller', 'subjonctif']], show: (c) => c.tenses.subjonctif[0],
    },
    {
      id: 'irr-imp', cat: 'Irregular', name: 'Irregular imperative', short: 'être → sois !',
      desc: 'Four verbs borrow the subjonctif for the imperative: <b>sois, soyons, soyez</b> (être), <b>aie, ayons, ayez</b> (avoir), <b>sache, sachons, sachez</b> (savoir), <b>veuille, veuillons, veuillez</b> (vouloir; <i>veuillez</i> = “please”). All other verbs use the normal present forms.',
      test: (g) => !!g.imp, examples: [['être', 'imperatif'], ['avoir', 'imperatif']], show: (c) => c.tenses.imperatif[1],
    },
    {
      id: 'impers', cat: 'Irregular', name: 'Impersonal verbs', short: 'pleuvoir → il pleut',
      desc: 'Weather verbs and <i>falloir</i> only exist in the <b>il</b> form: <i>il pleut, il neige, il faut, il pleuvait, il a plu</i>. There is no imperative.',
      test: (g) => !!g.imps, examples: [['pleuvoir', 'present'], ['falloir', 'futur']], show: (c) => c.tenses.present[2],
    },
    // ——— Pronominal ———
    {
      id: 'pronominal', cat: 'Pronominal', name: 'Pronominal verbs', short: 'se lever → je me lève',
      desc: 'The pronoun <b>me, te, se, nous, vous, se</b> stands in front of the verb (<i>je me lève, nous nous levons</i>); <i>me/te/se</i> become <i>m’/t’/s’</i> before a vowel. In the affirmative imperative it follows the verb (<i>lève-toi !</i>), in the negative it stays in front (<i>ne te lève pas</i>). All compound tenses use <b>être</b>, so the participle usually agrees: <i>elle s’est levée</i>.',
      test: (g, b, r) => r, examples: [['se lever', 'present'], ['se lever', 'passeCompose'], ['se lever', 'imperatif']], show: pres0,
    },
    {
      id: 'pronominal-noagr', cat: 'Pronominal', name: 'No agreement of the participle', short: 'se demander → elle s’est demandé',
      desc: 'When <i>se</i> is an <b>indirect</b> object (“to oneself”) the participle does <b>not</b> agree: <i>elle s’est demandé pourquoi, ils se sont parlé, elles se sont téléphoné</i>. Compare the direct object: <i>elle s’est lavée</i>. The same happens when another direct object follows: <i>elle s’est lavé les mains</i>.',
      test: (g, b, r) => r && !!g.noAgr, examples: [['se demander', 'passeCompose'], ['se demander', 'plusQueParfait']], show: pc0,
    },
    // ——— Regular ———
    {
      id: 'reg-er', cat: 'Regular', name: 'Regular -er verbs', short: 'parler',
      desc: 'Follow the pattern of <i>parler</i> without exception (about 90% of French verbs). Endings: <i>-e, -es, -e, -ons, -ez, -ent</i>; participle <i>-é</i>; future <i>parlerai</i>.',
      test: (g, b, r, irr, cls) => !irr && cls === 'er', examples: [['parler', 'present']],
    },
    {
      id: 'reg-ir', cat: 'Regular', name: 'Regular -ir verbs (2nd group)', short: 'finir',
      desc: 'Follow the pattern of <i>finir</i> without exception: <i>-is, -is, -it, -issons, -issez, -issent</i>; participle <i>-i</i>; future <i>finirai</i>.',
      test: (g, b, r, irr, cls) => !irr && cls === 'ir', examples: [['finir', 'present']],
    },
    {
      id: 'reg-re', cat: 'Regular', name: 'Regular -re verbs', short: 'vendre',
      desc: 'Follow the pattern of <i>vendre</i> without exception: <i>-s, -s, – , -ons, -ez, -ent</i>; participle <i>-u</i>; future <i>vendrai</i>. Same for attendre, entendre, répondre, perdre, rendre, descendre.',
      test: (g, b, r, irr, cls) => !irr && cls === 're', examples: [['vendre', 'present']],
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
