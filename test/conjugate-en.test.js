// Run with: node test/conjugate-en.test.js
const C = require('../js/en/conjugate.js');
const V = require('../js/en/verbs.js');
const G = require('../js/en/grammar.js');

let total = 0, fail = 0;
function check(name, got, want) {
  total++;
  if (got !== want) { fail++; console.log(`✗ ${name}\n   got:  ${got}\n   want: ${want}`); }
}

// Full expectation of all tenses from five basic forms (written independently of the engine)
function expectAll(base, s, past, pp, ing) {
  const be = ['am', 'are', 'is', 'are', 'are', 'are'];
  const was = ['was', 'were', 'was', 'were', 'were', 'were'];
  const six = (f) => [0, 1, 2, 3, 4, 5].map(f);
  return {
    presentSimple: six((i) => (i === 2 ? s : base)),
    presentContinuous: six((i) => `${be[i]} ${ing}`),
    presentPerfect: six((i) => `${i === 2 ? 'has' : 'have'} ${pp}`),
    pastSimple: six(() => past),
    pastContinuous: six((i) => `${was[i]} ${ing}`),
    pastPerfect: six(() => `had ${pp}`),
    future: six(() => `will ${base}`),
    goingTo: six((i) => `${be[i]} going to ${base}`),
    conditional: six(() => `would ${base}`),
    conditionalPerfect: six(() => `would have ${pp}`),
    imperative: [null, base, null, `let's ${base}`, base, null],
    imperativeNegative: [null, `don't ${base}`, null, `let's not ${base}`, `don't ${base}`, null],
  };
}

// base, 3rd sg, past, participle, -ing
const verbs = `
work works worked worked working
play plays played played playing
study studies studied studied studying
carry carries carried carried carrying
stop stops stopped stopped stopping
plan plans planned planned planning
prefer prefers preferred preferred preferring
admit admits admitted admitted admitting
visit visits visited visited visiting
open opens opened opened opening
listen listens listened listened listening
travel travels traveled traveled traveling
like likes liked liked liking
dance dances danced danced dancing
agree agrees agreed agreed agreeing
watch watches watched watched watching
wash washes washed washed washing
fix fixes fixed fixed fixing
die dies died died dying
tie ties tied tied tying
quit quits quit quit quitting
have has had had having
do does did done doing
go goes went gone going
get gets got gotten getting
make makes made made making
take takes took taken taking
come comes came come coming
see sees saw seen seeing
know knows knew known knowing
think thinks thought thought thinking
say says said said saying
give gives gave given giving
find finds found found finding
tell tells told told telling
become becomes became become becoming
leave leaves left left leaving
feel feels felt felt feeling
bring brings brought brought bringing
begin begins began begun beginning
keep keeps kept kept keeping
write writes wrote written writing
stand stands stood stood standing
hear hears heard heard hearing
let lets let let letting
mean means meant meant meaning
set sets set set setting
meet meets met met meeting
run runs ran run running
pay pays paid paid paying
sit sits sat sat sitting
speak speaks spoke spoken speaking
lie lies lay lain lying
lead leads led led leading
read reads read read reading
grow grows grew grown growing
lose loses lost lost losing
fall falls fell fallen falling
send sends sent sent sending
build builds built built building
understand understands understood understood understanding
draw draws drew drawn drawing
break breaks broke broken breaking
spend spends spent spent spending
cut cuts cut cut cutting
rise rises rose risen rising
drive drives drove driven driving
buy buys bought bought buying
wear wears wore worn wearing
choose chooses chose chosen choosing
eat eats ate eaten eating
drink drinks drank drunk drinking
swim swims swam swum swimming
fly flies flew flown flying
forget forgets forgot forgotten forgetting
forgive forgives forgave forgiven forgiving
catch catches caught caught catching
teach teaches taught taught teaching
win wins won won winning
hold holds held held holding
beat beats beat beaten beating
`.trim().split('\n');

for (const line of verbs) {
  const [b, s, p, pp, ing] = line.split(/\s+/);
  const r = C.conjugate(b, V);
  const want = expectAll(b, s, p, pp, ing);
  for (const t of C.TENSES) check(`${b} ${t.id}`, JSON.stringify(r.tenses[t.id]), JSON.stringify(want[t.id]));
  check(`${b} participle`, r.participio, pp);
  check(`${b} gerund`, r.gerundio, ing);
}

// ——— be ———
const be = C.conjugate('be', V);
check('be present', be.tenses.presentSimple.join('|'), 'am|are|is|are|are|are');
check('be past', be.tenses.pastSimple.join('|'), 'was|were|was|were|were|were');
check('be pres cont', be.tenses.presentContinuous.join('|'), 'am being|are being|is being|are being|are being|are being');
check('be perfect', be.tenses.presentPerfect.join('|'), 'have been|have been|has been|have been|have been|have been');
check('be going to', be.tenses.goingTo.join('|'), 'am going to be|are going to be|is going to be|are going to be|are going to be|are going to be');
check('be imperative', be.tenses.imperative.join('|'), '|be||let\'s be|be|');
check('be neg imp', be.tenses.imperativeNegative.join('|'), "|don't be||let's not be|don't be|");
check('be participle/gerund', be.participio + '/' + be.gerundio, 'been/being');

// ——— alternatives ———
check('learn alt past', JSON.stringify(C.conjugate('learn', V).alternatives.pastSimple[0]), '["learnt"]');
check('learn alt perfect', JSON.stringify(C.conjugate('learn', V).alternatives.presentPerfect[2]), '["has learnt"]');
check('get alt perfect', JSON.stringify(C.conjugate('get', V).alternatives.presentPerfect[0]), '["have got"]');
check('show', C.conjugate('show', V).tenses.pastSimple[0] + '/' + C.conjugate('show', V).participio, 'showed/shown');
check('show alt', JSON.stringify(C.conjugate('show', V).alternatives.presentPerfect[0]), '["have showed"]');
check('dream alt', JSON.stringify(C.conjugate('dream', V).alternatives.conditionalPerfect[3]), '["would have dreamt"]');
check('neg imp alt', JSON.stringify(C.conjugate('speak', V).alternatives.imperativeNegative[1]), '["do not speak"]');
check('plain verb no alt', JSON.stringify(C.conjugate('work', V).alternatives.pastSimple || null), 'null');

// ——— phrasal verbs ———
check('sit down', C.conjugate('sit down', V).tenses.presentContinuous[2], 'is sitting down');
check('look for', C.conjugate('look for', V).tenses.presentPerfect[2], 'has looked for');
check('turn off neg imp', C.conjugate('turn off', V).tenses.imperativeNegative[1], "don't turn off");
check('get up', C.conjugate('get up', V).tenses.presentSimple[2] + '/' + C.conjugate('get up', V).tenses.pastSimple[0] + '/' + C.conjugate('get up', V).participio + '/' + C.conjugate('get up', V).gerundio, 'gets up/got up/gotten up/getting up');
check('wake up', C.conjugate('wake up', V).tenses.pastSimple[0], 'woke up');
check('phrasal participle', C.conjugate('take off', V).participio, 'taken off');

// ——— unknown verbs follow the rules ———
const unk = (inf, t, i) => C.conjugate(inf, V).tenses[t][i];
check('unknown regular', unk('cook', 'pastSimple', 0), 'cooked');
check('unknown stem -y', unk('bury', 'presentSimple', 2), 'buries');
check('unknown doubling', unk('grab', 'presentContinuous', 0), 'am grabbing');
check('unknown no doubling', unk('suffer', 'pastSimple', 0), 'suffered');
check('unknown -e', unk('smile', 'presentContinuous', 2), 'is smiling');
check('unknown -x', unk('relax', 'presentSimple', 2), 'relaxes');
check('unknown known=false', String(C.conjugate('zoom', V).known), 'false');
check('known=true', String(C.conjugate('work', V).known), 'true');
check('meaning', C.conjugate('speak', V).en, 'hablar');

// ——— naive ———
const naive = (inf) => C.conjugate(inf, {}, { naive: true });
check('naive stop', naive('stop').tenses.pastSimple[0] + '/' + naive('stop').gerundio + '/' + naive('stop').tenses.presentSimple[2], 'stoped/stoping/stops');
check('naive study', naive('study').tenses.presentSimple[2] + '/' + naive('study').participio, 'studys/studyed');
check('naive speak', naive('speak').participio, 'speaked');
check('naive make', naive('make').gerundio, 'makeing');
check('naive be present', naive('be').tenses.presentSimple[2], 'bes');

// ——— helpers ———
check('isInfinitive speak', C.isInfinitive('speak'), true);
check('isInfinitive get up', C.isInfinitive('get up'), true);
check('isInfinitive Hello world', C.isInfinitive('hello world'), false);
check('isInfinitive digits', C.isInfinitive('a1b'), false);
check('isInfinitive empty', C.isInfinitive(''), false);
check('stripAccents apostrophe', C.stripAccents("Don’t"), 'dont');
check('stripAccents plain', C.stripAccents("don't"), 'dont');
check('isIrregular work', C.isIrregular('work', V), false);
check('isIrregular stop', C.isIrregular('stop', V), false);
check('isIrregular speak', C.isIrregular('speak', V), true);
check('isIrregular get up', C.isIrregular('get up', V), true);
check('isIrregular unknown', C.isIrregular('zoom', V), false);
check('grammarOf speak', JSON.stringify([C.grammarOf('speak', V).g.past, C.grammarOf('speak', V).reflexive, C.grammarOf('speak', V).cls]), '["spoke",false,"irregular"]');
check('grammarOf get up', C.grammarOf('get up', V).base + '/' + C.grammarOf('get up', V).g.past, 'get/got');
check('tense ids', C.TENSES.map((t) => t.id).join(','), 'presentSimple,presentContinuous,presentPerfect,pastSimple,pastContinuous,pastPerfect,future,goingTo,conditional,conditionalPerfect,imperative,imperativeNegative');
check('model verbs regular', C.MODEL_VERBS.map((v) => !!V[v] && !C.isIrregular(v, V)).join(), 'true,true,true');
check('defaults exist', C.DEFAULT_TENSES.every((id) => C.TENSES.some((t) => t.id === id)), true);
check('compound exist', C.COMPOUND.every((id) => C.TENSES.some((t) => t.id === id)), true);

// ——— groups ———
const grp = (v) => G.groupsOf(v, V, C);
check('groups cut', grp('cut').includes('irr-aaa'), true);
check('groups buy', ['irr-abb', 'irr-ought'].every((x) => grp('buy').includes(x)), true);
check('groups come', grp('come').includes('irr-aba'), true);
check('groups speak', grp('speak').includes('irr-abc'), true);
check('groups sing', grp('sing').includes('irr-iau'), true);
check('groups know', grp('know').includes('irr-ew'), true);
check('groups stop', grp('stop').join(), 'sp-dbl,reg-ed');
check('groups visit', grp('visit').join(), 'reg-ed');
check('groups study', grp('study').join(), 'sp-y,reg-ed');
check('groups watch', grp('watch').join(), 'sp-es,reg-ed');
check('groups lie', ['irr-abc', 'sp-ie'].every((x) => grp('lie').includes(x)), true);
check('groups be', grp('be').join(), 'be');
check('groups have', grp('have').includes('irr-3sg'), true);
check('groups learn', ['irr-abb', 'dual'].every((x) => grp('learn').includes(x)), true);
check('groups get up', grp('get up').includes('phrasal'), true);
check('groups unknown', grp('zoom').join(), 'reg-ed');
{
  const ids = new Set(G.GROUPS.map((g) => g.id));
  check('group ids unique', ids.size, G.GROUPS.length);
  for (const t of C.TENSES) {
    const info = G.TENSE_INFO[t.id];
    check(`TENSE_INFO ${t.id}`, !!(info && info.form && info.use && info.signal && info.examples.length), true);
    check(`TENSE_INFO groups ${t.id}`, info.groups.every((x) => ids.has(x)), true);
  }
  for (const g of G.GROUPS) {
    check(`group ${g.id} examples`, g.examples.every(([v, t]) => V[v] && C.TENSES.some((x) => x.id === t)), true);
    check(`group ${g.id} has members`, Object.keys(V).some((v) => G.groupsOf(v, V, C).includes(g.id)), true);
    const m = Object.keys(V).find((v) => G.groupsOf(v, V, C).includes(g.id));
    if (m && g.show) check(`group ${g.id} show`, typeof g.show(C.conjugate(m, V)), 'string');
  }
}

// every database verb must conjugate without errors; naive mode must work for each pattern
for (const inf of Object.keys(V)) {
  total++;
  const r = C.conjugate(inf, V), n = C.conjugate(inf, {}, { naive: true });
  const bad = (x) => !x || !x.participio || !x.gerundio || C.TENSES.some((t) => {
    const a = x.tenses[t.id];
    const isImp = C.IMP_TENSES.includes(t.id);
    return !a || a.length !== 6 || a.some((f, i) => (f == null ? !(isImp && C.IMP_PERSONS[i] == null) : /undefined|null|\s{2}/.test(f) || f !== f.trim()));
  });
  let groupsOk = true;
  try { groupsOk = G.groupsOf(inf, V, C).length > 0; } catch (e) { groupsOk = false; }
  if (bad(r) || bad(n) || !groupsOk || !V[inf].en || Object.keys(V[inf]).includes('de')) { fail++; console.log('✗ database verb broken:', inf); }
}
console.log(`\n${total - fail}/${total} tests passed (${Object.keys(V).length} verbs)`);
process.exit(fail ? 1 : 0);
