// Run with: node test/conjugate-it.test.js
const C = require('../js/it/conjugate.js');
const V = require('../js/it/verbs.js');

// Forms separated by spaces, or by '|' when forms contain spaces; '-' = null
const cases = {
  // ——— Regular models ———
  parlare: {
    presente: 'parlo parli parla parliamo parlate parlano',
    passatoProssimo: 'ho parlato|hai parlato|ha parlato|abbiamo parlato|avete parlato|hanno parlato',
    imperfetto: 'parlavo parlavi parlava parlavamo parlavate parlavano',
    trapassatoProssimo: 'avevo parlato|avevi parlato|aveva parlato|avevamo parlato|avevate parlato|avevano parlato',
    passatoRemoto: 'parlai parlasti parlò parlammo parlaste parlarono',
    futuro: 'parlerò parlerai parlerà parleremo parlerete parleranno',
    futuroAnteriore: 'avrò parlato|avrai parlato|avrà parlato|avremo parlato|avrete parlato|avranno parlato',
    condizionale: 'parlerei parleresti parlerebbe parleremmo parlereste parlerebbero',
    condizionalePassato: 'avrei parlato|avresti parlato|avrebbe parlato|avremmo parlato|avreste parlato|avrebbero parlato',
    congiuntivoPresente: 'parli parli parli parliamo parliate parlino',
    congiuntivoImperfetto: 'parlassi parlassi parlasse parlassimo parlaste parlassero',
    congiuntivoPassato: 'abbia parlato|abbia parlato|abbia parlato|abbiamo parlato|abbiate parlato|abbiano parlato',
    congiuntivoTrapassato: 'avessi parlato|avessi parlato|avesse parlato|avessimo parlato|aveste parlato|avessero parlato',
    imperativo: '- parla parli parliamo parlate parlino',
    imperativoNegativo: '-|non parlare|non parli|non parliamo|non parlate|non parlino',
  },
  credere: {
    presente: 'credo credi crede crediamo credete credono',
    imperfetto: 'credevo credevi credeva credevamo credevate credevano',
    passatoRemoto: 'credei credesti credé credemmo credeste crederono',
    futuro: 'crederò crederai crederà crederemo crederete crederanno',
    condizionale: 'crederei crederesti crederebbe crederemmo credereste crederebbero',
    congiuntivoPresente: 'creda creda creda crediamo crediate credano',
    congiuntivoImperfetto: 'credessi credessi credesse credessimo credeste credessero',
    imperativo: '- credi creda crediamo credete credano',
    passatoProssimo: 'ho creduto|hai creduto|ha creduto|abbiamo creduto|avete creduto|hanno creduto',
  },
  dormire: {
    presente: 'dormo dormi dorme dormiamo dormite dormono',
    imperfetto: 'dormivo dormivi dormiva dormivamo dormivate dormivano',
    passatoRemoto: 'dormii dormisti dormì dormimmo dormiste dormirono',
    futuro: 'dormirò dormirai dormirà dormiremo dormirete dormiranno',
    congiuntivoPresente: 'dorma dorma dorma dormiamo dormiate dormano',
    congiuntivoImperfetto: 'dormissi dormissi dormisse dormissimo dormiste dormissero',
    imperativo: '- dormi dorma dormiamo dormite dormano',
    imperativoNegativo: '-|non dormire|non dorma|non dormiamo|non dormite|non dormano',
  },
  capire: {
    presente: 'capisco capisci capisce capiamo capite capiscono',
    congiuntivoPresente: 'capisca capisca capisca capiamo capiate capiscano',
    imperativo: '- capisci capisca capiamo capite capiscano',
    passatoRemoto: 'capii capisti capì capimmo capiste capirono',
    futuro: 'capirò capirai capirà capiremo capirete capiranno',
  },
  finire: { presente: 'finisco finisci finisce finiamo finite finiscono', imperativo: '- finisci finisca finiamo finite finiscano' },
  preferire: { presente: 'preferisco preferisci preferisce preferiamo preferite preferiscono' },
  partire: {
    presente: 'parto parti parte partiamo partite partono',
    passatoProssimo: 'sono partito|sei partito|è partito|siamo partiti|siete partiti|sono partiti',
  },

  // ——— Spelling rules ———
  cercare: {
    presente: 'cerco cerchi cerca cerchiamo cercate cercano',
    futuro: 'cercherò cercherai cercherà cercheremo cercherete cercheranno',
    condizionale: 'cercherei cercheresti cercherebbe cercheremmo cerchereste cercherebbero',
    congiuntivoPresente: 'cerchi cerchi cerchi cerchiamo cerchiate cerchino',
    imperativo: '- cerca cerchi cerchiamo cercate cerchino',
  },
  pagare: {
    presente: 'pago paghi paga paghiamo pagate pagano',
    futuro: 'pagherò pagherai pagherà pagheremo pagherete pagheranno',
    congiuntivoPresente: 'paghi paghi paghi paghiamo paghiate paghino',
  },
  giocare: { presente: 'gioco giochi gioca giochiamo giocate giocano' },
  spiegare: { futuro: 'spiegherò spiegherai spiegherà spiegheremo spiegherete spiegheranno' },
  mangiare: {
    presente: 'mangio mangi mangia mangiamo mangiate mangiano',
    futuro: 'mangerò mangerai mangerà mangeremo mangerete mangeranno',
    congiuntivoPresente: 'mangi mangi mangi mangiamo mangiate mangino',
    imperativo: '- mangia mangi mangiamo mangiate mangino',
    congiuntivoImperfetto: 'mangiassi mangiassi mangiasse mangiassimo mangiaste mangiassero',
  },
  cominciare: {
    presente: 'comincio cominci comincia cominciamo cominciate cominciano',
    futuro: 'comincerò comincerai comincerà cominceremo comincerete cominceranno',
  },
  lasciare: {
    presente: 'lascio lasci lascia lasciamo lasciate lasciano',
    condizionale: 'lascerei lasceresti lascerebbe lasceremmo lascereste lascerebbero',
    congiuntivoPresente: 'lasci lasci lasci lasciamo lasciate lascino',
  },
  viaggiare: { futuro: 'viaggerò viaggerai viaggerà viaggeremo viaggerete viaggeranno' },
  studiare: {
    presente: 'studio studi studia studiamo studiate studiano',
    futuro: 'studierò studierai studierà studieremo studierete studieranno',
    congiuntivoPresente: 'studi studi studi studiamo studiate studino',
  },
  sbagliare: { presente: 'sbaglio sbagli sbaglia sbagliamo sbagliate sbagliano', futuro: 'sbaglierò sbaglierai sbaglierà sbaglieremo sbaglierete sbaglieranno' },
  cambiare: { presente: 'cambio cambi cambia cambiamo cambiate cambiano', futuro: 'cambierò cambierai cambierà cambieremo cambierete cambieranno' },
  sciare: {
    presente: 'scio scii scia sciamo sciate sciano',
    futuro: 'scierò scierai scierà scieremo scierete scieranno',
    congiuntivoPresente: 'scii scii scii sciamo sciate sciino',
    imperativo: '- scia scii sciamo sciate sciino',
  },
  inviare: {
    presente: 'invio invii invia inviamo inviate inviano',
    futuro: 'invierò invierai invierà invieremo invierete invieranno',
    congiuntivoPresente: 'invii invii invii inviamo inviate inviino',
  },
  vincere: {
    presente: 'vinco vinci vince vinciamo vincete vincono',
    passatoRemoto: 'vinsi vincesti vinse vincemmo vinceste vinsero',
    congiuntivoPresente: 'vinca vinca vinca vinciamo vinciate vincano',
    passatoProssimo: 'ho vinto|hai vinto|ha vinto|abbiamo vinto|avete vinto|hanno vinto',
  },
  leggere: {
    presente: 'leggo leggi legge leggiamo leggete leggono',
    passatoRemoto: 'lessi leggesti lesse leggemmo leggeste lessero',
    congiuntivoPresente: 'legga legga legga leggiamo leggiate leggano',
    imperativo: '- leggi legga leggiamo leggete leggano',
  },
  conoscere: {
    presente: 'conosco conosci conosce conosciamo conoscete conoscono',
    passatoRemoto: 'conobbi conoscesti conobbe conoscemmo conosceste conobbero',
    passatoProssimo: 'ho conosciuto|hai conosciuto|ha conosciuto|abbiamo conosciuto|avete conosciuto|hanno conosciuto',
  },

  // ——— Irregular verbs ———
  essere: {
    presente: 'sono sei è siamo siete sono',
    passatoProssimo: 'sono stato|sei stato|è stato|siamo stati|siete stati|sono stati',
    imperfetto: 'ero eri era eravamo eravate erano',
    passatoRemoto: 'fui fosti fu fummo foste furono',
    futuro: 'sarò sarai sarà saremo sarete saranno',
    condizionale: 'sarei saresti sarebbe saremmo sareste sarebbero',
    congiuntivoPresente: 'sia sia sia siamo siate siano',
    congiuntivoImperfetto: 'fossi fossi fosse fossimo foste fossero',
    imperativo: '- sii sia siamo siate siano',
    imperativoNegativo: '-|non essere|non sia|non siamo|non siate|non siano',
  },
  avere: {
    presente: 'ho hai ha abbiamo avete hanno',
    passatoProssimo: 'ho avuto|hai avuto|ha avuto|abbiamo avuto|avete avuto|hanno avuto',
    imperfetto: 'avevo avevi aveva avevamo avevate avevano',
    passatoRemoto: 'ebbi avesti ebbe avemmo aveste ebbero',
    futuro: 'avrò avrai avrà avremo avrete avranno',
    condizionale: 'avrei avresti avrebbe avremmo avreste avrebbero',
    congiuntivoPresente: 'abbia abbia abbia abbiamo abbiate abbiano',
    congiuntivoImperfetto: 'avessi avessi avesse avessimo aveste avessero',
    imperativo: '- abbi abbia abbiamo abbiate abbiano',
  },
  andare: {
    presente: 'vado vai va andiamo andate vanno',
    passatoProssimo: 'sono andato|sei andato|è andato|siamo andati|siete andati|sono andati',
    trapassatoProssimo: 'ero andato|eri andato|era andato|eravamo andati|eravate andati|erano andati',
    passatoRemoto: 'andai andasti andò andammo andaste andarono',
    futuro: 'andrò andrai andrà andremo andrete andranno',
    condizionale: 'andrei andresti andrebbe andremmo andreste andrebbero',
    congiuntivoPresente: 'vada vada vada andiamo andiate vadano',
    congiuntivoPassato: 'sia andato|sia andato|sia andato|siamo andati|siate andati|siano andati',
    imperativo: "- va' vada andiamo andate vadano",
    imperativoNegativo: '-|non andare|non vada|non andiamo|non andate|non vadano',
  },
  fare: {
    presente: 'faccio fai fa facciamo fate fanno',
    imperfetto: 'facevo facevi faceva facevamo facevate facevano',
    passatoRemoto: 'feci facesti fece facemmo faceste fecero',
    futuro: 'farò farai farà faremo farete faranno',
    congiuntivoPresente: 'faccia faccia faccia facciamo facciate facciano',
    congiuntivoImperfetto: 'facessi facessi facesse facessimo faceste facessero',
    imperativo: "- fa' faccia facciamo fate facciano",
    passatoProssimo: 'ho fatto|hai fatto|ha fatto|abbiamo fatto|avete fatto|hanno fatto',
  },
  dare: {
    presente: 'do dai dà diamo date danno',
    passatoRemoto: 'diedi desti diede demmo deste diedero',
    futuro: 'darò darai darà daremo darete daranno',
    congiuntivoPresente: 'dia dia dia diamo diate diano',
    congiuntivoImperfetto: 'dessi dessi desse dessimo deste dessero',
    imperativo: "- da' dia diamo date diano",
  },
  stare: {
    presente: 'sto stai sta stiamo state stanno',
    passatoProssimo: 'sono stato|sei stato|è stato|siamo stati|siete stati|sono stati',
    passatoRemoto: 'stetti stesti stette stemmo steste stettero',
    futuro: 'starò starai starà staremo starete staranno',
    congiuntivoPresente: 'stia stia stia stiamo stiate stiano',
    congiuntivoImperfetto: 'stessi stessi stesse stessimo steste stessero',
    imperativo: "- sta' stia stiamo state stiano",
  },
  dire: {
    presente: 'dico dici dice diciamo dite dicono',
    imperfetto: 'dicevo dicevi diceva dicevamo dicevate dicevano',
    passatoRemoto: 'dissi dicesti disse dicemmo diceste dissero',
    futuro: 'dirò dirai dirà diremo direte diranno',
    congiuntivoPresente: 'dica dica dica diciamo diciate dicano',
    congiuntivoImperfetto: 'dicessi dicessi dicesse dicessimo diceste dicessero',
    imperativo: "- di' dica diciamo dite dicano",
    passatoProssimo: 'ho detto|hai detto|ha detto|abbiamo detto|avete detto|hanno detto',
  },
  venire: {
    presente: 'vengo vieni viene veniamo venite vengono',
    passatoProssimo: 'sono venuto|sei venuto|è venuto|siamo venuti|siete venuti|sono venuti',
    passatoRemoto: 'venni venisti venne venimmo veniste vennero',
    futuro: 'verrò verrai verrà verremo verrete verranno',
    condizionale: 'verrei verresti verrebbe verremmo verreste verrebbero',
    congiuntivoPresente: 'venga venga venga veniamo veniate vengano',
    imperativo: '- vieni venga veniamo venite vengano',
  },
  tenere: {
    presente: 'tengo tieni tiene teniamo tenete tengono',
    passatoRemoto: 'tenni tenesti tenne tenemmo teneste tennero',
    futuro: 'terrò terrai terrà terremo terrete terranno',
    congiuntivoPresente: 'tenga tenga tenga teniamo teniate tengano',
    imperativo: '- tieni tenga teniamo tenete tengano',
  },
  uscire: {
    presente: 'esco esci esce usciamo uscite escono',
    congiuntivoPresente: 'esca esca esca usciamo usciate escano',
    imperativo: '- esci esca usciamo uscite escano',
    passatoProssimo: 'sono uscito|sei uscito|è uscito|siamo usciti|siete usciti|sono usciti',
    futuro: 'uscirò uscirai uscirà usciremo uscirete usciranno',
  },
  riuscire: { presente: 'riesco riesci riesce riusciamo riuscite riescono', passatoProssimo: 'sono riuscito|sei riuscito|è riuscito|siamo riusciti|siete riusciti|sono riusciti' },
  potere: {
    presente: 'posso puoi può possiamo potete possono',
    futuro: 'potrò potrai potrà potremo potrete potranno',
    condizionale: 'potrei potresti potrebbe potremmo potreste potrebbero',
    congiuntivoPresente: 'possa possa possa possiamo possiate possano',
    passatoProssimo: 'ho potuto|hai potuto|ha potuto|abbiamo potuto|avete potuto|hanno potuto',
  },
  volere: {
    presente: 'voglio vuoi vuole vogliamo volete vogliono',
    passatoRemoto: 'volli volesti volle volemmo voleste vollero',
    futuro: 'vorrò vorrai vorrà vorremo vorrete vorranno',
    condizionale: 'vorrei vorresti vorrebbe vorremmo vorreste vorrebbero',
    congiuntivoPresente: 'voglia voglia voglia vogliamo vogliate vogliano',
  },
  dovere: {
    presente: 'devo devi deve dobbiamo dovete devono',
    futuro: 'dovrò dovrai dovrà dovremo dovrete dovranno',
    condizionale: 'dovrei dovresti dovrebbe dovremmo dovreste dovrebbero',
    congiuntivoPresente: 'debba debba debba dobbiamo dobbiate debbano',
  },
  sapere: {
    presente: 'so sai sa sappiamo sapete sanno',
    passatoRemoto: 'seppi sapesti seppe sapemmo sapeste seppero',
    futuro: 'saprò saprai saprà sapremo saprete sapranno',
    congiuntivoPresente: 'sappia sappia sappia sappiamo sappiate sappiano',
    imperativo: '- sappi sappia sappiamo sappiate sappiano',
  },
  bere: {
    presente: 'bevo bevi beve beviamo bevete bevono',
    imperfetto: 'bevevo bevevi beveva bevevamo bevevate bevevano',
    passatoRemoto: 'bevvi bevesti bevve bevemmo beveste bevvero',
    futuro: 'berrò berrai berrà berremo berrete berranno',
    congiuntivoPresente: 'beva beva beva beviamo beviate bevano',
    congiuntivoImperfetto: 'bevessi bevessi bevesse bevessimo beveste bevessero',
    passatoProssimo: 'ho bevuto|hai bevuto|ha bevuto|abbiamo bevuto|avete bevuto|hanno bevuto',
  },
  rimanere: {
    presente: 'rimango rimani rimane rimaniamo rimanete rimangono',
    passatoProssimo: 'sono rimasto|sei rimasto|è rimasto|siamo rimasti|siete rimasti|sono rimasti',
    passatoRemoto: 'rimasi rimanesti rimase rimanemmo rimaneste rimasero',
    futuro: 'rimarrò rimarrai rimarrà rimarremo rimarrete rimarranno',
    congiuntivoPresente: 'rimanga rimanga rimanga rimaniamo rimaniate rimangano',
  },
  salire: {
    presente: 'salgo sali sale saliamo salite salgono',
    congiuntivoPresente: 'salga salga salga saliamo saliate salgano',
    passatoProssimo: 'sono salito|sei salito|è salito|siamo saliti|siete saliti|sono saliti',
  },
  scegliere: {
    presente: 'scelgo scegli sceglie scegliamo scegliete scelgono',
    passatoRemoto: 'scelsi scegliesti scelse scegliemmo sceglieste scelsero',
    congiuntivoPresente: 'scelga scelga scelga scegliamo scegliate scelgano',
    imperativo: '- scegli scelga scegliamo scegliete scelgano',
    passatoProssimo: 'ho scelto|hai scelto|ha scelto|abbiamo scelto|avete scelto|hanno scelto',
  },
  togliere: { presente: 'tolgo togli toglie togliamo togliete tolgono', passatoRemoto: 'tolsi togliesti tolse togliemmo toglieste tolsero' },
  porre: {
    presente: 'pongo poni pone poniamo ponete pongono',
    imperfetto: 'ponevo ponevi poneva ponevamo ponevate ponevano',
    passatoRemoto: 'posi ponesti pose ponemmo poneste posero',
    futuro: 'porrò porrai porrà porremo porrete porranno',
    congiuntivoPresente: 'ponga ponga ponga poniamo poniate pongano',
    imperativo: '- poni ponga poniamo ponete pongano',
  },
  proporre: {
    presente: 'propongo proponi propone proponiamo proponete propongono',
    passatoRemoto: 'proposi proponesti propose proponemmo proponeste proposero',
    futuro: 'proporrò proporrai proporrà proporremo proporrete proporranno',
    passatoProssimo: 'ho proposto|hai proposto|ha proposto|abbiamo proposto|avete proposto|hanno proposto',
    imperativoNegativo: '-|non proporre|non proponga|non proponiamo|non proponete|non propongano',
  },
  tradurre: {
    presente: 'traduco traduci traduce traduciamo traducete traducono',
    imperfetto: 'traducevo traducevi traduceva traducevamo traducevate traducevano',
    passatoRemoto: 'tradussi traducesti tradusse traducemmo traduceste tradussero',
    futuro: 'tradurrò tradurrai tradurrà tradurremo tradurrete tradurranno',
    congiuntivoPresente: 'traduca traduca traduca traduciamo traduciate traducano',
    congiuntivoImperfetto: 'traducessi traducessi traducesse traducessimo traduceste traducessero',
    passatoProssimo: 'ho tradotto|hai tradotto|ha tradotto|abbiamo tradotto|avete tradotto|hanno tradotto',
    imperativoNegativo: '-|non tradurre|non traduca|non traduciamo|non traducete|non traducano',
  },
  produrre: { presente: 'produco produci produce produciamo producete producono', passatoRemoto: 'produssi producesti produsse producemmo produceste produssero' },
  condurre: { futuro: 'condurrò condurrai condurrà condurremo condurrete condurranno' },
  trarre: {
    presente: 'traggo trai trae traiamo traete traggono',
    imperfetto: 'traevo traevi traeva traevamo traevate traevano',
    passatoRemoto: 'trassi traesti trasse traemmo traeste trassero',
    futuro: 'trarrò trarrai trarrà trarremo trarrete trarranno',
    congiuntivoPresente: 'tragga tragga tragga traiamo traiate traggano',
    passatoProssimo: 'ho tratto|hai tratto|ha tratto|abbiamo tratto|avete tratto|hanno tratto',
  },
  distrarre: { presente: 'distraggo distrai distrae distraiamo distraete distraggono' },
  morire: {
    presente: 'muoio muori muore moriamo morite muoiono',
    congiuntivoPresente: 'muoia muoia muoia moriamo moriate muoiano',
    passatoRemoto: 'morii moristi morì morimmo moriste morirono',
    passatoProssimo: 'sono morto|sei morto|è morto|siamo morti|siete morti|sono morti',
  },
  piacere: {
    presente: 'piaccio piaci piace piacciamo piacete piacciono',
    passatoRemoto: 'piacqui piacesti piacque piacemmo piaceste piacquero',
    congiuntivoPresente: 'piaccia piaccia piaccia piacciamo piacciate piacciano',
    passatoProssimo: 'sono piaciuto|sei piaciuto|è piaciuto|siamo piaciuti|siete piaciuti|sono piaciuti',
  },
  sedere: {
    presente: 'siedo siedi siede sediamo sedete siedono',
    congiuntivoPresente: 'sieda sieda sieda sediamo sediate siedano',
    imperativo: '- siedi sieda sediamo sedete siedano',
  },
  vedere: {
    presente: 'vedo vedi vede vediamo vedete vedono',
    passatoRemoto: 'vidi vedesti vide vedemmo vedeste videro',
    futuro: 'vedrò vedrai vedrà vedremo vedrete vedranno',
    passatoProssimo: 'ho visto|hai visto|ha visto|abbiamo visto|avete visto|hanno visto',
  },
  prevedere: { futuro: 'prevedrò prevedrai prevedrà prevedremo prevedrete prevedranno', passatoRemoto: 'previdi prevedesti previde prevedemmo prevedeste previdero' },
  nascere: {
    passatoRemoto: 'nacqui nascesti nacque nascemmo nasceste nacquero',
    passatoProssimo: 'sono nato|sei nato|è nato|siamo nati|siete nati|sono nati',
  },
  mettere: {
    passatoRemoto: 'misi mettesti mise mettemmo metteste misero',
    passatoProssimo: 'ho messo|hai messo|ha messo|abbiamo messo|avete messo|hanno messo',
  },
  permettere: { passatoRemoto: 'permisi permettesti permise permettemmo permetteste permisero' },
  prendere: {
    passatoRemoto: 'presi prendesti prese prendemmo prendeste presero',
    passatoProssimo: 'ho preso|hai preso|ha preso|abbiamo preso|avete preso|hanno preso',
  },
  comprendere: { passatoProssimo: 'ho compreso|hai compreso|ha compreso|abbiamo compreso|avete compreso|hanno compreso' },
  chiudere: { passatoRemoto: 'chiusi chiudesti chiuse chiudemmo chiudeste chiusero' },
  rispondere: { passatoRemoto: 'risposi rispondesti rispose rispondemmo rispondeste risposero' },
  scrivere: {
    passatoRemoto: 'scrissi scrivesti scrisse scrivemmo scriveste scrissero',
    passatoProssimo: 'ho scritto|hai scritto|ha scritto|abbiamo scritto|avete scritto|hanno scritto',
  },
  vivere: {
    passatoRemoto: 'vissi vivesti visse vivemmo viveste vissero',
    futuro: 'vivrò vivrai vivrà vivremo vivrete vivranno',
    passatoProssimo: 'ho vissuto|hai vissuto|ha vissuto|abbiamo vissuto|avete vissuto|hanno vissuto',
  },
  correre: {
    passatoRemoto: 'corsi corresti corse corremmo correste corsero',
    passatoProssimo: 'ho corso|hai corso|ha corso|abbiamo corso|avete corso|hanno corso',
  },
  perdere: { passatoRemoto: 'persi perdesti perse perdemmo perdeste persero' },
  decidere: { passatoRemoto: 'decisi decidesti decise decidemmo decideste decisero' },
  rompere: {
    passatoRemoto: 'ruppi rompesti ruppe rompemmo rompeste ruppero',
    passatoProssimo: 'ho rotto|hai rotto|ha rotto|abbiamo rotto|avete rotto|hanno rotto',
  },
  spegnere: {
    presente: 'spengo spegni spegne spegniamo spegnete spengono',
    passatoRemoto: 'spensi spegnesti spense spegnemmo spegneste spensero',
    congiuntivoPresente: 'spenga spenga spenga spegniamo spegniate spengano',
  },
  cuocere: {
    presente: 'cuocio cuoci cuoce cuociamo cuocete cuociono',
    congiuntivoPresente: 'cuocia cuocia cuocia cuociamo cuociate cuociano',
    passatoProssimo: 'ho cotto|hai cotto|ha cotto|abbiamo cotto|avete cotto|hanno cotto',
  },
  piovere: { passatoProssimo: 'sono piovuto|sei piovuto|è piovuto|siamo piovuti|siete piovuti|sono piovuti' },
  cadere: {
    passatoRemoto: 'caddi cadesti cadde cademmo cadeste caddero',
    futuro: 'cadrò cadrai cadrà cadremo cadrete cadranno',
    passatoProssimo: 'sono caduto|sei caduto|è caduto|siamo caduti|siete caduti|sono caduti',
  },
  chiedere: { passatoRemoto: 'chiesi chiedesti chiese chiedemmo chiedeste chiesero' },
  crescere: { passatoRemoto: 'crebbi crescesti crebbe crescemmo cresceste crebbero' },
  valere: { presente: 'valgo vali vale valiamo valete valgono', futuro: 'varrò varrai varrà varremo varrete varranno' },
  ottenere: { presente: 'ottengo ottieni ottiene otteniamo ottenete ottengono', futuro: 'otterrò otterrai otterrà otterremo otterrete otterranno' },
  riempire: { presente: 'riempio riempi riempie riempiamo riempite riempiono', congiuntivoPresente: 'riempia riempia riempia riempiamo riempiate riempiano' },
  aprire: { passatoProssimo: 'ho aperto|hai aperto|ha aperto|abbiamo aperto|avete aperto|hanno aperto' },
  offrire: { passatoProssimo: 'ho offerto|hai offerto|ha offerto|abbiamo offerto|avete offerto|hanno offerto' },

  // ——— Reflexive verbs ———
  alzarsi: {
    presente: 'mi alzo|ti alzi|si alza|ci alziamo|vi alzate|si alzano',
    passatoProssimo: 'mi sono alzato|ti sei alzato|si è alzato|ci siamo alzati|vi siete alzati|si sono alzati',
    futuro: 'mi alzerò|ti alzerai|si alzerà|ci alzeremo|vi alzerete|si alzeranno',
    congiuntivoPresente: 'mi alzi|ti alzi|si alzi|ci alziamo|vi alziate|si alzino',
    condizionalePassato: 'mi sarei alzato|ti saresti alzato|si sarebbe alzato|ci saremmo alzati|vi sareste alzati|si sarebbero alzati',
    imperativo: '-|alzati|si alzi|alziamoci|alzatevi|si alzino',
    imperativoNegativo: '-|non alzarti|non si alzi|non alziamoci|non alzatevi|non si alzino',
  },
  mettersi: {
    presente: 'mi metto|ti metti|si mette|ci mettiamo|vi mettete|si mettono',
    passatoProssimo: 'mi sono messo|ti sei messo|si è messo|ci siamo messi|vi siete messi|si sono messi',
    imperativo: '-|mettiti|si metta|mettiamoci|mettetevi|si mettano',
  },
  sedersi: {
    presente: 'mi siedo|ti siedi|si siede|ci sediamo|vi sedete|si siedono',
    passatoProssimo: 'mi sono seduto|ti sei seduto|si è seduto|ci siamo seduti|vi siete seduti|si sono seduti',
    imperativo: '-|siediti|si sieda|sediamoci|sedetevi|si siedano',
    imperativoNegativo: '-|non sederti|non si sieda|non sediamoci|non sedetevi|non si siedano',
  },
  vestirsi: { presente: 'mi vesto|ti vesti|si veste|ci vestiamo|vi vestite|si vestono', imperativo: '-|vestiti|si vesta|vestiamoci|vestitevi|si vestano' },
  divertirsi: { passatoProssimo: 'mi sono divertito|ti sei divertito|si è divertito|ci siamo divertiti|vi siete divertiti|si sono divertiti' },
  trasferirsi: { presente: 'mi trasferisco|ti trasferisci|si trasferisce|ci trasferiamo|vi trasferite|si trasferiscono', imperativo: '-|trasferisciti|si trasferisca|trasferiamoci|trasferitevi|si trasferiscano' },
  sbrigarsi: { presente: 'mi sbrigo|ti sbrighi|si sbriga|ci sbrighiamo|vi sbrigate|si sbrigano', imperativo: '-|sbrigati|si sbrighi|sbrighiamoci|sbrigatevi|si sbrighino' },
  annoiarsi: { presente: 'mi annoio|ti annoi|si annoia|ci annoiamo|vi annoiate|si annoiano' },
  iscriversi: { passatoProssimo: 'mi sono iscritto|ti sei iscritto|si è iscritto|ci siamo iscritti|vi siete iscritti|si sono iscritti' },
  accorgersi: { passatoRemoto: 'mi accorsi|ti accorgesti|si accorse|ci accorgemmo|vi accorgeste|si accorsero', passatoProssimo: 'mi sono accorto|ti sei accorto|si è accorto|ci siamo accorti|vi siete accorti|si sono accorti' },
  muoversi: { imperativo: '-|muoviti|si muova|muoviamoci|muovetevi|si muovano' },
};

const extra = {
  'parlare.participio': 'parlato', 'parlare.gerundio': 'parlando', 'credere.participio': 'creduto', 'credere.gerundio': 'credendo',
  'dormire.participio': 'dormito', 'essere.participio': 'stato', 'essere.gerundio': 'essendo', 'fare.gerundio': 'facendo',
  'dire.gerundio': 'dicendo', 'bere.gerundio': 'bevendo', 'tradurre.gerundio': 'traducendo', 'porre.gerundio': 'ponendo',
  'trarre.gerundio': 'traendo', 'alzarsi.gerundio': 'alzandosi', 'alzarsi.participio': 'alzato', 'venire.participio': 'venuto',
  'piacere.participio': 'piaciuto', 'nascere.participio': 'nato', 'chiedere.participio': 'chiesto', 'scendere.participio': 'sceso',
  'esistere.participio': 'esistito', 'riempire.gerundio': 'riempiendo', 'mettersi.gerundio': 'mettendosi',
};

// Alternatives: [verb, tense, person, accepted form]
const altCases = [
  ['andare', 'passatoProssimo', 0, 'sono andata'], ['andare', 'passatoProssimo', 3, 'siamo andate'],
  ['andare', 'congiuntivoTrapassato', 5, 'fossero andate'], ['essere', 'passatoProssimo', 2, 'è stata'],
  ['alzarsi', 'passatoProssimo', 1, 'ti sei alzata'], ['alzarsi', 'passatoProssimo', 5, 'si sono alzate'],
  ['alzarsi', 'imperativoNegativo', 1, 'non ti alzare'], ['alzarsi', 'imperativoNegativo', 3, 'non ci alziamo'],
  ['alzarsi', 'imperativoNegativo', 4, 'non vi alzate'],
  ['andare', 'imperativo', 1, 'vai'], ['fare', 'imperativo', 1, 'fai'], ['dare', 'imperativo', 1, 'dai'], ['stare', 'imperativo', 1, 'stai'],
  ['dare', 'passatoRemoto', 0, 'detti'], ['dare', 'passatoRemoto', 5, 'dettero'],
  ['credere', 'passatoRemoto', 0, 'credetti'], ['credere', 'passatoRemoto', 2, 'credette'], ['credere', 'passatoRemoto', 5, 'credettero'],
  ['dovere', 'presente', 0, 'debbo'], ['dovere', 'presente', 5, 'debbono'],
  ['correre', 'passatoProssimo', 0, 'sono corso'], ['correre', 'passatoProssimo', 0, 'sono corsa'],
  ['salire', 'passatoProssimo', 0, 'ho salito'], ['passare', 'passatoProssimo', 3, 'abbiamo passato'],
  ['piovere', 'passatoProssimo', 2, 'ha piovuto'], ['vedere', 'passatoProssimo', 0, 'ho veduto'], ['perdere', 'passatoProssimo', 2, 'ha perduto'],
  ['arrivare', 'futuroAnteriore', 4, 'sarete arrivate'],
];
// Forms that must NOT be accepted
const notAlt = [
  ['parlare', 'passatoProssimo', 0, 'ho parlata'], ['andare', 'passatoProssimo', 0, 'ho andato'], ['alzarsi', 'passatoProssimo', 0, 'mi ho alzato'],
];

// Naive mode (db = {}): plain regular pattern without spelling rules or irregularities
const naiveCases = {
  cercare: { presente: 'cerco cerci cerca cerciamo cercate cercano', futuro: 'cercerò cercerai cercerà cerceremo cercerete cerceranno' },
  mangiare: { futuro: 'mangierò mangierai mangierà mangieremo mangierete mangieranno', presente: 'mangio mangii mangia mangiiamo mangiate mangiano' },
  capire: { presente: 'capo capi cape capiamo capite capono' },
  andare: { presente: 'ando andi anda andiamo andate andano', passatoProssimo: 'ho andato|hai andato|ha andato|abbiamo andato|avete andato|hanno andato' },
  essere: { presente: 'esso essi esse essiamo essete essono' },
  tradurre: { presente: 'traduco traduci traduce traduciamo traducete traducono', passatoRemoto: 'traducei traducesti traducé traducemmo traduceste traducerono' },
  porre: { presente: 'pono poni pone poniamo ponete ponono' },
  alzarsi: { presente: 'mi alzo|ti alzi|si alza|ci alziamo|vi alzate|si alzano', passatoProssimo: 'mi sono alzato|ti sei alzato|si è alzato|ci siamo alzati|vi siete alzati|si sono alzati' },
};

let fail = 0, total = 0;
const parse = (exp) => (exp.includes('|') ? exp.split('|') : exp.split(' ')).map((x) => (x === '-' ? null : x));
function check(label, got, expected) {
  total++;
  if (JSON.stringify(got) !== JSON.stringify(expected)) {
    fail++;
    console.log(`✗ ${label}\n   expected: ${JSON.stringify(expected)}\n   got:      ${JSON.stringify(got)}`);
  }
}

for (const [verb, tenses] of Object.entries(cases)) {
  const r = C.conjugate(verb, V);
  if (!r) { total++; fail++; console.log('✗ no result for', verb); continue; }
  for (const [tense, exp] of Object.entries(tenses)) check(`${verb} ${tense}`, r.tenses[tense], parse(exp));
}
for (const [k, exp] of Object.entries(extra)) {
  const [verb, field] = k.split('.');
  check(k, C.conjugate(verb, V)[field], exp);
}
for (const [verb, tense, p, form] of altCases) {
  const r = C.conjugate(verb, V);
  check(`alt ${verb} ${tense} ${p} ${form}`, (r.alternatives[tense][p] || []).includes(form), true);
}
for (const [verb, tense, p, form] of notAlt) {
  const r = C.conjugate(verb, V);
  check(`not ${verb} ${tense} ${p} ${form}`, r.tenses[tense][p] === form || r.alternatives[tense][p].includes(form), false);
}
for (const [verb, tenses] of Object.entries(naiveCases)) {
  const r = C.conjugate(verb, {}, { naive: true });
  for (const [tense, exp] of Object.entries(tenses)) check(`naive ${verb} ${tense}`, r.tenses[tense], parse(exp));
}

// isInfinitive, unknown verbs, isIrregular
for (const s of ['parlare', 'credere', 'dormire', 'tradurre', 'porre', 'trarre', 'alzarsi', 'mettersi', 'sedersi', 'tradursi', 'blablare', 'ricomporre']) {
  check(`isInfinitive ${s}`, C.isInfinitive(s), true);
}
for (const s of ['parlo', 'casa', 'ho parlato', 'alzati', '']) check(`!isInfinitive ${s}`, C.isInfinitive(s), false);
check('unknown blablare presente', C.conjugate('blablare', V).tenses.presente, parse('blablo blabli blabla blabliamo blablate blablano'));
check('unknown blablare known', C.conjugate('blablare', V).known, false);
check('unknown ricomporre (auto like porre)', C.conjugate('ricomporre', V).tenses.passatoProssimo[0], 'ho ricomposto');
check('unknown rimettere (auto like mettere)', C.conjugate('rimettere', V).tenses.passatoRemoto[0], 'rimisi');
check('unknown dedurre (-durre family)', C.conjugate('dedurre', V).tenses.passatoRemoto[2], 'dedusse');
check('isIrregular essere', C.isIrregular('essere', V), true);
check('isIrregular parlare', C.isIrregular('parlare', V), false);
check('isIrregular capire', C.isIrregular('capire', V), false);
check('isIrregular proporre', C.isIrregular('proporre', V), true);
check('isIrregular mettersi', C.isIrregular('mettersi', V), true);
check('isIrregular tradurre', C.isIrregular('tradurre', V), true);
check('grammarOf alzarsi', (({ base, reflexive, cls }) => ({ base, reflexive, cls }))(C.grammarOf('alzarsi', V)), { base: 'alzare', reflexive: true, cls: 'are' });
check('grammarOf tradurre cls', C.grammarOf('tradurre', V).cls, 'ere');
check('grammarOf capire isc', !!C.grammarOf('capire', V).g.isc, true);
check('stripAccents', C.stripAccents('parlerò più città'), 'parlero piu citta');
check('en', C.conjugate('parlare', V).en, 'to speak, to talk');
check('reflexive flag', C.conjugate('alzarsi', V).reflexive, true);

// API shape (docs/courses.md)
check('PERSONS', C.PERSONS, ['io', 'tu', 'lui/lei', 'noi', 'voi', 'loro']);
check('IMP_PERSONS', C.IMP_PERSONS, [null, 'tu', 'Lei', 'noi', 'voi', 'Loro']);
check('TENSES ids', C.TENSES.map((t) => t.id), ['presente', 'passatoProssimo', 'imperfetto', 'trapassatoProssimo', 'passatoRemoto', 'futuro',
  'futuroAnteriore', 'condizionale', 'condizionalePassato', 'congiuntivoPresente', 'congiuntivoImperfetto', 'congiuntivoPassato',
  'congiuntivoTrapassato', 'imperativo', 'imperativoNegativo']);
check('TENSES fields', C.TENSES.every((t) => t.name && t.short && t.en && t.mood), true);
check('COMPOUND', C.COMPOUND, ['passatoProssimo', 'trapassatoProssimo', 'futuroAnteriore', 'condizionalePassato', 'congiuntivoPassato', 'congiuntivoTrapassato']);
check('MODEL_VERBS regular', C.MODEL_VERBS.every((v) => V[v] && !C.isIrregular(v, V)), true);
check('DEFAULT_TENSES', C.DEFAULT_TENSES, ['presente', 'passatoProssimo', 'imperfetto']);

// Every database verb must conjugate cleanly, with alternatives in the right shape
for (const inf of Object.keys(V)) {
  const r = C.conjugate(inf, V);
  const naive = C.conjugate(inf, {}, { naive: true });
  total++;
  const bad = !r || !naive || !r.en || !C.isInfinitive(inf) ||
    C.TENSES.some(({ id }) => {
      const a = r.tenses[id], al = r.alternatives[id], n = naive.tenses[id];
      return !a || a.length !== 6 || !n || n.length !== 6 || !al || al.length !== 6 ||
        a.some((f, i) => (C.IMP_TENSES.includes(id) && i === 0 ? f !== null : !f || /undefined|null|NaN/.test(f))) ||
        al.some((x) => !Array.isArray(x) || x.some((f) => !f || /undefined|null/.test(f)));
    });
  if (bad) { fail++; console.log('✗ database verb broken:', inf); }
}

console.log(`\n${total - fail}/${total} tests passed`);
process.exit(fail ? 1 : 0);
