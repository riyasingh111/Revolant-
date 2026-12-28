// Who everyone is and why they fight: hero introductions, chapter lead-ins, small jobs, and what people say while fighting.
import { HEROES } from './shared.js';
const s = (cam, cast, say = [], more = {}) => ({ cam, cast, say, ...more });

// One city, seven hidden corners of it. foil: someone from home who asks the obvious question.
export const TALES = {
  tidewire: {
    world: 'The Drowned Harbour', where: 'under the piers of Volthaven', vision: 'A city where nobody is left underwater.', mission: 'Find who cut the tide loose, and bring it home.', realm: 1, pose: 'point', sfx: 'HIGH TIDE',
    first: 'Eleven years I dived in that harbour. I always came up alone.', foil: 'pip', ask: 'What is down there, really?', answer: 'Forty-one bicycles, one opera house, and a voice that knew my name.', hope: 'Everyone who sinks deserves somebody who dives.', vow: 'Something cut the tide loose. I am going to find the scissors.',
  },
  cinderjack: {
    world: 'The Underfoundry', where: 'the furnaces that heat Volthaven', vision: 'Every window in the city warm at night.', mission: 'Keep the great furnace from being shipped away.', realm: 4, pose: 'hips', sfx: 'LIGHT IT',
    first: 'They say nobody walks out of the big furnace. I had a dentist appointment.', foil: 'nan', ask: 'Are you eating properly, love?', answer: 'I am on fire, Nan.', hope: 'My mum counted coins for the heating. No kid in this city does that again.', vow: 'Whoever is packing up our sun can come and take it out of my hands.',
  },
  lumoth: {
    world: 'The Night Garden', where: 'the greenhouse on the roof nobody visits', vision: 'No street so dark that a child has to run home.', mission: 'Light the way for everyone the rifts left lost.', realm: 0, pose: 'cheer', sfx: 'LIGHTS ON',
    first: 'Nine thousand moths live in my coat. They all have opinions.', foil: 'mika', ask: 'Is it true they vote on things?', answer: 'They voted on you. You passed. Narrowly. It was the hat.', hope: 'I used to be scared of the dark. Now the dark has to deal with me.', vow: 'Somebody is out there with no light on. Come along, little ones.',
  },
  basalt: {
    world: 'The Bedrock', where: 'the old stone that carries Volthaven', vision: 'A city that never falls on the people who built it.', mission: 'Stand between Volthaven and anything that wants to lift it.', realm: 5, pose: 'hips', sfx: 'UNMOVED',
    first: 'I signed the drawings for the tram bridge. I still check the bolts. All of them.', foil: 'wren', ask: 'Did you just hold up my bridge?', answer: 'It was tired.', hope: 'Forty people were on it that day. Forty people went home. That is my whole religion.', vow: 'They want to lift this city off its feet. They will need to lift me first.',
  },
  vex: {
    world: 'The Half Second', where: 'the gap between one tick and the next', vision: 'One more minute for everyone who ran out of them.', mission: 'Stop the hour that ends the city. I have already seen it.', realm: 2, pose: 'shrug', sfx: 'NOT YET',
    first: 'I live half a second ahead of you. It is quiet here. There is nobody to have lunch with.', foil: 'husk', ask: 'Can you see how today ends?', answer: 'You trip on that kerb. There it is.', hope: 'My brother left at ten past nine. Every clock I own is set to nine minutes past.', vow: 'I have seen this city end. I have also seen myself being very rude to destiny.',
  },
  galewright: {
    world: 'The Last Lighthouse', where: 'the rock beyond the harbour wall', vision: 'Every ship, every fool and every child back in port.', mission: 'Keep the hurricane in the lantern until the real storm comes.', realm: 1, pose: 'point', sfx: 'BRACE',
    first: 'I keep a hurricane in this lantern. We are not on speaking terms.', foil: 'pip', ask: 'What happens if you drop it?', answer: 'Do you like your house, dear?', hope: 'I lost one boat in thirty years. I know every name that was on it.', vow: 'There is a bigger storm coming. Good. Mine has been asking for a playmate.',
  },
  manyfold: {
    world: 'The Unread Library', where: 'the shop where books go to be mended', vision: 'A last page where nobody gets left out.', mission: 'Find the missing page of Volthaven before somebody else writes it.', realm: 4, pose: 'cheer', sfx: 'NEW PAGE',
    first: 'I mended a book that was the whole city. Every person, every street. One page was torn out.', foil: 'idris', ask: 'I have to ask, medically. Is that a paper cut?', answer: 'It is all paper cut. I am one large paper cut.', hope: 'Everybody thinks they are a side character. I have read it. Nobody is.', vow: 'Somebody out there has our last page and a pen. I would like a word.',
  },
};

// A short film the first time you play a hero, and whenever you ask for it.
export const INTRO = h => {
  const t = TALES[h], me = (pose, mood, x = 0, turn = 0.1) => ['me', pose, x, 0, turn, mood];
  return [
    s('crane', [me('stand', 'flat')], [], { title: HEROES[h].name, sub: t.world + ', ' + t.where, sec: 4.6, realm: t.realm, set: 'roof' }),
    s('close:me', [me('stand', 'flat')], [['me', t.first]], { set: 'roof' }),
    s('two:' + t.foil + ',me', [[t.foil, 'stand', t.foil === 'husk' ? -0.75 : -0.55, 0, -0.8, 'happy'], me('stand', 'flat', 0.55, 0.8)], [[t.foil, t.ask], ['me', t.answer]], { set: 'street' }),
    s('close:me', [me('stand', 'sad', 0, -0.1)], [['me', t.hope]], { set: 'roof', fx: 'light' }),
    s('low', [me(t.pose, 'angry', 0, 0.2)], [['me', t.vow]], { set: 'street', sfx: t.sfx, fx: 'rumble', sec: 5 }),
  ];
};

// ---------- Between chapters ----------
// before: what just happened. now: what changed. mission: what you are here to do. jobs: small extras, see JOBS.
export const LEADS = {
  story: [
    { before: 'You are the one the city calls when the sky does something it should not. Tonight you had plans. Small ones. With noodles.', now: 'A very polite army has arrived to collect the planet. They have a form.', mission: 'Close the first rift before anybody signs anything.', jobs: ['air2', 'sword3'] },
    { before: 'You sent the first collectors home. One of them had nowhere to go, so now you have an intern.', now: 'Head Office has put Volthaven in cold storage to keep it fresh.', mission: 'Break two rifts, thaw the city, and free the man stuck to a tram window.', jobs: ['heat', 'mitten'] },
    { before: 'The ice is gone. Your intern got promoted for surviving you, and read the small print.', now: 'A planet cannot be collected if somebody can prove they came back for it.', mission: 'Find five lost parcels before the whole city does.', jobs: ['car', 'swing6'] },
    { before: 'A sock, a sandwich, a card, a ticket and a photo. It turns out that is what an owner looks like.', now: 'The proof has to be handed in at the edge of everything. There is a queue. It is nine billion long.', mission: 'Skip the queue. Politely, if there is time. There is not.', jobs: ['rope', 'sword5'] },
    { before: 'You broke the queue, the rope and one clerk\'s heart. Your form is nearly complete.', now: 'It needs the signature of the last owner of the city, who has been dead for some time.', mission: 'Cross the Afterlife and bring back a signature, not a souvenir.', jobs: ['hands3', 'pen'] },
    { before: 'Everybody you ever lost signed for you. They passed the pen down the line, all night.', now: 'The Registrar does not like your ink. He has called Security, and Security is forty feet tall.', mission: 'Beat the Warden. Keep the planet. Frame the form.', jobs: ['ult', 'together'] },
  ],
  two: [
    { before: 'You saved the planet from being repossessed. Nan said well done, and that your soup was getting cold.', now: 'It is Sunday. For once, all four chairs are full. Above the lamps, something is wrong with the sky.', mission: 'Protect the street you grew up on. Nobody fights alone tonight.', jobs: ['hands3', 'soup'] },
    { before: 'The city in the sky is Volthaven too: same streets, same people. Somebody up there has your voice.', now: 'You have come up to meet them. In their city, one Tuesday went wrong.', mission: 'Hold their street, and find out what happened to the other you.', jobs: ['photo', 'sword5'] },
    { before: 'The other you stood under a falling tower and took too long to choose. Now they will not lose a second city.', now: 'There is a third way. Draw one line of light between the two skies: a horizon.', mission: 'Swing through nine lights before the skies touch.', jobs: ['swing12', 'high'] },
    { before: 'The line held for nine whole minutes. Pip told literally everyone.', now: 'The tower on this side is the same tower. It is the same Tuesday. This time you are here.', mission: 'Catch them. Do not think about it. Catch them.', jobs: [] },
    { before: 'You caught one. The other you caught the other. For one moment, everybody was home.', now: 'Only one city can stay, and the other you has an empty table to go back to.', mission: 'Stop the one person who knows every move you have.', jobs: ['ult'] },
    { before: 'Nan has raised one of you and says she can manage two. The other you sat down at the table and cried into the peas.', now: 'The two skies are touching. The Warden has come to round two cities down to one.', mission: 'Hold the sky together, all of you, hand in hand.', jobs: ['together', 'hands3'] },
  ],
};

// Small jobs. k: what is counted. n: how many. who, line: what you hear when it is done. swap: used when you have no partner beside you.
// How to do each kind of job: with a keyboard, and with thumbs.
export const HINTS = {
  sword: ['Get close, then right click or press F', 'Get close, then tap Sword'], air: ['Jump first, then shoot or cut before you land', 'Tap Jump, then shoot before you land'], ult: ['Fight until R is full, then press R', 'Fight until the biggest round button is full, then tap it'],
  hands: ['Press H to take hands, then fight', 'Tap your partner\'s picture, then fight'], together: ['Fight until your partner\'s picture lights up, then press H', 'Fight until your partner\'s picture lights up, then tap it'], car: ['Stand beside a car and press G', 'Stand beside a car and tap Drive'],
  swing: ['Jump, hold Shift between buildings, let go, repeat', 'Tap Jump, hold Swing, let go, repeat'], high: ['Press J: gold arrows lead to a tall building. Hold Space against its wall', 'Tap Show me where: gold arrows lead to a tall building. Push into its wall and hold Jump'], fetch: ['Press J for gold arrows, then walk into the beam of light', 'Tap Show me where, then walk into the beam of light'],
};
export const JOBS = {
  sword3: { k: 'sword', n: 3, s: 'Drop 3 with the sword', who: 'husk', line: 'They are filing a complaint about the sword. In three parts.' },
  sword5: { k: 'sword', n: 5, s: 'Drop 5 with the sword', who: 'mika', line: 'Five with a sword! Listeners, please do not try this with a bread knife.' },
  air2: { k: 'air', n: 2, s: 'Drop 2 while you are in the air', who: 'pip', line: 'YOU WERE FLYING. I mean falling. I mean YES!' },
  heat: { k: 'ult', n: 1, s: 'Turn up the heat: use your big power', who: 'wren', line: 'My tram just defrosted. So did my sandwich. Thank you.' },
  ult: { k: 'ult', n: 1, s: 'Use your big power once', who: 'pip', line: 'I felt that from HERE. My bed moved.' },
  hands3: { k: 'hands', n: 3, s: 'Win 3 fights hand in hand', who: 'love', line: 'We are good at this. Why are we so good at this?', swap: 'sword5' },
  together: { k: 'together', n: 1, s: 'Do one move together', who: 'love', line: 'Again. Can we do that again?', swap: 'air2' },
  car: { k: 'car', n: 1, s: 'Borrow a car', who: 'wren', line: 'You could have taken the tram. I am not hurt. I am only saying it slowly.' },
  swing6: { k: 'swing', n: 6, s: 'Swing 6 times', who: 'pip', line: 'Mr Harlow says that is not a mode of transport. Mr Harlow is wrong.' },
  swing12: { k: 'swing', n: 12, s: 'Swing 12 times. Do not tell Nan', who: 'nan', line: 'I can see you, you know. I have a window.' },
  high: { k: 'high', n: 1, s: 'Climb 55 metres up so Pip can wave', who: 'pip', line: 'I waved! Did you see? I was the one waving!' },
  mitten: { k: 'fetch', n: 1, s: 'Find a passenger\'s lost mitten', item: '#ff9d6b', who: 'wren', line: 'The left one! He has the right one! This is the best day of his life!' },
  rope: { k: 'fetch', n: 1, s: 'Rescue the velvet rope', item: '#d8404f', who: 'registrar', line: 'The rope. You brought it back. I am not crying. I am processing.' },
  pen: { k: 'fetch', n: 1, s: 'Find the pen that draws moustaches', item: '#7fd6c2', who: 'idris', line: 'So that is who it was. My grandfather. He looks good with a moustache.' },
  soup: { k: 'fetch', n: 1, s: 'Save Nan\'s soup pot', item: '#e9b87a', who: 'nan', line: 'Not a drop spilled. I always said you were the careful one. I was lying, but I said it.' },
  photo: { k: 'fetch', n: 1, s: 'Pick up the photograph in the road', item: '#8a94ff', who: 'other', line: 'Put that down. No. Wait. Can I keep it?' },
};

// ---------- Your partner in a fight ----------
export const DUO = {
  wren: {
    take: ['Hold on. Next stop: them.', 'Mind the gap. And my hand.', 'Give me your hand. I drive.'],
    kill: ['End of the line, pal.', 'No ticket, no mercy.', 'That one was fare-dodging.', 'I have rush hour every day. This is nothing.', 'Please stand clear of my partner.', 'Did you see that? Tell my depot.', 'He should have taken the replacement bus.', 'I am ringing the bell in my head.'],
    move: ['Hold tight please!', 'Sharp turn ahead!', 'All change!', 'Express service!', 'Doors closing!'],
    hurt: ['You are bleeding on my good jacket. Stay behind me.', 'Slow down, love. No hero points for lying down.'], down: ['Up. You are not getting off here.', 'Take my hand. This is not your stop.'], idle: ['Your hand is freezing. I am keeping it.', 'So. Do you come to this apocalypse often?', 'If we live, you owe me a boring evening.'],
  },
  idris: {
    take: ['Give me your hand. Pulse: ridiculous.', 'Hold on to me. Doctor\'s orders. I am not a doctor.', 'Take my hand. I will not let you code.'],
    kill: ['Walk it off. Oh. You cannot.', 'I normally do the opposite of this.', 'That will leave a mark. I should know.', 'Do no harm. Do some harm. It is a spectrum.', 'He will need a very long lie down.', 'I am putting that one on a different list.', 'Next patient!', 'Two of those and call me in the morning.'],
    move: ['On three! Three!', 'Clear!', 'Deep breath. Now!', 'This may sting!', 'Stat!'],
    hurt: ['I can hear your ribs. Ribs should be quiet.', 'You are allowed to stop. You will not. I know.'], down: ['Look at me. Breathe. Now take my hand.', 'Not you. Not on my shift.'], idle: ['This is the calmest your pulse has ever been. It is one hundred and forty.', 'I packed bandages and a sandwich. The bandages are for you.', 'Do you know what I would give for a sprained ankle right now?'],
  },
  mika: {
    take: ['Give me your hand. We are live in three, two...', 'Hold on. I am narrating this later.', 'Hand. Now. Dramatic pause. Good.'],
    kill: ['And he is off the air!', 'We interrupt this villain for a word from my fist.', 'That was a request from listener Pip.', 'Now for the weather: raining interns.', 'Somebody cue the sad trombone.', 'No encore for that one.', 'That goes straight in the best-of episode.', 'Caller, you are through to consequences.'],
    move: ['Turn it up!', 'Bass drop!', 'This one goes out to you!', 'Number one with a bullet!', 'Big finish!'],
    hurt: ['You sound terrible. I would know. Duck.', 'Less bleeding, more background music.'], down: ['Dead air is not allowed. Take my hand.', 'Up you get. We are still on.'], idle: ['Say something. I collect your voice.', 'I hosted nights for six years. This is my first one with the lights on.', 'If this were radio, nobody would believe the sky.'],
  },
};
export const ALLY = ['On your left.', 'I had that one.', 'You fight like me. Badly.', 'Do not dare fall.', 'Is my hair always like that from behind?', 'You drop your shoulder. I drop my shoulder. We should fix that.', 'I forgot what it is like to have somebody next to me.', 'Same boots. Obviously.', 'You go high, I go... you are going high as well. Fine.', 'Nan would hate this.', 'One year of practice, and you are still faster. Rude.', 'Behind you. Behind me. Behind us. Grammar later.'];

// What the enemy says when they think nobody is listening.
export const CHATTER = [
  'Does anybody know what we do with the planet after?', 'I was told there would be lunch.', 'This is my first invasion. Be gentle.', 'Excuse me. Is this the queue for being defeated?', 'My contract says "light conquering".', 'I left a kettle on. In another dimension.', 'You are much shorter on the poster.', 'I do not even have knees and they hurt.', 'If you let me go I will rate you five stars.', 'Is that your real hair?', 'My mother is also a rift. We do not talk.', 'We are contractually obliged to run at you one at a time.', 'Can I get a selfie before the punching?', 'I have a degree. In History. Of this. It does not go well.', 'Oh no. It is the one from the training video.', 'I wanted to be a lamp.', 'Please aim for the left. The left is insured.', 'Boss said "destroy the city". He did not say which bits.', 'Nice street. Shame about the timing.', 'I am only here for the cape discount.', 'Do heroes get dental?', 'I practised this roar all week. Raar. Hm.', 'Which one of us is the distraction?', 'I think I am in the wrong movie.', 'We had a team-building day. This was it.', 'Wait, you brought a partner? We are allowed to bring a partner?',
];
// Shorter shouts for the powers you use most.
export const BARKS = {
  tidewire: { q: ['Get in here!', 'Mind the undertow!', 'Everybody in the pool!', 'Come here, you!'], r: ['The harbour wants you back!', 'All of it. All at once!', 'Tide is in!'] },
  cinderjack: { q: ['Catch!', 'Hot plate, coming through!', 'Order up!', 'Special delivery!'], r: ['Everybody out of the kitchen!', 'Who asked for extra crispy?', 'Now we are cooking!'] },
  lumoth: { q: ['Go on, little ones!', 'That one! He was rude!', 'Dinner time, darlings!', 'Shoo, but at them!'], r: ['Night is over!', 'Rise and shine!', 'Let there be LOTS of light!'] },
  basalt: { q: ['Mind the gap!', 'Watch your step!', 'Pothole!', 'Under construction!'], r: ['I am the street!', 'The ground has a complaint!', 'Everybody up!'] },
  vex: { q: ['Too slow.', 'Behind you.', 'You already lost.', 'Tick.'], r: ['Hold still. All of you.', 'This second is mine.', 'Time. Out.'] },
  galewright: { q: ['Mind the light!', 'Shocking weather!', 'Count the seconds, dear!', 'One flash, five fools!'], r: ['You wanted a storm. Here is all of it!', 'Off your leash, old friend!', 'Umbrellas will not help!'] },
  manyfold: { q: ['Crease here!', 'Bear with me!', 'Paperweight!', 'Read the bear!'], r: ['Page one. Monster!', 'Plot twist!', 'This chapter has teeth!'] },
};
