// Everything people say in Volthaven. A page is a list of panels.
// Panel: { cast: [[who, pose, x, turn, mood]], cam, bg, cap, sfx, say: [[who, line]] }. 'me' is the hero being played.
const p = (cast, cam, bg, say = [], more = {}) => ({ cast, cam, bg, say, ...more });

export const NAMES = { husk: 'Intern 4', warden: 'Warden', lancer: 'Lancer', registrar: 'The Registrar', wren: 'Wren', idris: 'Idris', mika: 'Mika', nan: 'Nan', pip: 'Pip' };

// ---------- Season one: The Returns Department ----------
export const CHAPTERS = [
  {
    name: 'Notice of Collection', realm: 0, wave0: 0, waves: 1, goal: 'Refuse the delivery',
    open: [
      p([['me', 'hips', 0, 0.3, 'happy']], 'low', '#ff4f6d', [['me', 'Quiet night. I love a quiet night.']], { cap: 'Volthaven. 9:14 p.m.' }),
      p([['husk', 'stand', 0, 0.2]], 'mid', '#ffc21a', [['husk', 'Hello. Is this the planet?']], { sfx: 'KRRRAK!' }),
      p([['me', 'point', -0.5, -0.5, 'shock'], ['husk', 'stand', 0.7, 0.5]], 'wide', '#22b8cf', [['me', 'Which planet?'], ['husk', 'It just says "the planet". I am new.']]),
      p([['husk', 'swing', 0, 0]], 'close', '#7c4dff', [['husk', 'You have been marked as abandoned property. We are here to collect you. Please sign, or be destroyed. There is a box for each.']]),
    ],
    close: [
      p([['me', 'cheer', -0.4, 0.2, 'happy'], ['husk', 'stand', 0.8, 0.6]], 'wide', '#ffc21a', [['me', 'And stay out!'], ['husk', 'I live here now. My ride exploded.']]),
      p([['husk', 'stand', 0, -0.2]], 'mid', '#22b8cf', [['husk', 'Also, collection is a four-part process. That was the courtesy call.']]),
      p([['me', 'facepalm', 0, 0.1, 'flat']], 'close', '#ff4f6d', [['me', 'There goes the quiet night.']]),
    ],
  },
  {
    name: 'Cold Storage', realm: 1, wave0: 0, waves: 2, goal: 'Break out of the freezer',
    open: [
      p([['me', 'hug', 0, 0.2, 'shock']], 'mid', '#1fd1a5', [['me', 'Why is the whole city frozen?']], { cap: 'The next morning. Or the same night. It is hard to tell with the sky doing that.' }),
      p([['husk', 'stand', 0, 0]], 'close', '#7c4dff', [['husk', 'Cold storage. Keeps planets fresh while the paperwork goes through.']]),
      p([['wren', 'shrug', -0.55, 0.3, 'flat'], ['me', 'stand', 0.6, -0.3, 'flat']], 'wide', '#ff8a1f', [['wren', 'My tram is a popsicle. I have six passengers and one of them is licking the window.'], ['me', 'Tell him to stop.'], ['wren', 'He cannot.']]),
      p([['lancer', 'stand', -0.8, 0.3], ['me', 'aim', 0.6, 0.7, 'angry']], 'wide', '#ff4f6d', [['me', 'Fine. Let us turn up the heat.']], { sfx: 'BRRR!' }),
    ],
    close: [
      p([['me', 'hips', 0, 0.3, 'happy']], 'low', '#ffc21a', [['me', 'Thawed. You are welcome.']]),
      p([['wren', 'cheer', 0, 0, 'happy']], 'mid', '#22b8cf', [['wren', 'He is free! He says it tasted like Tuesday!']]),
      p([['husk', 'stand', 0.5, 0.3], ['me', 'shrug', -0.6, -0.3, 'flat']], 'wide', '#7c4dff', [['husk', 'Good news. They have promoted me for surviving. Bad news. They noticed you.']]),
    ],
  },
  {
    name: 'Lost and Found', realm: 0, wave0: 0, parcels: 5, goal: 'Find the 5 parcels',
    open: [
      p([['husk', 'stand', 0, 0.2]], 'mid', '#ff8a1f', [['husk', 'To cancel a collection, someone must prove this planet has an owner.']]),
      p([['me', 'shrug', 0, 0.1, 'flat']], 'mid', '#22b8cf', [['me', 'Nobody owns a planet.'], ['husk', 'That is what the last planet said.']]),
      p([['mika', 'point', -0.5, 0.3, 'happy'], ['me', 'stand', 0.6, -0.3, 'happy']], 'wide', '#ff4f6d', [['mika', 'Five parcels fell out of that rift. The labels say "Proof of Ownership". I read it out on air. Now everyone wants one.']]),
      p([['me', 'run', 0, 1.1, 'angry']], 'wide', '#ffc21a', [['me', 'Then I had better be fast!']], { sfx: 'ZOOM!' }),
    ],
    close: [
      p([['me', 'stand', 0, 0, 'happy']], 'mid', '#22b8cf', [['me', 'All five. Moment of truth.']]),
      p([['me', 'hug', 0, 0.1, 'shock']], 'close', '#ff4f6d', [['me', 'A left sock. A sandwich. A birthday card. A tram ticket. A photo of... all of us?']]),
      p([['husk', 'stand', 0, -0.1]], 'close', '#7c4dff', [['husk', 'Things people came back for. That is what proof looks like. I did not write the rules. I would have used a barcode.']]),
    ],
  },
  {
    name: 'The End of the World Has a Waiting Room', realm: 2, wave0: 3, waves: 2, goal: 'Skip the queue',
    open: [
      p([['me', 'stand', 0, 0.2, 'shock']], 'low', '#7c4dff', [['me', 'So this is where planets go.']], { cap: 'Processing Centre 9. Edge of everything.' }),
      p([['registrar', 'stand', 0, 0, 'flat']], 'mid', '#ff4f6d', [['registrar', 'Take a number.']]),
      p([['me', 'shrug', -0.6, -0.3, 'flat'], ['registrar', 'point', 0.6, 0.3, 'flat']], 'wide', '#ffc21a', [['me', 'I am number nine billion?'], ['registrar', 'We are now serving number four.']]),
      p([['me', 'aim', 0, 0.3, 'angry']], 'close', '#ff8a1f', [['me', 'I would like to speak to a manager.']], { sfx: 'KA-CHAK!' }),
    ],
    close: [
      p([['registrar', 'facepalm', 0, 0, 'sad']], 'mid', '#22b8cf', [['registrar', 'You have destroyed the queue. There was a rope. It was velvet.']]),
      p([['registrar', 'stand', 0, 0.2, 'angry']], 'close', '#ff4f6d', [['registrar', 'Very well. Your file is missing one signature. The previous owner. They are, regrettably, dead.']]),
      p([['me', 'hips', -0.5, 0.2, 'happy'], ['husk', 'stand', 0.7, 0.2]], 'wide', '#1fd1a5', [['me', 'Dead how far away?'], ['husk', 'Two stops. I will drive.']]),
    ],
  },
  {
    name: 'Deceased Accounts', realm: 3, wave0: 3, waves: 2, goal: 'Get the signature',
    open: [
      p([['me', 'stand', 0, 0, 'sad']], 'wide', '#8fa7b8', [['me', 'It is so quiet here.']], { cap: 'The Afterlife. No refunds.' }),
      p([['idris', 'stand', 0, 0.2, 'happy']], 'mid', '#1fd1a5', [['idris', 'Relax. I am not dead. I am on call. You should see the overtime.']]),
      p([['me', 'stand', -0.55, -0.3, 'sad'], ['idris', 'hug', 0.55, 0.3, 'happy']], 'wide', '#ff8a1f', [['me', 'Is everyone we lost really here?'], ['idris', 'Everyone someone remembers. It gets crowded. It is wonderful.']]),
      p([['lancer', 'stand', 0, 0]], 'mid', '#7c4dff', [['lancer', 'NO VISITORS AFTER ETERNITY.']], { sfx: 'AHEM.' }),
    ],
    close: [
      p([['me', 'mourn', 0, 0.4, 'sad']], 'wide', '#8fa7b8', [['me', 'We need the last owner of the city. Please.']]),
      p([['idris', 'point', 0, 0.1, 'happy']], 'mid', '#ffc21a', [['idris', 'They all signed. Every one. They passed the pen along the whole line. It took a while, because someone kept drawing moustaches.']]),
      p([['me', 'hug', 0, 0, 'happy']], 'close', '#ff4f6d', [['me', 'I am not crying. It is raining. On my face. From the inside.']]),
    ],
  },
  {
    name: 'Claim Denied', realm: 2, wave0: 5, waves: 1, goal: 'Defeat the Warden', boss: true,
    open: [
      p([['me', 'point', -0.6, -0.3, 'happy'], ['registrar', 'stand', 0.6, 0.3, 'flat']], 'wide', '#ffc21a', [['me', 'One signed form. Nine billion names.'], ['registrar', 'This is in green ink.']]),
      p([['registrar', 'cheer', 0, 0, 'angry']], 'low', '#ff4f6d', [['registrar', 'BLACK OR BLUE INK ONLY!']], { sfx: 'STAMP!' }),
      p([['warden', 'swing', 0, 0]], 'huge', '#7c4dff', [['registrar', 'Security? Please escort the planet out.']]),
      p([['me', 'sword', -0.4, 0.4, 'angry'], ['husk', 'stand', 0.8, 0.2]], 'wide', '#22b8cf', [['husk', 'For the record, I quit.'], ['me', 'For the record, welcome to the crew.']]),
    ],
    close: [
      p([['registrar', 'mourn', 0, 0.3, 'sad']], 'mid', '#22b8cf', [['registrar', 'Forty thousand years of filing. Nobody ever came back for anything. I thought nobody could.']]),
      p([['me', 'hug', -0.4, -0.5, 'happy'], ['registrar', 'stand', 0.5, 0.5, 'shock']], 'wide', '#ff8a1f', [['me', 'Then you have been looking at the wrong things.'], ['registrar', 'Is this a hug? There is a form for this.']]),
      p([['wren', 'cheer', -1.15, 0.2, 'happy'], ['idris', 'hips', -0.4, 0.1, 'happy'], ['me', 'cheer', 0.4, 0, 'happy'], ['mika', 'cheer', 1.15, -0.2, 'happy']], 'wide', '#ff4f6d', [['mika', 'This is Radio 88. We still have a planet. Here is the weather.']], { cap: 'Claim approved.' }),
      p([['husk', 'cheer', 0, 0]], 'close', '#ffc21a', [['husk', 'My first staff photo! Did I blink? I do not have eyelids.']], { cap: 'Season one: complete' }),
    ],
  },
];

// ---------- Where each hero came from ----------
export const ORIGINS = {
  tidewire: [p([['tidewire', 'stand', 0, 0.3, 'flat']], 'mid', '#0fa3b8', [['tidewire', 'Eleven years diving in that harbour. Found forty-one bicycles.']], { cap: 'Ines Marrow, harbour diver' }), p([['tidewire', 'fall', 0, 0.5, 'shock']], 'wide', '#123b8a', [['tidewire', 'Then I found the thing that had been collecting them.']], { sfx: 'BLUB!' }), p([['tidewire', 'point', 0, 0.2, 'happy']], 'low', '#ff4f6d', [['tidewire', 'It gave me the whole tide. I gave it a bell for its favourite bike. Fair trade.']])],
  cinderjack: [p([['cinderjack', 'hips', 0, 0.2]], 'mid', '#ff6a1f', [['cinderjack', 'Rule one at the foundry: never lean on the big furnace.']], { cap: 'Jack Oyelaran, foundry worker' }), p([['cinderjack', 'fall', 0, 0.4]], 'wide', '#c4142f', [['cinderjack', 'I leaned on the big furnace.']], { sfx: 'FWOOOM!' }), p([['cinderjack', 'cheer', 0, 0.1]], 'low', '#ffc21a', [['cinderjack', 'Walked out an hour later. They still made me fill in the accident book. It caught fire.']])],
  lumoth: [p([['lumoth', 'stand', 0, 0.3, 'flat']], 'mid', '#3d8f4b', [['lumoth', 'Night shift in the greenhouse. Just me, the orchids and one very determined moth.']], { cap: 'Priya Vale, botanist' }), p([['lumoth', 'shrug', 0, 0, 'shock']], 'close', '#ffc21a', [['lumoth', 'I told it a secret. It told the others. There were nine thousand others.']], { sfx: 'FLUTTER' }), p([['lumoth', 'cheer', 0, 0.2, 'happy']], 'low', '#7c4dff', [['lumoth', 'Now I glow. My electricity bill is wonderful. My jumpers are full of holes.']])],
  basalt: [p([['basalt', 'hips', 0, 0.2]], 'mid', '#a83232', [['basalt', 'I told them the bridge needed a stronger foundation.']], { cap: 'Bram Teague, engineer' }), p([['basalt', 'fall', 0, 0.3]], 'wide', '#4a5a72', [['basalt', 'The bedrock agreed. It picked me.']], { sfx: 'CRUNCH' }), p([['basalt', 'shrug', 0, 0]], 'low', '#ff8a1f', [['basalt', 'I weigh two tonnes. I have broken eleven chairs. The bridge is perfect.']])],
  vex: [p([['vex', 'stand', 0, 0.3, 'flat']], 'mid', '#1fa37a', [['vex', 'I once fixed a clock that had been wrong for a century.']], { cap: 'Tomas Vex, clockmaker' }), p([['vex', 'fall', 0, 0.3, 'shock']], 'wide', '#7c4dff', [['vex', 'It turned out the clock was right. Everything else was wrong.']], { sfx: 'TICK' }), p([['vex', 'shrug', 0, 0.1, 'flat']], 'low', '#ff4f6d', [['vex', 'Now I live half a second ahead. I have already heard your joke. It was fine.']])],
  galewright: [p([['galewright', 'stand', 0, 0.3, 'flat']], 'mid', '#3458c4', [['galewright', 'Thirty years keeping that light. Not one ship said thank you.']], { cap: 'Odile Farrow, lighthouse keeper' }), p([['galewright', 'aim', 0, 0.4, 'angry']], 'low', '#7c4dff', [['galewright', 'Then a hurricane came for the harbour, so I opened the lantern and told it to get in.']], { sfx: 'SLAM!' }), p([['galewright', 'hips', 0, 0.1, 'happy']], 'mid', '#ffc21a', [['galewright', 'It pays no rent and it hates jazz. But it does what it is told. Mostly.']])],
  manyfold: [p([['manyfold', 'stand', 0, 0.3, 'flat']], 'mid', '#d8275a', [['manyfold', 'I repaired a book nobody could read. On the last page it had instructions.']], { cap: 'Kit Sorrel, bookbinder' }), p([['manyfold', 'shrug', 0, 0, 'shock']], 'close', '#22b8cf', [['manyfold', 'Step one: fold here. The arrow was pointing at me.']], { sfx: 'FOLD!' }), p([['manyfold', 'cheer', 0, 0.2, 'happy']], 'low', '#ffc21a', [['manyfold', 'I can be a bear, a bird or a sea monster. I still cannot fold a fitted sheet.']])],
};

// ---------- The Skyline Cup ----------
export const RIVALS = {
  tidewire: ['I hope you brought a towel.', 'You swim well. Next time, breathe.', 'Washed up already?'],
  cinderjack: ['How do you want it? Medium? Well done?', 'Ha! You have got some fire yourself!', 'Order up. One hero, slightly burnt.'],
  lumoth: ['The moths voted. They want you to lose.', 'They have changed their minds. They like you now. Sorry about your coat.', 'Lights out!'],
  basalt: ['I have been standing here since Thursday. Try to move me.', 'Hm. I moved. Good.', 'You hit like a brochure.'],
  vex: ['I have seen how this ends. I packed a snack.', 'That... is not what I saw.', 'Right on time.'],
  galewright: ['Small craft warning, dear.', 'Well blown. Mind the step on your way up.', 'And that was only a breeze.'],
  manyfold: ['I read your story. I skipped to the end.', 'Oh! A twist! I love a twist!', 'And they all lived flatly ever after.'],
};
export const RIVAL_ORDER = ['lumoth', 'tidewire', 'cinderjack', 'manyfold', 'galewright', 'basalt', 'vex'];
export const vsPage = (r, i) => [
  p([[r, 'point', 0, 0.2, 'angry']], 'low', '#ff4f6d', [[r, RIVALS[r][0]]], { cap: `The Skyline Cup, round ${i + 1} of 6` }),
  p([['me', 'aim', 0, -0.3, 'angry']], 'close', '#22b8cf', [['me', RIVALS_ME[i % RIVALS_ME.length]]], { sfx: 'FIGHT!' }),
];
const RIVALS_ME = ['I trained for this! Mostly on the stairs!', 'I will win this for my friends, and also for the free lunch!', 'You are strong. I can tell from your dramatic pause.', 'My power comes from the heart! And from breakfast!', 'I have been saving this move since the second paragraph!', 'This ends on this rooftop! Or near it!'];
export const winPage = r => [p([[r, 'mourn', 0, 0.3, 'sad']], 'mid', '#7c4dff', [[r, RIVALS[r][1]]]), p([['me', 'hips', 0, 0.2, 'happy']], 'low', '#ffc21a', [], { sfx: 'WINNER!' })];
export const CUP_END = [
  p([['me', 'cheer', 0, 0, 'happy']], 'low', '#ffc21a', [['me', 'I did it! I am the strongest on the whole skyline!']], { cap: 'Skyline Cup champion' }),
  p([['mika', 'point', 0, 0.2, 'happy']], 'mid', '#ff4f6d', [['mika', 'The prize is a trophy, eternal glory, and a voucher for Okra and Sons. The voucher has expired.']]),
  p([['me', 'mourn', 0, 0.3, 'sad']], 'wide', '#8fa7b8', [['me', 'Not the noodles...']], { cap: 'Every victory has a price.' }),
];

// ---------- Gags: the game stops, the joke lands, the game goes on ----------
// top/bottom make a one-panel meme card.
export const GAGS = {
  crash: [[p([['me', 'facepalm', 0, 0.1, 'flat']], 'mid', '#ffc21a', [], { top: 'Can stop a rift with one hand', bottom: 'Cannot park' })], [p([['wren', 'shrug', 0, 0.2, 'flat']], 'mid', '#22b8cf', [['wren', 'I drive forty tonnes of tram through this street. Every day. Without that noise.']])], [p([['husk', 'cheer', 0, 0.2]], 'mid', '#1fd1a5', [['husk', 'You hit the only parked car on the street. Statistically, that is talent.']])], [p([['nan', 'hips', 0, 0.1, 'flat']], 'mid', '#ff8a1f', [['nan', 'Your grandfather drove like that. We walked everywhere.']])]],
  death: [[p([['me', 'lie', 0, 0.6, 'flat']], 'wide', '#7c4dff', [['me', 'Tell my story. Leave out this part.']])], [p([['idris', 'hips', 0, 0, 'flat']], 'mid', '#1fd1a5', [['idris', 'On a scale of one to ten, how much does it... you know what, just lie there.']])], [p([['husk', 'stand', 0, 0]], 'close', '#ff4f6d', [], { top: 'You were defeated by', bottom: 'an unpaid intern' })], [p([['nan', 'point', 0, 0.2, 'angry']], 'close', '#ff8a1f', [['nan', 'Get up off that road. You will ruin your good cape.']])], [p([['me', 'lie', 0, 0.6, 'flat'], ['pip', 'stand', 0.9, 0.3, 'happy']], 'wide', '#22b8cf', [['pip', 'Are you dead?'], ['me', 'Only on the inside.'], ['pip', 'Can I have your room?']])], [p([['me', 'lie', 0, 0.5, 'sad']], 'wide', '#ffc21a', [], { top: 'Plan A: win', bottom: 'Plan B: floor' })]],
  bigfall: [[p([['me', 'fall', 0, 0.4, 'shock']], 'wide', '#22b8cf', [['me', 'I can fly! I can fly! I...']]), p([['me', 'lie', 0, 0.6, 'flat']], 'wide', '#ff8a1f', [['me', '...can land.']], { sfx: 'THUD.' })], [p([['me', 'hips', 0, 0.2, 'happy']], 'low', '#ff4f6d', [], { top: 'Knees', bottom: 'have left the chat' })], [p([['mika', 'shrug', 0, 0.1, 'flat']], 'mid', '#7c4dff', [['mika', 'We are getting reports of a small earthquake. No. Sorry. It was a landing.']])], [p([['me', 'fall', 0, 0.5, 'shock']], 'wide', '#1fd1a5', [], { top: 'Gravity', bottom: 'undefeated since forever' })]],
  idle: [[p([['husk', 'stand', -0.6, -0.3], ['lancer', 'stand', 0.7, 0.3]], 'wide', '#7c4dff', [['husk', 'Is it frozen?'], ['lancer', 'NO. I THINK IT WENT TO GET A SNACK.']])], [p([['me', 'shrug', 0, 0, 'flat']], 'close', '#ffc21a', [['me', 'Hello? Up there? Yes, you. With the hands. I believe in you. Press something.']])], [p([['me', 'stand', -0.5, 0.2, 'flat'], ['husk', 'stand', 0.6, -0.2]], 'wide', '#1fd1a5', [['husk', 'So. Do you have hobbies?'], ['me', 'This. This is the hobby.']])], [p([['me', 'hips', 0, 0.3, 'flat']], 'low', '#ff4f6d', [], { top: 'Brooding on a street corner', bottom: 'counts as cardio' })], [p([['wren', 'point', 0, 0.2, 'happy']], 'mid', '#ff8a1f', [['wren', 'You are standing in the tram lane, love. I will go round. I am a tram. I cannot go round.']])]],
  miss: [[p([['me', 'aim', 0, 0.3, 'angry']], 'mid', '#ff8a1f', [], { top: 'Shots fired: all of them', bottom: 'Shots landed: emotionally' })], [p([['husk', 'cheer', 0, 0]], 'mid', '#22b8cf', [['husk', 'You keep missing me. I am starting to think it is a compliment.']])], [p([['wren', 'facepalm', 0, 0.1, 'flat']], 'mid', '#ffc21a', [['wren', 'You have now defeated four windows, a sign and my bus shelter.']])], [p([['lancer', 'stand', 0, 0]], 'mid', '#7c4dff', [['lancer', 'I HAVE NOT MOVED. I WANT THAT WRITTEN DOWN.']])]],
  streak: [[p([['husk', 'stand', 0, 0.1]], 'close', '#ff4f6d', [['husk', 'Dear diary. Today my whole team went to a meeting with one person. I am the team now.']])], [p([['me', 'cheer', 0, 0.1, 'happy']], 'low', '#ffc21a', [], { top: 'Me, after one good fight', bottom: 'Basically a legend' })], [p([['husk', 'stand', -0.5, 0.2], ['lancer', 'stand', 0.7, -0.2]], 'wide', '#22b8cf', [['husk', 'How is the attack going?'], ['lancer', 'WE ARE THE ATTACK.'], ['husk', 'Oh no.']])], [p([['pip', 'cheer', 0, 0.1, 'happy']], 'low', '#7c4dff', [['pip', 'Seven! In a row! I am putting it on the fridge!']])]],
  cheer: [[p([['me', 'cheer', -0.5, 0, 'happy'], ['wren', 'stand', 0.6, 0.3, 'flat']], 'wide', '#1fd1a5', [['wren', 'What are we celebrating?'], ['me', 'I do not know! But I am committed!']])], [p([['me', 'cheer', -0.5, 0, 'happy'], ['nan', 'cheer', 0.6, 0.1, 'happy']], 'wide', '#ff4f6d', [['nan', 'I do not know the steps, but I have the knees of a sixty-year-old.']])], [p([['me', 'cheer', 0, 0, 'happy']], 'low', '#ffc21a', [], { top: 'Nobody is watching', bottom: 'Nine cameras are watching' })]],
  boss: [[p([['warden', 'stand', 0, 0]], 'huge', '#7c4dff', [['warden', 'I AM THE END OF ALL THINGS.']]), p([['me', 'shrug', 0, 0, 'flat']], 'close', '#ff4f6d', [['me', 'Do you have, like, an appointment?']])], [p([['warden', 'stand', 0, 0]], 'huge', '#ff4f6d', [['warden', 'KNEEL.']]), p([['me', 'facepalm', 0, 0, 'flat']], 'close', '#22b8cf', [['me', 'In these trousers?']])], [p([['warden', 'swing', 0, 0]], 'huge', '#1fd1a5', [['warden', 'I HAVE CRUSHED A THOUSAND WORLDS.']]), p([['husk', 'stand', 0, 0]], 'close', '#ff8a1f', [['husk', 'He rounds up. It was six.']])]],
  car: [[p([['me', 'sit', 0, 0.5, 'happy']], 'mid', '#ff8a1f', [['me', 'I am only borrowing it. That is what the G stands for. Gorrowing.']])], [p([['me', 'sit', 0, 0.5, 'flat']], 'mid', '#22b8cf', [['me', 'I can fly. I am sitting in traffic. Do not look at me.']])], [p([['pip', 'shrug', 0, 0.1, 'happy']], 'mid', '#ffc21a', [['pip', 'Do you even have a licence?'], ['me', 'I have a cape.']])]],
  noparty: [[p([['registrar', 'stand', 0, 0, 'flat']], 'mid', '#8fa7b8', [['registrar', 'We noticed you were enjoying yourself. Please complete form 7B, "Fun, Unlicensed".']])], [p([['registrar', 'cheer', 0, 0, 'flat']], 'mid', '#7c4dff', [['registrar', 'This is me dancing. It has been approved for eleven seconds.']])]],
};

// Things a hero shouts when you press V. Friends hear them in that hero's voice.
export const LINES = {
  tidewire: ['High tide, everyone!', 'I smell like a harbour and I am proud of it!', 'Group up! Buddy system!', 'Somebody hold my snorkel!', 'I have fought squid with better manners!', 'Hydrate, people!', 'Nobody drowns on my shift!', 'If you hear bubbles, that is me thinking!', 'Shore thing! Sorry. Never again.'],
  cinderjack: ['Who wants it hot?', 'I left the oven on. I am the oven!', 'Push forward! I have got the heat!', 'That one is on the house!', 'I came, I saw, I singed!', 'Somebody tell the smoke alarm I love it!', 'Stay warm. Stay behind me!', 'My eyebrows were a fair price!', 'Is it hot out here, or is it me? It is me!'],
  lumoth: ['Follow the light!', 'Has anyone seen moth number six thousand?', 'You are doing beautifully!', 'Dim the lights. Actually, never mind!', 'The moths say duck!', 'You are glowing! No, that is me!', 'I named them all. Do not ask me to prove it!', 'Leave a light on for me!', 'Bright side, everybody! I AM the bright side!'],
  basalt: ['Stand behind me.', 'I am not slow. I am dramatic.', 'Somebody sat on me. I was napping.', 'Nobody moves the wall.', 'I have been hit by weather harder than you.', 'Lunch is a pebble. I am fine.', 'If I lean on it, it stays up. That goes for people too.', 'Rocks do not run. Rocks arrive.', 'Take your time. I am geological.'],
  vex: ['You are late. Everyone is late.', 'I would explain, but you already understood.', 'Behind you. In three, two...', 'Time out!', 'I have already apologised for what I do next.', 'That was a good punch. Tomorrow.', 'We win. Do not relax.', 'Tick, tock. That is not a threat, it is my pocket.', 'You were about to say something. Yes. I agree.'],
  galewright: ['Batten down, darlings!', 'The lantern says hello!', 'Storm on my left! Tea on my right!', 'Hold fast, the lot of you!', 'I have seen puddles with more fight!', 'Wrap up warm, it is about to get biblical!', 'Sit up straight, there is thunder present!', 'I was doing this before your boots were a cow!', 'Lights on, chins up!'],
  manyfold: ['Unfold and conquer!', 'Paper beats everything!', 'I am going to need a bigger page!', 'Do not get me wet!', 'Today I am mostly origami!', 'I have layers! Literally!', 'Turn the page! TURN IT!', 'Footnote: ouch!', 'Handle with care. Me, not them!'],
};
