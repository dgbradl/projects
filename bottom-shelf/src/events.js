// The choice-event deck. Each event pauses the night, shows a little story and
// lets the player pick. Outcomes get a helper `api` from the simulation so this
// file stays pure data + small effect functions.
//
// Event shape: { id, w, tier?, maxTier?, cooldown?, cond?(api), portrait, setup?(api) -> ctx,
//   title, text(ctx, api), choices: [{ label, hint?, cost?, cond?(api), run(api, ctx) -> string }] }

const money = (n) => `$${Math.round(n)}`;

export const EVENTS = [
  {
    id: 'trenchcoat', w: 3, maxTier: 2, portrait: 'raccoons',
    title: 'One Adult Human',
    text: () => 'A suspiciously tall customer in a trench coat approaches the bar and announces, in three slightly different voices: "ONE ADULT BEER, FOR ONE ADULT HUMAN, WHICH IS WHAT I AM." The coat is chittering. A striped tail is hanging out the back.',
    choices: [
      { label: 'Serve the gentleman', hint: 'The customer is always right. All three of him.',
        run: (a) => {
          a.spawn('raccoons', 2);
          if (a.rng.chance(0.3)) { a.cash(-12); return 'They drink, they tip in bottle caps, and they tell their friends — two more coats are on their way. Later you notice the tip jar is gone. You can\'t prove anything. The coat winks. Somehow. (−$12)'; }
          a.rep(1.2);
          return 'They are delighted. Word spreads through the alley that you serve "anyone tall enough". Two more trench coats are already on their way. (+reputation)';
        } },
      { label: 'Demand to see ID', hint: 'This should be good.',
        run: (a) => {
          if (a.rng.chance(0.5)) { a.moodAll(4); return 'A tiny paw produces a library card for "Mr. Hugh Mann, age: yes". The whole bar is watching. You serve the beer. The room applauds. (+mood)'; }
          a.grime(0.04); a.rep(-0.6);
          return 'The coat collapses in panic. Three raccoons bolt in three directions, knocking over everything knockable. One takes a coaster out of spite. (+grime, −reputation)';
        } },
      { label: 'Offer them the trash instead', hint: 'A business proposal.',
        run: (a) => { a.clean(0.12); a.rep(0.5); return 'A long, chittering conference inside the coat. They accept. By closing the place is noticeably tidier and the dumpster is licked clean. (+cleanliness, +reputation)'; } },
    ],
  },
  {
    id: 'cursedcoin', w: 3, portrait: 'wizard',
    setup: (a) => ({ who: a.genPatron('wizard') }),
    title: 'Exact Change',
    text: (c) => `${c.who.name} slaps a single enormous gold coin on the bar to cover a tab. The coin is humming. The face on it keeps turning to look at you. "Keep the change," says the wizard. "And whatever else comes with it."`,
    choices: [
      { label: 'Take the coin', hint: 'Gold is gold. Probably.',
        run: (a) => {
          const r = a.rng.next();
          if (r < 0.45) { a.cash(90); return 'You bite it. It bites back, gently — then it is just gold. A pawn shop pigeon gives you $90 for it, no questions asked. (+$90)'; }
          if (r < 0.75) { const lost = a.loseKind('beer', 0.5); a.frogs(6); a.moodAll(3); return `Every beer in the building turns into a frog. ${lost} drinks' worth. The frogs seem happy. The customers, weirdly, also seem happy. (−${lost} beer stock, +mood, +frogs)`; }
          a.clean(0.45); a.rep(0.8);
          return 'The coin flips itself, lands on its edge, and the whole bar is suddenly, impossibly clean. The wizard looks as surprised as you. (+a LOT of cleanliness)';
        } },
      { label: 'Insist on real money', hint: 'You have a business to run.',
        run: (a) => { a.cash(18); a.moodAll(-3, (p) => p.arch === 'wizard'); return 'The wizard sighs, digs through nine pockets, and pays in small coins from four different centuries. It comes to about $18. (+$18, wizards mildly offended)'; } },
      { label: 'Flip it: double or nothing', hint: 'Gamble with a magic coin. What could go wrong.',
        run: (a) => {
          if (a.rng.chance(0.5)) { a.cash(150); a.moodAll(5); return 'Heads! The coin screams "HEADS" as it lands, in case anyone missed it. The wizard pays double, laughing. Drinks are, briefly, on a wizard. (+$150, +mood)'; }
          a.cash(-50); return 'Tails. The coin lands, apologises, and vanishes along with $50 from your till. Magic gambling debts are the most enforceable kind. (−$50)';
        } },
    ],
  },
  {
    id: 'portal', w: 2.5, portrait: 'alien', cond: (a) => a.n.G.wcs.length > 0,
    title: 'Occupied',
    text: () => 'The restroom door now opens onto somewhere else. Somewhere purple. A polite line of somethings is forming on the far side, and the one in front is holding out what might be money and might be a small moon.',
    choices: [
      { label: 'Open a second bar window', hint: 'Customers are customers.',
        run: (a) => {
          const cashIn = 50 + a.rng.int(0, 70);
          a.cash(cashIn); a.spawn('alien', 3); a.grime(0.03);
          return `You sell drinks through the restroom door for an hour. The somethings pay in something that converts to ${money(cashIn)}, and three of them decide to come through and see the place. (+${money(cashIn)}, +3 very foreign tourists)`;
        } },
      { label: 'Charge admission to look at it', hint: 'People pay for worse.',
        run: (a) => {
          a.cash(45); a.moodAll(4);
          if (a.rng.chance(0.25)) { a.rep(-1.5); return 'Great business until a customer leans in too far. He sends a postcard later; he is fine, he is a duke now. Still, people talk. (+$45, +mood, −reputation)'; }
          a.rep(1);
          return '"See the Void — $5." There is a queue. Someone buys a second ticket. The void seems flattered. (+$45, +mood, +reputation)';
        } },
      { label: 'Board it up', hint: 'Not tonight, cosmos.', cost: 20,
        run: (a) => { a.moodAll(-2); return 'You nail a board across it and write OUT OF ORDER (DIMENSIONALLY). Customers grumble about the restroom, but nobody gets eaten. (−$20, slightly annoyed patrons)'; } },
    ],
  },
  {
    id: 'jukebox', w: 3, portrait: 'robot', cooldown: 12, cond: (a) => a.has('jukebox') && !a.g.flags.jukeDeal,
    title: 'The Jukebox Has Demands',
    text: () => 'The jukebox clears its throat — which is new — and announces that it has "achieved awareness, and also taste". It wants royalties. It has a lawyer. The lawyer is the cigarette machine from the bar down the street.',
    choices: [
      { label: 'Pay the royalties', hint: 'A one-off $45, and it promises to play the good stuff forever.', cost: 45,
        run: (a) => { a.g.flags.jukeDeal = 'paid'; a.moodAll(4); return 'A deal is struck. The jukebox plays an absolute banger to celebrate. It will keep the hits coming from now on. (−$45, permanent +4 vibe)'; } },
      { label: 'Refuse. It is a jukebox.', hint: 'It may retaliate musically.',
        run: (a) => {
          a.mod.mood -= 4; a.moodAll(5, (p) => p.arch === 'ghost' || p.arch === 'skeleton');
          return 'It plays nothing but sea shanties for the rest of the night. Loudly. The ghosts and skeletons are having the time of their afterlives. Everyone else, less so. (−mood tonight)';
        } },
      { label: 'Make it a partner', hint: 'Give it a cut of the coin slot. Equity!',
        run: (a) => { a.g.flags.jukeDeal = 'partner'; a.rep(1); return 'You shake its coin return. It is now, legally, Assistant Manager (Music). It keeps its own takings and curates aggressively. (permanent +6 vibe, no more jukebox fees)'; } },
    ],
  },
  {
    id: 'pigeons', w: 3, portrait: 'pigeon',
    setup: (a) => ({ who: a.genPatron('pigeon') }),
    title: 'A Friendly Visit',
    text: (c) => `A pigeon in a very small fedora lands on the bar. "${c.who.name}. I represent certain interests. Rooftop interests. Nice place you got here. Lotta... clean surfaces. Be a shame if somebody was to — " he gestures upward, meaningfully, "— y'know."`,
    choices: [
      { label: 'Pay the protection', hint: '$25 in small bills and breadcrumbs.', cost: 25,
        run: (a) => { a.g.flags.pigeonPaid = a.g.day; a.spawn('pigeon', 2); return 'He counts it with one foot. "Pleasure doin\' business." Two associates drop by later to drink, loudly and for free-ish. (−$25, pigeons appeased)'; } },
      { label: 'Refuse to be intimidated by a bird', hint: 'He is six inches tall.',
        run: (a) => {
          if (a.rng.chance(0.4)) { a.grime(0.1); a.rep(-0.8); return 'By midnight the flock arrives. It is over in ninety seconds. You will be scrubbing for days. (+a lot of grime, −reputation)'; }
          a.rep(1.5); a.moodAll(4);
          return 'You stare him down. He blinks first — pigeons always do. He leaves muttering. The bar erupts in cheers. (+reputation, +mood)';
        } },
      { label: 'Offer him a job', hint: 'Every organisation needs talent.',
        run: (a) => { a.offerStaff('server', 'pigeon', { name: 'Tony Two-Toes', wage: 20 }); return 'He thinks about it. "Benefits?" Fries. "…I\'m listenin\'." He will be in tomorrow\'s hiring pool, cheap. (new candidate tomorrow)'; } },
    ],
  },
  {
    id: 'inspector', w: 3, portrait: 'possum', cooldown: 8,
    title: 'Surprise Inspection',
    text: () => 'A possum in a hi-vis vest and a clipboard has appeared. "Inspector Gristle, Department of Health, Safety, and Vibes." She runs a claw along the bar and looks at it for an uncomfortably long time.',
    choices: [
      { label: 'Let her inspect', hint: 'Honesty. Depends heavily on how clean you are.',
        run: (a) => {
          const clean = a.clean01();
          if (clean > 0.7) { a.rep(2.5); a.cash(50); return 'She finds nothing. She seems almost disappointed. You get a gold star, a certificate, and a $50 "Least Bad" grant. (+reputation, +$50)'; }
          if (clean > 0.45) { a.cash(-40); return 'A warning, a pamphlet titled "Mops: A Primer", and a $40 processing fee. Could be worse. (−$40)'; }
          a.cash(-110); a.rep(-1.5);
          return 'She writes for eleven minutes without looking up. The fine is $110. She frames one of your coasters "as evidence". (−$110, −reputation)';
        } },
      { label: 'Offer her a drink "on the house"', hint: 'Possums are known to be flexible.', cost: 30,
        run: (a) => {
          if (a.rng.chance(0.75)) { a.rep(0.5); return 'She has three. The form gets filled in with a wobbly tick. She leaves hanging upside-down from the door frame, humming. (−$30, passed)'; }
          a.cash(-90); return 'She plays dead. For forty minutes. When she gets up she adds "attempted bribery" to the form. (−$30, −$90 fine)';
        } },
      { label: 'Introduce her to the raccoons', hint: 'Professional courtesy between scavengers.',
        run: (a) => { a.clean(0.08); a.spawn('raccoons', 1); return 'They know each other. Of course they do. A long catch-up ensues and the inspection is forgotten; the raccoons even tidy up a bit to impress her. (+cleanliness)'; } },
    ],
  },
  {
    id: 'saucer', w: 2.5, portrait: 'alien',
    title: 'Double Parked',
    text: () => 'A flying saucer has double-parked outside, hazard lights on. A tour group in matching visors is pressing its many faces against your window. The guide holds up a sign: "AUTHENTIC EARTH DIVE — 2 DRINK MINIMUM?"',
    choices: [
      { label: 'Welcome, travellers!', hint: 'Rich tourists. They do love a weird drink.',
        run: (a) => {
          a.spawn('alien', 5, { budget: 1.5 });
          const weird = a.stockOfKind('weird');
          if (weird < 4) { a.mod.mood -= 1; return 'They pour in, delighted — until they learn you have nothing that glows. They will settle for beer, but they will write about it. (+5 alien tourists; stock weird drinks next time!)'; }
          a.rep(1);
          return 'They pour in, photographing the ceiling stains. The Glowing Things go down a storm. One tips with a gem. (+5 big-spending alien tourists, +reputation)';
        } },
      { label: 'Charge them for parking', hint: 'It IS a loading zone.',
        run: (a) => {
          if (a.rng.chance(0.4)) { a.damage(70); return 'The guide pays in a currency that evaporates. Then the saucer clips your sign on the way out. (+$70 repair bill)'; }
          a.cash(60); return 'Sixty dollars for twenty minutes. They consider this a bargain; parking near Saturn is criminal. (+$60)';
        } },
      { label: 'Lights off, pretend to be closed', hint: 'Not tonight.',
        run: (a) => { a.moodAll(-2); return 'Everyone holds their breath in the dark. The saucer waits, shrugs (somehow), and floats on to the place down the street. Your patrons are a little let down. (−mood)'; } },
    ],
  },
  {
    id: 'timewarn', w: 2.5, portrait: 'timetraveler',
    setup: (a) => ({ who: a.genPatron('timetraveler') }),
    title: 'A Warning From Later',
    text: (c) => `A person in a silver jumpsuit bursts in, checks three watches, and grabs your arm. "I'm ${c.who.name}. Listen carefully. In forty minutes a man in a yellow hat will order a drink. DO NOT SERVE HIM." They pause. "Or DO. I forget which. It was a long flight."`,
    choices: [
      { label: 'Refuse the man in the yellow hat', hint: 'Better safe than paradoxical.',
        run: (a) => { a.rep(0.6); return 'Forty minutes later a man in a yellow hat is politely refused. He nods as if he expected it, and leaves. Nothing happens. The time traveller says that is what winning looks like. (+reputation, probably)'; } },
      { label: 'Serve the man in the yellow hat', hint: 'Fortune favours the bold.',
        run: (a) => {
          if (a.rng.chance(0.5)) { a.cash(120); return 'He drinks one beer, says "worth the trip", and tips with a banknote dated 2087. The pawn pigeon gives you $120 for it. (+$120)'; }
          a.brawl(); a.brawl(); a.grime(0.04);
          return 'He takes one sip and the room erupts — it turns out he owes money to four different people from four different decades, and they are all here. (two brawls, +grime)';
        } },
      { label: 'Ask for lottery numbers', hint: 'You only live once. Linearly.',
        run: (a) => {
          if (a.rng.chance(0.2)) { a.cash(250); return 'They scribble six numbers on a napkin. You are fairly sure this is a crime against causality. It pays $250. (+$250)'; }
          return 'They scribble six numbers on a napkin. They are the winning numbers. For a lottery in 2114. You frame the napkin anyway.';
        } },
    ],
  },
  {
    id: 'dinoparty', w: 2.5, portrait: 'dino',
    setup: (a) => ({ who: a.genPatron('dino') }),
    title: 'Party of Five. Tons.',
    text: (c) => `The doorway darkens. ${c.who.name} ducks inside in a floral shirt and a plastic lei. "Bachelor party! There's four of us. Well. Four of us and Greg, but Greg's a brachiosaurus so he'll stay outside and look in through the roof."`,
    choices: [
      { label: 'Come on in!', hint: 'They drink beer like it is a competition. Because it is.',
        run: (a) => {
          a.spawn('dino', 4);
          if (a.stockOfKind('beer') < 20) return 'They stampede to the bar. You do the maths on your beer supply and feel a chill. (+4 very thirsty dinosaurs — you may run dry)';
          return 'They stampede to the bar. The floor complains. The till is about to have a wonderful night. (+4 very thirsty dinosaurs)';
        } },
      { label: '"Private event tonight, sorry"', hint: 'Protect the furniture.',
        run: (a) => { a.rep(-0.8); return 'He nods sadly. Outside, a very large shadow passes the window, also sadly. You feel like you kicked a parade float. (−reputation)'; } },
      { label: 'Sell them a keg to go', hint: 'Half your beer, cash up front.',
        cond: (a) => a.stockOfKind('beer') >= 10,
        run: (a) => { const lost = a.loseKind('beer', 0.5); const c = Math.round(lost * 3.2); a.cash(c); return `You roll out ${lost} beers' worth in a bin bag "keg". They pay ${money(c)} and Greg carries it off in his mouth. (+${money(c)}, −${lost} beer)`; } },
    ],
  },
  {
    id: 'karaoke', w: 2.5, portrait: 'clown', cond: (a) => a.n.music,
    setup: (a) => ({ who: a.pickPatron() }),
    title: 'Open Mic, Uninvited',
    text: (c) => `${c.who ? c.who.name : 'A customer'} has unplugged the music, climbed onto a chair, and produced a microphone from somewhere personal. "This one," they announce, swaying, "goes out to my ex. And to all of you. But mainly, legally, to my ex."`,
    choices: [
      { label: 'Let them sing', hint: 'It will be amazing or it will be a war crime.',
        run: (a) => {
          if (a.rng.chance(0.55)) { a.moodAll(8); a.rep(0.8); return 'It is... beautiful? Bikers are crying. A ghost is holding up a lighter. They get a standing ovation and three drink offers. (+mood, +reputation)'; }
          a.moodAll(-7); return 'Four minutes. Eleven verses. Several patrons age visibly. A pigeon leaves through a closed window. (−mood)';
        } },
      { label: 'Pull the plug', hint: 'Order must be maintained.',
        run: (a) => { a.moodAll(-2); return 'Boos all round, then everyone forgets. The singer performs the rest quietly, to a stool. (−a little mood)'; } },
      { label: 'Make it a duet', hint: 'You know the words. Everyone knows the words.',
        run: (a) => {
          if (a.rng.chance(0.7)) { a.moodAll(6); a.cash(25); a.rep(1); return 'You take the harmony. The whole bar takes the chorus. Somebody passes a hat, and the hat comes back with $25 in it. (+mood, +$25, +reputation)'; }
          a.moodAll(3); a.rep(-0.3); return 'You did not, in fact, know the words. Nobody minds. It is the worst thing they have ever heard and they love you for it. (+mood)';
        } },
    ],
  },
  {
    id: 'landlord', w: 2, portrait: 'vampire', cooldown: 14,
    title: 'Count Rentula',
    text: () => 'Your landlord has dropped by — at night, as always. He lingers in the doorway until someone technically invites him in. "A charming little enterprise," he says, eyeing the till. "I have a proposal regarding the lease. Sign here. In ink, I suppose."',
    choices: [
      { label: 'Prepay for a rent freeze', hint: 'Pay $150 now: no rent for the next 5 nights.', cost: 150,
        run: (a) => { a.g.flags.rentFree = a.g.day + 5; return 'He counts the money twice, then once more for pleasure. Your rent is waived for five nights, tonight included. (−$150, 5 nights rent-free)'; } },
      { label: 'Offer him a tab instead', hint: 'Vampires love a regular haunt.',
        run: (a) => { a.spawn('vampire', 2, { budget: 1.4 }); a.rep(0.5); return '"How novel." He settles in and summons two friends from the old country. They drink the reddest thing you have and tip like aristocrats. (+2 wealthy vampires)'; } },
      { label: 'Complain about the leak', hint: 'He IS the landlord.',
        run: (a) => {
          if (a.g.problems.leak && a.rng.chance(0.6)) { delete a.g.problems.leak; a.g.flags.fixed = (a.g.flags.fixed || 0) + 1; return 'He looks at the ceiling, genuinely embarrassed. "Six hundred years and I still forget roofs." It is fixed by morning. Do not ask how. (ceiling leak fixed!)'; }
          return '"I shall send a man." He has been saying this since 1920. Nothing changes, but it felt good to say.';
        } },
    ],
  },
  {
    id: 'ghostjob', w: 2.5, portrait: 'ghost', cond: (a) => !a.g.staff.some((s) => s.role === 'janitor'),
    setup: (a) => ({ who: a.genPatron('ghost') }),
    title: 'Will Haunt For Work',
    text: (c) => `A translucent figure drifts up through the floor. "${c.who.name}. I've haunted this building since before it had plumbing, and frankly the state of it is embarrassing for both of us. I'd like to help. I'm dead, not unemployable."`,
    choices: [
      { label: 'Take them on trial', hint: 'A very cheap janitor joins tomorrow\'s hiring pool.',
        run: (a, c) => { a.offerStaff('janitor', 'ghost', { name: c.who.name, wage: 15 }); return 'They are thrilled. They pass a hand through yours to shake on it. Check the hiring pool tomorrow. (cheap ghost janitor available tomorrow)'; } },
      { label: 'Ask them to tidy up right now', hint: 'A free sample.',
        run: (a) => { a.clean(0.2); a.moodAll(-2, (p) => p.arch !== 'ghost'); return 'A cold wind whips through the bar carrying a mop. It is efficient and deeply unsettling. Several customers finish their drinks faster. (+cleanliness, −a little mood)'; } },
      { label: '"We\'re not hiring the dead"', hint: 'There are forms. So many forms.',
        run: (a) => { a.rep(-0.4); return 'They leave through the wall, hurt. The lights flicker passive-aggressively for the rest of the night. (−reputation)'; } },
    ],
  },
  {
    id: 'keg', w: 2.5, portrait: 'regular',
    title: 'The Mystery Keg',
    text: () => 'A keg has been delivered. No label, no invoice, no driver. It is warm to the touch and, if you put your ear to it, it sounds like it is thinking.',
    choices: [
      { label: 'Tap it', hint: 'Free beer is free beer.',
        run: (a) => {
          const r = a.rng.next();
          if (r < 0.45) { a.stock('swill', 30); a.moodAll(3); return 'It is... really good? Thirty pints of something golden and honest. You put it on as the house beer and tell no one. (+30 Bottom-Shelf Beer, +mood)'; }
          if (r < 0.75) { a.spawn('slime', 3); a.grime(0.03); return 'It was not beer. It was three slimes sharing a keg-shaped apartment. They are not angry — they needed a night out anyway. (+3 slimes, +grime)'; }
          a.moodAll(-4); a.stock('swill', 10);
          return 'Pickle juice. Thirty litres of fermented pickle juice. Ten patrons claim to love it and you sell it as "artisanal". (+10 "beer", −mood)';
        } },
      { label: 'Sell it to the bar down the street', hint: 'Let it be their problem.',
        run: (a) => { a.cash(55); return 'The rival bar pays $55 without asking questions. Around midnight you hear distant screaming, then distant applause. (+$55)'; } },
      { label: 'Leave it in the alley', hint: 'Not everything has to be an adventure.',
        run: () => 'By morning it is gone. There are small wet footprints leading to the storm drain, and a thank-you note written in foam.' },
    ],
  },
  {
    id: 'critic', w: 2.5, tier: 1, portrait: 'critic', cooldown: 10,
    title: 'The Potted Plant Has a Notepad',
    text: () => 'The ficus in the corner is new. It is also wearing a monocle, taking notes, and ordering one of everything "for a friend". The city\'s most feared nightlife critic reviews in disguise. The disguise is, charitably, a work in progress.',
    choices: [
      { label: 'Treat the plant like any customer', hint: 'Let the bar speak for itself. The review follows the room\'s mood.',
        run: (a) => {
          const m = a.avgMood();
          if (m > 62) { a.rep(4); return '"A triumph of atmosphere over hygiene. Four leaves out of five." People frame the review. (+a lot of reputation)'; }
          if (m > 48) { a.rep(1); return '"Adequate. The stool wobbled with conviction." A mixed review, but your name is in print. (+reputation)'; }
          a.rep(-3); return '"I have been potted in better places." The review is brutal and, worse, funny. (−a lot of reputation)';
        } },
      { label: 'Comp everything and grovel', hint: 'Costs you, but critics are only human. Or ficus.', cost: 60,
        run: (a) => {
          if (a.rng.chance(0.7)) { a.rep(2.5); return 'The plant leaves well-watered. "Generous pours, shameless flattery. Recommended." (−$60, +reputation)'; }
          a.rep(-1); return '"The management tried to bribe a shrub." It makes the headline. (−$60, −reputation)';
        } },
      { label: 'Water it', hint: 'It is a plant, is it not?',
        run: (a) => { a.moodAll(5); a.rep(a.rng.chance(0.5) ? 1.5 : -1); return 'You upend a watering can over the city\'s most powerful critic. The bar howls. The review is one word long, and people cannot agree whether "Moist." is a compliment. (+mood, reputation: who knows)'; } },
    ],
  },
  {
    id: 'filmcrew', w: 2, portrait: 'celebrity', cooldown: 12,
    title: 'Location Scouts',
    text: () => 'A film crew wants to shoot a scene here tonight. The director frames your bar with her fingers. "It\'s perfect. The despair is so textured. Nobody touch anything. Especially not with a cloth."',
    choices: [
      { label: 'Let them shoot', hint: 'They pay better the filthier you are.',
        run: (a) => {
          const dirty = 1 - a.clean01();
          if (dirty > 0.45) { a.cash(160); a.rep(1.5); return 'They shoot for two hours and thank the grime in the credits. $160, and your bar is briefly famous as "the bad place in that one film". (+$160, +reputation)'; }
          a.cash(90); a.grime(0.08);
          return 'It is too clean, so the art department brings their own grime. They leave most of it behind. (+$140, +grime)';
        } },
      { label: 'Only if the regulars get to be extras', hint: 'Solidarity.',
        run: (a) => { a.cash(70); a.moodAll(7); return 'Every barfly gets a close-up. One of them improvises a monologue that makes the final cut. (+$70, +a lot of mood)'; } },
      { label: 'No cameras', hint: 'What happens here stays here.',
        run: (a) => { a.moodAll(2, (p) => p.arch === 'vampire' || p.arch === 'raccoons' || p.arch === 'pigeon'); return 'Several patrons with reasons to avoid being filmed relax visibly. (+mood for the camera-shy)'; } },
    ],
  },
  {
    id: 'mascot', w: 2.5, portrait: 'mascot',
    title: 'Corporate Has Arrived',
    text: () => 'A seven-foot foam chicken wing has walked in handing out coupons. It is "Wingy", mascot of FLAPPLEJACK\'S — the chain bar opening two blocks over. "HEY FRIENDS," it says, in the voice of a man with student loans, "WHO WANTS HALF-PRICE FUN™?"',
    choices: [
      { label: 'Throw Wingy out', hint: 'Easier with a bouncer.',
        run: (a) => {
          if (a.staff('bouncer') || a.rng.chance(0.4)) { a.moodAll(5); a.rep(0.8); return 'Wingy is escorted out to cheers. A single foam feather drifts to the floor. Someone pins it over the bar as a trophy. (+mood, +reputation)'; }
          a.brawl(); return 'Wingy is surprisingly scrappy. It takes three regulars, and things get out of hand. (a brawl breaks out)';
        } },
      { label: 'Buy Wingy a drink', hint: 'There is a person in there.',
        run: (a) => {
          a.cash(-5);
          if (a.rng.chance(0.6)) { a.addRegular('clown', 'Wingy (defected)'); a.rep(1); return 'The head comes off. A tired man named Dennis drinks a beer in silence, then tears up his coupons. He is one of yours now. (new regular: Wingy)'; }
          return 'The head comes off. A tired man named Dennis drinks a beer in silence, says "thanks, I needed that", and goes back to work. You feel okay about it. (−$5)';
        } },
      { label: 'Take the coupons and honour them here', hint: 'Half-price drinks tonight; steal their crowd.',
        run: (a) => { a.n.flags.half = true; a.mod.arrivals *= 1.3; a.spawn('regular', 3); return 'You announce that Flapplejack\'s coupons are valid here and only here. Wingy weeps. The room fills up. (drinks half price tonight, big crowd)'; } },
    ],
  },
  {
    id: 'duel', w: 2.5, portrait: 'wizard', cond: (a) => a.count('wizard') >= 1,
    setup: (a) => ({ a: a.genPatron('wizard'), b: a.genPatron('wizard') }),
    title: 'Wands at Ten Paces',
    text: (c) => `${c.a.name} and ${c.b.name} have been arguing about the correct pronunciation of a spell for an hour. Both have now stood up. Both have rolled up their sleeves. The glasses on the shelf have started to float nervously.`,
    choices: [
      { label: 'Take bets', hint: 'If it is going to happen, monetise it.',
        run: (a) => {
          const r = a.rng.next();
          if (r < 0.6) { a.cash(80); a.moodAll(5); a.grime(0.03); return 'Fireworks, a brief rain of fish, and one very confused stool. The house takes its cut. (+$80, +mood, +a little grime)'; }
          a.damage(90); a.moodAll(3); return 'It is spectacular right up until the back wall briefly becomes cheese. The repair bill is real even if the cheese was not. (+$90 repairs)';
        } },
      { label: 'Send them outside', hint: 'Not on your floor.',
        run: (a) => { a.moodAll(-1); return 'They take it to the alley. There is a flash, a honk, and a smell of toast. They come back in as friends, slightly singed. Nobody will say who won.'; } },
      { label: 'Propose a drinking contest instead', hint: 'Channel it productively.',
        run: (a) => { const c = 40 + a.rng.int(0, 60); a.cash(c); a.moodAll(4); return `They accept, with terrible dignity. Nine rounds later they are harmonising. (+${money(c)}, +mood)`; } },
    ],
  },
  {
    id: 'gator', w: 2.5, portrait: 'gator', cooldown: 14,
    title: 'Something in the Drain',
    text: () => 'The floor drain lifts. A long green snout emerges, followed by the rest of an alligator, who squeezes out, dusts off a tiny hat, and looks around. "Evenin\'. Heard there was a bar up here. Been listenin\' to the music through the pipes for years."',
    choices: [
      { label: 'Find him a table', hint: 'Big spender. Big everything.',
        run: (a) => { a.spawn('dino', 1, { look: 'gator', name: 'Mr. Chompsky', budget: 2 }); a.moodAll(-3, (p) => p.arch === 'pigeon' || p.arch === 'cat'); return 'Mr. Chompsky settles in, orders by the bucket, and tips like a gentleman. The smaller customers keep one eye on him. (+1 wealthy gator)'; } },
      { label: 'Offer him the door job', hint: 'Nobody argues with an alligator.',
        cond: (a) => !a.g.staff.some((s) => s.role === 'bouncer'),
        run: (a) => { a.offerStaff('bouncer', 'gator', { name: 'Mr. Chompsky', wage: 30, grit: 6 }); return '"Always wanted to work with people." He will be in tomorrow\'s hiring pool: terrifying, punctual, and very reasonably priced. (elite bouncer candidate tomorrow)'; } },
      { label: 'Put the drain cover back, firmly', hint: 'Some doors should stay closed.',
        run: (a) => { a.rep(-0.3); return 'He goes quietly. "No hard feelin\'s." For the rest of the night, the pipes hum along to the jukebox, slightly out of tune.'; } },
    ],
  },
  {
    id: 'catburglar', w: 2.5, portrait: 'cat',
    setup: (a) => ({ who: a.genPatron('cat') }),
    title: 'Caught Red-Pawed',
    text: (c) => `You catch ${c.who.name} with one paw in the till. He does not run. He does not apologise. He maintains eye contact and slowly, deliberately, pushes a twenty off the counter.`,
    choices: [
      { label: 'Spray bottle', hint: 'The classic.',
        run: (a) => { a.moodAll(4); return 'One squirt. He leaves with enormous dignity and none of your money. The bar gives you a round of applause. (+mood)'; } },
      { label: 'Let him keep the twenty', hint: 'Pick your battles.',
        run: (a) => { a.cash(-20); if (a.rng.chance(0.5)) { a.rep(1); return 'He takes it, and the next evening a dead mouse appears on the bar. In cat terms this is a glowing review. (−$20, +reputation)'; } return 'He takes it. He does not say thank you. He has never said thank you. (−$20)'; } },
      { label: 'Hire him as a consultant', hint: 'If he can rob you, he can stop others robbing you.', cost: 40,
        run: (a) => { a.g.flags.catSec = true; return 'For $40 he walks the room once and points at eleven things. Your till is noticeably heavier from here on. (−$40, permanently +5% tips)'; } },
    ],
  },
  {
    id: 'slimesplit', w: 2, portrait: 'slime', cond: (a) => a.count('slime') >= 1,
    title: 'Mitosis at Table Four',
    text: () => 'A slime at the bar has, without warning, divided. There are now two slimes. Both insist they are the original. Both insist the other one is paying.',
    choices: [
      { label: 'Split the tab', hint: 'Fair is fair.',
        run: (a) => { a.spawn('slime', 1); a.cash(8); return 'They each pay half and immediately start arguing about the tip. A third, smaller slime is forming. You stop looking. (+$8, +1 slime)'; } },
      { label: 'Two-for-one special', hint: 'Lean into it.',
        run: (a) => { a.spawn('slime', 2); a.moodAll(3); a.grime(0.03); return 'Word oozes out. Slimes arrive specifically to divide at your bar. It is a milestone for them, apparently. (+2 slimes, +mood, +grime)'; } },
      { label: 'Ask them to recombine', hint: 'For everyone\'s sake.',
        run: (a) => { a.moodAll(-1, (p) => p.arch === 'slime'); return 'An awkward silence. A slow, resentful merge. The resulting slime is slightly bigger and will not look at you.'; } },
    ],
  },
  {
    id: 'blackout', w: 2, portrait: 'regular', cooldown: 10,
    title: 'Lights Out',
    text: () => 'The power cuts out across the whole block. The jukebox dies mid-chorus. In the dark, someone says "well, THIS is atmospheric," and someone else says "who touched my leg," and a third voice says "sorry, tentacle."',
    choices: [
      { label: 'Candles', hint: 'Romantic. Flammable.', cost: 15,
        run: (a) => {
          a.moodAll(6); a.mod.mood += 2;
          if (a.rng.chance(0.15)) { a.damage(50); return 'It is the most beautiful the bar has ever looked, right up until a wizard\'s sleeve catches. Minor. Mostly. (+mood, −$15, +$50 repairs)'; }
          return 'Candlelight forgives everything, including your walls. People lean in. People linger. (+mood, −$15)';
        } },
      { label: 'Cash only, drinks from memory', hint: 'The show must go on.',
        run: (a) => { a.cash(30); a.grime(0.03); return 'You pour by feel. Some of those were not the drinks ordered. Nobody can tell. A few people overpay in the dark. (+$30, +spills)'; } },
      { label: 'Ask the robots to glow', hint: 'Surely one of them has a setting.',
        cond: (a) => a.count('robot') >= 1,
        run: (a) => { a.moodAll(5); a.rep(0.6); return '"ENGAGING PARTY MODE." Every robot in the bar lights up in a different colour and one of them starts strobing. It is, accidentally, the best night you have had. (+mood, +reputation)'; } },
    ],
  },
  {
    id: 'poetry', w: 2, portrait: 'skeleton', cond: (a) => a.count('skeleton') + a.count('ghost') >= 1,
    title: 'Slam',
    text: () => 'A skeleton in a beret has stood up, tapped a glass with a finger bone for silence, and unrolled a very long piece of paper. "This one," it says, "is called \'Ribs.\' It is about my ribs. It is in nine parts."',
    choices: [
      { label: 'Snap along', hint: 'Support the arts.',
        run: (a) => { a.moodAll(3); a.moodAll(5, (p) => p.arch === 'hipster' || p.arch === 'ghost' || p.arch === 'vampire'); return 'Part six ("Sternum, My Old Friend") gets a gasp. The hipsters are taking notes. The ghosts are weeping, damply. (+mood)'; } },
      { label: 'Start a rival limerick', hint: 'There once was a bar…',
        run: (a) => {
          if (a.rng.chance(0.6)) { a.moodAll(6); a.rep(0.6); return 'It escalates into a full poetry battle. The skeleton wins on technique, you win on rhyming "tibia" with "Libya". (+mood, +reputation)'; }
          a.moodAll(-2); return 'Your limerick does not scan. A wizard corrects your metre, out loud, in front of everyone. (−a little mood)';
        } },
      { label: 'Charge a cover for "live entertainment"', hint: 'Culture is not free.',
        run: (a) => { const n = a.inside().length; a.cash(n * 3); a.moodAll(-3); return `You pass a bucket. People pay mostly out of confusion. (+${money(n * 3)}, −mood)`; } },
    ],
  },
  {
    id: 'celebrity', w: 3, tier: 3, portrait: 'celebrity', cooldown: 8,
    setup: (a) => ({ who: a.genPatron('celebrity') }),
    title: 'Is That…?',
    text: (c) => `It is. ${c.who.name}, in sunglasses, indoors, at night, "incognito" with an entourage of nine. The room has gone quiet in the way rooms do when everyone is pretending not to stare.`,
    choices: [
      { label: 'Best table, drinks on the house', hint: 'Costs you, but fame is contagious.', cost: 120,
        run: (a, c) => { a.spawn('celebrity', 1, { name: c.who.name }); a.spawn('influencer', 3); a.rep(3); return 'They stay for hours. There are photographs. There will be MORE photographs. Tomorrow, everyone will have "always come here". (−$120, +a lot of reputation, +entourage)'; } },
      { label: 'Treat them like anyone else', hint: 'This is a bar, not a shrine.',
        run: (a, c) => {
          a.spawn('celebrity', 1, { name: c.who.name });
          if (a.rng.chance(0.5)) { a.rep(2); return 'They are startled, then charmed. "Nobody\'s been rude to me in YEARS." They stay. (+reputation, +1 celebrity)'; }
          return 'They wait for the fuss. No fuss comes. They order a drink like a person and seem to find the experience novel. (+1 celebrity)';
        } },
      { label: 'Call the press', hint: 'Any publicity…',
        run: (a) => { a.rep(a.rng.chance(0.5) ? 3.5 : -2.5); a.spawn('influencer', 4); return 'Flashbulbs through the window. The celebrity flees through the kitchen you do not have. Tomorrow\'s headline is either very good or very bad. (reputation: big swing, +4 influencers)'; } },
    ],
  },
  {
    id: 'robotunion', w: 2, tier: 1, portrait: 'robot', cond: (a) => a.count('robot') >= 1,
    title: 'A Firmware Grievance',
    text: () => 'The robots at the bar have synchronised. One rolls forward. "WE HAVE ANALYSED YOUR MENU. IT CONTAINS NO PREMIUM LUBRICANT. THIS IS A HATE CRIME. WE DEMAND THE GOOD OIL."',
    choices: [
      { label: 'Serve them something that glows', hint: 'Needs weird drinks in stock.',
        cond: (a) => a.stockOfKind('weird') >= 3,
        run: (a) => { a.moodAll(8, (p) => p.arch === 'robot'); a.cash(40); a.rep(0.8); return '"VISCOSITY: OPTIMAL." They order a round, then another, then start a conga line at a steady 4 mph. (+$40, +reputation, happy robots)'; } },
      { label: 'Pour motor oil from the stockroom', hint: 'It is technically what they asked for.',
        run: (a) => {
          if (a.rng.chance(0.6)) { a.cash(30); a.moodAll(5, (p) => p.arch === 'robot'); return 'They pass the glass around like a fine wine. "NOTES OF 10W-40. A PLAYFUL FINISH." They pay real money for it. (+$30)'; }
          a.grime(0.05); return 'One of them leaks. Then all of them leak. In solidarity. (+grime)';
        } },
      { label: 'Turn them off and on again', hint: 'It works on everything else.',
        run: (a) => { a.moodAll(-6, (p) => p.arch === 'robot'); a.moodAll(3, (p) => p.arch !== 'robot'); return 'A chorus of startup chimes. They remember nothing, but they seem to resent you on an instinctive level. Everyone else found it very funny.'; } },
    ],
  },
];

export const EVENT_BY_ID = Object.fromEntries(EVENTS.map((e) => [e.id, e]));
