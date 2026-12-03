/*
 * Grammar overview (Brazilian Portuguese): tense explanations and special-case groups.
 * Groups are computed automatically from the verb data (test function).
 */
(function (root) {
  'use strict';

  // Explanations per tense (HTML allowed)
  const TENSE_INFO = {
    presente: {
      form: 'Stem (infinitive minus -ar/-er/-ir) + ending: <span class="nw">-o, -as, -a, -amos, -am</span> (-ar), <span class="nw">-o, -es, -e, -emos, -em</span> (-er), <span class="nw">-o, -es, -e, -imos, -em</span> (-ir). In Brazil <i>você</i> and <i>ele/ela</i> share the 3rd person form; <i>tu</i> and <i>vós</i> are rare in the standard language (tu often takes the 3rd person form in speech).',
      use: 'The present, habits, general truths, fixed plans in the near future. Also “is …ing”: Portuguese has no separate form, but everyday speech often uses <i>estar</i> + gerund (<i>estou falando</i>).',
      signal: 'hoje, agora, sempre, normalmente, todo dia, às segundas, amanhã (plans)',
      examples: ['Normalmente eu <b>como</b> às duas.', 'Amanhã eu <b>saio</b> cedo.'],
      notes: ['Progressive: <i>estar</i> + gerund (<i>estou trabalhando</i>) is the normal way to say what is happening right now.'],
      groups: ['st-i', 'st-u', 'st-o', 'st-oi', 'st-ei', 'eu-ço', 'eu-g', 'eu-irr', 'cer', 'ger-gir', 'guir', 'uir', 'air', 'oer', 'accent', 'duzir', 'full'],
    },
    preteritoPerfeito: {
      form: 'Stem + ending: <span class="nw">-ei, -aste, -ou, -amos, -aram</span> (-ar), <span class="nw">-i, -este, -eu, -emos, -eram</span> (-er), <span class="nw">-i, -iste, -iu, -imos, -iram</span> (-ir). The spoken language uses mostly eu, ele, nós and eles.',
      use: 'Completed, one-off actions in the past; a sequence of events (“first …, then …”). It answers “what happened?”.',
      signal: 'ontem, anteontem, ontem à noite, semana passada, ano passado, em 2019, há dois dias, de repente, uma vez',
      examples: ['Ontem eu <b>falei</b> com a Ana.', 'Em 2019 nós <b>moramos</b> em São Paulo.'],
      notes: ['<i>ser</i> and <i>ir</i> have identical forms in the preterite (fui, foi, foram …) – context tells you which one is meant.',
        'In -ar verbs, <i>nós</i> is identical in the present and the preterite (<i>falamos</i>); the context decides.',
        'Strong preterites (<i>tive, fiz, disse, pude</i>) have a stem of their own and unstressed endings: 1st sg. -e, 3rd sg. no ending.'],
      groups: ['pret-strong', 'car-gar-çar', 'air', 'uir', 'oer', 'full'],
    },
    imperfeito: {
      form: '-ar → <span class="nw">-ava, -avas, -ava, -ávamos, -avam</span>; -er/-ir → <span class="nw">-ia, -ias, -ia, -íamos, -iam</span>. Only four verbs are irregular: <i>ser</i> (era), <i>ter</i> (tinha), <i>vir</i> (vinha), <i>pôr</i> (punha).',
      use: 'Descriptions, states and habits in the past (“used to …”, “was …ing”); the background to an action (“It was raining when …”). Also polite requests and wishes.',
      signal: 'antes, sempre, às vezes, todo dia, quando era criança, enquanto, todo verão',
      examples: ['Quando era criança, eu <b>jogava</b> bola todo dia.', '<b>Chovia</b> quando eu saí de casa.'],
      notes: ['Rule of thumb, perfeito vs. imperfeito: the <i>perfeito</i> tells what happened (the action), the <i>imperfeito</i> describes how things were (the scenery).',
        'In speech the imperfect often stands in for the conditional: <i>Se eu pudesse, eu ia embora.</i>'],
      groups: ['full'],
    },
    perfeitoComposto: {
      form: 'Present of <i>ter</i> (tenho, tens, tem, temos, têm) + past participle. Participle: <span class="nw">-ar → -ado</span>, <span class="nw">-er/-ir → -ido</span>. It never changes its ending.',
      use: 'Repeated or continuing action that began in the past and goes on up to now: “I have been …ing lately”. Never for a single, completed event.',
      signal: 'ultimamente, nos últimos dias, recentemente, desde …',
      examples: ['Ultimamente eu <b>tenho dormido</b> muito mal.', 'Ela <b>tem trabalhado</b> demais.'],
      notes: ['<b>Not</b> the English present perfect! “I have seen that film” is <i>Eu vi esse filme</i> (perfeito), not <i>tenho visto</i>. <i>Tenho visto</i> means “I have been seeing (repeatedly)”.',
        'Pronouns go before <i>ter</i> in BR: <i>eu tenho me levantado cedo</i> (colloquial) or <i>tenho-me levantado</i> (formal).'],
      groups: ['part-irr', 'part-double'],
    },
    maisQuePerfeito: {
      form: 'Imperfect of <i>ter</i> (tinha, tinhas, tinha, tínhamos, tinham) + past participle. A literary one-word form exists too (<i>falara</i>, <i>comera</i>); in everyday Brazilian Portuguese it is almost only written.',
      use: '“had done”: an action that was already completed before another past action.',
      signal: 'já, antes, ainda não, nunca antes, quando cheguei',
      examples: ['Quando eu cheguei, o filme já <b>tinha começado</b>.', 'Eu nunca <b>tinha visto</b> o mar.'],
      groups: ['part-irr', 'part-double'],
    },
    futuro: {
      form: 'Whole infinitive + ending <span class="nw">-ei, -ás, -á, -emos, -ão</span> – the same for all three conjugations.',
      use: 'The future in more formal or written language, promises, predictions, and guesses about the present (“he is probably …”).',
      signal: 'amanhã, depois de amanhã, ano que vem, daqui a dois dias, um dia',
      examples: ['Amanhã <b>choverá</b> no sul do país.', 'Onde está o João? – <b>Estará</b> em casa.'],
      notes: ['In everyday speech the future is nearly always <b>ir + infinitive</b>: <i>vou falar, vai chover, vamos comer</i> (“going to”). The simple future sounds formal.',
        'With reflexives the pronoun goes before in BR: <i>me levantarei</i> (written: <i>levantar-me-ei</i>).'],
      groups: ['fut'],
    },
    futuroComposto: {
      form: 'Future of <i>ter</i> (terei, terás, terá, teremos, terão) + past participle.',
      use: '“will have done”: an action that will be completed by a point in the future; a guess about something in the past.',
      signal: 'até lá, até junho, daqui a um ano, quando você chegar',
      examples: ['Até junho eu <b>terei terminado</b> o curso.', 'Ele não atende. <b>Terá saído</b>.'],
      notes: ['Rare in speech; <i>já vou ter terminado</i> (ir + ter + participle) is the usual spoken version.'],
      groups: ['part-irr', 'part-double'],
    },
    condicional: {
      form: 'Whole infinitive + <span class="nw">-ia, -ias, -ia, -íamos, -iam</span>. Irregular stems are exactly the same as in the future (<i>farei → faria</i>).',
      use: '“would”: politeness, wishes, advice, hypothetical situations (often with <i>se</i> + imperfect subjunctive).',
      signal: 'eu gostaria, no seu lugar, se …, eu poderia, seria bom',
      examples: ['Eu <b>gostaria</b> de um café.', 'No seu lugar, eu <b>falaria</b> com ela.'],
      notes: ['In speech people often use the imperfect instead: <i>Eu podia pedir uma coisa?</i>'],
      groups: ['fut'],
    },
    condicionalComposto: {
      form: 'Conditional of <i>ter</i> (teria, terias, teria, teríamos, teriam) + past participle.',
      use: '“would have done / would have been”: unreal situations in the past; also reported rumours in the press.',
      signal: 'se eu tivesse …, naquele dia',
      examples: ['Se eu tivesse tempo, eu te <b>teria ligado</b>.', 'Eu <b>teria ido</b> com você.'],
      groups: ['part-irr', 'part-double'],
    },
    subjuntivoPresente: {
      form: 'eu form of the present minus -o + the “opposite vowel”: -ar → <b>-e</b>, -er/-ir → <b>-a</b> (falo → fale, faço → faça, tenho → tenha). Own forms: <i>ser</i> (seja), <i>estar</i> (esteja), <i>ir</i> (vá), <i>haver</i> (haja), <i>saber</i> (saiba), <i>querer</i> (queira), <i>dar</i> (dê).',
      use: 'After wishes, requests, feelings, doubt and value judgements with <i>que</i>; after <i>talvez</i>, <i>para que</i>, <i>antes que</i>, <i>embora</i>.',
      signal: 'quero que, espero que, talvez, é importante que, tomara que, duvido que, para que',
      examples: ['Espero que você <b>tenha</b> sorte.', 'Talvez ele <b>venha</b> amanhã.'],
      notes: ['Stem-changing -ir verbs change in <b>all</b> persons: <i>sinta, sintamos; durma, durmamos</i>.'],
      groups: ['eu-ço', 'eu-g', 'eu-irr', 'car-gar-çar', 'cer', 'ger-gir', 'guir', 'st-i', 'st-u', 'st-ei', 'accent', 'full'],
    },
    subjuntivoImperfeito: {
      form: '3rd person plural preterite minus -ram + <span class="nw">-sse, -sses, -sse, -ssemos, -ssem</span> (falaram → falasse). nós always takes an accent (falássemos, comêssemos, partíssemos, tivéssemos).',
      use: 'Unreal conditions (<i>se</i> + …, “if I …ed”), subjunctive triggers in the past, polite wishes.',
      signal: 'se, como se, queria que, era importante que, ah, se eu pudesse',
      examples: ['Se eu <b>tivesse</b> tempo, eu viajaria mais.', 'Eu queria que você me <b>ajudasse</b>.'],
      notes: ['Every irregularity of the preterite carries over: tiveram → tivesse, foram → fosse, disseram → dissesse.'],
      groups: ['pret-strong'],
    },
    subjuntivoFuturo: {
      form: '3rd person plural preterite minus -ram + <span class="nw">-r, -res, -r, -rmos, -rem</span> (falaram → falar, quiseram → quiser). Regular verbs look like the personal infinitive – irregular verbs show the difference (<i>quando eu for / ir</i>).',
      use: 'After <b>quando, se, assim que, logo que, enquanto, sempre que</b> when the action lies in the future or is a real possibility: “when/if I …”. Portuguese uses this form where English uses the present.',
      signal: 'quando, se, assim que, logo que, sempre que, caso, qualquer que',
      examples: ['Quando eu <b>chegar</b>, eu te ligo.', 'Se você <b>quiser</b>, a gente sai.'],
      notes: ['<i>Quando eu chegar</i> (future subjunctive, will happen) vs. <i>quando eu chego</i> (present, habit).',
        'The strong-preterite verbs keep their stem: <i>se eu tiver, quando fizer, se você puder</i>.'],
      groups: ['pret-strong'],
    },
    infinitivoPessoal: {
      form: 'Infinitive + endings: eu –, tu <b>-es</b>, ele –, nós <b>-mos</b>, vós <b>-des</b>, eles <b>-em</b> (falar, falares, falar, falarmos, falarem). Unique to Portuguese.',
      use: 'An infinitive with its own subject: after prepositions (<i>para, sem, ao, antes de, depois de, por</i>) or <i>é preciso, é melhor</i> when the subject differs from the main verb – or to make the subject clear.',
      signal: 'para, sem, ao, antes de, depois de, por, é possível, é melhor',
      examples: ['É melhor <b>vocês saírem</b> agora.', 'Eles saíram sem <b>nós percebermos</b>.'],
      notes: ['Only used when the subject is not obvious. Same subject: plain infinitive (<i>Quero sair</i>). In speech the 3rd person plural form is most common.',
        'It is built from the infinitive and has no irregularities – except that -air/-uir verbs take an accent (<i>saírem</i>).'],
      groups: ['air', 'uir'],
    },
    imperativo: {
      form: 'tu = 3rd person singular present (fala, come); in Brazil <i>você</i>, <i>nós</i> and <i>vocês</i> use the present subjunctive (fale, falemos, falem). vós = 2nd pl. present minus -s (falai).',
      use: 'Affirmative commands and requests. In Brazil <b>você</b> is the common form (<i>fale, venha, vá</i>), even for friends; <i>tu</i> + 3rd-person-form (<i>fala, vem</i>) is regional.',
      signal: '!…, por favor, vem, olha, me dá',
      examples: ['<b>Fale</b> mais devagar, por favor!', '<b>Levante-se</b> agora!'],
      notes: ['Pronouns: formal/written after the verb with a hyphen (<i>levante-se, diga-me</i>); spoken BR prefers before the verb (<i>se levante, me diga</i>).',
        'Only <i>ser</i> has an irregular tu form: <i>sê</i>. For the others use the 3rd person (fala, faz, diz, vem).'],
      groups: ['full', 'reflexive'],
    },
    imperativoNegativo: {
      form: '<i>não</i> + present subjunctive for all persons (não fales, não fale, não falemos, não falem). Pronouns go before the verb.',
      use: 'Prohibitions and negative commands (“don’t …”).',
      signal: 'não …, nunca …',
      examples: ['Não <b>fale</b> tão alto!', 'Não <b>se preocupe</b>.'],
      groups: ['reflexive'],
    },
  };

  const pres0 = (c) => c.tenses.presente[0];

  const GROUPS = [
    // ——— Stem change ———
    {
      id: 'st-i', cat: 'Stem change', name: 'e → i (sentir)', short: 'sentir → sinto',
      desc: 'In -ir verbs the stem vowel <b>e</b> becomes <b>i</b> in <b>eu</b> of the present and then in the whole present subjunctive (<i>sinto, sinta, sintamos</i>). The other present forms keep the e: <i>sentes, sente, sentimos</i>. Includes <i>servir, vestir, seguir, repetir, preferir</i>. (<i>pedir, medir</i> are different: <i>peço, meço</i>.)',
      test: (g) => g.st === 'i', examples: [['sentir', 'presente'], ['servir', 'subjuntivoPresente']], show: pres0,
    },
    {
      id: 'st-u', cat: 'Stem change', name: 'o → u (dormir)', short: 'dormir → durmo',
      desc: 'In -ir verbs the stem vowel <b>o</b> becomes <b>u</b> in <b>eu</b> of the present and in the whole present subjunctive (<i>durmo, durma, durmamos</i>). The other present forms keep the o: <i>dormes, dorme, dormimos</i>.',
      test: (g) => g.st === 'u', examples: [['dormir', 'presente'], ['cobrir', 'subjuntivoPresente']], show: pres0,
    },
    {
      id: 'st-o', cat: 'Stem change', name: 'u → o (subir)', short: 'subir → sobes',
      desc: 'A stem <b>u</b> becomes <b>o</b> in the 2nd and 3rd person singular and the 3rd person plural of the present: <i>subo, sobes, sobe, subimos, sobem</i>. The same is true of <i>fugir, consumir, sacudir, cuspir</i>.',
      test: (g) => g.st === 'o', examples: [['subir', 'presente'], ['fugir', 'presente']], show: (c) => c.tenses.presente[2],
    },
    {
      id: 'st-oi', cat: 'Stem change', name: '-uir with ó (construir)', short: 'construir → constrói',
      desc: 'Some -uir verbs stress the <b>o</b> before the last vowel: <i>construo, constróis, constrói, construímos, constroem</i>. The 2nd/3rd singular and 3rd plural carry an accent or change to -oem.',
      test: (g) => g.st === 'oi', examples: [['construir', 'presente'], ['destruir', 'presente']], show: (c) => c.tenses.presente[2],
    },
    {
      id: 'st-ei', cat: 'Stem change', name: '-ear / -iar → ei', short: 'passear → passeio',
      desc: 'Stressed forms of <b>-ear</b> verbs (and -iar verbs like <i>odiar, ansiar, mediar</i>) insert an <b>i</b>: <i>passeio, passeias, passeia, passeamos, passeiam</i>; the present subjunctive follows (<i>passeie</i>). Other -iar verbs (<i>copiar, criar</i>) are regular.',
      test: (g, b) => g.st === 'ei' || /ear$/.test(b), examples: [['passear', 'presente'], ['odiar', 'subjuntivoPresente']], show: pres0,
    },
    // ——— Irregular eu form ———
    {
      id: 'eu-ço', cat: 'Irregular eu form', name: 'eu ending in -ço / -co', short: 'pedir → peço',
      desc: 'The 1st person singular present ends in <b>-ço</b> (or <b>-co</b>) instead of the expected sound: <i>peço, meço, ouço, faço, perco</i>. The present subjunctive follows (<i>peça, ouça, perca</i>).',
      test: (g) => !!(g.eu && /[çc]o$/.test(g.eu)), examples: [['pedir', 'presente'], ['ouvir', 'subjuntivoPresente']], show: pres0,
    },
    {
      id: 'eu-g', cat: 'Irregular eu form', name: 'eu ending in -go', short: 'dizer → digo',
      desc: 'The 1st person singular present has a <b>g</b>: <i>digo, trago</i>. Since the present subjunctive is built from eu, the g appears in all subjunctive forms and the você-imperative: <i>diga, traga</i>.',
      test: (g) => !!(g.eu && /go$/.test(g.eu)), examples: [['dizer', 'presente'], ['trazer', 'subjuntivoPresente']], show: pres0,
    },
    {
      id: 'eu-irr', cat: 'Irregular eu form', name: 'Other irregular eu forms', short: 'poder → posso',
      desc: 'A few verbs have a unique 1st person singular, which carries over into the present subjunctive: <i>posso (possa), sei (saiba), caibo (caiba), ponho (ponha), valho (valha)</i>.',
      test: (g) => !!(g.eu && !/([çc]|g)o$/.test(g.eu)), examples: [['poder', 'presente'], ['pôr', 'subjuntivoPresente']], show: pres0,
    },
    // ——— Spelling changes ———
    {
      id: 'car-gar-çar', cat: 'Spelling', name: '-car / -gar / -çar', short: 'ficar → fiquei',
      desc: 'To keep the sound the same before <b>e</b>, the spelling changes: <b>c → qu</b>, <b>g → gu</b>, <b>ç → c</b>. This affects eu in the preterite (<i>fiquei, cheguei, comecei</i>) and the whole present subjunctive (<i>fique, chegue, comece</i>), also the negative imperative.',
      test: (g, b) => /(car|gar|çar)$/.test(b), examples: [['ficar', 'preteritoPerfeito'], ['chegar', 'subjuntivoPresente'], ['começar', 'preteritoPerfeito']], show: (c) => c.tenses.preteritoPerfeito[0],
    },
    {
      id: 'cer', cat: 'Spelling', name: '-cer → ço', short: 'conhecer → conheço',
      desc: 'In -cer verbs <b>c → ç</b> before <b>o</b> and <b>a</b>: eu in the present (<i>conheço, esqueço, pareço</i>) and the whole present subjunctive (<i>conheça, esqueça</i>).',
      test: (g, b) => /cer$/.test(b) && !g.eu, examples: [['conhecer', 'presente'], ['esquecer', 'subjuntivoPresente']], show: pres0,
    },
    {
      id: 'ger-gir', cat: 'Spelling', name: '-ger / -gir → j', short: 'dirigir → dirijo',
      desc: 'Before <b>o</b> and <b>a</b>, <b>g → j</b> so that the sound stays soft: eu in the present (<i>dirijo, protejo, finjo</i>) and the whole present subjunctive (<i>dirija, proteja</i>).',
      test: (g, b) => /g[ei]r$/.test(b) && !/gu[ei]r$/.test(b), examples: [['dirigir', 'presente'], ['proteger', 'subjuntivoPresente']], show: pres0,
    },
    {
      id: 'guir', cat: 'Spelling', name: '-guir / -guer → g', short: 'seguir → sigo',
      desc: 'Before <b>o</b> and <b>a</b> the silent <b>u</b> is dropped: <b>gu → g</b> (<i>sigo, distingo, ergo; siga, distinga</i>). Seguir and its derivatives also change e → i (<i>sigo, segues</i>).',
      test: (g, b) => /gu[ei]r$/.test(b), examples: [['seguir', 'presente'], ['distinguir', 'presente']], show: pres0,
    },
    {
      id: 'uir', cat: 'Spelling', name: '-uir (inclui, incluí)', short: 'incluir → incluí',
      desc: 'Verbs in <b>-uir</b> (not -guir/-quir) change <b>-es/-e</b> to <b>-is/-i</b> in the present (<i>incluis, inclui</i>) and get an accent in the stressed hiatus: <i>incluí, incluíste, incluímos, incluía</i> (but <i>incluiu</i>, <i>incluindo</i>).',
      test: (g, b) => /[^gq]uir$/.test(b), examples: [['incluir', 'presente'], ['incluir', 'preteritoPerfeito']], show: (c) => c.tenses.preteritoPerfeito[0],
    },
    {
      id: 'air', cat: 'Spelling', name: '-air (sair, cair)', short: 'sair → saí',
      desc: 'The <b>i</b> after a/o gets an accent where it carries the stress (<i>saí, saíste, saímos, saía</i>), but not in <i>saiu</i>. The present is <i>saio, sais, sai, saímos, saem</i> and the subjunctive <i>saia</i>.',
      test: (g, b) => /air$/.test(b), examples: [['sair', 'presente'], ['cair', 'preteritoPerfeito']], show: (c) => c.tenses.preteritoPerfeito[0],
    },
    {
      id: 'oer', cat: 'Spelling', name: '-oer (doer, roer)', short: 'doer → dói',
      desc: 'Like -uir: <i>dói, doem</i> (with acute accent in 3rd sg.), preterite <i>doí, doeu, doeram</i>. Mostly used in the 3rd person (<i>A cabeça dói.</i>).',
      test: (g, b) => /oer$/.test(b), examples: [['doer', 'presente'], ['roer', 'preteritoPerfeito']], show: (c) => c.tenses.presente[2],
    },
    {
      id: 'accent', cat: 'Spelling', name: 'Stressed í / ú in the stem', short: 'proibir → proíbo',
      desc: 'In some verbs the vowel before the last syllable is stressed and gets an accent in the stem-stressed forms: <i>proíbo, proíbes, proíbe, proíbem</i>; <i>reúno, saúdo</i>. nós and vós keep the unaccented stem (<i>proibimos</i>).',
      test: (g) => !!(g.o && g.o.presente && g.o.presente.some((f) => f && /[íú]/.test(f))), examples: [['proibir', 'presente'], ['saudar', 'presente']], show: pres0,
    },
    {
      id: 'duzir', cat: 'Spelling', name: '-duzir: ele traduz', short: 'traduzir → traduz',
      desc: 'Verbs in <b>-duzir</b> drop the final -e in the 3rd person singular: <i>ele traduz, produz</i> (not <i>traduze</i>); the other forms are regular (<i>traduzo, traduzimos</i>). The imperative <i>traduz(e)</i> is accepted both ways.',
      test: (g, b) => /duzir$/.test(b), examples: [['traduzir', 'presente'], ['produzir', 'presente']], show: (c) => c.tenses.presente[2],
    },
    // ——— Irregular stems ———
    {
      id: 'pret-strong', cat: 'Irregular stems', name: 'Strong preterite', short: 'ter → tive',
      desc: 'New stem + own <b>unstressed</b> endings: <b>-e, -este, – , -emos, -estes, -eram</b> – no accent, and 3rd sg. without ending (<i>tive, teve; fiz, fez; pude, pôde</i>). The stem carries over to the imperfect and future subjunctive and the mais-que-perfeito (<i>tivesse, tiver</i>).',
      test: (g) => !!g.pret, examples: [['ter', 'preteritoPerfeito'], ['fazer', 'subjuntivoImperfeito']], show: (c) => c.tenses.preteritoPerfeito[0],
    },
    {
      id: 'fut', cat: 'Irregular stems', name: 'Irregular future / conditional', short: 'fazer → farei',
      desc: 'Only three verbs (and their derivatives) have a contracted stem: <b>fazer → far-</b>, <b>dizer → dir-</b>, <b>trazer → trar-</b> (<i>farei, direi, trarei; faria, diria, traria</i>). The endings stay regular.',
      test: (g) => !!g.fut, examples: [['fazer', 'futuro'], ['dizer', 'condicional']], show: (c) => c.tenses.futuro[0],
    },
    {
      id: 'full', cat: 'Irregular stems', name: 'Forms of their own', short: 'ser, ir, ter, ver …',
      desc: 'These verbs have completely own forms in at least one tense, which must be learned one by one (<i>sou, vou, tenho, vejo, dou, leio, creio, rio …</i>). They include the most frequent verbs of all.',
      test: (g) => !!(g.o && ((g.o.presente && g.o.presente[0] && !/[íú]/.test(g.o.presente[0])) || g.o.preteritoPerfeito || g.o.imperfeito)),
      examples: [['ser', 'presente'], ['ir', 'presente'], ['ver', 'presente']], show: pres0,
    },
    // ——— Participles ———
    {
      id: 'part-irr', cat: 'Participles', name: 'Irregular participle', short: 'fazer → feito',
      desc: 'The participle does not end in -ado/-ido. It is used in all compound tenses (<i>tenho feito, tinha escrito, terei aberto</i>) and as an adjective. Derived verbs follow: <i>desfazer → desfeito, descobrir → descoberto, descrever → descrito, compor → composto</i>.',
      test: (g) => !!(g.part && !/(ado|ido)$/.test(g.part)), examples: [['fazer', 'perfeitoComposto'], ['abrir', 'maisQuePerfeito']], show: (c) => c.participio,
    },
    {
      id: 'part-double', cat: 'Participles', name: 'Double participle', short: 'pagar → pago / pagado',
      desc: 'A few verbs have <b>two</b> participles: a regular long form (-ado/-ido, e.g. <i>pagado</i>) and a short irregular one (<i>pago</i>). In modern Brazilian Portuguese the short form is used with <i>ter</i> and <i>ser/estar</i> alike – <i>Eu tinha pago a conta; A conta foi paga</i> – while the long form (<i>pagado</i>) is rare and belongs to the traditional norm (with <i>ter/haver</i>). Both are accepted when practising.',
      test: (g) => !!g.part2, examples: [['pagar', 'perfeitoComposto'], ['ganhar', 'maisQuePerfeito']], show: (c) => c.participio,
    },
    {
      id: 'ger-irr', cat: 'Participles', name: 'Irregular gerund', short: 'pôr → pondo',
      desc: 'The gerund of <b>pôr</b> (and its compounds) is built on the old stem: <i>pondo, compondo, supondo</i>. <i>vir</i> has <i>vindo</i>.',
      test: (g) => !!g.ger, examples: [['pôr', 'presente'], ['compor', 'presente']], show: (c) => c.gerundio,
    },
    // ——— Reflexive ———
    {
      id: 'reflexive', cat: 'Reflexive', name: 'Reflexive verbs', short: 'levantar-se → me levanto',
      desc: 'The pronoun <b>me, te, se, nos, vos, se</b> refers back to the subject. In everyday Brazilian Portuguese it stands <b>before</b> the verb (<i>eu me levanto, a gente se vê</i>) – this is called proclisis and is correct in speech and informal writing. The formal written norm puts it after (<i>levanto-me</i>). In compound tenses it comes before the main verb: <i>tinha me levantado</i>. With the future, the pronoun can sit in the middle (<i>levantar-me-ei</i>), but nobody says that.',
      test: (g, b, r) => !!r, examples: [['levantar-se', 'presente'], ['levantar-se', 'imperativo']], show: pres0,
    },
    // ——— Regular ———
    {
      id: 'reg-ar', cat: 'Regular', name: 'Regular -ar', short: 'falar',
      desc: 'Follow the pattern of <i>falar</i> without exception.',
      test: (g, b, r, irr, cls) => !irr && cls === 'ar', examples: [['falar', 'presente']],
    },
    {
      id: 'reg-er', cat: 'Regular', name: 'Regular -er', short: 'comer',
      desc: 'Follow the pattern of <i>comer</i> without exception.',
      test: (g, b, r, irr, cls) => !irr && cls === 'er', examples: [['comer', 'presente']],
    },
    {
      id: 'reg-ir', cat: 'Regular', name: 'Regular -ir', short: 'partir',
      desc: 'Follow the pattern of <i>partir</i> without exception. They differ from -er verbs only in nós/vós of the present (<i>partimos, partis</i>) and the imperative.',
      test: (g, b, r, irr, cls) => !irr && cls === 'ir', examples: [['partir', 'presente']],
    },
  ];

  // Determine the groups of a verb
  function groupsOf(inf, db, Conj) {
    const { g, base, reflexive, cls } = Conj.grammarOf(inf, db);
    const irr = Conj.isIrregular(inf, db);
    return GROUPS.filter((gr) => gr.test(g, base, reflexive, irr, cls)).map((gr) => gr.id);
  }

  const api = { TENSE_INFO, GROUPS, groupsOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Grammar = api;
})(typeof self !== 'undefined' ? self : this);
