// Run with: node test/conjugate-fr.test.js
const C = require('../js/fr/conjugate.js');
const V = require('../js/fr/verbs.js');

// Forms separated by spaces, or by '|' if they contain spaces. '-' = null.
const cases = {
  // ——— 1st group ———
  parler: {
    present: 'parle parles parle parlons parlez parlent',
    passeCompose: 'ai parlé|as parlé|a parlé|avons parlé|avez parlé|ont parlé',
    imparfait: 'parlais parlais parlait parlions parliez parlaient',
    plusQueParfait: 'avais parlé|avais parlé|avait parlé|avions parlé|aviez parlé|avaient parlé',
    passeSimple: 'parlai parlas parla parlâmes parlâtes parlèrent',
    futur: 'parlerai parleras parlera parlerons parlerez parleront',
    futurAnterieur: 'aurai parlé|auras parlé|aura parlé|aurons parlé|aurez parlé|auront parlé',
    conditionnel: 'parlerais parlerais parlerait parlerions parleriez parleraient',
    conditionnelPasse: 'aurais parlé|aurais parlé|aurait parlé|aurions parlé|auriez parlé|auraient parlé',
    subjonctif: 'parle parles parle parlions parliez parlent',
    subjonctifPasse: 'aie parlé|aies parlé|ait parlé|ayons parlé|ayez parlé|aient parlé',
    imperatif: '- parle - parlons parlez -',
    imperatifNegatif: '-|ne parle pas|-|ne parlons pas|ne parlez pas|-',
  },
  'écouter': { imperatifNegatif: "-|n'écoute pas|-|n'écoutons pas|n'écoutez pas|-", present: 'écoute écoutes écoute écoutons écoutez écoutent' },
  habiter: { imperatifNegatif: "-|n'habite pas|-|n'habitons pas|n'habitez pas|-" },
  'étudier': { imparfait: 'étudiais étudiais étudiait étudiions étudiiez étudiaient', subjonctif: 'étudie étudies étudie étudiions étudiiez étudient' },
  'créer': { present: 'crée crées crée créons créez créent', futur: 'créerai créeras créera créerons créerez créeront' },
  jouer: { present: 'joue joues joue jouons jouez jouent', passeSimple: 'jouai jouas joua jouâmes jouâtes jouèrent' },
  commencer: {
    present: 'commence commences commence commençons commencez commencent',
    imparfait: 'commençais commençais commençait commencions commenciez commençaient',
    passeSimple: 'commençai commenças commença commençâmes commençâtes commencèrent',
    subjonctif: 'commence commences commence commencions commenciez commencent',
    imperatif: '- commence - commençons commencez -',
  },
  manger: {
    present: 'mange manges mange mangeons mangez mangent',
    imparfait: 'mangeais mangeais mangeait mangions mangiez mangeaient',
    passeSimple: 'mangeai mangeas mangea mangeâmes mangeâtes mangèrent',
    futur: 'mangerai mangeras mangera mangerons mangerez mangeront',
  },
  voyager: { present: 'voyage voyages voyage voyageons voyagez voyagent' },
  acheter: {
    present: 'achète achètes achète achetons achetez achètent',
    futur: 'achèterai achèteras achètera achèterons achèterez achèteront',
    subjonctif: 'achète achètes achète achetions achetiez achètent',
    imparfait: 'achetais achetais achetait achetions achetiez achetaient',
    imperatif: '- achète - achetons achetez -',
  },
  lever: { present: 'lève lèves lève levons levez lèvent', conditionnel: 'lèverais lèverais lèverait lèverions lèveriez lèveraient' },
  promener: { present: 'promène promènes promène promenons promenez promènent' },
  appeler: {
    present: 'appelle appelles appelle appelons appelez appellent',
    futur: 'appellerai appelleras appellera appellerons appellerez appelleront',
    subjonctif: 'appelle appelles appelle appelions appeliez appellent',
    passeSimple: 'appelai appelas appela appelâmes appelâtes appelèrent',
  },
  jeter: { present: 'jette jettes jette jetons jetez jettent', futur: 'jetterai jetteras jettera jetterons jetterez jetteront' },
  'préférer': {
    present: 'préfère préfères préfère préférons préférez préfèrent',
    futur: 'préférerai préféreras préférera préférerons préférerez préféreront',
    subjonctif: 'préfère préfères préfère préférions préfériez préfèrent',
    imparfait: 'préférais préférais préférait préférions préfériez préféraient',
  },
  'répéter': { present: 'répète répètes répète répétons répétez répètent' },
  'espérer': { present: 'espère espères espère espérons espérez espèrent' },
  'protéger': { present: 'protège protèges protège protégeons protégez protègent', imparfait: 'protégeais protégeais protégeait protégions protégiez protégeaient' },
  'sécher': { present: 'sèche sèches sèche séchons séchez sèchent' },
  'régler': { present: 'règle règles règle réglons réglez règlent' },
  payer: {
    present: 'paie paies paie payons payez paient',
    futur: 'paierai paieras paiera paierons paierez paieront',
    subjonctif: 'paie paies paie payions payiez paient',
    imparfait: 'payais payais payait payions payiez payaient',
  },
  essayer: { present: 'essaie essaies essaie essayons essayez essaient' },
  nettoyer: {
    present: 'nettoie nettoies nettoie nettoyons nettoyez nettoient',
    futur: 'nettoierai nettoieras nettoiera nettoierons nettoierez nettoieront',
    imparfait: 'nettoyais nettoyais nettoyait nettoyions nettoyiez nettoyaient',
  },
  employer: { present: 'emploie emploies emploie employons employez emploient' },
  ennuyer: { present: 'ennuie ennuies ennuie ennuyons ennuyez ennuient', futur: 'ennuierai ennuieras ennuiera ennuierons ennuierez ennuieront' },
  envoyer: {
    present: 'envoie envoies envoie envoyons envoyez envoient',
    futur: 'enverrai enverras enverra enverrons enverrez enverront',
    conditionnel: 'enverrais enverrais enverrait enverrions enverriez enverraient',
    subjonctif: 'envoie envoies envoie envoyions envoyiez envoient',
    passeSimple: 'envoyai envoyas envoya envoyâmes envoyâtes envoyèrent',
  },
  aller: {
    present: 'vais vas va allons allez vont',
    passeCompose: 'suis allé|es allé|est allé|sommes allés|êtes allé|sont allés',
    imparfait: 'allais allais allait allions alliez allaient',
    passeSimple: 'allai allas alla allâmes allâtes allèrent',
    futur: 'irai iras ira irons irez iront',
    conditionnel: 'irais irais irait irions iriez iraient',
    subjonctif: 'aille ailles aille allions alliez aillent',
    plusQueParfait: 'étais allé|étais allé|était allé|étions allés|étiez allé|étaient allés',
    futurAnterieur: 'serai allé|seras allé|sera allé|serons allés|serez allé|seront allés',
    conditionnelPasse: 'serais allé|serais allé|serait allé|serions allés|seriez allé|seraient allés',
    subjonctifPasse: 'sois allé|sois allé|soit allé|soyons allés|soyez allé|soient allés',
    imperatif: '- va - allons allez -',
    imperatifNegatif: "-|ne va pas|-|n'allons pas|n'allez pas|-",
  },
  arriver: { passeCompose: 'suis arrivé|es arrivé|est arrivé|sommes arrivés|êtes arrivé|sont arrivés' },
  tomber: { plusQueParfait: 'étais tombé|étais tombé|était tombé|étions tombés|étiez tombé|étaient tombés' },

  // ——— 2nd group ———
  finir: {
    present: 'finis finis finit finissons finissez finissent',
    passeCompose: 'ai fini|as fini|a fini|avons fini|avez fini|ont fini',
    imparfait: 'finissais finissais finissait finissions finissiez finissaient',
    passeSimple: 'finis finis finit finîmes finîtes finirent',
    futur: 'finirai finiras finira finirons finirez finiront',
    conditionnel: 'finirais finirais finirait finirions finiriez finiraient',
    subjonctif: 'finisse finisses finisse finissions finissiez finissent',
    imperatif: '- finis - finissons finissez -',
    imperatifNegatif: '-|ne finis pas|-|ne finissons pas|ne finissez pas|-',
  },
  choisir: { present: 'choisis choisis choisit choisissons choisissez choisissent', subjonctif: 'choisisse choisisses choisisse choisissions choisissiez choisissent' },
  'réussir': { passeSimple: 'réussis réussis réussit réussîmes réussîtes réussirent' },
  'haïr': {
    present: 'hais hais hait haïssons haïssez haïssent',
    passeSimple: 'haïs haïs haït haïmes haïtes haïrent',
    imperatifNegatif: '-|ne hais pas|-|ne haïssons pas|ne haïssez pas|-',
    passeCompose: 'ai haï|as haï|a haï|avons haï|avez haï|ont haï',
  },

  // ——— regular -re ———
  vendre: {
    present: 'vends vends vend vendons vendez vendent',
    passeCompose: 'ai vendu|as vendu|a vendu|avons vendu|avez vendu|ont vendu',
    imparfait: 'vendais vendais vendait vendions vendiez vendaient',
    passeSimple: 'vendis vendis vendit vendîmes vendîtes vendirent',
    futur: 'vendrai vendras vendra vendrons vendrez vendront',
    conditionnel: 'vendrais vendrais vendrait vendrions vendriez vendraient',
    subjonctif: 'vende vendes vende vendions vendiez vendent',
    imperatif: '- vends - vendons vendez -',
  },
  attendre: { present: "attends attends attend attendons attendez attendent", imperatifNegatif: "-|n'attends pas|-|n'attendons pas|n'attendez pas|-" },
  'répondre': { present: 'réponds réponds répond répondons répondez répondent' },
  perdre: { passeCompose: 'ai perdu|as perdu|a perdu|avons perdu|avez perdu|ont perdu' },
  descendre: { passeCompose: 'suis descendu|es descendu|est descendu|sommes descendus|êtes descendu|sont descendus' },

  // ——— Irregular verbs ———
  'être': {
    present: 'suis es est sommes êtes sont',
    passeCompose: 'ai été|as été|a été|avons été|avez été|ont été',
    imparfait: 'étais étais était étions étiez étaient',
    passeSimple: 'fus fus fut fûmes fûtes furent',
    futur: 'serai seras sera serons serez seront',
    conditionnel: 'serais serais serait serions seriez seraient',
    subjonctif: 'sois sois soit soyons soyez soient',
    imperatif: '- sois - soyons soyez -',
    imperatifNegatif: '-|ne sois pas|-|ne soyons pas|ne soyez pas|-',
  },
  avoir: {
    present: 'ai as a avons avez ont',
    passeCompose: 'ai eu|as eu|a eu|avons eu|avez eu|ont eu',
    imparfait: 'avais avais avait avions aviez avaient',
    passeSimple: 'eus eus eut eûmes eûtes eurent',
    futur: 'aurai auras aura aurons aurez auront',
    conditionnel: 'aurais aurais aurait aurions auriez auraient',
    subjonctif: 'aie aies ait ayons ayez aient',
    imperatif: '- aie - ayons ayez -',
    imperatifNegatif: "-|n'aie pas|-|n'ayons pas|n'ayez pas|-",
  },
  faire: {
    present: 'fais fais fait faisons faites font',
    passeCompose: 'ai fait|as fait|a fait|avons fait|avez fait|ont fait',
    imparfait: 'faisais faisais faisait faisions faisiez faisaient',
    passeSimple: 'fis fis fit fîmes fîtes firent',
    futur: 'ferai feras fera ferons ferez feront',
    subjonctif: 'fasse fasses fasse fassions fassiez fassent',
    imperatif: '- fais - faisons faites -',
  },
  refaire: { present: 'refais refais refait refaisons refaites refont', futur: 'referai referas refera referons referez referont' },
  dire: {
    present: 'dis dis dit disons dites disent',
    passeSimple: 'dis dis dit dîmes dîtes dirent',
    futur: 'dirai diras dira dirons direz diront',
    subjonctif: 'dise dises dise disions disiez disent',
    imperatif: '- dis - disons dites -',
    passeCompose: 'ai dit|as dit|a dit|avons dit|avez dit|ont dit',
  },
  interdire: { present: 'interdis interdis interdit interdisons interdisez interdisent', imperatif: '- interdis - interdisons interdisez -' },
  pouvoir: {
    present: 'peux peux peut pouvons pouvez peuvent',
    imparfait: 'pouvais pouvais pouvait pouvions pouviez pouvaient',
    passeSimple: 'pus pus put pûmes pûtes purent',
    futur: 'pourrai pourras pourra pourrons pourrez pourront',
    conditionnel: 'pourrais pourrais pourrait pourrions pourriez pourraient',
    subjonctif: 'puisse puisses puisse puissions puissiez puissent',
    passeCompose: 'ai pu|as pu|a pu|avons pu|avez pu|ont pu',
    imperatif: '- - - - - -',
  },
  vouloir: {
    present: 'veux veux veut voulons voulez veulent',
    passeSimple: 'voulus voulus voulut voulûmes voulûtes voulurent',
    futur: 'voudrai voudras voudra voudrons voudrez voudront',
    subjonctif: 'veuille veuilles veuille voulions vouliez veuillent',
    imperatif: '- veuille - veuillons veuillez -',
  },
  savoir: {
    present: 'sais sais sait savons savez savent',
    passeSimple: 'sus sus sut sûmes sûtes surent',
    futur: 'saurai sauras saura saurons saurez sauront',
    subjonctif: 'sache saches sache sachions sachiez sachent',
    imperatif: '- sache - sachons sachez -',
  },
  devoir: {
    present: 'dois dois doit devons devez doivent',
    passeSimple: 'dus dus dut dûmes dûtes durent',
    futur: 'devrai devras devra devrons devrez devront',
    subjonctif: 'doive doives doive devions deviez doivent',
    passeCompose: 'ai dû|as dû|a dû|avons dû|avez dû|ont dû',
  },
  falloir: {
    present: '- - faut - - -',
    passeCompose: '-|-|a fallu|-|-|-',
    imparfait: '- - fallait - - -',
    passeSimple: '- - fallut - - -',
    futur: '- - faudra - - -',
    conditionnel: '- - faudrait - - -',
    subjonctif: '- - faille - - -',
    imperatif: '- - - - - -',
    imperatifNegatif: '- - - - - -',
  },
  pleuvoir: { present: '- - pleut - - -', imparfait: '- - pleuvait - - -', futur: '- - pleuvra - - -', passeCompose: '-|-|a plu|-|-|-', subjonctif: '- - pleuve - - -' },
  neiger: { present: '- - neige - - -', imparfait: '- - neigeait - - -' },
  venir: {
    present: 'viens viens vient venons venez viennent',
    passeCompose: 'suis venu|es venu|est venu|sommes venus|êtes venu|sont venus',
    imparfait: 'venais venais venait venions veniez venaient',
    passeSimple: 'vins vins vint vînmes vîntes vinrent',
    futur: 'viendrai viendras viendra viendrons viendrez viendront',
    subjonctif: 'vienne viennes vienne venions veniez viennent',
    imperatif: '- viens - venons venez -',
  },
  devenir: { passeCompose: 'suis devenu|es devenu|est devenu|sommes devenus|êtes devenu|sont devenus', present: 'deviens deviens devient devenons devenez deviennent' },
  tenir: { present: 'tiens tiens tient tenons tenez tiennent', passeSimple: 'tins tins tint tînmes tîntes tinrent', passeCompose: 'ai tenu|as tenu|a tenu|avons tenu|avez tenu|ont tenu' },
  obtenir: { futur: 'obtiendrai obtiendras obtiendra obtiendrons obtiendrez obtiendront' },
  prendre: {
    present: 'prends prends prend prenons prenez prennent',
    passeCompose: 'ai pris|as pris|a pris|avons pris|avez pris|ont pris',
    imparfait: 'prenais prenais prenait prenions preniez prenaient',
    passeSimple: 'pris pris prit prîmes prîtes prirent',
    futur: 'prendrai prendras prendra prendrons prendrez prendront',
    subjonctif: 'prenne prennes prenne prenions preniez prennent',
    imperatif: '- prends - prenons prenez -',
  },
  comprendre: { present: 'comprends comprends comprend comprenons comprenez comprennent', passeCompose: 'ai compris|as compris|a compris|avons compris|avez compris|ont compris' },
  apprendre: { imperatifNegatif: "-|n'apprends pas|-|n'apprenons pas|n'apprenez pas|-" },
  mettre: {
    present: 'mets mets met mettons mettez mettent',
    passeCompose: 'ai mis|as mis|a mis|avons mis|avez mis|ont mis',
    passeSimple: 'mis mis mit mîmes mîtes mirent',
    futur: 'mettrai mettras mettra mettrons mettrez mettront',
    subjonctif: 'mette mettes mette mettions mettiez mettent',
  },
  permettre: { present: 'permets permets permet permettons permettez permettent' },
  promettre: { passeCompose: 'ai promis|as promis|a promis|avons promis|avez promis|ont promis' },
  voir: {
    present: 'vois vois voit voyons voyez voient',
    imparfait: 'voyais voyais voyait voyions voyiez voyaient',
    passeSimple: 'vis vis vit vîmes vîtes virent',
    futur: 'verrai verras verra verrons verrez verront',
    subjonctif: 'voie voies voie voyions voyiez voient',
    passeCompose: 'ai vu|as vu|a vu|avons vu|avez vu|ont vu',
  },
  'prévoir': { futur: 'prévoirai prévoiras prévoira prévoirons prévoirez prévoiront', present: 'prévois prévois prévoit prévoyons prévoyez prévoient' },
  croire: {
    present: 'crois crois croit croyons croyez croient',
    passeSimple: 'crus crus crut crûmes crûtes crurent',
    futur: 'croirai croiras croira croirons croirez croiront',
    subjonctif: 'croie croies croie croyions croyiez croient',
  },
  boire: {
    present: 'bois bois boit buvons buvez boivent',
    imparfait: 'buvais buvais buvait buvions buviez buvaient',
    passeSimple: 'bus bus but bûmes bûtes burent',
    subjonctif: 'boive boives boive buvions buviez boivent',
    passeCompose: 'ai bu|as bu|a bu|avons bu|avez bu|ont bu',
  },
  lire: { present: 'lis lis lit lisons lisez lisent', passeSimple: 'lus lus lut lûmes lûtes lurent', passeCompose: 'ai lu|as lu|a lu|avons lu|avez lu|ont lu' },
  'écrire': {
    present: 'écris écris écrit écrivons écrivez écrivent',
    passeSimple: 'écrivis écrivis écrivit écrivîmes écrivîtes écrivirent',
    futur: 'écrirai écriras écrira écrirons écrirez écriront',
    passeCompose: "ai écrit|as écrit|a écrit|avons écrit|avez écrit|ont écrit",
    imperatifNegatif: "-|n'écris pas|-|n'écrivons pas|n'écrivez pas|-",
  },
  'décrire': { present: 'décris décris décrit décrivons décrivez décrivent' },
  vivre: { present: 'vis vis vit vivons vivez vivent', passeSimple: 'vécus vécus vécut vécûmes vécûtes vécurent', passeCompose: 'ai vécu|as vécu|a vécu|avons vécu|avez vécu|ont vécu' },
  suivre: { present: 'suis suis suit suivons suivez suivent', passeSimple: 'suivis suivis suivit suivîmes suivîtes suivirent', passeCompose: 'ai suivi|as suivi|a suivi|avons suivi|avez suivi|ont suivi' },
  'connaître': {
    present: 'connais connais connaît connaissons connaissez connaissent',
    passeSimple: 'connus connus connut connûmes connûtes connurent',
    futur: 'connaîtrai connaîtras connaîtra connaîtrons connaîtrez connaîtront',
    passeCompose: 'ai connu|as connu|a connu|avons connu|avez connu|ont connu',
  },
  'disparaître': { passeCompose: 'ai disparu|as disparu|a disparu|avons disparu|avez disparu|ont disparu' },
  'naître': {
    present: 'nais nais naît naissons naissez naissent',
    passeSimple: 'naquis naquis naquit naquîmes naquîtes naquirent',
    passeCompose: 'suis né|es né|est né|sommes nés|êtes né|sont nés',
  },
  mourir: {
    present: 'meurs meurs meurt mourons mourez meurent',
    passeSimple: 'mourus mourus mourut mourûmes mourûtes moururent',
    futur: 'mourrai mourras mourra mourrons mourrez mourront',
    subjonctif: 'meure meures meure mourions mouriez meurent',
    passeCompose: 'suis mort|es mort|est mort|sommes morts|êtes mort|sont morts',
  },
  ouvrir: {
    present: 'ouvre ouvres ouvre ouvrons ouvrez ouvrent',
    passeCompose: "ai ouvert|as ouvert|a ouvert|avons ouvert|avez ouvert|ont ouvert",
    passeSimple: 'ouvris ouvris ouvrit ouvrîmes ouvrîtes ouvrirent',
    futur: 'ouvrirai ouvriras ouvrira ouvrirons ouvrirez ouvriront',
    imperatif: '- ouvre - ouvrons ouvrez -',
    imperatifNegatif: "-|n'ouvre pas|-|n'ouvrons pas|n'ouvrez pas|-",
  },
  offrir: { present: 'offre offres offre offrons offrez offrent', passeCompose: 'ai offert|as offert|a offert|avons offert|avez offert|ont offert' },
  souffrir: { passeCompose: 'ai souffert|as souffert|a souffert|avons souffert|avez souffert|ont souffert' },
  'découvrir': { present: 'découvre découvres découvre découvrons découvrez découvrent', passeCompose: 'ai découvert|as découvert|a découvert|avons découvert|avez découvert|ont découvert' },
  partir: {
    present: 'pars pars part partons partez partent',
    passeCompose: 'suis parti|es parti|est parti|sommes partis|êtes parti|sont partis',
    passeSimple: 'partis partis partit partîmes partîtes partirent',
    subjonctif: 'parte partes parte partions partiez partent',
  },
  sortir: { present: 'sors sors sort sortons sortez sortent', passeCompose: 'suis sorti|es sorti|est sorti|sommes sortis|êtes sorti|sont sortis' },
  dormir: { present: 'dors dors dort dormons dormez dorment', passeCompose: 'ai dormi|as dormi|a dormi|avons dormi|avez dormi|ont dormi' },
  sentir: { present: 'sens sens sent sentons sentez sentent' },
  servir: { present: 'sers sers sert servons servez servent' },
  mentir: { present: 'mens mens ment mentons mentez mentent' },
  courir: {
    present: 'cours cours court courons courez courent',
    passeSimple: 'courus courus courut courûmes courûtes coururent',
    futur: 'courrai courras courra courrons courrez courront',
    passeCompose: 'ai couru|as couru|a couru|avons couru|avez couru|ont couru',
  },
  recevoir: {
    present: 'reçois reçois reçoit recevons recevez reçoivent',
    passeSimple: 'reçus reçus reçut reçûmes reçûtes reçurent',
    futur: 'recevrai recevras recevra recevrons recevrez recevront',
    subjonctif: 'reçoive reçoives reçoive recevions receviez reçoivent',
    passeCompose: 'ai reçu|as reçu|a reçu|avons reçu|avez reçu|ont reçu',
  },
  conduire: {
    present: 'conduis conduis conduit conduisons conduisez conduisent',
    passeSimple: 'conduisis conduisis conduisit conduisîmes conduisîtes conduisirent',
    passeCompose: 'ai conduit|as conduit|a conduit|avons conduit|avez conduit|ont conduit',
  },
  construire: { present: 'construis construis construit construisons construisez construisent' },
  traduire: { passeCompose: 'ai traduit|as traduit|a traduit|avons traduit|avez traduit|ont traduit' },
  rire: {
    present: 'ris ris rit rions riez rient',
    imparfait: 'riais riais riait riions riiez riaient',
    passeSimple: 'ris ris rit rîmes rîtes rirent',
    subjonctif: 'rie ries rie riions riiez rient',
    passeCompose: 'ai ri|as ri|a ri|avons ri|avez ri|ont ri',
  },
  sourire: { present: 'souris souris sourit sourions souriez sourient' },
  plaire: { present: 'plais plais plaît plaisons plaisez plaisent', passeCompose: 'ai plu|as plu|a plu|avons plu|avez plu|ont plu' },
  craindre: {
    present: 'crains crains craint craignons craignez craignent',
    passeSimple: 'craignis craignis craignit craignîmes craignîtes craignirent',
    passeCompose: 'ai craint|as craint|a craint|avons craint|avez craint|ont craint',
  },
  peindre: { present: 'peins peins peint peignons peignez peignent', subjonctif: 'peigne peignes peigne peignions peigniez peignent' },
  joindre: { present: 'joins joins joint joignons joignez joignent', passeCompose: 'ai joint|as joint|a joint|avons joint|avez joint|ont joint' },
  'éteindre': { imperatifNegatif: "-|n'éteins pas|-|n'éteignons pas|n'éteignez pas|-" },
  valoir: {
    present: 'vaux vaux vaut valons valez valent',
    futur: 'vaudrai vaudras vaudra vaudrons vaudrez vaudront',
    subjonctif: 'vaille vailles vaille valions valiez vaillent',
  },
  battre: { present: 'bats bats bat battons battez battent', passeCompose: 'ai battu|as battu|a battu|avons battu|avez battu|ont battu' },
  convaincre: { present: 'convaincs convaincs convainc convainquons convainquez convainquent' },
  fuir: { present: 'fuis fuis fuit fuyons fuyez fuient', subjonctif: 'fuie fuies fuie fuyions fuyiez fuient' },
  accueillir: { present: 'accueille accueilles accueille accueillons accueillez accueillent', futur: 'accueillerai accueilleras accueillera accueillerons accueillerez accueilleront' },

  // ——— Pronominal verbs ———
  'se lever': {
    present: 'me lève|te lèves|se lève|nous levons|vous levez|se lèvent',
    passeCompose: 'me suis levé|t\'es levé|s\'est levé|nous sommes levés|vous êtes levé|se sont levés',
    imparfait: 'me levais|te levais|se levait|nous levions|vous leviez|se levaient',
    plusQueParfait: "m'étais levé|t'étais levé|s'était levé|nous étions levés|vous étiez levé|s'étaient levés",
    futur: 'me lèverai|te lèveras|se lèvera|nous lèverons|vous lèverez|se lèveront',
    futurAnterieur: 'me serai levé|te seras levé|se sera levé|nous serons levés|vous serez levé|se seront levés',
    subjonctif: 'me lève|te lèves|se lève|nous levions|vous leviez|se lèvent',
    subjonctifPasse: 'me sois levé|te sois levé|se soit levé|nous soyons levés|vous soyez levé|se soient levés',
    imperatif: '-|lève-toi|-|levons-nous|levez-vous|-',
    imperatifNegatif: '-|ne te lève pas|-|ne nous levons pas|ne vous levez pas|-',
  },
  "s'appeler": {
    present: "m'appelle|t'appelles|s'appelle|nous appelons|vous appelez|s'appellent",
    passeCompose: "me suis appelé|t'es appelé|s'est appelé|nous sommes appelés|vous êtes appelé|se sont appelés",
    futur: "m'appellerai|t'appelleras|s'appellera|nous appellerons|vous appellerez|s'appelleront",
    imparfait: "m'appelais|t'appelais|s'appelait|nous appelions|vous appeliez|s'appelaient",
  },
  "s'habiller": {
    present: "m'habille|t'habilles|s'habille|nous habillons|vous habillez|s'habillent",
    imperatif: '-|habille-toi|-|habillons-nous|habillez-vous|-',
    imperatifNegatif: "-|ne t'habille pas|-|ne nous habillons pas|ne vous habillez pas|-",
  },
  "s'asseoir": {
    present: "m'assieds|t'assieds|s'assied|nous asseyons|vous asseyez|s'asseyent",
    passeCompose: "me suis assis|t'es assis|s'est assis|nous sommes assis|vous êtes assis|se sont assis",
    imparfait: "m'asseyais|t'asseyais|s'asseyait|nous asseyions|vous asseyiez|s'asseyaient",
    futur: "m'assiérai|t'assiéras|s'assiéra|nous assiérons|vous assiérez|s'assiéront",
    subjonctif: "m'asseye|t'asseyes|s'asseye|nous asseyions|vous asseyiez|s'asseyent",
    passeSimple: "m'assis|t'assis|s'assit|nous assîmes|vous assîtes|s'assirent",
    imperatif: '-|assieds-toi|-|asseyons-nous|asseyez-vous|-',
    imperatifNegatif: "-|ne t'assieds pas|-|ne nous asseyons pas|ne vous asseyez pas|-",
  },
  'se souvenir': {
    present: 'me souviens|te souviens|se souvient|nous souvenons|vous souvenez|se souviennent',
    passeCompose: "me suis souvenu|t'es souvenu|s'est souvenu|nous sommes souvenus|vous êtes souvenu|se sont souvenus",
    imperatif: '-|souviens-toi|-|souvenons-nous|souvenez-vous|-',
  },
  'se taire': { present: 'me tais|te tais|se tait|nous taisons|vous taisez|se taisent', imperatif: '-|tais-toi|-|taisons-nous|taisez-vous|-' },
  "s'endormir": { present: "m'endors|t'endors|s'endort|nous endormons|vous endormez|s'endorment" },
  "s'ennuyer": { present: "m'ennuie|t'ennuies|s'ennuie|nous ennuyons|vous ennuyez|s'ennuient" },
  "s'inquiéter": { present: "m'inquiète|t'inquiètes|s'inquiète|nous inquiétons|vous inquiétez|s'inquiètent", imperatifNegatif: "-|ne t'inquiète pas|-|ne nous inquiétons pas|ne vous inquiétez pas|-" },
  'se promener': { futur: 'me promènerai|te promèneras|se promènera|nous promènerons|vous promènerez|se promèneront' },
  'se sentir': { present: 'me sens|te sens|se sent|nous sentons|vous sentez|se sentent' },
  'se mettre': { passeCompose: "me suis mis|t'es mis|s'est mis|nous sommes mis|vous êtes mis|se sont mis" },
  "s'amuser": { imperatif: '-|amuse-toi|-|amusons-nous|amusez-vous|-', passeCompose: "me suis amusé|t'es amusé|s'est amusé|nous sommes amusés|vous êtes amusé|se sont amusés" },
  'se demander': { passeCompose: "me suis demandé|t'es demandé|s'est demandé|nous sommes demandé|vous êtes demandé|se sont demandé" },
};

// Alternatives: [verb, tense, person, expected list (exact, order-insensitive)]
const altCases = [
  ['aller', 'passeCompose', 0, ['suis allée']],
  ['aller', 'passeCompose', 2, ['est allée']],
  ['aller', 'passeCompose', 3, ['sommes allées']],
  ['aller', 'passeCompose', 4, ['êtes allée', 'êtes allés', 'êtes allées']],
  ['aller', 'passeCompose', 5, ['sont allées']],
  ['aller', 'subjonctifPasse', 1, ['sois allée']],
  ['aller', 'present', 0, []],
  ['partir', 'plusQueParfait', 5, ['étaient parties']],
  ['naître', 'passeCompose', 2, ['est née']],
  ['mourir', 'passeCompose', 5, ['sont mortes']],
  ['parler', 'passeCompose', 0, []],
  ['se lever', 'passeCompose', 1, ["t'es levée"]],
  ['se lever', 'passeCompose', 4, ['vous êtes levée', 'vous êtes levés', 'vous êtes levées']],
  ['se lever', 'futurAnterieur', 5, ['se seront levées']],
  ["s'asseoir", 'passeCompose', 3, ['nous sommes assises']],
  ["s'asseoir", 'passeCompose', 4, ['vous êtes assise', 'vous êtes assises']],
  ["s'asseoir", 'present', 0, ["m'assois"]],
  ["s'asseoir", 'present', 5, ["s'assoient"]],
  ["s'asseoir", 'futur', 0, ["m'assoirai"]],
  ["s'asseoir", 'imperatif', 1, ['assois-toi']],
  ["s'asseoir", 'imperatifNegatif', 1, ["ne t'assois pas"]],
  ['se demander', 'passeCompose', 0, []],
  ['payer', 'present', 0, ['paye']],
  ['payer', 'present', 3, []],
  ['payer', 'present', 5, ['payent']],
  ['payer', 'futur', 0, ['payerai']],
  ['payer', 'subjonctif', 2, ['paye']],
  ['payer', 'imperatif', 1, ['paye']],
  ['payer', 'imperatifNegatif', 1, ['ne paye pas']],
  ['essayer', 'present', 0, ['essaye']],
  ['nettoyer', 'present', 0, []],
  ['préférer', 'futur', 0, ['préfèrerai']],
  ['préférer', 'conditionnel', 3, ['préfèrerions']],
  ['préférer', 'present', 0, []],
  ['connaître', 'present', 2, ['connait']],
  ['connaître', 'present', 0, []],
  ['connaître', 'futur', 0, ['connaitrai']],
  ['naître', 'present', 2, ['nait']],
  ['plaire', 'present', 2, ['plait']],
  ['pouvoir', 'present', 0, ['puis']],
  ['falloir', 'present', 2, []],
];

const extra = {
  'parler.participio': 'parlé', 'parler.gerundio': 'parlant', 'finir.gerundio': 'finissant', 'finir.participio': 'fini',
  'vendre.participio': 'vendu', 'vendre.gerundio': 'vendant', 'être.participio': 'été', 'être.gerundio': 'étant',
  'avoir.participio': 'eu', 'avoir.gerundio': 'ayant', 'savoir.gerundio': 'sachant', 'faire.participio': 'fait',
  'faire.gerundio': 'faisant', 'commencer.gerundio': 'commençant', 'manger.gerundio': 'mangeant',
  'se lever.gerundio': 'se levant', "s'appeler.gerundio": "s'appelant", "s'asseoir.participio": 'assis',
  'devoir.participio': 'dû', 'naître.participio': 'né', 'mourir.participio': 'mort', 'ouvrir.participio': 'ouvert',
  'prendre.participio': 'pris', 'mettre.participio': 'mis', 'boire.gerundio': 'buvant', 'voir.gerundio': 'voyant',
  'écrire.gerundio': 'écrivant', 'venir.participio': 'venu', 'recevoir.participio': 'reçu', 'peindre.participio': 'peint',
  'conduire.participio': 'conduit', 'haïr.gerundio': 'haïssant', 'pleuvoir.participio': 'plu', 'falloir.participio': 'fallu',
};

// Naive mode (db = {}): plain pattern without spelling rules or exceptions
const naiveCases = {
  manger: { present: 'mange manges mange mangons mangez mangent' },
  commencer: { present: 'commence commences commence commencons commencez commencent', passeSimple: 'commencai commencas commenca commencâmes commencâtes commencèrent' },
  lever: { present: 'leve leves leve levons levez levent', futur: 'leverai leveras levera leverons leverez leveront' },
  appeler: { present: 'appele appeles appele appelons appelez appelent' },
  payer: { present: 'paye payes paye payons payez payent' },
  aller: { present: 'alle alles alle allons allez allent', passeCompose: 'ai allé|as allé|a allé|avons allé|avez allé|ont allé' },
  partir: { present: 'partis partis partit partissons partissez partissent' },
  prendre: { present: 'prends prends prend prendons prendez prendent', passeCompose: 'ai prendu|as prendu|a prendu|avons prendu|avez prendu|ont prendu' },
  recevoir: { present: 'recois recois recoit recevons recevez recoivent' },
  'se lever': { present: 'me leve|te leves|se leve|nous levons|vous levez|se levent', passeCompose: "me suis levé|t'es levé|s'est levé|nous sommes levés|vous êtes levé|se sont levés" },
  florper: { present: 'florpe florpes florpe florpons florpez florpent' },
  blanchir: { present: 'blanchis blanchis blanchit blanchissons blanchissez blanchissent' },
  falloir: { present: 'falls falls fallt fallons fallez fallent' },
};

// Unknown verbs (not in the database) are conjugated by rule
const unknownCases = {
  bloguer: { present: 'blogue blogues blogue bloguons bloguez bloguent', passeCompose: 'ai blogué|as blogué|a blogué|avons blogué|avez blogué|ont blogué' },
  'blêmir': { present: 'blêmis blêmis blêmit blêmissons blêmissez blêmissent' },
  fondre: { present: 'fonds fonds fond fondons fondez fondent' },
  soumettre: { present: 'soumets soumets soumet soumettons soumettez soumettent', passeCompose: 'ai soumis|as soumis|a soumis|avons soumis|avez soumis|ont soumis' },
  retranscrire: { present: 'retranscris retranscris retranscrit retranscrivons retranscrivez retranscrivent' },
  contrefaire: { present: 'contrefais contrefais contrefait contrefaisons contrefaites contrefont' },
  'se souvenir': { futur: 'me souviendrai|te souviendras|se souviendra|nous souviendrons|vous souviendrez|se souviendront' },
  'concevoir': { present: 'conçois conçois conçoit concevons concevez conçoivent' },
  'feuilleter': { present: 'feuillète feuillètes feuillète feuilletons feuilletez feuillètent' }, // reform-style è without dbl key
  'se dépêcher': { present: 'me dépêche|te dépêches|se dépêche|nous dépêchons|vous dépêchez|se dépêchent' },
  "s'efforcer": { present: "m'efforce|t'efforces|s'efforce|nous efforçons|vous efforcez|s'efforcent" },
  'se hâter': { present: 'me hâte|te hâtes|se hâte|nous hâtons|vous hâtez|se hâtent' }, // h aspiré is unknown → elision would be wrong; see below
};

let fail = 0, total = 0;
const split = (exp) => (exp.includes('|') ? exp.split('|') : exp.split(' ')).map((x) => (x === '-' ? null : x));
function check(label, got, expected) {
  total++;
  if (JSON.stringify(got) !== JSON.stringify(expected)) {
    fail++;
    console.log(`✗ ${label}\n   expected: ${JSON.stringify(expected)}\n   got:      ${JSON.stringify(got)}`);
  }
}
function runCases(set, db, opts, tag) {
  for (const [verb, tenses] of Object.entries(set)) {
    const r = C.conjugate(verb, db, opts);
    if (!r) { total++; fail++; console.log(`✗ ${tag} ${verb}: null`); continue; }
    for (const [tense, exp] of Object.entries(tenses)) check(`${tag} ${verb} ${tense}`, r.tenses[tense], split(exp));
  }
}

// 'se hâter' starts with an aspirated h: without a hasp key the engine would elide; add it to a test db
const unknownDb = Object.assign({}, V);
delete unknownDb['se souvenir'];
runCases(cases, V, undefined, '');
runCases(naiveCases, {}, { naive: true }, 'naive');
const hDb = Object.assign({}, unknownDb, { 'se hâter': { en: 'to hurry', hasp: true } });
runCases(unknownCases, hDb, undefined, 'unknown');

for (const [verb, tense, i, exp] of altCases) {
  const r = C.conjugate(verb, V);
  check(`alt ${verb} ${tense} ${i}`, (r.alternatives[tense][i] || []).slice().sort(), exp.slice().sort());
}
for (const [k, exp] of Object.entries(extra)) {
  const [verb, field] = k.split('.');
  check(k, C.conjugate(verb, V)[field], exp);
}

// Elision with mute h vs. aspirated h
check('haïr no elision (neg imp)', C.conjugate('haïr', V).tenses.imperatifNegatif[1], 'ne hais pas');
check('se hâter (hasp)', C.conjugate('se hâter', hDb).tenses.passeCompose[1], "t'es hâté");
check('unknown known=false', C.conjugate('bloguer', V).known, false);
check('known=true', C.conjugate('parler', V).known, true);
check('en', C.conjugate('parler', V).en, 'to speak, to talk');
check('reflexive flag', C.conjugate('se lever', V).reflexive, true);
check('normalise "se habiller"', C.conjugate('se habiller', V).inf, "s'habiller");
check('normalise typographic apostrophe', C.conjugate('s’appeler', V).tenses.present[0], "m'appelle");

// isInfinitive
for (const [s, exp] of [['parler', true], ['florper', true], ['blêmir', true], ['fondre', true], ['émouvoir', true], ['haïr', true],
  ['se florper', true], ["s'amuser", true], ['maison', false], ['parlé', false], ['', false], ['je parle', false], ['xyz', false]]) {
  check(`isInfinitive(${s})`, C.isInfinitive(s), exp);
}

// isIrregular / grammarOf
for (const [v, exp] of [['parler', false], ['finir', false], ['vendre', false], ['arriver', false], ['se laver', false],
  ['manger', true], ['acheter', true], ['appeler', true], ['payer', true], ['être', true], ['prendre', true],
  ['partir', true], ['comprendre', true], ['ouvrir', true], ['se lever', true], ['bloguer', false], ['blêmir', false]]) {
  check(`isIrregular(${v})`, C.isIrregular(v, V), exp);
}
for (const [v, cls] of [['parler', 'er'], ['aller', 'er'], ['finir', 'ir'], ['haïr', 'ir'], ['partir', 'ir3'], ['venir', 'ir3'],
  ['ouvrir', 'ir3'], ['vendre', 're'], ['prendre', 're'], ['voir', 'oir'], ["s'asseoir", 'oir'], ['se lever', 'er']]) {
  check(`grammarOf(${v}).cls`, C.grammarOf(v, V).cls, cls);
}
check('grammarOf like', C.grammarOf("s'endormir", V).g.like, 'dormir');
check('grammarOf e', C.grammarOf('venir', V).g.e, true);
check('grammarOf base', C.grammarOf('se lever', V).base, 'lever');

// API constants
check('TENSES ids', C.TENSES.map((t) => t.id), ['present', 'passeCompose', 'imparfait', 'plusQueParfait', 'passeSimple', 'futur',
  'futurAnterieur', 'conditionnel', 'conditionnelPasse', 'subjonctif', 'subjonctifPasse', 'imperatif', 'imperatifNegatif']);
check('TENSES fields', C.TENSES.every((t) => t.name && t.short && t.en && t.mood), true);
check('DEFAULT_TENSES', C.DEFAULT_TENSES, ['present', 'passeCompose', 'imparfait']);
check('IMP_PERSONS', C.IMP_PERSONS, [null, 'tu', null, 'nous', 'vous', null]);
check('stripAccents', C.stripAccents('préférèrent ça'), 'prefererent ca');
for (const m of C.MODEL_VERBS) check(`model verb ${m}`, !!V[m] && !C.isIrregular(m, V), true);
check('conjugate(non-verb)', C.conjugate('maison', V), null);

// Every database verb must conjugate cleanly
for (const inf of Object.keys(V)) {
  const r = C.conjugate(inf, V);
  const n = C.conjugate(inf, {}, { naive: true });
  total++;
  const bad = !r || !n || !V[inf].en || C.TENSES.some((tn) => {
    const a = r.tenses[tn.id];
    if (!a || a.length !== 6 || n.tenses[tn.id].length !== 6) return true;
    if (r.alternatives[tn.id].length !== 6) return true;
    const persons = V[inf].imps ? [2] : C.IMP_TENSES.includes(tn.id) ? [1, 3, 4] : [0, 1, 2, 3, 4, 5];
    if (V[inf].imps && C.IMP_TENSES.includes(tn.id)) return a.some((f) => f != null);
    if (inf === 'pouvoir' && C.IMP_TENSES.includes(tn.id)) return a.some((f) => f != null);
    return persons.some((i) => !a[i] || /undefined|null|NaN/.test(a[i]));
  });
  if (bad) { fail++; console.log('✗ database verb broken:', inf); }
}

console.log(`\n${total - fail}/${total} tests passed`);
process.exit(fail ? 1 : 0);
