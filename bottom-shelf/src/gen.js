// Procedural generation: bar names, neighbourhoods, the starting layout,
// patrons, staff candidates and the nightly forecast.

import { ARCH, ARCH_IDS, ITEMS, PROBLEMS, ROLES, WEATHER, SPECIALS } from './defs.js';
import { canPlace, canPlaceWall, buildGrid, cellsFor, itemCells, wallFront } from './grid.js';

// ───────────────────────── names ─────────────────────────

const BAR_ADJ = ['Rusty', 'Soggy', 'Dented', 'Crooked', 'Sticky', 'Leaky', 'Wobbly', 'Greasy', 'Tipsy', 'Mangy', 'Flickering', 'Crusty',
  'Damp', 'Squeaky', 'Lopsided', 'Grumpy', 'Tarnished', 'Smoky', 'Chipped', 'Moldy', 'Drowsy', 'Feral'];
const BAR_NOUN = ['Pigeon', 'Anchor', 'Crown', 'Raccoon', 'Possum', 'Lantern', 'Hubcap', 'Mop', 'Gargoyle', 'Weasel', 'Bucket', 'Trombone',
  'Mule', 'Kettle', 'Goblet', 'Manhole', 'Ferret', 'Dumpster', 'Sock', 'Wizard', 'Barnacle', 'Traffic Cone', 'Toad', 'Spatula'];
const BAR_PLACE = ['Tavern', 'Taproom', 'Saloon', 'Tap', 'Lounge', 'Hole', 'Cellar', 'Arms'];
const OWNER_NAMES = ['Big Lou', 'Mama Cleo', 'Sal', 'Uncle Vern', 'Dolores', 'Fat Tony', 'Aunt Marge', 'Old Pete', 'Slim', 'Ruthie'];

export function genBarName(rng) {
  const r = rng.next();
  if (r < 0.55) return `The ${rng.pick(BAR_ADJ)} ${rng.pick(BAR_NOUN)}`;
  if (r < 0.75) {
    const a = rng.pick(BAR_NOUN);
    let b = rng.pick(BAR_NOUN);
    if (b === a) b = 'Sons';
    return `${a} & ${b}`;
  }
  if (r < 0.9) return `${rng.pick(OWNER_NAMES)}'s ${rng.pick(BAR_PLACE)}`;
  return `The ${rng.pick(BAR_NOUN)}'s ${rng.pick(['Elbow', 'Regret', 'Rest', 'Revenge', 'Nap', 'Secret'])}`;
}

const HOOD_A = ['Lower', 'East', 'Old', 'South', 'Outer', 'Little', 'Upper-Lower', 'Back'];
const HOOD_B = ['Grimsby', 'Rustwick', 'Sootfield', 'Mudport', 'Gutterton', 'Dankside', 'Pigeon Heights', 'Slagmoor', 'Bleakpoint', 'Dregs'];
const STREET = ['Mold', 'Rat', 'Sludge', 'Pothole', 'Dumpster', 'Siren', 'Puddle', 'Fog', 'Gravel', 'Scrap', 'Rust', 'Drizzle'];
const STREET_T = ['Street', 'Alley', 'Avenue', 'Lane', 'Row'];

export function genHood(rng) {
  return { name: `${rng.pick(HOOD_A)} ${rng.pick(HOOD_B)}`, street: `${rng.pick(STREET)} ${rng.pick(STREET_T)}` };
}

const FIRST = ['Gary', 'Dolores', 'Vince', 'Marge', 'Earl', 'Tammy', 'Hank', 'Rhonda', 'Lenny', 'Barb', 'Stu', 'Peggy', 'Mick', 'Doris', 'Clyde',
  'Sheila', 'Otis', 'Wanda', 'Rufus', 'Trish', 'Bernie', 'Kiki', 'Dmitri', 'Lupe', 'Amara', 'Jun', 'Priya', 'Kofi', 'Ingrid', 'Mateo',
  'Yusuf', 'Noor', 'Tevita', 'Saoirse', 'Hiro', 'Zola', 'Ansel', 'Bex', 'Cosmo', 'Fern'];
const LAST = ['Thunderbucket', 'McGillicuddy', 'Pickles', 'Vanderhoot', 'Bumbleton', 'Crumb', 'Fizzwater', 'Okonkwo-Sprout', 'Mudge', 'Wobbleton',
  'Gristle', 'Dunkwell', 'Featherstone', 'Mwangi', 'Castellano', 'Nakamura', 'Papadakis', 'O\'Malley', 'Snodgrass', 'Quibble', 'Hargreaves',
  'Bellweather', 'Tanaka-Plunk', 'Slocombe', 'Ruiz', 'Dragomir', 'Applewhite', 'Zubiri', 'Kowalczyk', 'Pemberton'];

const NAMES = {
  raccoons: () => ['Mr. Hugh Mann', 'Definitely One Guy', 'Norm L. Person', 'Tallman Coat', 'Guy Singular', 'Adult Stevens', 'Ray Coon (no relation)',
    'Sir Stacks-a-Lot', 'Bob Bob Bob', 'Human Jeff'],
  pigeon: () => ['Tony Two-Toes', 'Vinnie the Beak', 'Sal "Breadcrumbs" Coo', 'Frankie Feathers', 'Little Carmine', 'Paulie Statues', 'Big Wing Louie',
    'Gina the Squab', 'Johnny Ledges'],
  ghost: (r) => `${r.pick(['Late', 'The Late', 'Formerly', 'Dearly Departed', 'Spectral'])} ${r.pick(FIRST)}`,
  wizard: (r) => `${r.pick(['Mervin', 'Elspeth', 'Balthazar', 'Griselda', 'Thaddeus', 'Morwenna', 'Ignatius', 'Cordelia', 'Zebulon'])} the ${r.pick(['Adequate',
    'Mostly Harmless', 'Overdue', 'Damp', 'Uncalled-For', 'Mildly Great', 'Tenured', 'Perplexed', 'Loud', 'Punctual'])}`,
  alien: (r) => r.chance(0.3) ? `Kevin (${r.pick(['it\'s a common name on Zeta 9', 'no relation', 'the other one'])})`
    : `${r.pick(['Zblorp', 'Xyl\'thar', 'Qweeb', 'Vorpo', 'Glixx', 'Mmnnh', 'Tk-Tk', 'Oolu', 'Brenda'])} of ${r.pick(['Tau Ceti', 'Kepler-22b', 'the Crab Nebula',
      'Sector 7-G', 'Proxima B', 'the Big Purple One'])}`,
  robot: (r) => `${r.pick(['UNIT', 'MODEL', 'BX', 'SERVO', 'KRONK', 'TOAST-R'])}-${r.int(2, 99)} "${r.pick(['Steve', 'Debbie', 'Chad', 'Linda', 'Doug', 'Pam'])}"`,
  vampire: (r) => `${r.pick(['Count', 'Countess', 'Baron', 'Lady', 'Viscount'])} ${r.pick(['Vlad', 'Carmilla', 'Orlok', 'Lucretia', 'Sanguine', 'Mircalla', 'Ruthven'])} ${r.pick(['Tabsworth',
    'von Sipp', 'Nightcap', 'de Merlot', 'Bloodworth-Jones', 'the Unbilled'])}`,
  slime: (r) => r.pick(['Gloop', 'Blorp', 'Squidge', 'Mr. Jiggles', 'Ooze Lightyear', 'Puddles', 'Glorbo', 'Schlorp', 'Lime']),
  skeleton: (r) => r.pick(['Mandible Mike', 'Tibia Tina', 'Rattles', 'Femur Phil', 'Skully', 'Clavicle Clive', 'Patella Pat', 'Sir Bonesalot', 'Marrow Maureen']),
  dino: (r) => r.pick(['Terry Dactyl', 'Tricia Ratops', 'Rex Margarita', 'Steg O\'Saurus', 'Al O\'Saurus', 'Ankylo Annie', 'Raptor Randy', 'Big Bronto Bill']),
  cat: (r) => `${r.pick(['Mr.', 'Ms.', 'Chairman', 'Director', 'Sir'])} ${r.pick(['Whiskers', 'Mittens', 'Fluffington', 'Biscuit', 'Purrington', 'Beans', 'Toebeans', 'Meowgan'])}${r.chance(0.4) ? ', Esq.' : ''}`,
  clown: (r) => `${r.pick(['Bongo', 'Chuckles', 'Sprinkles', 'Wiggles', 'Honko', 'Mr. Giggles', 'Pagliacci Jr.', 'Buttons'])} (off-duty)`,
  werewolf: (r) => `${r.pick(FIRST)} ${r.pick(['Howlett', 'Furman', 'Lupine', 'Wolfe', 'Barker', 'Moonie'])}`,
  superhero: (r) => `${r.pick(['Captain', 'The Amazing', 'Doctor', 'Mighty', 'Ultra'])} ${r.pick(['Adequate', 'Deadline', 'Brunch', 'Paperwork', 'Tuesday', 'Lukewarm', 'Parallel Parker'])}`,
  celebrity: (r) => `${r.pick(['Chad', 'Lux', 'Blaze', 'Saffron', 'Dash', 'Crystal'])} ${r.pick(['Thundersax', 'Vanderglam', 'St. Fame', 'Moneypenny-Stark', 'Starr-Dust', 'LaRoux'])}`,
  timetraveler: (r) => `${r.pick(FIRST)} ${r.pick(LAST)} ${r.pick(['IX', 'XII', '(from Thursday)', '(the future one)', 'Jr. Sr.', '2.0'])}`,
};

export function genName(rng, kind) {
  const f = NAMES[kind];
  if (!f) return `${rng.pick(FIRST)} ${rng.pick(LAST)}`;
  const v = f(rng);
  return Array.isArray(v) ? rng.pick(v) : v;
}

// ───────────────────────── looks ─────────────────────────

const SKIN = ['#f5d0b0', '#e8b990', '#d49a6a', '#b0754a', '#8a5a3a', '#6b4226', '#f2c6a8', '#c98d5e'];
const HAIR = ['#2a1f1a', '#4a3020', '#7a4a22', '#c9a15a', '#b5432a', '#8a8a8a', '#e6e6e6', '#141414'];
const WILD_HAIR = ['#ff3fa4', '#39e6a0', '#4f8dff', '#f7e23a', '#b04dff', '#ff7a1a'];
const TOPS = ['#6a7b8c', '#8c4a4a', '#4a6b52', '#7a6a4a', '#565676', '#9a7a3a', '#3e5a70', '#7d4a6e', '#b0a08a', '#4d4d4d', '#a35a2a', '#2f6f6a'];
const BOTTOMS = ['#2f3644', '#3a2f2a', '#444', '#2a3a4a', '#4a4236', '#1f1f2a'];
const HAIR_STYLES = ['short', 'short', 'long', 'bun', 'afro', 'bald', 'slick'];

function human(rng, o = {}) {
  return {
    kind: 'human',
    skin: rng.pick(SKIN), hair: rng.pick(HAIR), hairStyle: rng.pick(HAIR_STYLES),
    top: rng.pick(TOPS), bottom: rng.pick(BOTTOMS),
    hat: rng.chance(0.18) ? rng.pick(['cap', 'beanie']) : null, hatCol: rng.pick(TOPS),
    acc: rng.chance(0.3) ? rng.pick(['glasses', 'beard', 'mustache']) : null,
    extra: null, scale: rng.float(0.95, 1.06),
    ...o,
  };
}

const LOOKS = {
  regular: (r) => human(r),
  punk: (r) => human(r, { hairStyle: 'mohawk', hair: r.pick(WILD_HAIR), top: '#1c1c22', bottom: r.pick(['#2a2a2a', '#5a1f1f', '#3a3a5a']), hat: null, extra: 'studs', acc: null }),
  biker: (r) => human(r, { top: '#e8e2d0', bottom: '#2a3140', hat: r.chance(0.6) ? 'bandana' : null, hatCol: r.pick(['#a02020', '#202020', '#1f3a6a']), acc: 'beard', extra: 'vest', scale: r.float(1.05, 1.15) }),
  hipster: (r) => human(r, { top: r.pick(['#a33a2a', '#2f5a4a', '#b8862a', '#5a3a6a']), hat: 'beanie', hatCol: r.pick(['#c95a2a', '#3a6a5a', '#d9b23a', '#7a3a4a']), acc: r.pick(['glasses', 'beard']), extra: 'flannel' }),
  suit: (r) => human(r, { top: r.pick(['#232a3a', '#33333b', '#2a3a55']), bottom: '#1c2030', hairStyle: 'slick', hat: null, acc: r.chance(0.3) ? 'glasses' : null, extra: 'tie', tieCol: r.pick(['#c0392b', '#2980b9', '#f1c40f']) }),
  influencer: (r) => human(r, { top: r.pick(['#ff6fa3', '#5dfdcb', '#ffd45a', '#c06bff']), bottom: '#f2f2f2', hairStyle: r.pick(['long', 'bun']), hair: r.pick([...HAIR, ...WILD_HAIR]), hat: null, acc: r.chance(0.5) ? 'shades' : null, extra: 'phone' }),
  clown: (r) => human(r, { skin: '#f7f2ea', hairStyle: 'afro', hair: r.pick(['#ff3b3b', '#3bd16f', '#ff9a1a', '#4f8dff']), top: r.pick(['#f2d024', '#3bb0e0', '#e84a8a']), bottom: r.pick(['#e03a3a', '#3a9ae0', '#8a3ae0']), hat: null, acc: null, extra: 'clown' }),
  timetraveler: (r) => human(r, { top: '#c8ccd6', bottom: '#9aa0ae', hairStyle: r.pick(['short', 'bald', 'slick']), hat: null, acc: null, extra: 'goggles' }),
  superhero: (r) => human(r, { top: r.pick(['#d02a2a', '#2a5ad0', '#2aa05a', '#7a2ad0']), bottom: r.pick(['#1f2f6a', '#6a1f1f', '#222']), hairStyle: 'slick', hat: null, acc: null, extra: 'cape', capeCol: r.pick(['#f1c40f', '#c0392b', '#2c3e50']) }),
  celebrity: (r) => human(r, { top: '#e6c14a', bottom: '#1a1a1a', hairStyle: r.pick(['slick', 'long']), hair: r.pick(['#f2e6a0', '#141414', '#b5432a']), hat: null, acc: 'shades', extra: 'gold' }),
  raccoons: (r) => ({ kind: 'raccoons', coat: r.pick(['#8a7a5a', '#6e6248', '#7d6b52', '#5e5a4e']), hatCol: r.pick(['#3a342a', '#4a3a2a', '#2f2f35']), scale: 1.12 }),
  pigeon: (r) => ({ kind: 'pigeon', body: r.pick(['#8e96a3', '#7b828f', '#a0a6b0', '#6a6f7b']), hatCol: r.pick(['#2a2a2a', '#5a2a2a', '#2a3a5a']), scale: 1 }),
  ghost: (r) => ({ kind: 'ghost', tint: r.pick(['#e8f4ff', '#f0e8ff', '#e8fff4']), hat: r.pick([null, null, 'top', 'bow']), scale: r.float(0.95, 1.08) }),
  wizard: (r) => ({ kind: 'wizard', robe: r.pick(['#4a3a9a', '#2a6a7a', '#7a2a6a', '#2f5a3a', '#8a3a2a']), beard: r.pick(['#e8e8e8', '#cfcfcf', '#8a6a4a', '#f2f2f2']), skin: r.pick(SKIN), scale: r.float(0.98, 1.08) }),
  alien: (r) => ({ kind: 'alien', skin: r.pick(['#8fe07a', '#b9a6f2', '#6fd8d0', '#f2a6c8', '#c9d86a']), suit: r.pick(['#c8ccd6', '#3a4a7a', '#e8e8f2', '#d04a8a']), eyes: r.pick([2, 2, 2, 3]), scale: r.float(0.9, 1.0) }),
  robot: (r) => ({ kind: 'robot', body: r.pick(['#9aa4b0', '#c9b46a', '#7a9ab0', '#b07a6a', '#8ab09a']), eye: r.pick(['#ff4a4a', '#4affd0', '#ffd24a', '#6aa0ff']), scale: r.float(0.98, 1.08) }),
  vampire: (r) => ({ kind: 'vampire', hair: r.pick(['#141414', '#e8e8e8', '#5a1a1a']), lining: r.pick(['#a01a2a', '#6a1a8a']), scale: r.float(1.0, 1.1) }),
  slime: (r) => ({ kind: 'slime', col: r.pick(['#6fe06a', '#ff7ab8', '#6ac8ff', '#c98aff', '#ffd45a']), scale: r.float(0.9, 1.1) }),
  skeleton: (r) => ({ kind: 'skeleton', hat: r.pick([null, null, 'top', 'cap']), scale: r.float(0.98, 1.05) }),
  dino: (r) => ({ kind: 'dino', skin: r.pick(['#5aa05a', '#7ab04a', '#4a9a8a', '#a08a4a', '#8a6ab0']), shirt: r.pick(['#ff6a4a', '#3ab0e0', '#f2c230', '#e84aa0']), flower: r.pick(['#fff', '#ffe36a', '#ff9ad0']), scale: 1.22 }),
  cat: (r) => ({ kind: 'cat', fur: r.pick(['#e8963a', '#3a3a3a', '#f2f2f2', '#a0a0a8', '#c9a878']), suit: r.pick(['#232a3a', '#3b3b45', '#4a2a3a']), scale: 0.95 }),
  werewolf: (r) => ({ kind: 'werewolf', fur: r.pick(['#6a4a2a', '#4a4a52', '#8a6a4a', '#3a2a22']), shirt: r.pick(TOPS), scale: 1.12 }),
};

export function genLook(rng, archId) {
  return (LOOKS[archId] || LOOKS.regular)(rng);
}

// ───────────────────────── patrons ─────────────────────────

const BIOS = [
  'Has occupied roughly the same spot since before the lease.',
  'Claims to have invented a cocktail. Refuses to say which.',
  'Is "between things" and has been for eleven years.',
  'Once won a bar fight with a compliment.',
  'Knows where the bodies are buried. Was told to stop saying that.',
  'Has a tab at four other bars and a grudge at five.',
  'Tells the same story every night. It gets better.',
  'Was banned once. Nobody remembers enforcing it.',
  'Insists the jukebox owes them money.',
  'Has strong opinions about coasters.',
  'Describes themself as "in logistics". Never elaborates.',
  'Will fight anyone who insults the bar. Insults the bar constantly.',
];
const KIND_BIOS = {
  raccoons: ['Three raccoons. One coat. Zero doubt in their own disguise.', 'Pays in shiny things and the occasional half-sandwich.'],
  pigeon: ['Mid-level management in the Pigeon Mafia. Territory: this block, that statue.', 'Has "people". The people are also pigeons.'],
  ghost: ['Died here in 1887. Still thinks the service has improved.', 'Haunts recreationally. Considers this bar their "third place".'],
  wizard: ['Lost a tenure battle to a toad. Drinks about it.', 'Will read your future for a beer. The future is usually "another beer".'],
  alien: ['Here on a nine-day package tour that is somehow in its fourth year.', 'Collects coasters for a museum on their homeworld.'],
  robot: ['Passing the Turing test one awkward small-talk at a time.', 'Programmed for accounting. Yearns for karaoke.'],
  vampire: ['Has a 600-year-old grudge and a surprisingly reasonable tab.', 'Invested in the neighbourhood before it was a neighbourhood.'],
  slime: ['Arrived via the floor drain. Tips in coins it found inside itself.', 'Has absorbed three coasters and one phone. Returns them eventually.'],
  skeleton: ['Plays xylophone in a jazz trio. On themself.', 'Is "just here for the atmosphere". Drinks pass straight through.'],
  dino: ['Did not go extinct. Took a long vacation instead.', 'Orders by the bucket. Tips by the claw-full.'],
  cat: ['Senior Vice President of Knocking Things Off Tables.', 'Technically owns three buildings on this street.'],
  clown: ['The makeup comes off. The sadness is waterproof.', 'Shares a very small car with ten colleagues.'],
  werewolf: ['Perfectly nice 27 nights a month.', 'Sheds on the pool table. Sorry about that.'],
};

/**
 * Build a patron template (who they are, not what they are doing right now).
 * `mult` scales how much they can spend tonight.
 */
export function genPatron(rng, archId) {
  const a = ARCH[archId];
  const look = genLook(rng, archId);
  return {
    arch: archId,
    name: genName(rng, look.kind === 'human' && !NAMES[archId] ? 'human' : archId),
    look,
    wealth: +rng.float(a.wealth[0], a.wealth[1]).toFixed(2),
    bio: KIND_BIOS[archId] && rng.chance(0.7) ? rng.pick(KIND_BIOS[archId]) : rng.pick(BIOS),
  };
}

export function pickArch(rng, tier, extra = {}) {
  return rng.weighted(ARCH_IDS, (id) => (ARCH[id].w[tier] || 0) + (extra[id] || 0));
}

// ───────────────────────── staff ─────────────────────────

const STAFF_SPECIES = {
  bartender: [
    { id: 'human', w: 6 }, { id: 'octopus', w: 1.2, tier: 1, speed: 2, quirk: 'Eight arms. Pours four drinks at once and still has limbs left over to gesture.' },
    { id: 'wizard', w: 1, charm: 1, quirk: 'Conjures the drinks. Occasionally the drinks conjure back.' },
    { id: 'robot', w: 1, speed: 1, charm: -1, quirk: 'Measures every pour to the microlitre. Small talk module sold separately.' },
    { id: 'skeleton', w: 0.8, wage: 0.8, quirk: 'Works their fingers to the bone. Started that way, to be fair.' },
  ],
  server: [
    { id: 'human', w: 6 }, { id: 'robot', w: 1.2, speed: 1, charm: -1, quirk: 'Rolls at a steady 4 mph. Has never dropped a glass. Has never smiled either.' },
    { id: 'pigeon', w: 1, speed: 1, charm: -1, wage: 0.7, quirk: 'Delivers by air. Some tips go missing. Some fries too.' },
    { id: 'ghost', w: 1, wage: 0.6, charm: 1, quirk: 'Floats through the crowd. And the tables. And, occasionally, the customers.' },
    { id: 'skeleton', w: 0.8, wage: 0.8, quirk: 'Bone-tired, but has never once called in sick.' },
  ],
  bouncer: [
    { id: 'human', w: 5, big: true }, { id: 'gator', w: 1.2, grit: 2, quirk: 'A sewer gator in a tight black T-shirt. Nobody argues with the door policy.' },
    { id: 'dino', w: 1, grit: 2, speed: -1, quirk: 'Tiny arms, enormous presence. Checks IDs by sniffing them.' },
    { id: 'vampire', w: 1, grit: 1, charm: 1, quirk: 'Can\'t enter without an invitation, and extends the same courtesy to everyone.' },
    { id: 'robot', w: 0.8, grit: 1, charm: -1, quirk: '"YOU ARE NOT ON THE LIST. THERE IS NO LIST. PLEASE LEAVE."' },
  ],
  janitor: [
    { id: 'human', w: 5 }, { id: 'raccoons', w: 1.5, speed: 1, wage: 0.8, quirk: 'Three of them. They eat the trash. Everybody wins, three times.' },
    { id: 'slime', w: 1, speed: 1, wage: 0.7, quirk: 'Absorbs spills on contact. Is, technically, also a spill.' },
    { id: 'ghost', w: 1.2, wage: 0.5, quirk: 'Works for exposure. Has been dead 90 years, so exposure is not a concern.' },
    { id: 'robot', w: 0.8, speed: 1, quirk: 'A very large, very determined robot vacuum with a name tag.' },
  ],
};

const HUMAN_QUIRKS = {
  bartender: ['Knows 300 cocktails. Makes them all taste like whiskey.', 'Has heard every story twice. Nods anyway.', 'Free-pours with the confidence of the uninsured.',
    'Flairs bottles. Catches most of them.', 'Calls everyone "chief". Remembers no names, all orders.'],
  server: ['Can carry nine pints and a grudge.', 'Memorises orders. Judges them silently.', 'Actor between roles. This is the role.', 'Walks 11 miles a shift and has the calves to prove it.'],
  bouncer: ['Former wrestler. Still does the entrance music, quietly, to himself.', 'Reads poetry at the door. Nobody mentions it. Nobody dares.',
    'Has thrown out a senator, a mime and a bear. In one night.', 'Kind eyes. Terrifying everything else.'],
  janitor: ['Has seen the restroom. Stayed anyway.', 'Hums while mopping. The mop seems to enjoy it.', 'Considers grime a personal rival.', 'Knows every stain by name.'],
};

function staffLook(rng, role, species) {
  if (species === 'human') {
    const extra = { bartender: 'apron', server: 'tray', bouncer: 'security', janitor: 'mop' }[role];
    const o = { extra, hat: null };
    if (role === 'bouncer') Object.assign(o, { top: '#18181c', bottom: '#111', scale: rng.float(1.15, 1.25), acc: rng.pick(['shades', 'beard', null]), hairStyle: rng.pick(['bald', 'short']) });
    if (role === 'janitor') Object.assign(o, { top: '#4a6a8a', bottom: '#3a5a7a' });
    if (role === 'bartender') Object.assign(o, { top: rng.pick(['#f2f2f2', '#222', '#6a2a2a']) });
    return human(rng, o);
  }
  if (species === 'octopus') return { kind: 'octopus', col: rng.pick(['#b05ad0', '#e0607a', '#4aa0c0', '#e08a3a']), scale: 1.05, role };
  if (species === 'gator') return { kind: 'dino', variant: 'gator', skin: rng.pick(['#4a7a3a', '#5a6a3a', '#3a6a4a']), shirt: '#18181c', flower: null, scale: 1.2, role };
  const look = (LOOKS[species] || LOOKS.regular)(rng);
  look.role = role;
  if (species === 'dino') { look.shirt = '#18181c'; look.flower = null; }
  return look;
}

export function genCandidate(rng, role, tier, force) {
  const pool = STAFF_SPECIES[role].filter((s) => (s.tier || 0) <= tier);
  const sp = force ? STAFF_SPECIES[role].find((s) => s.id === force) || { id: force, w: 1 } : rng.weighted(pool, (s) => s.w);
  const lo = 1 + Math.floor(tier / 2), hi = Math.min(5, 3 + tier);
  const st = () => rng.int(lo, hi);
  const speed = Math.max(1, Math.min(6, st() + (sp.speed || 0)));
  const charm = Math.max(1, Math.min(6, st() + (sp.charm || 0)));
  const grit = Math.max(1, Math.min(6, st() + (sp.grit || 0)));
  const key = role === 'bouncer' ? grit * 2 + charm : role === 'janitor' ? speed * 3 : speed * 2 + charm;
  const wage = Math.max(15, Math.round((ROLES[role].base * (0.45 + key * 0.07) * (sp.wage || 1) * rng.float(0.92, 1.08)) / 5) * 5);
  return {
    name: genName(rng, sp.id === 'human' ? 'human' : sp.id === 'gator' ? 'dino' : sp.id === 'octopus' ? 'slime' : sp.id),
    role, species: sp.id, speed, charm, grit, wage,
    quirk: sp.quirk || rng.pick(HUMAN_QUIRKS[role]),
    look: staffLook(rng, role, sp.id),
  };
}

export function genCandidates(rng, tier, n = 4) {
  const roles = Object.keys(ROLES);
  const out = [];
  const first = rng.shuffle(roles);
  const given = (c) => c.name.split(' ')[0];
  for (let i = 0; i < n; i++) {
    // nobody wants to interview three people called Saoirse on the same morning
    let c = genCandidate(rng, first[i % roles.length], tier);
    for (let tries = 0; tries < 6 && out.some((o) => given(o) === given(c)); tries++) c = genCandidate(rng, first[i % roles.length], tier);
    out.push(c);
  }
  return out;
}

export function genOwner(rng) {
  return {
    id: 1, name: 'You', role: 'bartender', species: 'human', owner: true, speed: 2, charm: 2, grit: 2, wage: 0,
    quirk: 'Bought a bar on a whim. Pours every drink like it is an apology.',
    look: human(rng, { extra: 'apron', top: '#d9d2c0', hat: null }),
  };
}

const BAND_A = ['Screaming', 'Electric', 'Damp', 'Regrettable', 'Velvet', 'Haunted', 'Feral', 'Unlicensed', 'Polite', 'Radioactive', 'Sleepy'];
const BAND_B = ['Possums', 'Accountants', 'Gargoyles', 'Uncles', 'Lampreys', 'Dentists', 'Wizards', 'Pigeons', 'Skeletons', 'Interns', 'Toasters'];
export function genBandName(rng) {
  return rng.chance(0.3)
    ? `${rng.pick(FIRST)} ${rng.pick(LAST)} & The ${rng.pick(BAND_B)}`
    : `The ${rng.pick(BAND_A)} ${rng.pick(BAND_B)}`;
}

// ───────────────────────── forecast ─────────────────────────

export function genForecast(rng, day, tier) {
  const dow = (day - 1) % 7;
  const weather = rng.weighted(Object.keys(WEATHER), (id) => WEATHER[id].w);
  let special = null;
  if (day >= 3 && rng.chance(0.42)) {
    special = rng.weighted(Object.keys(SPECIALS), (id) => (SPECIALS[id].tier <= tier ? 1 : 0)) || null;
  }
  return { dow, weather, special };
}

// ───────────────────────── starting layout ─────────────────────────

/** Generate the dive you inherit: an 8x6 room, a sad bar, and several problems. */
export function genLayout(rng) {
  for (let attempt = 0; attempt < 200; attempt++) {
    const L = tryLayout(rng);
    if (L) return L;
  }
  throw new Error('layout generation failed');
}

function tryLayout(rng) {
  const w = 8, h = 6;
  const room = { w, h, doorX: rng.int(2, 5) };
  const g = { room, items: [], wallItems: [] };
  let uid = 1;
  const put = (type, x, y, rot = 0) => {
    if (!canPlace(g, type, x, y, rot).ok) return null;
    const it = { uid: uid++, type, x, y, rot };
    g.items.push(it);
    return it;
  };
  const putRandom = (type, tries = 60, rots = [0, 1, 2, 3]) => {
    for (let i = 0; i < tries; i++) {
      const rot = rng.pick(rots);
      const cells = cellsFor(type, rot);
      const bw = Math.max(...cells.map((c) => c.dx)) + 1, bh = Math.max(...cells.map((c) => c.dy)) + 1;
      const it = put(type, rng.int(0, w - bw), rng.int(0, h - bh), rot);
      if (it) return it;
    }
    return null;
  };
  const putWall = (type, avoidBar) => {
    for (let i = 0; i < 40; i++) {
      const wall = rng.chance(0.5) ? 'N' : 'W';
      const pos = rng.int(0, (wall === 'N' ? w : h) - 1);
      if (!canPlaceWall(g, type, wall, pos).ok) continue;
      if (avoidBar) {
        const [fx, fy] = wallFront(wall, pos);
        if (g.items.some((it) => ITEMS[it.type].cat === 'bar' && itemCells(it).some((c) => c.x === fx && c.y === fy))) continue;
      }
      g.wallItems.push({ uid: uid++, type, wall, pos });
      return true;
    }
    return false;
  };

  // the bar hugs one of the back walls
  const alongN = rng.chance(0.55);
  const bar = alongN ? put('bar_scrap', rng.int(1, w - 4), 0, 0) : put('bar_scrap', 0, rng.int(0, h - 5), 3);
  if (!bar) return null;

  // a few stools, never a full set
  const fronts = buildGrid(g).bars[0].counters.map((c) => [c.fx, c.fy]);
  const keep = rng.shuffle(fronts).slice(0, 2);
  for (const [fx, fy] of keep) put('stool', fx, fy);

  if (!putRandom('table2', 80, [0, 1])) return null;
  putRandom('crate');
  if (rng.chance(0.6)) putRandom('crate');
  putRandom('plant_dead');

  if (!putWall('wc_grim', true)) return null;
  putWall('neon_beer', false);
  putWall('poster', true);
  if (rng.chance(0.5)) putWall('poster', true);

  // problems
  const ids = rng.shuffle(Object.keys(PROBLEMS)).slice(0, 3);
  const problems = {};
  for (const id of ids) problems[id] = true;
  let leak = null;
  if (problems.leak) {
    const b = putRandom('bucket');
    if (b) leak = { x: b.x, y: b.y };
    else delete problems.leak;
  }

  // everything must still be reachable from the door
  const G = buildGrid(g);
  if (G.seats.length < 4 || !G.wcs.length || G.spots.length + G.seats.filter((s) => s.kind === 'bar').length < 3) return null;
  // ...and no furniture may wall off part of the floor, or box in a seat
  if (G.blocked) return null;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (G.free(x, y) && !G.reach[y * w + x]) return null;

  // grime: uniformly bad, with a few spots that are worse
  const grime = [];
  const blobs = [0, 1, 2].map(() => [rng.float(0, w), rng.float(0, h)]);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let v = 0.42 + rng.float(0, 0.3);
      for (const [bx, by] of blobs) v += Math.max(0, 0.32 - Math.hypot(x - bx, y - by) * 0.14);
      grime.push(Math.min(1, +v.toFixed(3)));
    }
  }
  room.grime = grime;
  for (const it of g.items) { delete it._cells; delete it._ck; }
  return { room, items: g.items, wallItems: g.wallItems, problems, leak, nextUid: uid };
}
