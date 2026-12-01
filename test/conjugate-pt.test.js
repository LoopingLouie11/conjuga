// Run with: node test/conjugate-pt.test.js
const C = require('../js/pt/conjugate.js');
const V = require('../js/pt/verbs.js');

// '-' = null (imperative 1st sg.); '|' separates forms that contain spaces
const cases = {
  // ——— Regular models ———
  falar: {
    presente: 'falo falas fala falamos falais falam',
    preteritoPerfeito: 'falei falaste falou falamos falastes falaram',
    imperfeito: 'falava falavas falava falávamos faláveis falavam',
    perfeitoComposto: 'tenho falado|tens falado|tem falado|temos falado|tendes falado|têm falado',
    maisQuePerfeito: 'tinha falado|tinhas falado|tinha falado|tínhamos falado|tínheis falado|tinham falado',
    futuro: 'falarei falarás falará falaremos falareis falarão',
    futuroComposto: 'terei falado|terás falado|terá falado|teremos falado|tereis falado|terão falado',
    condicional: 'falaria falarias falaria falaríamos falaríeis falariam',
    condicionalComposto: 'teria falado|terias falado|teria falado|teríamos falado|teríeis falado|teriam falado',
    subjuntivoPresente: 'fale fales fale falemos faleis falem',
    subjuntivoImperfeito: 'falasse falasses falasse falássemos falásseis falassem',
    subjuntivoFuturo: 'falar falares falar falarmos falardes falarem',
    infinitivoPessoal: 'falar falares falar falarmos falardes falarem',
    imperativo: '- fala fale falemos falai falem',
    imperativoNegativo: '-|não fales|não fale|não falemos|não faleis|não falem',
  },
  comer: {
    presente: 'como comes come comemos comeis comem',
    preteritoPerfeito: 'comi comeste comeu comemos comestes comeram',
    imperfeito: 'comia comias comia comíamos comíeis comiam',
    futuro: 'comerei comerás comerá comeremos comereis comerão',
    condicional: 'comeria comerias comeria comeríamos comeríeis comeriam',
    subjuntivoPresente: 'coma comas coma comamos comais comam',
    subjuntivoImperfeito: 'comesse comesses comesse comêssemos comêsseis comessem',
    subjuntivoFuturo: 'comer comeres comer comermos comerdes comerem',
    infinitivoPessoal: 'comer comeres comer comermos comerdes comerem',
    imperativo: '- come coma comamos comei comam',
    imperativoNegativo: '-|não comas|não coma|não comamos|não comais|não comam',
  },
  partir: {
    presente: 'parto partes parte partimos partis partem',
    preteritoPerfeito: 'parti partiste partiu partimos partistes partiram',
    imperfeito: 'partia partias partia partíamos partíeis partiam',
    futuro: 'partirei partirás partirá partiremos partireis partirão',
    subjuntivoPresente: 'parta partas parta partamos partais partam',
    subjuntivoImperfeito: 'partisse partisses partisse partíssemos partísseis partissem',
    subjuntivoFuturo: 'partir partires partir partirmos partirdes partirem',
    imperativo: '- parte parta partamos parti partam',
  },

  // ——— Spelling rules ———
  ficar: {
    preteritoPerfeito: 'fiquei ficaste ficou ficamos ficastes ficaram',
    subjuntivoPresente: 'fique fiques fique fiquemos fiqueis fiquem',
    imperativo: '- fica fique fiquemos ficai fiquem',
  },
  chegar: {
    preteritoPerfeito: 'cheguei chegaste chegou chegamos chegastes chegaram',
    subjuntivoPresente: 'chegue chegues chegue cheguemos chegueis cheguem',
  },
  começar: {
    presente: 'começo começas começa começamos começais começam',
    preteritoPerfeito: 'comecei começaste começou começamos começastes começaram',
    subjuntivoPresente: 'comece comeces comece comecemos comeceis comecem',
  },
  conhecer: {
    presente: 'conheço conheces conhece conhecemos conheceis conhecem',
    subjuntivoPresente: 'conheça conheças conheça conheçamos conheçais conheçam',
    imperativo: '- conhece conheça conheçamos conhecei conheçam',
  },
  descer: { presente: 'desço desces desce descemos desceis descem' },
  proteger: {
    presente: 'protejo proteges protege protegemos protegeis protegem',
    subjuntivoPresente: 'proteja protejas proteja protejamos protejais protejam',
  },
  dirigir: {
    presente: 'dirijo diriges dirige dirigimos dirigis dirigem',
    subjuntivoPresente: 'dirija dirijas dirija dirijamos dirijais dirijam',
  },
  distinguir: {
    presente: 'distingo distingues distingue distinguimos distinguis distinguem',
    subjuntivoPresente: 'distinga distingas distinga distingamos distingais distingam',
    preteritoPerfeito: 'distingui distinguiste distinguiu distinguimos distinguistes distinguiram',
  },
  erguer: { presente: 'ergo ergues ergue erguemos ergueis erguem' },
  passear: {
    presente: 'passeio passeias passeia passeamos passeais passeiam',
    preteritoPerfeito: 'passeei passeaste passeou passeamos passeastes passearam',
    subjuntivoPresente: 'passeie passeies passeie passeemos passeeis passeiem',
    imperativo: '- passeia passeie passeemos passeai passeiem',
  },
  odiar: {
    presente: 'odeio odeias odeia odiamos odiais odeiam',
    subjuntivoPresente: 'odeie odeies odeie odiemos odieis odeiem',
  },
  copiar: { presente: 'copio copias copia copiamos copiais copiam' },
  voar: { presente: 'voo voas voa voamos voais voam' },
  sair: {
    presente: 'saio sais sai saímos saís saem',
    preteritoPerfeito: 'saí saíste saiu saímos saístes saíram',
    imperfeito: 'saía saías saía saíamos saíeis saíam',
    futuro: 'sairei sairás sairá sairemos saireis sairão',
    subjuntivoPresente: 'saia saias saia saiamos saiais saiam',
    subjuntivoImperfeito: 'saísse saísses saísse saíssemos saísseis saíssem',
    subjuntivoFuturo: 'sair saíres sair sairmos sairdes saírem',
    infinitivoPessoal: 'sair saíres sair sairmos sairdes saírem',
    imperativo: '- sai saia saiamos saí saiam',
  },
  cair: {
    presente: 'caio cais cai caímos caís caem',
    imperfeito: 'caía caías caía caíamos caíeis caíam',
  },
  incluir: {
    presente: 'incluo incluis inclui incluímos incluís incluem',
    preteritoPerfeito: 'incluí incluíste incluiu incluímos incluístes incluíram',
    imperfeito: 'incluía incluías incluía incluíamos incluíeis incluíam',
    subjuntivoPresente: 'inclua incluas inclua incluamos incluais incluam',
  },
  possuir: { presente: 'possuo possuis possui possuímos possuís possuem' },
  construir: {
    presente: 'construo constróis constrói construímos construís constroem',
    preteritoPerfeito: 'construí construíste construiu construímos construístes construíram',
    subjuntivoPresente: 'construa construas construa construamos construais construam',
    imperativo: '- constrói construa construamos construí construam',
  },
  destruir: { presente: 'destruo destróis destrói destruímos destruís destroem' },
  doer: { presente: 'doo dóis dói doemos doeis doem', preteritoPerfeito: 'doí doeste doeu doemos doestes doeram' },

  // ——— Stem changes ———
  sentir: {
    presente: 'sinto sentes sente sentimos sentis sentem',
    subjuntivoPresente: 'sinta sintas sinta sintamos sintais sintam',
    imperativo: '- sente sinta sintamos senti sintam',
  },
  servir: { presente: 'sirvo serves serve servimos servis servem' },
  vestir: { presente: 'visto vestes veste vestimos vestis vestem' },
  seguir: {
    presente: 'sigo segues segue seguimos seguis seguem',
    subjuntivoPresente: 'siga sigas siga sigamos sigais sigam',
  },
  conseguir: { presente: 'consigo consegues consegue conseguimos conseguis conseguem' },
  preferir: { presente: 'prefiro preferes prefere preferimos preferis preferem' },
  repetir: { presente: 'repito repetes repete repetimos repetis repetem' },
  divertir: { presente: 'divirto divertes diverte divertimos divertis divertem' },
  dormir: {
    presente: 'durmo dormes dorme dormimos dormis dormem',
    subjuntivoPresente: 'durma durmas durma durmamos durmais durmam',
  },
  cobrir: { presente: 'cubro cobres cobre cobrimos cobris cobrem' },
  descobrir: { presente: 'descubro descobres descobre descobrimos descobris descobrem' },
  tossir: { presente: 'tusso tosses tosse tossimos tossis tossem' },
  subir: {
    presente: 'subo sobes sobe subimos subis sobem',
    subjuntivoPresente: 'suba subas suba subamos subais subam',
    imperativo: '- sobe suba subamos subi subam',
  },
  fugir: {
    presente: 'fujo foges foge fugimos fugis fogem',
    subjuntivoPresente: 'fuja fujas fuja fujamos fujais fujam',
  },
  consumir: { presente: 'consumo consomes consome consumimos consumis consomem' },

  // ——— Irregular verbs ———
  ser: {
    presente: 'sou és é somos sois são',
    preteritoPerfeito: 'fui foste foi fomos fostes foram',
    imperfeito: 'era eras era éramos éreis eram',
    futuro: 'serei serás será seremos sereis serão',
    subjuntivoPresente: 'seja sejas seja sejamos sejais sejam',
    subjuntivoImperfeito: 'fosse fosses fosse fôssemos fôsseis fossem',
    subjuntivoFuturo: 'for fores for formos fordes forem',
    infinitivoPessoal: 'ser seres ser sermos serdes serem',
    imperativo: '- sê seja sejamos sede sejam',
    imperativoNegativo: '-|não sejas|não seja|não sejamos|não sejais|não sejam',
  },
  estar: {
    presente: 'estou estás está estamos estais estão',
    preteritoPerfeito: 'estive estiveste esteve estivemos estivestes estiveram',
    imperfeito: 'estava estavas estava estávamos estáveis estavam',
    subjuntivoPresente: 'esteja estejas esteja estejamos estejais estejam',
    subjuntivoImperfeito: 'estivesse estivesses estivesse estivéssemos estivésseis estivessem',
    subjuntivoFuturo: 'estiver estiveres estiver estivermos estiverdes estiverem',
    imperativo: '- está esteja estejamos estai estejam',
  },
  ter: {
    presente: 'tenho tens tem temos tendes têm',
    preteritoPerfeito: 'tive tiveste teve tivemos tivestes tiveram',
    imperfeito: 'tinha tinhas tinha tínhamos tínheis tinham',
    futuro: 'terei terás terá teremos tereis terão',
    subjuntivoPresente: 'tenha tenhas tenha tenhamos tenhais tenham',
    subjuntivoImperfeito: 'tivesse tivesses tivesse tivéssemos tivésseis tivessem',
    subjuntivoFuturo: 'tiver tiveres tiver tivermos tiverdes tiverem',
    imperativo: '- tem tenha tenhamos tende tenham',
  },
  haver: {
    presente: 'hei hás há havemos haveis hão',
    preteritoPerfeito: 'houve houveste houve houvemos houvestes houveram',
    imperfeito: 'havia havias havia havíamos havíeis haviam',
    subjuntivoPresente: 'haja hajas haja hajamos hajais hajam',
    subjuntivoImperfeito: 'houvesse houvesses houvesse houvéssemos houvésseis houvessem',
    subjuntivoFuturo: 'houver houveres houver houvermos houverdes houverem',
  },
  ir: {
    presente: 'vou vais vai vamos ides vão',
    preteritoPerfeito: 'fui foste foi fomos fostes foram',
    imperfeito: 'ia ias ia íamos íeis iam',
    futuro: 'irei irás irá iremos ireis irão',
    subjuntivoPresente: 'vá vás vá vamos vades vão',
    subjuntivoImperfeito: 'fosse fosses fosse fôssemos fôsseis fossem',
    imperativo: '- vai vá vamos ide vão',
    imperativoNegativo: '-|não vás|não vá|não vamos|não vades|não vão',
  },
  vir: {
    presente: 'venho vens vem vimos vindes vêm',
    preteritoPerfeito: 'vim vieste veio viemos viestes vieram',
    imperfeito: 'vinha vinhas vinha vínhamos vínheis vinham',
    subjuntivoPresente: 'venha venhas venha venhamos venhais venham',
    subjuntivoImperfeito: 'viesse viesses viesse viéssemos viésseis viessem',
    subjuntivoFuturo: 'vier vieres vier viermos vierdes vierem',
    imperativo: '- vem venha venhamos vinde venham',
    perfeitoComposto: 'tenho vindo|tens vindo|tem vindo|temos vindo|tendes vindo|têm vindo',
  },
  ver: {
    presente: 'vejo vês vê vemos vedes veem',
    preteritoPerfeito: 'vi viste viu vimos vistes viram',
    imperfeito: 'via vias via víamos víeis viam',
    subjuntivoPresente: 'veja vejas veja vejamos vejais vejam',
    subjuntivoImperfeito: 'visse visses visse víssemos vísseis vissem',
    subjuntivoFuturo: 'vir vires vir virmos virdes virem',
    imperativo: '- vê veja vejamos vede vejam',
  },
  dar: {
    presente: 'dou dás dá damos dais dão',
    preteritoPerfeito: 'dei deste deu demos destes deram',
    subjuntivoPresente: 'dê dês dê demos deis deem',
    subjuntivoImperfeito: 'desse desses desse déssemos désseis dessem',
    subjuntivoFuturo: 'der deres der dermos derdes derem',
    imperativo: '- dá dê demos dai deem',
  },
  dizer: {
    presente: 'digo dizes diz dizemos dizeis dizem',
    preteritoPerfeito: 'disse disseste disse dissemos dissestes disseram',
    futuro: 'direi dirás dirá diremos direis dirão',
    condicional: 'diria dirias diria diríamos diríeis diriam',
    subjuntivoPresente: 'diga digas diga digamos digais digam',
    subjuntivoImperfeito: 'dissesse dissesses dissesse disséssemos dissésseis dissessem',
    imperativo: '- diz diga digamos dizei digam',
    perfeitoComposto: 'tenho dito|tens dito|tem dito|temos dito|tendes dito|têm dito',
  },
  fazer: {
    presente: 'faço fazes faz fazemos fazeis fazem',
    preteritoPerfeito: 'fiz fizeste fez fizemos fizestes fizeram',
    futuro: 'farei farás fará faremos fareis farão',
    condicional: 'faria farias faria faríamos faríeis fariam',
    subjuntivoPresente: 'faça faças faça façamos façais façam',
    subjuntivoImperfeito: 'fizesse fizesses fizesse fizéssemos fizésseis fizessem',
    subjuntivoFuturo: 'fizer fizeres fizer fizermos fizerdes fizerem',
    imperativo: '- faz faça façamos fazei façam',
  },
  trazer: {
    presente: 'trago trazes traz trazemos trazeis trazem',
    preteritoPerfeito: 'trouxe trouxeste trouxe trouxemos trouxestes trouxeram',
    futuro: 'trarei trarás trará traremos trareis trarão',
    subjuntivoPresente: 'traga tragas traga tragamos tragais tragam',
    subjuntivoImperfeito: 'trouxesse trouxesses trouxesse trouxéssemos trouxésseis trouxessem',
  },
  poder: {
    presente: 'posso podes pode podemos podeis podem',
    preteritoPerfeito: 'pude pudeste pôde pudemos pudestes puderam',
    subjuntivoPresente: 'possa possas possa possamos possais possam',
    subjuntivoImperfeito: 'pudesse pudesses pudesse pudéssemos pudésseis pudessem',
  },
  querer: {
    presente: 'quero queres quer queremos quereis querem',
    preteritoPerfeito: 'quis quiseste quis quisemos quisestes quiseram',
    subjuntivoPresente: 'queira queiras queira queiramos queirais queiram',
    subjuntivoFuturo: 'quiser quiseres quiser quisermos quiserdes quiserem',
  },
  saber: {
    presente: 'sei sabes sabe sabemos sabeis sabem',
    preteritoPerfeito: 'soube soubeste soube soubemos soubestes souberam',
    subjuntivoPresente: 'saiba saibas saiba saibamos saibais saibam',
    subjuntivoImperfeito: 'soubesse soubesses soubesse soubéssemos soubésseis soubessem',
  },
  caber: {
    presente: 'caibo cabes cabe cabemos cabeis cabem',
    preteritoPerfeito: 'coube coubeste coube coubemos coubestes couberam',
    subjuntivoPresente: 'caiba caibas caiba caibamos caibais caibam',
  },
  'pôr': {
    presente: 'ponho pões põe pomos pondes põem',
    preteritoPerfeito: 'pus puseste pôs pusemos pusestes puseram',
    imperfeito: 'punha punhas punha púnhamos púnheis punham',
    futuro: 'porei porás porá poremos poreis porão',
    condicional: 'poria porias poria poríamos poríeis poriam',
    subjuntivoPresente: 'ponha ponhas ponha ponhamos ponhais ponham',
    subjuntivoImperfeito: 'pusesse pusesses pusesse puséssemos pusésseis pusessem',
    subjuntivoFuturo: 'puser puseres puser pusermos puserdes puserem',
    infinitivoPessoal: 'pôr pores pôr pormos pordes porem',
    imperativo: '- põe ponha ponhamos ponde ponham',
    perfeitoComposto: 'tenho posto|tens posto|tem posto|temos posto|tendes posto|têm posto',
  },
  compor: {
    presente: 'componho compões compõe compomos compondes compõem',
    preteritoPerfeito: 'compus compuseste compôs compusemos compusestes compuseram',
    infinitivoPessoal: 'compor compores compor compormos compordes comporem',
    imperativo: '- compõe componha componhamos componde componham',
  },
  propor: { presente: 'proponho propões propõe propomos propondes propõem', futuro: 'proporei proporás proporá proporemos proporeis proporão' },
  supor: { subjuntivoImperfeito: 'supusesse supusesses supusesse supuséssemos supusésseis supusessem' },
  manter: {
    presente: 'mantenho manténs mantém mantemos mantendes mantêm',
    preteritoPerfeito: 'mantive mantiveste manteve mantivemos mantivestes mantiveram',
    imperativo: '- mantém mantenha mantenhamos mantende mantenham',
  },
  obter: { presente: 'obtenho obténs obtém obtemos obtendes obtêm' },
  convir: { presente: 'convenho convéns convém convimos convindes convêm' },
  prever: { presente: 'prevejo prevês prevê prevemos prevedes preveem', preteritoPerfeito: 'previ previste previu previmos previstes previram' },
  desfazer: { presente: 'desfaço desfazes desfaz desfazemos desfazeis desfazem', preteritoPerfeito: 'desfiz desfizeste desfez desfizemos desfizestes desfizeram' },
  satisfazer: { futuro: 'satisfarei satisfarás satisfará satisfaremos satisfareis satisfarão' },
  ler: {
    presente: 'leio lês lê lemos ledes leem',
    preteritoPerfeito: 'li leste leu lemos lestes leram',
    imperfeito: 'lia lias lia líamos líeis liam',
    subjuntivoPresente: 'leia leias leia leiamos leiais leiam',
    subjuntivoImperfeito: 'lesse lesses lesse lêssemos lêsseis lessem',
    imperativo: '- lê leia leiamos lede leiam',
  },
  crer: {
    presente: 'creio crês crê cremos credes creem',
    preteritoPerfeito: 'cri creste creu cremos crestes creram',
    subjuntivoPresente: 'creia creias creia creiamos creiais creiam',
  },
  rir: {
    presente: 'rio ris ri rimos rides riem',
    preteritoPerfeito: 'ri riste riu rimos ristes riram',
    imperfeito: 'ria rias ria ríamos ríeis riam',
    subjuntivoPresente: 'ria rias ria riamos riais riam',
    imperativo: '- ri ria riamos ride riam',
  },
  sorrir: { presente: 'sorrio sorris sorri sorrimos sorrides sorriem' },
  ouvir: {
    presente: 'ouço ouves ouve ouvimos ouvis ouvem',
    subjuntivoPresente: 'ouça ouças ouça ouçamos ouçais ouçam',
  },
  pedir: {
    presente: 'peço pedes pede pedimos pedis pedem',
    subjuntivoPresente: 'peça peças peça peçamos peçais peçam',
    preteritoPerfeito: 'pedi pediste pediu pedimos pedistes pediram',
  },
  impedir: { presente: 'impeço impedes impede impedimos impedis impedem' },
  medir: { presente: 'meço medes mede medimos medis medem' },
  perder: {
    presente: 'perco perdes perde perdemos perdeis perdem',
    subjuntivoPresente: 'perca percas perca percamos percais percam',
  },
  valer: {
    presente: 'valho vales vale valemos valeis valem',
    subjuntivoPresente: 'valha valhas valha valhamos valhais valham',
  },
  proibir: {
    presente: 'proíbo proíbes proíbe proibimos proibis proíbem',
    subjuntivoPresente: 'proíba proíbas proíba proibamos proibais proíbam',
  },
  reunir: { presente: 'reúno reúnes reúne reunimos reunis reúnem' },
  saudar: { presente: 'saúdo saúdas saúda saudamos saudais saúdam' },
  traduzir: { presente: 'traduzo traduzes traduz traduzimos traduzis traduzem' },
  ganhar: {
    perfeitoComposto: 'tenho ganho|tens ganho|tem ganho|temos ganho|tendes ganho|têm ganho',
  },
  pagar: {
    preteritoPerfeito: 'paguei pagaste pagou pagamos pagastes pagaram',
    maisQuePerfeito: 'tinha pago|tinhas pago|tinha pago|tínhamos pago|tínheis pago|tinham pago',
  },
  abrir: { perfeitoComposto: 'tenho aberto|tens aberto|tem aberto|temos aberto|tendes aberto|têm aberto' },
  escrever: { futuroComposto: 'terei escrito|terás escrito|terá escrito|teremos escrito|tereis escrito|terão escrito' },

  // ——— Reflexive verbs ———
  'levantar-se': {
    presente: 'me levanto|te levantas|se levanta|nos levantamos|vos levantais|se levantam',
    preteritoPerfeito: 'me levantei|te levantaste|se levantou|nos levantamos|vos levantastes|se levantaram',
    futuro: 'me levantarei|te levantarás|se levantará|nos levantaremos|vos levantareis|se levantarão',
    perfeitoComposto: 'tenho me levantado|tens te levantado|tem se levantado|temos nos levantado|tendes vos levantado|têm se levantado',
    subjuntivoPresente: 'me levante|te levantes|se levante|nos levantemos|vos levanteis|se levantem',
    imperativo: '-|levanta-te|levante-se|levantemo-nos|levantai-vos|levantem-se',
    imperativoNegativo: '-|não te levantes|não se levante|não nos levantemos|não vos levanteis|não se levantem',
  },
  'sentir-se': {
    presente: 'me sinto|te sentes|se sente|nos sentimos|vos sentis|se sentem',
    imperativo: '-|sente-te|sinta-se|sintamo-nos|senti-vos|sintam-se',
  },
  'vestir-se': { presente: 'me visto|te vestes|se veste|nos vestimos|vos vestis|se vestem' },
  'ir-se': { imperativo: '-|vai-te|vá-se|vamo-nos|ide-vos|vão-se' },
  'pôr-se': {
    presente: 'me ponho|te pões|se põe|nos pomos|vos pondes|se põem',
    imperativo: '-|põe-te|ponha-se|ponhamo-nos|ponde-vos|ponham-se',
  },
  'despedir-se': { presente: 'me despeço|te despedes|se despede|nos despedimos|vos despedis|se despedem' },
  'esquecer-se': { subjuntivoPresente: 'me esqueça|te esqueças|se esqueça|nos esqueçamos|vos esqueçais|se esqueçam' },
  'pentear-se': { presente: 'me penteio|te penteias|se penteia|nos penteamos|vos penteais|se penteiam' },
};

const extra = {
  'falar.participio': 'falado', 'falar.gerundio': 'falando', 'comer.participio': 'comido', 'partir.gerundio': 'partindo',
  'fazer.participio': 'feito', 'dizer.participio': 'dito', 'ver.participio': 'visto', 'vir.participio': 'vindo',
  'vir.gerundio': 'vindo', 'pôr.participio': 'posto', 'pôr.gerundio': 'pondo', 'compor.participio': 'composto',
  'abrir.participio': 'aberto', 'escrever.participio': 'escrito', 'cobrir.participio': 'coberto',
  'descobrir.participio': 'descoberto', 'ganhar.participio': 'ganho', 'gastar.participio': 'gasto',
  'pagar.participio': 'pago', 'aceitar.participio': 'aceitado', 'sair.participio': 'saído', 'sair.gerundio': 'saindo',
  'incluir.participio': 'incluído', 'construir.participio': 'construído', 'doer.participio': 'doído',
  'ler.participio': 'lido', 'ler.gerundio': 'lendo', 'ir.gerundio': 'indo', 'ser.participio': 'sido',
  'levantar-se.gerundio': 'levantando-se', 'levantar-se.participio': 'levantado', 'prever.participio': 'previsto',
};

// expected alternatives: [verb, tense, person, form]
const alts = [
  ['falar', 'maisQuePerfeito', 0, 'falara'],
  ['falar', 'maisQuePerfeito', 3, 'faláramos'],
  ['comer', 'maisQuePerfeito', 4, 'comêreis'],
  ['ser', 'maisQuePerfeito', 3, 'fôramos'],
  ['fazer', 'maisQuePerfeito', 3, 'fizéramos'],
  ['falar', 'maisQuePerfeito', 0, 'havia falado'],
  ['ganhar', 'perfeitoComposto', 0, 'tenho ganhado'],
  ['aceitar', 'perfeitoComposto', 2, 'tem aceito'],
  ['entregar', 'maisQuePerfeito', 0, 'tinha entregue'],
  ['fazer', 'imperativo', 1, 'faze'],
  ['dizer', 'imperativo', 1, 'dize'],
  ['haver', 'presente', 3, 'hemos'],
  ['levantar-se', 'presente', 0, 'levanto-me'],
  ['levantar-se', 'presente', 3, 'levantamo-nos'],
  ['levantar-se', 'futuro', 0, 'levantar-me-ei'],
  ['levantar-se', 'condicional', 2, 'levantar-se-ia'],
  ['levantar-se', 'perfeitoComposto', 0, 'me tenho levantado'],
  ['levantar-se', 'perfeitoComposto', 0, 'tenho-me levantado'],
  ['levantar-se', 'maisQuePerfeito', 0, 'me levantara'],
  ['levantar-se', 'infinitivoPessoal', 3, 'levantarmo-nos'],
  ['levantar-se', 'imperativo', 2, 'se levante'],
];

// naive (pure regular pattern, db = {})
const naive = {
  ficar: { preteritoPerfeito: 'ficei ficaste ficou ficamos ficastes ficaram', subjuntivoPresente: 'fice fices fice ficemos ficeis ficem' },
  conhecer: { presente: 'conheco conheces conhece conhecemos conheceis conhecem' },
  sair: { presente: 'sao saes sae saimos sais saem', preteritoPerfeito: 'sai saiste saiu saimos saistes sairam' },
  passear: { presente: 'passeo passeas passea passeamos passeais passeam' },
  seguir: { presente: 'seguo segues segue seguimos seguis seguem' },
  ter: { presente: 'to tes te temos teis tem' },
  'levantar-se': { presente: 'me levanto|te levantas|se levanta|nos levantamos|vos levantais|se levantam' },
};

let fail = 0, total = 0;
const parse = (exp) => (exp.includes('|') ? exp.split('|') : exp.split(' ')).map((x) => (x === '-' ? null : x));
function check(label, got, exp) {
  total++;
  if (JSON.stringify(got) !== JSON.stringify(exp)) {
    fail++;
    console.log(`✗ ${label}\n   expected: ${[].concat(exp).join(', ')}\n   got:      ${[].concat(got).join(', ')}`);
  }
}

for (const [verb, tenses] of Object.entries(cases)) {
  const r = C.conjugate(verb, V);
  if (!r) { total++; fail++; console.log('✗ no result for', verb); continue; }
  for (const [tense, exp] of Object.entries(tenses)) check(`${verb} ${tense}`, r.tenses[tense], parse(exp));
}
for (const [k, exp] of Object.entries(extra)) {
  const i = k.lastIndexOf('.');
  check(k, C.conjugate(k.slice(0, i), V)[k.slice(i + 1)], exp);
}
for (const [verb, tense, p, form] of alts) {
  const a = ((C.conjugate(verb, V).alternatives[tense] || [])[p]) || [];
  total++;
  if (!a.includes(form)) { fail++; console.log(`✗ alternative ${verb} ${tense}[${p}] missing "${form}" (has: ${a.join(', ')})`); }
}
for (const [verb, tenses] of Object.entries(naive)) {
  const r = C.conjugate(verb, {}, { naive: true });
  for (const [tense, exp] of Object.entries(tenses)) check(`naive ${verb} ${tense}`, r.tenses[tense], parse(exp));
}

// unknown verbs: recognized and conjugated by rule
check('isInfinitive', ['falar', 'blogar', 'pôr', 'antepor', 'zoar-se', 'casa', 'feliz', 'levanto'].map(C.isInfinitive),
  [true, true, true, true, true, false, false, false]);
check('unknown -car', C.conjugate('blogar', V).tenses.preteritoPerfeito[0], 'bloguei');
check('unknown -ear', C.conjugate('golpear', V).tenses.presente[0], 'golpeio');
check('unknown -por', C.conjugate('antepor', V).tenses.presente.join(' '), 'anteponho antepões antepõe antepomos antepondes antepõem');
check('unknown known flag', C.conjugate('blogar', V).known, false);
check('isIrregular falar', C.isIrregular('falar', V), false);
check('isIrregular ter', C.isIrregular('ter', V), true);
check('isIrregular ficar', C.isIrregular('ficar', V), true);
check('isIrregular manter', C.isIrregular('manter', V), true);
check('grammarOf vestir-se', JSON.stringify([C.grammarOf('vestir-se', V).g.st, C.grammarOf('vestir-se', V).reflexive, C.grammarOf('vestir-se', V).cls]), '["i",true,"ir"]');
check('tense ids', C.TENSES.map((t) => t.id).join(','), 'presente,preteritoPerfeito,imperfeito,perfeitoComposto,maisQuePerfeito,futuro,futuroComposto,condicional,condicionalComposto,subjuntivoPresente,subjuntivoImperfeito,subjuntivoFuturo,infinitivoPessoal,imperativo,imperativoNegativo');
check('model verbs regular', C.MODEL_VERBS.map((v) => !!V[v] && !C.isIrregular(v, V)).join(), 'true,true,true');

// every database verb must conjugate without errors; naive mode must work for each pattern
for (const inf of Object.keys(V)) {
  total++;
  const r = C.conjugate(inf, V), n = C.conjugate(inf, {}, { naive: true });
  const bad = (x) => !x || C.TENSES.some((t) => {
    const a = x.tenses[t.id];
    return !a || a.length !== 6 || a.some((f, i) => (f == null ? !(i === 0 && C.IMP_TENSES.includes(t.id)) : /undefined|null/.test(f)));
  });
  if (bad(r) || bad(n) || !V[inf].en || Object.keys(V[inf]).includes('de')) { fail++; console.log('✗ database verb broken:', inf); }
}
console.log(`\n${total - fail}/${total} tests passed (${Object.keys(V).length} verbs)`);
process.exit(fail ? 1 : 0);
