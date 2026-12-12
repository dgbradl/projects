// Static game data: tiers, drinks, furniture, patron archetypes, staff roles,
// forecasts, bookings and goals. No logic lives here beyond tiny cell helpers.

export const NIGHT_LEN = 180;      // sim seconds from 8 PM to 2 AM
export const LAST_ENTRY = 150;     // no new arrivals after ~1 AM
export const LAST_CALL = 165;      // no new orders after 1:30 AM
export const OPEN_HOUR = 20;

export const DOW = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const DOW_LONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const DOW_MULT = [0.7, 0.75, 0.85, 1.0, 1.35, 1.5, 0.8];

// ───────────────────────── tiers ─────────────────────────

export const TIERS = [
  { name: 'Grimy Dive', rep: 0, cls: 0, will: 1.0,
    blurb: 'The floor is load-bearing grime. The clientele is loyal, mostly because the door sticks.' },
  { name: 'Neighborhood Joint', rep: 22, cls: 22, will: 1.12,
    blurb: 'People now come here on purpose. Some of them even bring friends.' },
  { name: 'Cocktail Lounge', rep: 45, cls: 50, will: 1.3,
    blurb: 'Drinks have garnishes. Garnishes have opinions. The rent has noticed.' },
  { name: 'City Hotspot', rep: 68, cls: 90, will: 1.5,
    blurb: 'There is a line outside. Nobody in it knows why, which is how you know you made it.' },
  { name: 'Legendary Institution', rep: 88, cls: 135, will: 1.75,
    blurb: 'Tour buses slow down. Wizards book months ahead. The raccoons wear a nicer coat now.' },
];

// ───────────────────────── drinks ─────────────────────────

export const DRINKS = {
  swill:     { name: 'Bottom-Shelf Beer', kind: 'beer', cost: 1.0, base: 4, tier: 0, glass: 'pint', color: '#d6a13a', time: 22,
               desc: 'Brewed somewhere. By someone. Probably.' },
  shot:      { name: 'Mystery Shot', kind: 'spirit', cost: 1.0, base: 5, tier: 0, glass: 'shot', color: '#9be36b', time: 7,
               desc: 'The mystery is the colour. And the aftermath.' },
  whiskey:   { name: 'Well Whiskey', kind: 'spirit', cost: 1.5, base: 6, tier: 0, glass: 'rocks', color: '#b5651d', time: 18,
               desc: 'Aged for minutes in genuine plastic.' },
  draft:     { name: 'Draft Lager', kind: 'beer', cost: 2.0, base: 7, tier: 1, glass: 'pint', color: '#f0c24a', time: 22,
               desc: 'From a tap! Like a real bar!' },
  wine:      { name: 'Box Wine, Decanted', kind: 'wine', cost: 2.5, base: 9, tier: 1, glass: 'wine', color: '#8e1f3f', time: 20,
               desc: 'The decanter is a second box.' },
  glow:      { name: 'The Glowing Thing', kind: 'weird', cost: 3.0, base: 11, tier: 1, glass: 'weird', color: '#5dfdcb', time: 16,
               desc: 'Technically a beverage. Legally a light source.' },
  ipa:       { name: 'Triple-Hopped Regret', kind: 'beer', cost: 3.0, base: 10, tier: 1, glass: 'pint', color: '#e8943a', time: 24,
               desc: 'Tastes like a pine tree that went to art school.' },
  cocktail:  { name: 'House Cocktail', kind: 'cocktail', cost: 4.0, base: 13, tier: 2, glass: 'cocktail', color: '#ff6fa3', time: 18,
               desc: 'Shaken, stirred, and briefly lectured.' },
  void:      { name: 'Void Stout', kind: 'weird', cost: 5.0, base: 16, tier: 2, glass: 'pint', color: '#1b1030', time: 24,
               desc: 'Stares back. Pairs well with existential dread.' },
  martini:   { name: 'Smoked Martini', kind: 'cocktail', cost: 6.0, base: 19, tier: 3, glass: 'cocktail', color: '#d9e6e0', time: 18,
               desc: 'The smoke is from the bartender. He is fine.' },
  champagne: { name: 'Champagne', kind: 'wine', cost: 9.0, base: 27, tier: 3, glass: 'flute', color: '#f6e7a1', time: 16,
               desc: 'From the Champagne region of a warehouse.' },
  nebula:    { name: 'Nebula Negroni', kind: 'weird', cost: 11.0, base: 34, tier: 4, glass: 'weird', color: '#b56bff', time: 18,
               desc: 'Contains one (1) small galaxy. Do not shake.' },
};
export const DRINK_IDS = Object.keys(DRINKS);
export const KINDS = ['beer', 'spirit', 'wine', 'cocktail', 'weird'];

// ───────────────────────── furniture ─────────────────────────
// Cell types: b = blocks, s = seat, l = bartender lane, c = bar counter,
// f = flat (walkable). dir: 0 +x, 1 +y, 2 -x, 3 -y (where a sitter faces, or a
// counter's customer side).

function barCells(n) {
  const cells = [];
  for (let i = 0; i < n; i++) {
    cells.push({ dx: i, dy: 0, t: 'l' });
    cells.push({ dx: i, dy: 1, t: 'c', dir: 1 });
  }
  return cells;
}
function rect(w, h, t) {
  const cells = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) cells.push({ dx: x, dy: y, t });
  return cells;
}

export const CATS = [
  { id: 'bar', name: 'Bars', icon: '🍺' },
  { id: 'seat', name: 'Seating', icon: '🪑' },
  { id: 'fun', name: 'Fun', icon: '🎱' },
  { id: 'decor', name: 'Decor', icon: '🪴' },
  { id: 'util', name: 'Utility', icon: '🚽' },
];

export const ITEMS = {
  // ── bars ──
  bar_scrap: { name: 'Plywood Bar', cat: 'bar', cost: 160, tier: 0, decor: 0, vibe: 0, cells: barCells(3), draw: 'bar',
    pal: { top: '#8a6a45', body: '#5e4731', trim: '#3d2f22', shelf: '#4a3a2a' }, speed: 0.9,
    desc: 'Three sheets of plywood and a dream. Mostly plywood. Fits 3 customers and 3 bartenders.' },
  bar_oak: { name: 'Oak Bar', cat: 'bar', cost: 750, tier: 1, decor: 6, vibe: 2, cells: barCells(4), draw: 'bar',
    pal: { top: '#a8703a', body: '#6b3f1f', trim: '#c79a3a', shelf: '#5a3518' }, speed: 1.0,
    desc: 'Solid, respectable, and only slightly carved with initials. 4 long.' },
  bar_marble: { name: 'Marble Bar', cat: 'bar', cost: 2800, tier: 3, decor: 16, vibe: 4, cells: barCells(5), draw: 'bar',
    pal: { top: '#e9e4dc', body: '#2c2a3a', trim: '#d8b24a', shelf: '#23212f' }, speed: 1.15,
    desc: 'Cold, gleaming, and smug about it. Bartenders work 15% faster out of fear. 5 long.' },

  // ── seating ──
  crate: { name: 'Milk Crate', cat: 'seat', cost: 8, tier: 0, decor: -1, vibe: 0, cells: [{ dx: 0, dy: 0, t: 's' }], draw: 'crate', comfort: -3,
    desc: 'Technically a seat. Technically stolen.' },
  stool: { name: 'Wobbly Stool', cat: 'seat', cost: 22, tier: 0, decor: 0, vibe: 0, cells: [{ dx: 0, dy: 0, t: 's' }], draw: 'stool',
    pal: { seat: '#7a2e2e', leg: '#555' }, comfort: 0,
    desc: 'Put it next to a bar counter and it becomes a bar stool. Put it anywhere else and it becomes a cry for help.' },
  stool_pad: { name: 'Padded Stool', cat: 'seat', cost: 65, tier: 1, decor: 1, vibe: 0, cells: [{ dx: 0, dy: 0, t: 's' }], draw: 'stool',
    pal: { seat: '#1f6f78', leg: '#c9a44a' }, comfort: 4,
    desc: 'A stool with ambitions. All four legs touch the floor.' },
  table2: { name: 'Wobbly Two-Top', cat: 'seat', cost: 55, tier: 0, decor: 0, vibe: 0, draw: 'tableset', comfort: 2,
    pal: { top: '#6b4a2f', chair: '#4d3a2a' },
    cells: [{ dx: 0, dy: 0, t: 's', dir: 0 }, { dx: 1, dy: 0, t: 'b', part: 'table' }, { dx: 2, dy: 0, t: 's', dir: 2 }],
    desc: 'Seats two. The matchbook under the leg is structural.' },
  table4: { name: 'Four-Top', cat: 'seat', cost: 135, tier: 1, decor: 1, vibe: 0, draw: 'tableset', comfort: 3,
    pal: { top: '#7b5433', chair: '#5a4130' },
    cells: [{ dx: 1, dy: 0, t: 's', dir: 1 }, { dx: 0, dy: 1, t: 's', dir: 0 }, { dx: 1, dy: 1, t: 'b', part: 'table' },
      { dx: 2, dy: 1, t: 's', dir: 2 }, { dx: 1, dy: 2, t: 's', dir: 3 }],
    desc: 'Seats four, or one dinosaur.' },
  couch: { name: 'Thrift-Store Couch', cat: 'seat', cost: 180, tier: 1, decor: 2, vibe: 1, draw: 'couch', comfort: 8,
    pal: { body: '#7d6a3c', cushion: '#94804a' },
    cells: [{ dx: 0, dy: 0, t: 's', dir: 1 }, { dx: 1, dy: 0, t: 's', dir: 1 }],
    desc: 'Smells like someone else\'s memories. Very comfortable.' },
  booth: { name: 'Vinyl Booth', cat: 'seat', cost: 340, tier: 1, decor: 4, vibe: 1, draw: 'booth', comfort: 8,
    pal: { body: '#8f2d2d', table: '#3b3b44' },
    cells: [{ dx: 0, dy: 0, t: 's', dir: 1, part: 'bench' }, { dx: 1, dy: 0, t: 's', dir: 1, part: 'bench' },
      { dx: 0, dy: 1, t: 'b', part: 'table' }, { dx: 1, dy: 1, t: 'b', part: 'table' },
      { dx: 0, dy: 2, t: 's', dir: 3, part: 'bench' }, { dx: 1, dy: 2, t: 's', dir: 3, part: 'bench' }],
    desc: 'Seats four in squeaky red luxury. Every booth has one rip. It is tradition.' },
  couch_velvet: { name: 'Velvet Chaise', cat: 'seat', cost: 680, tier: 2, decor: 8, vibe: 2, draw: 'couch', comfort: 12,
    pal: { body: '#5b2a86', cushion: '#7a3fb0' },
    cells: [{ dx: 0, dy: 0, t: 's', dir: 1 }, { dx: 1, dy: 0, t: 's', dir: 1 }],
    desc: 'For reclining dramatically while someone else pays.' },

  // ── fun ──
  jukebox: { name: 'Jukebox', cat: 'fun', cost: 260, tier: 0, decor: 1, vibe: 8, cells: rect(1, 1, 'b'), draw: 'jukebox', music: true, light: '#ff5fa2',
    fun: { users: 1, time: 3, fee: 1, mood: 4 },
    desc: 'Has 200 songs. Plays the same four. Gives the whole bar music.' },
  darts: { name: 'Dartboard', cat: 'fun', cost: 60, tier: 0, decor: 0, vibe: 3, wall: true, use: true, draw: 'darts',
    fun: { users: 1, time: 8, fee: 0, mood: 5 },
    desc: 'The wall around it has seen things. Mostly darts.' },
  pool: { name: 'Pool Table', cat: 'fun', cost: 460, tier: 0, decor: 2, vibe: 8, cells: rect(3, 2, 'b'), draw: 'pool',
    fun: { users: 2, time: 14, fee: 2, mood: 8 },
    desc: 'Slightly tilted, so everyone is a shark from one specific corner.' },
  arcade: { name: 'Arcade Cabinet', cat: 'fun', cost: 380, tier: 1, decor: 1, vibe: 5, cells: rect(1, 1, 'b'), draw: 'arcade', light: '#56e0ff',
    fun: { users: 1, time: 10, fee: 2, mood: 6 },
    desc: '"RACCOON RAMPAGE II". The high score belongs to someone called AAA.' },
  pinball: { name: 'Pinball Machine', cat: 'fun', cost: 520, tier: 1, decor: 1, vibe: 6, cells: rect(1, 2, 'b'), draw: 'pinball', light: '#ffd45a',
    fun: { users: 1, time: 10, fee: 2, mood: 7 },
    desc: 'Wizard-themed. Actual wizards find it reductive.' },
  tv: { name: 'Big TV', cat: 'fun', cost: 300, tier: 1, decor: 1, vibe: 4, wall: true, high: true, draw: 'tv', light: '#8fb8ff',
    desc: 'Shows The Game. Nobody is sure which game. Packs the place on game nights.' },
  speaker: { name: 'Speaker Stack', cat: 'fun', cost: 220, tier: 1, decor: 0, vibe: 5, cells: rect(1, 1, 'b'), draw: 'speaker',
    desc: 'Goes to eleven. Was last seen at ten.' },
  stage: { name: 'Tiny Stage', cat: 'fun', cost: 800, tier: 1, decor: 3, vibe: 6, cells: rect(3, 2, 'b'), draw: 'stage', stage: true,
    desc: 'Unlocks live bands and karaoke nights. Comes with one (1) haunted microphone.' },
  dance: { name: 'Light-Up Dance Floor', cat: 'fun', cost: 900, tier: 2, decor: 3, vibe: 12, cells: rect(2, 2, 'f'), draw: 'dance', light: '#c06bff',
    fun: { users: 4, time: 10, fee: 0, mood: 8, on: true },
    desc: 'Patrons dance on it when there is music. Unlocks DJ nights.' },
  disco: { name: 'Disco Ball', cat: 'fun', cost: 350, tier: 2, decor: 2, vibe: 8, cells: rect(1, 1, 'f'), draw: 'disco', light: '#ffffff',
    desc: 'Hangs from the ceiling. Throws tiny judgemental squares of light at everyone.' },
  photobooth: { name: 'Photo Booth', cat: 'fun', cost: 700, tier: 2, decor: 2, vibe: 5, cells: rect(1, 1, 'b'), draw: 'photobooth', light: '#fff2c9',
    fun: { users: 1, time: 6, fee: 5, mood: 6, rep: 0.15 },
    desc: 'Four photos, three of them blinking. Spreads the word about your bar.' },

  // ── decor ──
  plant_dead: { name: 'Deceased Fern', cat: 'decor', cost: 5, tier: 0, decor: 0, vibe: 0, cells: rect(1, 1, 'b'), draw: 'plant', dead: true,
    desc: 'It died as it lived: in a bar, ignored.' },
  plant: { name: 'Potted Plant', cat: 'decor', cost: 45, tier: 0, decor: 2, vibe: 0, cells: rect(1, 1, 'b'), draw: 'plant',
    desc: 'Alive! For now. Plastic is available on request.' },
  poster: { name: 'Band Poster', cat: 'decor', cost: 15, tier: 0, decor: 1, vibe: 0, wall: true, draw: 'poster',
    desc: 'A band nobody remembers, playing a venue that burned down.' },
  neon_beer: { name: 'Neon Beer Sign', cat: 'decor', cost: 90, tier: 0, decor: 2, vibe: 3, wall: true, high: true, draw: 'neon', light: '#ff9b3d',
    desc: 'Buzzes like an angry bee. Classic.' },
  lights: { name: 'String Lights', cat: 'decor', cost: 70, tier: 0, decor: 2, vibe: 2, wall: true, high: true, draw: 'lights', light: '#ffe6a8',
    desc: 'Left over from a holiday. Nobody is saying which one.' },
  rug: { name: 'Questionable Rug', cat: 'decor', cost: 60, tier: 0, decor: 2, vibe: 0, cells: rect(2, 2, 'f'), draw: 'rug',
    desc: 'Ties the room together. Also hides whatever that was.' },
  lamp: { name: 'Floor Lamp', cat: 'decor', cost: 80, tier: 1, decor: 3, vibe: 1, cells: rect(1, 1, 'b'), draw: 'lamp', light: '#ffd9a0',
    desc: 'Mood lighting. The mood is "your grandmother\'s den".' },
  mirror: { name: 'Back-Bar Mirror', cat: 'decor', cost: 220, tier: 1, decor: 5, vibe: 1, wall: true, high: true, draw: 'mirror',
    desc: 'Makes the room look bigger. Makes vampires look absent.' },
  aquarium: { name: 'Suspicious Aquarium', cat: 'decor', cost: 600, tier: 2, decor: 8, vibe: 5, cells: rect(2, 1, 'b'), draw: 'aquarium', light: '#5fd8ff',
    desc: 'The fish seem to be taking notes.' },
  art: { name: 'Abstract Art', cat: 'decor', cost: 400, tier: 2, decor: 8, vibe: 1, wall: true, draw: 'art',
    desc: 'It is either upside down or a masterpiece. The artist will not say.' },
  neon_art: { name: 'Custom Neon', cat: 'decor', cost: 500, tier: 2, decor: 6, vibe: 6, wall: true, high: true, draw: 'neon', light: '#5dfdcb', style: 'art',
    desc: 'A flamingo? A martini? A flamingo drinking a martini. Art.' },
  statue: { name: 'Golden Pigeon', cat: 'decor', cost: 1200, tier: 2, decor: 14, vibe: 2, cells: rect(1, 1, 'b'), draw: 'statue',
    desc: 'A monument to the city\'s true owners. The pigeons have approved it.' },
  rope: { name: 'Velvet Rope', cat: 'decor', cost: 350, tier: 3, decor: 6, vibe: 2, cells: rect(1, 1, 'b'), draw: 'rope',
    desc: 'Separates people from other, identical people. Very exclusive.' },
  fountain: { name: 'Champagne Fountain', cat: 'decor', cost: 3000, tier: 3, decor: 20, vibe: 8, cells: rect(1, 1, 'b'), draw: 'fountain', light: '#fff0b0',
    desc: 'A tower of glasses and poor decisions. Do not let the dinosaur near it.' },

  // ── utility ──
  wc_grim: { name: 'Horrifying Restroom', cat: 'util', cost: 40, tier: 0, decor: -2, vibe: 0, wall: true, use: true, draw: 'wc', wc: -1,
    desc: 'The door does not lock. The light does not work. The sink is a rumour.' },
  wc_ok: { name: 'Functional Restroom', cat: 'util', cost: 350, tier: 0, decor: 2, vibe: 0, wall: true, use: true, draw: 'wc', wc: 0,
    desc: 'It flushes. It locks. People are weirdly grateful.' },
  wc_nice: { name: 'Restroom With Actual Soap', cat: 'util', cost: 1100, tier: 2, decor: 6, vibe: 1, wall: true, use: true, draw: 'wc', wc: 1,
    desc: 'Soap. Mirrors. A little dish of mints. Patrons leave it happier than they entered.' },
  bucket: { name: 'Drip Bucket', cat: 'util', cost: 5, tier: 0, decor: -1, vibe: 0, cells: rect(1, 1, 'b'), draw: 'bucket',
    desc: 'Catches the ceiling. Empty it nightly or it catches you.' },
  trash: { name: 'Trash Can', cat: 'util', cost: 30, tier: 0, decor: 0, vibe: 0, cells: rect(1, 1, 'b'), draw: 'trash', tidy: 0.12,
    desc: 'Each one slows down how fast the place gets filthy. Revolutionary.' },
  mop: { name: 'Mop Station', cat: 'util', cost: 120, tier: 0, decor: 0, vibe: 0, cells: rect(1, 1, 'b'), draw: 'mop',
    desc: 'You mop a bit at closing time. Janitors work 30% faster with one.' },
  atm: { name: 'Sketchy ATM', cat: 'util', cost: 400, tier: 0, decor: 0, vibe: 0, cells: rect(1, 1, 'b'), draw: 'atm', light: '#7dff9a',
    fun: { users: 1, time: 3, fee: 3, mood: 0, atm: 30 },
    desc: 'Charges $3 to tell people they are broke. Patrons who use it can spend more.' },
  vending: { name: 'Snack Machine', cat: 'util', cost: 350, tier: 0, decor: 0, vibe: 1, cells: rect(1, 1, 'b'), draw: 'vending', light: '#ffb3d1',
    fun: { users: 1, time: 3, fee: 2, mood: 3 },
    desc: 'Everything in it expired during a previous administration.' },
  fryer: { name: 'Fryer Window', cat: 'util', cost: 900, tier: 1, decor: 1, vibe: 2, wall: true, use: true, draw: 'fryer', light: '#ffcf8a',
    fun: { users: 1, time: 4, fee: 7, mood: 5 },
    desc: 'Sells "food". Do not ask what the special is. The special does not know either.' },
};
for (const id of Object.keys(ITEMS)) ITEMS[id].id = id;

// ───────────────────────── renovations ─────────────────────────

export const EXPANSIONS = [
  { w: 8, h: 6, cost: 0, tier: 0, name: 'The original hole in the wall' },
  { w: 10, h: 6, cost: 650, tier: 0, name: 'Knock through to the abandoned vape shop' },
  { w: 10, h: 8, cost: 1500, tier: 1, name: 'Annex the loading dock' },
  { w: 12, h: 8, cost: 3200, tier: 2, name: 'Absorb the laundromat' },
  { w: 14, h: 10, cost: 7500, tier: 3, name: 'Take the whole ground floor' },
];

export const FLOORS = {
  concrete: { name: 'Cracked Concrete', cost: 0, tier: 0, decor: 0, vibe: 0, dirt: 1.0, desc: 'Grey, stained, structurally sticky.' },
  checker: { name: 'Checkerboard Tile', cost: 320, tier: 0, decor: 6, vibe: 3, dirt: 0.85, desc: 'Classic diner checks. Easier to mop.' },
  wood: { name: 'Hardwood', cost: 950, tier: 1, decor: 12, vibe: 6, dirt: 0.75, desc: 'Warm planks that creak with character.' },
  marble: { name: 'Marble & Brass', cost: 2600, tier: 3, decor: 20, vibe: 10, dirt: 0.6, desc: 'Gleams. Shows every footprint, judges every shoe.' },
};
export const WALLS = {
  plaster: { name: 'Stained Plaster', cost: 0, tier: 0, decor: 0, vibe: 0, desc: 'The stains have formed a map of somewhere awful.' },
  brick: { name: 'Exposed Brick', cost: 260, tier: 0, decor: 6, vibe: 3, desc: 'It was always there under the plaster, waiting to be trendy.' },
  panel: { name: 'Wood Panelling', cost: 850, tier: 1, decor: 12, vibe: 6, desc: 'Rich mahogany-coloured something.' },
  deco: { name: 'Art Deco Velvet', cost: 2300, tier: 3, decor: 18, vibe: 10, desc: 'Teal velvet and gold lines. Gatsby would loiter here.' },
};
export const SIGNS = {
  flicker: { name: 'Half-Dead "BAR" Sign', cost: 0, tier: 0, decor: 0, vibe: 0, draw: 1.0, desc: 'It says "B R". People get the idea.' },
  neon: { name: 'Proper Neon Sign', cost: 420, tier: 0, decor: 5, vibe: 3, draw: 1.12, desc: 'Your bar\'s actual name, in glorious buzzing pink. +12% foot traffic.' },
  marquee: { name: 'Marquee With Bulbs', cost: 1600, tier: 2, decor: 12, vibe: 6, draw: 1.28, desc: 'Visible from space. Aliens have confirmed. +28% foot traffic.' },
};

export const PROBLEMS = {
  leak: { name: 'Ceiling Leak', cost: 90, desc: 'Drips all night. Makes a puddle of grime under it.' },
  flicker: { name: 'Flickering Lights', cost: 60, desc: 'Sets a mood. The mood is "interrogation". −4 vibe.' },
  smell: { name: 'The Smell', cost: 120, desc: 'Nobody knows. A professional was called; he left the profession. Bothers anyone picky.' },
  rats: { name: 'Stockroom Rats', cost: 100, desc: 'They take a few drinks every night. They do not tip.' },
  window: { name: 'Boarded-Up Window', cost: 150, desc: 'Passers-by assume you are closed, or a crime scene. −12% foot traffic.' },
  sticky: { name: 'Legendarily Sticky Floor', cost: 80, desc: 'Patrons walk slower. One shoe has been here since March.' },
};

// ───────────────────────── staff ─────────────────────────

export const ROLES = {
  bartender: { name: 'Bartender', icon: '🍸', base: 36, desc: 'Makes drinks. Speed is everything; charm earns tips.' },
  server: { name: 'Server', icon: '🧾', base: 30, desc: 'Brings drinks to tables so patrons stay seated and happy.' },
  bouncer: { name: 'Bouncer', icon: '🛡️', base: 34, desc: 'Turns away trouble at the door and ends brawls fast.' },
  janitor: { name: 'Janitor', icon: '🧹', base: 26, desc: 'Fights the grime all night. The grime fights back.' },
};

// ───────────────────────── patron archetypes ─────────────────────────
// w: spawn weight by tier. grime: >0 likes filth, <0 hates it. expect: vibe they hope for.

export const ARCH = {
  regular: { label: 'Barfly', w: [10, 8, 5, 3, 2], wealth: [0.85, 1.2], drinks: [2, 4], rowdy: 0.25, grime: 0.3, expect: 5, tip: 0.8, patience: 30,
    prefs: { beer: 5, spirit: 3, wine: 0.5, cocktail: 0.3, weird: 0.2 },
    q: { hi: ['"Best bar in the city. Don\'t tell anyone."', '"I\'ve had worse. I\'ve had much worse here."'],
      ok: ['"It\'s a bar. It has bar things."', '"Same as always. Good."'],
      low: ['"Used to be a decent dump."', '"I could be drinking at home, for free, in peace."'] } },
  punk: { label: 'Punk', w: [5, 5, 3, 2, 1], wealth: [0.8, 1.1], drinks: [2, 5], rowdy: 0.55, grime: 0.8, expect: 5, tip: 0.6, patience: 26, likesBrawl: true,
    prefs: { beer: 6, spirit: 3, wine: 0.1, cocktail: 0.1, weird: 1 },
    q: { hi: ['"This place is disgusting. Five stars."', '"Never clean anything. Ever."'],
      ok: ['"Needs more noise."', '"It\'s fine. Kinda corporate."'],
      low: ['"Is that a NAPKIN? Sellout."', '"Too clean. I feel watched."'] } },
  biker: { label: 'Biker', w: [4, 4, 2, 1, 1], wealth: [0.9, 1.4], drinks: [3, 5], rowdy: 0.7, grime: 0.4, expect: 10, tip: 1.0, patience: 24, likesBrawl: true,
    prefs: { beer: 4, spirit: 5, wine: 0.1, cocktail: 0.2, weird: 0.3 },
    q: { hi: ['"Good bar. Nobody asked about my feelings."', '"I\'d fight for this place. Recreationally."'],
      ok: ['"Whiskey\'s wet. That\'s something."', '"Where\'s the pool table?"'],
      low: ['"I\'ve been thrown out of better."', '"Somebody\'s getting a talking-to."'] } },
  raccoons: { label: 'Three Raccoons in a Trench Coat', w: [4, 3, 2, 1.5, 1], wealth: [0.7, 1.1], drinks: [2, 3], rowdy: 0.2, grime: 1.0, expect: 0, tip: 0.5, patience: 34,
    prefs: { beer: 4, spirit: 2, wine: 1, cocktail: 1, weird: 2 },
    q: { hi: ['"We— I mean I, a single human— love this establishment."', '"The garbage here is EXQUISITE. The... ambience. We said ambience."'],
      ok: ['"One adult beverage for one adult man, please."', '*chittering, then a cough* "Business is good. Human business."'],
      low: ['"There is no visible trash. What kind of bar IS this?"', '"We are leaving. I am leaving. He is leaving."'] } },
  pigeon: { label: 'Pigeon in a Tiny Hat', w: [3, 2.5, 1.5, 1, 1], wealth: [0.7, 1.0], drinks: [1, 3], rowdy: 0.35, grime: 0.7, expect: 0, tip: 0.3, patience: 22,
    prefs: { beer: 3, spirit: 3, wine: 0.5, cocktail: 0.5, weird: 1 },
    q: { hi: ['"Coo. And I mean that sincerely."', '"Nice joint. Be a shame if nothing happened to it. Enjoy."'],
      ok: ['"Got any fries? Asking for a flock."', '"The boss sends his regards."'],
      low: ['"I got a statue with your name on it."', '"Coo." (derogatory)'] } },
  ghost: { label: 'Ghost', w: [2, 2.5, 2.5, 2, 2], wealth: [0.9, 1.5], drinks: [2, 4], rowdy: 0.05, grime: 0.2, expect: 10, tip: 1.2, patience: 60,
    prefs: { beer: 1, spirit: 8, wine: 2, cocktail: 1, weird: 2 },
    q: { hi: ['"I\'d haunt this place even if I weren\'t contractually obliged."', '"Finally, somewhere with spirits. I have waited 140 years to say that."'],
      ok: ['"Boo. Sorry — habit."', '"I died waiting for a drink once. Do not rush on my account."'],
      low: ['"This bar has no soul. And I would know."', '"I\'ve seen livelier crypts."'] } },
  clown: { label: 'Off-Duty Clown', w: [1.5, 1.5, 1, 1, 1], wealth: [0.8, 1.2], drinks: [2, 5], rowdy: 0.3, grime: 0.2, expect: 10, tip: 0.9, patience: 28,
    prefs: { beer: 3, spirit: 5, wine: 1, cocktail: 1, weird: 1 },
    q: { hi: ['*a single, contented honk*', '"First time I\'ve smiled without the paint in weeks."'],
      ok: ['"Rough gig. Kid\'s birthday. The kid heckled."', '"Don\'t ask about the car. There are eleven of us."'],
      low: ['*a long, sad honk*', '"And they say MY job is a joke."'] } },
  skeleton: { label: 'Skeleton', w: [1.5, 2, 2, 2, 2], wealth: [0.9, 1.3], drinks: [2, 4], rowdy: 0.15, grime: 0.1, expect: 10, tip: 1.0, patience: 40,
    prefs: { beer: 3, spirit: 5, wine: 1, cocktail: 1, weird: 2 },
    q: { hi: ['"I feel it in my bones. All of them."', '"Great place to rattle around."'],
      ok: ['"It goes right through me, but it\'s the ritual that counts."', '"I\'m only here for the atmosphere. No body to go home to."'],
      low: ['"Dead in here. I\'m an authority."', '"I have a bone to pick with management."'] } },
  slime: { label: 'Sentient Slime', w: [1.5, 2, 1.5, 1, 1], wealth: [0.7, 1.2], drinks: [2, 4], rowdy: 0.05, grime: 0.9, expect: 0, tip: 0.7, patience: 50,
    prefs: { beer: 3, spirit: 2, wine: 2, cocktail: 2, weird: 4 },
    q: { hi: ['"Blorp!" (delighted)', '"Glub glub." (it means: the floor here is delicious)'],
      ok: ['"Blorp."', '*absorbs a coaster thoughtfully*'],
      low: ['"Blorp." (it is a different, colder blorp)', '*oozes toward the exit with dignity*'] } },
  wizard: { label: 'Wizard', w: [1, 2.5, 3, 3, 3], wealth: [1.0, 1.8], drinks: [2, 4], rowdy: 0.2, grime: 0.0, expect: 25, tip: 1.4, patience: 30,
    prefs: { beer: 1, spirit: 2, wine: 4, cocktail: 2, weird: 6 },
    q: { hi: ['"A most enchanting tavern! I shall tip in a currency that still exists."', '"By my beard, a proper pour!"'],
      ok: ['"I foresaw this drink. I did not foresee the wait."', '"Is the jukebox supposed to hum in Aramaic?"'],
      low: ['"I have turned men into newts for less."', '"I\'ve conjured better from a puddle."'] } },
  robot: { label: 'Robot', w: [0.5, 2, 2.5, 3, 3], wealth: [1.0, 1.5], drinks: [2, 3], rowdy: 0.0, grime: -0.3, expect: 20, tip: 0.2, patience: 45,
    prefs: { beer: 1, spirit: 4, wine: 0.5, cocktail: 2, weird: 5 },
    q: { hi: ['"SATISFACTION: 97%. TIPPING SUBROUTINE: NOT FOUND."', '"THIS UNIT IS HAVING WHAT YOU CALL \'A NICE TIME\'."'],
      ok: ['"BEVERAGE ACQUIRED. PRETENDING TO SIP."', '"I AM A NORMAL CUSTOMER. BEEP. I MEAN, HELLO."'],
      low: ['"FILING COMPLAINT. PLEASE HOLD. YOUR COMPLAINT IS IMPORTANT TO US."', '"ERROR 418: THIS BAR IS A TEAPOT."'] } },
  alien: { label: 'Alien Tourist', w: [0.3, 1.5, 3, 4, 4], wealth: [1.4, 2.4], drinks: [2, 4], rowdy: 0.05, grime: 0.0, expect: 30, tip: 1.6, patience: 34,
    prefs: { beer: 1, spirit: 1, wine: 1, cocktail: 3, weird: 8 },
    q: { hi: ['"Authentic Earth squalor! The brochure undersold it!"', '"We will tell the whole quadrant. All four of us read reviews."'],
      ok: ['"Which of these liquids is the \'fun\' one?"', '"Is the small grey bird in the hat your leader?"'],
      low: ['"One star. We have many stars to choose from."', '"We crossed nine light-years for THIS?"'] } },
  dino: { label: 'Dinosaur in a Hawaiian Shirt', w: [0.3, 1.5, 2, 2, 2], wealth: [1.0, 1.6], drinks: [4, 7], rowdy: 0.4, grime: 0.2, expect: 20, tip: 1.0, patience: 26, big: true,
    prefs: { beer: 8, spirit: 2, wine: 0.5, cocktail: 2, weird: 1 },
    q: { hi: ['"RAWR means \'another round\' in dinosaur."', '"Vacation mode: ENGAGED. Tiny arms: IN THE AIR."'],
      ok: ['"Can\'t reach the bar snacks. Story of my life."', '"65 million years and I still can\'t find a decent lager."'],
      low: ['"I didn\'t survive extinction for THIS."', '"Low ceilings. Low standards."'] } },
  hipster: { label: 'Hipster', w: [0, 4, 5, 4, 3], wealth: [1.1, 1.7], drinks: [2, 4], rowdy: 0.1, grime: 0.15, expect: 35, tip: 1.0, patience: 24,
    prefs: { beer: 5, spirit: 2, wine: 2, cocktail: 4, weird: 3 },
    q: { hi: ['"I came here before it was cool. It is now cool. I am conflicted."', '"So authentic. I\'m telling no one. (I\'m telling everyone.)"'],
      ok: ['"Do you have anything more... obscure?"', '"The grime is nice. Is it locally sourced?"'],
      low: ['"It\'s giving \'chain restaurant\'."', '"I liked their earlier filth better."'] } },
  timetraveler: { label: 'Time Traveler', w: [0, 1, 1.5, 2, 2], wealth: [1.2, 2.2], drinks: [1, 3], rowdy: 0.1, grime: 0.0, expect: 30, tip: 1.5, patience: 30,
    prefs: { beer: 2, spirit: 2, wine: 2, cocktail: 3, weird: 6 },
    q: { hi: ['"This place is going to be huge. Was huge. Will have been huge."', '"I come here every night. Same night. It\'s complicated."'],
      ok: ['"Do NOT tell me what year it is. I\'m guessing."', '"I\'ve already had this drink. It was fine."'],
      low: ['"I travelled through time and this is the worst when."', '"In the future this is a parking lot. I see why."'] } },
  cat: { label: 'Cat in a Business Suit', w: [0, 1.5, 2.5, 3, 3], wealth: [1.2, 1.9], drinks: [2, 3], rowdy: 0.15, grime: -0.5, expect: 40, tip: 0.6, patience: 20,
    prefs: { beer: 0.5, spirit: 2, wine: 4, cocktail: 4, weird: 2 },
    q: { hi: ['"Acceptable." (this is the highest praise a cat can give)', '*slow blink of approval*'],
      ok: ['"I shall knock this glass off the bar. It is nothing personal."', '"My people will call your people. My people are also cats."'],
      low: ['"I have seen cleaner litter boxes."', '*stares at you, then at the door, then at you*'] } },
  vampire: { label: 'Vampire', w: [0, 1, 3, 4, 4], wealth: [1.5, 2.6], drinks: [2, 4], rowdy: 0.1, grime: -0.4, expect: 55, tip: 1.5, patience: 36,
    prefs: { beer: 0.2, spirit: 2, wine: 8, cocktail: 3, weird: 3 },
    q: { hi: ['"I have not enjoyed an evening this much since 1740."', '"Splendid. I shall return every night, forever. Literally."'],
      ok: ['"A red. The reddest you have."', '"Charming. Do keep the garlic bread to yourselves."'],
      low: ['"I have slept in nicer coffins."', '"Six hundred years and service has never been slower."'] } },
  suit: { label: 'Finance Guy', w: [0, 0.5, 4, 6, 5], wealth: [1.8, 3.0], drinks: [2, 5], rowdy: 0.4, grime: -0.8, expect: 60, tip: 1.3, patience: 18,
    prefs: { beer: 2, spirit: 3, wine: 3, cocktail: 6, weird: 1 },
    q: { hi: ['"This place is going to 10x. I\'m long on this bar."', '"Put it on the company card. All of it. The stool too."'],
      ok: ['"Do you validate parking? Do you validate ME?"', '"I\'m just here to network. Aggressively."'],
      low: ['"I\'ve seen better margins and better martinis."', '"This is a hard sell."'] } },
  influencer: { label: 'Influencer', w: [0, 0, 2.5, 5, 5], wealth: [1.4, 2.4], drinks: [1, 3], rowdy: 0.1, grime: -0.9, expect: 65, tip: 0.7, patience: 18, repMult: 3,
    prefs: { beer: 1, spirit: 1, wine: 3, cocktail: 8, weird: 4 },
    q: { hi: ['"You GUYS. This place. Link in bio."', '"Obsessed. Literally obsessed. Take my picture next to the pigeon."'],
      ok: ['"Is there better lighting? Like, anywhere?"', '"Hold on, I need forty photos of this drink."'],
      low: ['"My followers are going to hear about this. All eleven million."', '"Ew. Unfollow."'] } },
  superhero: { label: 'Off-Duty Superhero', w: [0, 0, 1, 2, 3], wealth: [1.2, 2.0], drinks: [2, 3], rowdy: 0.0, grime: -0.2, expect: 50, tip: 1.3, patience: 30, hero: true,
    prefs: { beer: 4, spirit: 3, wine: 1, cocktail: 3, weird: 2 },
    q: { hi: ['"A bar worth saving. I\'ll add it to the patrol."', '"Justice has been served. So has this excellent drink."'],
      ok: ['"I\'m off the clock. Please stop asking me to open jars."', '"No, I can\'t tell you who I am. Yes, the glasses are prescription."'],
      low: ['"This bar is beyond saving."', '"I sense great evil. Possibly from the restroom."'] } },
  celebrity: { label: 'Celebrity', w: [0, 0, 0, 1, 2.5], wealth: [2.5, 4.0], drinks: [2, 4], rowdy: 0.3, grime: -0.9, expect: 78, tip: 2.0, patience: 16, repMult: 5,
    prefs: { beer: 0.5, spirit: 2, wine: 4, cocktail: 6, weird: 3 },
    q: { hi: ['"Darling, this is my new favourite place. Don\'t tell the press."', '"You didn\'t see me here. But tell everyone."'],
      ok: ['"Do you know who I am? Because I\'ve forgotten."', '"No photos. Okay, one photo. Okay, a few."'],
      low: ['"My agent will hear about this."', '"I\'ve been in better movies than this bar."'] } },
  werewolf: { label: 'Werewolf', w: [0, 0, 0, 0, 0], wealth: [0.9, 1.5], drinks: [3, 6], rowdy: 0.8, grime: 0.3, expect: 10, tip: 1.0, patience: 20, likesBrawl: true,
    prefs: { beer: 6, spirit: 4, wine: 0.5, cocktail: 0.5, weird: 1 },
    q: { hi: ['"AWOOO— sorry. Great bar."', '"Best night of the month. Every month."'],
      ok: ['"Do I smell bacon? I ALWAYS smell bacon."', '"It\'s a phase. A lunar one."'],
      low: ['"Grrrr." (not a figure of speech)', '"I\'m this close to shedding on everything."'] } },
};
for (const id of Object.keys(ARCH)) ARCH[id].id = id;
export const ARCH_IDS = Object.keys(ARCH);

// ───────────────────────── forecast ─────────────────────────

export const WEATHER = {
  clear: { name: 'Clear', icon: '🌙', w: 5, arrivals: 1.0, text: 'A clear night. No excuses for anyone.' },
  rain: { name: 'Rain', icon: '🌧️', w: 2.5, arrivals: 0.8, arch: { slime: 3, ghost: 1 }, text: 'Rain. Fewer people, more puddles, extremely happy slimes.' },
  heat: { name: 'Heatwave', icon: '🥵', w: 1.5, arrivals: 1.12, kind: { beer: 1.6 }, text: 'A heatwave. Everyone wants something cold and nobody wants to talk.' },
  fog: { name: 'Fog', icon: '🌫️', w: 1.5, arrivals: 0.9, arch: { ghost: 4, vampire: 2, wizard: 2 }, text: 'Thick fog. Things are out tonight. Thirsty things.' },
  storm: { name: 'Thunderstorm', icon: '⛈️', w: 1, arrivals: 0.6, arch: { wizard: 2, skeleton: 2 }, text: 'A proper storm. Only the committed and the cursed are going out.' },
};

export const SPECIALS = {
  fullmoon: { name: 'Full Moon', icon: '🌕', tier: 0, arrivals: 1.1, rowdy: 1.6, arch: { werewolf: 7 },
    text: 'Full moon. Expect extra hair, extra teeth, and extra-large bar tabs.' },
  wizardcon: { name: 'WizardCon After-Party', icon: '🧙', tier: 0, arrivals: 1.2, arch: { wizard: 9 },
    text: 'The wizard convention let out early. They are thirsty, and they are arguing about wands.' },
  saucer: { name: 'Saucer Cruise in Port', icon: '🛸', tier: 0, arrivals: 1.2, budget: 1.2, arch: { alien: 9 },
    text: 'A cruise saucer has docked over the river. The tourists want "authentic local liquids".' },
  payday: { name: 'Payday', icon: '💸', tier: 0, arrivals: 1.25, budget: 1.5,
    text: 'Payday. Everyone is briefly rich and determined to fix that.' },
  trashday: { name: 'Trash Day Eve', icon: '🗑️', tier: 0, arrivals: 1.1, arch: { raccoons: 7, pigeon: 5 },
    text: 'The bins are out. The night belongs to raccoons, pigeons, and people who respect them.' },
  biggame: { name: 'The Big Game', icon: '🏆', tier: 0, needs: 'tv', arrivals: 1.5, miss: 0.75, rowdy: 1.3, kind: { beer: 1.5 },
    text: 'The Big Game is on. If you have a TV you will be packed. If not, you will hear cheering from elsewhere.' },
  bones: { name: 'Annual Bone Jamboree', icon: '💀', tier: 0, arrivals: 1.15, arch: { skeleton: 8, ghost: 3 },
    text: 'The Bone Jamboree is in town. Expect rattling, xylophone solos, and many spilled drinks.' },
  crawl: { name: 'Jurassic Pub Crawl', icon: '🦖', tier: 1, arrivals: 1.15, arch: { dino: 8 },
    text: 'A dinosaur pub crawl is headed your way. Stock beer. Stock so much beer.' },
  gallery: { name: 'Gallery Opening Nearby', icon: '🎨', tier: 1, arrivals: 1.2, arch: { hipster: 7, influencer: 3, cat: 2 },
    text: 'A gallery down the street has an opening. The crowd will drift over once the free wine runs out.' },
  villains: { name: 'Villain Mixer', icon: '🦹', tier: 2, arrivals: 1.15, rowdy: 1.4, budget: 1.3, arch: { vampire: 5, suit: 4, superhero: 3 },
    text: 'The League of Mild Evil is hosting a mixer. Big spenders. Monologues expected.' },
  premiere: { name: 'Movie Premiere', icon: '🎬', tier: 3, arrivals: 1.3, budget: 1.3, arch: { celebrity: 4, influencer: 6 },
    text: 'A premiere at the old cinema. The after-party needs somewhere to be seen.' },
};

export const BOOKINGS = {
  none: { name: 'Just a normal night', icon: '🌃', cost: 0, text: 'No specials. Whatever happens, happens.' },
  happy: { name: 'Happy Hour', icon: '🍻', cost: 0, arrivals: 1.25,
    text: 'Drinks 30% off until 10 PM. More bodies through the door, thinner margins.' },
  trivia: { name: 'Trivia Night', icon: '❓', cost: 40, arrivals: 1.2, mood: 3, arch: { wizard: 3, hipster: 3, robot: 3, timetraveler: 2 },
    text: 'Draws know-it-alls. The time travelers always win; nobody can prove how.' },
  karaoke: { name: 'Karaoke Night', icon: '🎤', cost: 60, needs: 'music', arrivals: 1.3, mood: 4, rowdy: 1.2,
    text: 'Needs a jukebox or stage. Loud, joyful, occasionally a war crime.' },
  band: { name: 'Live Band', icon: '🎸', cost: 160, needs: 'stage', arrivals: 1.5, mood: 8, vibe: 12,
    text: 'Needs a stage. A procedurally questionable band packs the room.' },
  dj: { name: 'DJ Night', icon: '🎧', cost: 260, needs: 'dance', tier: 2, arrivals: 1.6, mood: 8, vibe: 15, budget: 1.15,
    text: 'Needs a dance floor. The bass is technically a seismic event.' },
};

// ───────────────────────── goals ─────────────────────────

export const GOALS = [
  { id: 'first', text: 'Survive your first night', reward: 40 },
  { id: 'earn100', text: 'Take in $100 in a single night', reward: 60 },
  { id: 'fix1', text: 'Fix one of the bar\'s problems', reward: 50 },
  { id: 'hire', text: 'Hire your first employee', reward: 60 },
  { id: 'music', text: 'Get some music in here (jukebox)', reward: 80 },
  { id: 'clean', text: 'Reach 70% cleanliness', reward: 80 },
  { id: 'tier1', text: 'Become a Neighborhood Joint', reward: 250 },
  { id: 'expand', text: 'Expand the bar', reward: 200 },
  { id: 'regulars', text: 'Have 6 regulars', reward: 200 },
  { id: 'earn500', text: 'Take in $500 in a single night', reward: 300 },
  { id: 'tier2', text: 'Become a Cocktail Lounge', reward: 600 },
  { id: 'staff4', text: 'Employ 4 people (or things)', reward: 400 },
  { id: 'tier3', text: 'Become a City Hotspot', reward: 1500 },
  { id: 'earn2000', text: 'Take in $2,000 in a single night', reward: 1500 },
  { id: 'tier4', text: 'Become a Legendary Institution', reward: 5000 },
];
