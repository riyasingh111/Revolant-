// Season two, "Horizon": filmed scenes acted out in the 3D city, plus evenings at home.
// Shot: s(camera, cast, lines, more). Cast: [who, pose, x, z, turn, mood]. Everyone faces -z, towards the camera.
// 'me' is the hero being played, 'love' the person they chose, 'other' the same hero from the second city.
// In text, {love} is that person's first name and {word} is girlfriend, boyfriend or partner.
const s = (cam, cast, say = [], more = {}) => ({ cam, cast, say, ...more });

export const CAST = ['me', 'other', 'love', 'nan', 'pip', 'husk', 'registrar', 'warden', 'lancer', 'wren', 'idris', 'mika'];
export const WORDS = ['girlfriend', 'boyfriend', 'partner'];

const table = (mood = 'happy', n = 'happy') => [['nan', 'sit', -1.2, 0.85, -0.25, n], ['me', 'sit', -0.4, 0.85, -0.05, mood], ['love', 'sit', 0.4, 0.85, 0.05, mood], ['pip', 'sit', 1.2, 0.85, 0.25, mood]];

export const SEASON2 = [
  {
    name: 'Sunday Dinner', realm: 5, wave0: 1, waves: 1, goal: 'Protect the block',
    film: {
      open: [
        s('crane', table(), [], { set: 'terrace', title: 'HORIZON', sub: 'Season two', sec: 5, realm: 0 }),
        s('wide', table(), [['nan', 'Four plates. Four people. That is all I ever asked for.']], { set: 'terrace' }),
        s('close:pip', table(), [['pip', 'Is it true you punched a man made of volcano?']], { set: 'terrace' }),
        s('close:me', table(), [['me', 'I asked him to leave first. Then I punched him.']], { set: 'terrace' }),
        s('close:nan', table(), [['nan', 'So. {love}. Are you the {word}, or are you the reason my soup goes cold?']], { set: 'terrace' }),
        s('close:love', table(), [['love', 'Both, I think. It is very good cold.']], { set: 'terrace' }),
        s('two:me,love', table(), [['me', 'I nearly did not come up tonight.'], ['love', 'You always nearly do not. And then you are here.']], { set: 'terrace' }),
        s('close:pip', table('shock'), [['pip', 'Um. Why is there a street in the sky?']], { set: 'terrace', realm: 5, fx: 'crack' }),
        s('sky', [['me', 'stand', -0.6, -2.4, Math.PI, 'shock'], ['love', 'stand', 0.5, -2.4, Math.PI, 'shock']], [['love', 'That is our street.']], { set: 'terrace', sec: 6, fx: 'rumble' }),
        s('two:nan,me', [['nan', 'stand', -0.5, -2.2, -0.9, 'sad'], ['me', 'stand', 0.5, -2.2, 0.9, 'sad']], [['nan', 'Go. Your grandfather never finished a dinner either.'], ['nan', 'But he always came back for the plate.']], { set: 'terrace' }),
      ],
      close: [
        s('low', [['me', 'stand', 0, 0, 0.2, 'flat'], ['husk', 'stand', 1.6, 0.6, 0.4]], [['husk', 'I checked. That is not one of ours.'], ['husk', 'There is a second Volthaven. Same streets. Same people. It is falling into this one.']], { realm: 5 }),
        s('close:me', [['me', 'stand', 0, 0, 0, 'shock']], [['me', 'Same people?']]),
        s('sky', [['me', 'stand', 0, 0, Math.PI, 'flat']], [['other', 'Yes. Even you.']], { sec: 6, fx: 'crack', sad: true }),
      ],
    },
  },
  {
    name: 'The One Who Lost', realm: 5, wave0: 2, waves: 1, goal: 'Hold the street',
    film: {
      open: [
        s('crane', [['other', 'mourn', 0, 0, 0.5, 'sad']], [], { sec: 4, sad: true, title: 'The other Volthaven', sub: 'Everything here happened a little worse' }),
        s('two:me,other', [['me', 'stand', -0.9, 0, -1.1, 'shock'], ['other', 'stand', 0.9, 0, 1.1, 'flat']], [['me', 'You are me.'], ['other', 'I am you, minus one Tuesday.']], { sad: true }),
        s('close:other', [['other', 'stand', 0, 0, 0.1, 'sad']], [['other', 'A tower came down. I could reach one side of it or the other.'], ['other', 'I took too long choosing.']], { sad: true }),
        s('close:me', [['me', 'stand', 0, 0, -0.1, 'sad']], [['me', 'Who was on it?']], { sad: true }),
        s('low', [['other', 'stand', 0, 0, 2.6, 'sad']], [['other', 'Nan set four plates that night. She still does.']], { sad: true, sec: 5 }),
        s('two:me,other', [['me', 'point', -0.9, 0, -1.1, 'angry'], ['other', 'stand', 0.9, 0, 1.1, 'angry']], [['other', 'When the skies touch, only one city stays. I am not losing mine twice.'], ['me', 'Then we find a third way.'], ['other', 'I used to talk like that.']], { fx: 'crack' }),
      ],
      close: [
        s('two:love,me', [['love', 'stand', -0.5, 0, -0.9, 'sad'], ['me', 'stand', 0.5, 0, 0.9, 'sad']], [['love', 'Did they have a me? The other you?'], ['me', 'Yes.'], ['love', 'And you are not telling me something.']]),
        s('close:love', [['love', 'stand', 0, 0, 0, 'sad']], [['love', 'You do that thing with your jaw. All right. Tell me at breakfast. Promise me there is a breakfast.']]),
        s('hug', [['me', 'hold', -0.24, 0, -1.57, 'sad'], ['love', 'hold', 0.24, 0, 1.57, 'happy']], [['me', 'There is a breakfast.']], { sec: 5 }),
      ],
    },
  },
  {
    name: 'The Rise of Horizon', realm: 5, wave0: 0, beacons: 9, goal: 'Swing through the 9 lights',
    film: {
      open: [
        s('two:husk,registrar', [['husk', 'stand', -0.9, 0, -0.5], ['registrar', 'point', 0.9, 0, 0.5, 'flat']], [['registrar', 'Two worlds may share one sky if somebody draws a line between them. A horizon.'], ['husk', 'He has been waiting nine thousand years for someone to ask.']]),
        s('close:registrar', [['registrar', 'stand', 0, 0, 0, 'sad']], [['registrar', 'Nine lights, up where the cities nearly touch. Touch them all, and the line holds.']]),
        s('two:pip,me', [['pip', 'cheer', -0.6, 0, -0.7, 'happy'], ['me', 'hips', 0.5, 0, 0.7, 'happy']], [['pip', 'You are going to swing between buildings. In the sky. Upside down.'], ['me', 'Mostly the right way up.'], ['pip', 'I am telling literally everyone.']]),
        s('sky', [['me', 'stand', 0, 0, Math.PI, 'angry']], [['me', 'All right, sky. Hold still.']], { sec: 5, fx: 'rumble', set: 'roof' }),
      ],
      close: [
        s('sky', [['me', 'cheer', 0, 0, Math.PI, 'happy']], [['me', 'It is holding. It is actually holding!']], { sec: 6, set: 'roof', fx: 'light' }),
        s('two:me,other', [['me', 'stand', -0.9, 0, -1.1, 'happy'], ['other', 'stand', 0.9, 0, 1.1, 'flat']], [['other', 'You drew a line in nine minutes. I sat under that sky for a year.'], ['me', 'You were on your own.']], { set: 'roof' }),
        s('close:other', [['other', 'stand', 0, 0, 0, 'shock']], [['other', 'No. Look at the tower. It is the same tower.']], { set: 'roof', fx: 'crack', sad: true }),
      ],
    },
  },
  {
    name: 'One Side or the Other', realm: 5, wave0: 0, fall: true, goal: 'Catch them',
    film: {
      open: [
        s('two:pip,love', [['pip', 'stand', -0.5, 0, -0.5, 'happy'], ['love', 'stand', 0.5, 0, 0.5, 'happy']], [['pip', 'You can see our house from here.'], ['love', 'You can see our house twice.']], { set: 'roof' }),
        s('plunge', [['pip', 'fall', -1.1, 0.3, 0.6, 'shock'], ['love', 'fall', 1.1, -0.3, -0.5, 'shock']], [], { set: 'street', fx: 'crack', sec: 3.2, sfx: 'KRRAAACK' }),
        s('close:me', [['me', 'stand', 0, 0, 0, 'shock']], [['me', 'No. Not this. Not the same one.']], { sad: true }),
        s('close:other', [['other', 'stand', 0, 0, 0, 'shock']], [['other', 'This is where I waited. Do not think. MOVE!']], {
          choose: [['Go to {love}', 'love'], ['Go to Pip', 'pip']],
        }),
      ],
      close: [
        s('two:me,saved', [['me', 'stand', -0.6, 0, -1, 'sad'], ['saved', 'stand', 0.6, 0, 1, 'sad']], [['me', 'I had to pick. I had to pick, and I...']], { sad: true }),
        s('wide', [['me', 'stand', -1.6, 0.4, -0.7, 'shock'], ['saved', 'stand', -0.8, 0.8, -0.6, 'shock'], ['missed', 'stand', 0.7, 0.2, 0.3, 'happy'], ['other', 'stand', 1.5, 0.4, 0.5, 'sad']], [['other', 'You took one side.'], ['other', 'So this time, I took the other.']], { fx: 'light', sec: 6 }),
        s('close:other', [['other', 'stand', 0, 0, 0.1, 'sad']], [['other', 'A year. I have been standing at the bottom of that tower for a year. I finally caught someone.']], { sad: true }),
        s('two:missed,other', [['missed', 'stand', -0.5, 0, -0.9, 'happy'], ['other', 'stand', 0.5, 0, 0.9, 'sad']], [['missed', 'You have the same face when you are trying not to cry.']]),
        s('close:other', [['other', 'stand', 0, 0, -0.3, 'angry']], [['other', 'And that is why it has to be my city that stays. I cannot go home to an empty table. I am sorry.']], { fx: 'crack', sad: true }),
      ],
    },
  },
  {
    name: 'Both of You', realm: 5, duel: true, goal: 'Stop yourself',
    film: {
      open: [
        s('wide', [['me', 'stand', -2.2, 0, -1.4, 'flat'], ['other', 'stand', 2.2, 0, 1.4, 'angry']], [['me', 'I know every move you have.'], ['other', 'You know the ones from before.']], { set: 'street', fx: 'rumble' }),
        s('close:other', [['other', 'aim', 0, 0, 0.2, 'angry']], [['other', 'Tell me you would not do the same for them. Tell me, and I will stop.']]),
        s('close:me', [['me', 'stand', 0, 0, -0.1, 'sad']], [['me', 'I cannot.']], { sad: true }),
        s('low', [['me', 'sword', -0.9, 0, -0.5, 'angry'], ['other', 'sword', 0.9, 0.6, 0.5, 'angry']], [], { sec: 2.8, sfx: 'NOW', fx: 'crack' }),
      ],
      close: [
        s('two:me,other', [['other', 'mourn', 0.6, 0, 0.7, 'sad'], ['me', 'stand', -0.8, 0, -0.9, 'sad']], [['other', 'Finish it.'], ['me', 'No.']], { sad: true }),
        s('two:me,other', [['other', 'mourn', 0.6, 0, 0.7, 'sad'], ['me', 'mourn', -0.6, 0, -0.7, 'sad']], [['me', 'Nan sets four plates because she wants you home. Not because she is waiting for them.'], ['other', 'You do not know that.'], ['me', 'She is my nan too.']], { sad: true }),
        s('close:nan', [['nan', 'stand', 0, 0, 0, 'angry']], [['nan', 'Both of you. Up off that road. You will catch your deaths.']]),
        s('wide', [['me', 'stand', -1.3, 0, -0.5, 'shock'], ['nan', 'hips', 0, 0.1, 0, 'happy'], ['other', 'stand', 1.3, 0, 0.5, 'sad']], [['nan', 'I have raised one of you. I expect I can manage two.']], { fx: 'light' }),
      ],
    },
  },
  {
    name: 'The Last Horizon', realm: 5, wave0: 5, waves: 1, boss: true, goal: 'Hold the sky together',
    film: {
      open: [
        s('crane', [['me', 'stand', -0.8, 0, 0, 'angry'], ['other', 'stand', 0.8, 0, 0, 'angry']], [], { set: 'street', sec: 4, title: 'The Last Horizon', fx: 'rumble' }),
        s('low', [['warden', 'swing', 0, 9, 0], ['me', 'stand', -1.2, 0, Math.PI, 'angry'], ['other', 'stand', 1.2, 0, Math.PI, 'angry']], [['warden', 'TWO CITIES. ONE SKY. I WILL ROUND DOWN.']], { sec: 5, fx: 'crack' }),
        s('two:me,other', [['me', 'stand', -0.8, 0, -0.9, 'happy'], ['other', 'stand', 0.8, 0, 0.9, 'happy']], [['me', 'Left or right?'], ['other', 'We are the same person. We are both going to say left.'], ['me', 'Left.'], ['other', 'Left.']]),
        s('wide', [['husk', 'cheer', -2.4, 0.8, -0.2], ['me', 'sword', -0.8, 0, 0.1, 'angry'], ['other', 'sword', 0.8, 0, -0.1, 'angry'], ['registrar', 'cheer', 2.4, 0.8, 0.2, 'angry']], [['husk', 'I brought a stapler.']], { sfx: 'TOGETHER', sec: 4 }),
      ],
      close: [
        s('sky', [['me', 'stand', -0.6, 0, Math.PI, 'flat'], ['other', 'stand', 0.6, 0, Math.PI, 'flat']], [['me', 'It is still falling. Why is it still falling?']], { fx: 'crack', sec: 5, set: 'roof' }),
        s('two:me,other', [['me', 'stand', -0.8, 0, -0.9, 'shock'], ['other', 'stand', 0.8, 0, 0.9, 'flat']], [['other', 'A horizon is a line. Somebody has to stand on it.'], ['me', 'Then it is me.']], { set: 'roof', sad: true }),
        s('close:other', [['other', 'stand', 0, 0, 0.1, 'happy']], [['other', 'You have a breakfast. You promised.']], {
          set: 'roof', sad: true, choose: [['Let me stay instead', 'stay', 'other', 'I know. That is how I know it should be me.'], ['Thank you', 'thanks', 'other', 'Go home for both of us.']],
        }),
        s('hug', [['me', 'hold', -0.24, 0, -1.57, 'sad'], ['other', 'hold', 0.24, 0, 1.57, 'happy']], [['other', 'Tell Nan I came back for the plate.']], { set: 'roof', sad: true, sec: 6 }),
        s('rise', [['other', 'fly', 0, 3, Math.PI, 'happy'], ['me', 'stand', 0, -0.4, Math.PI, 'sad']], [], { set: 'roof', sad: true, sec: 7, fx: 'ascend' }),
        s('sky', [['me', 'mourn', 0, 0, Math.PI, 'sad']], [], { set: 'roof', sad: true, sec: 5, realm: 0, fx: 'light' }),
        s('wide', table('sad'), [['nan', 'Five plates.'], ['pip', 'There are only four of us, Nan.'], ['nan', 'I can count, sweetheart.']], { set: 'terrace', realm: 4, title: 'Breakfast', extra: true }),
        s('two:me,love', table(), [['love', 'You came back.'], ['me', 'I came back for the plate.'], ['love', 'Say the other thing.'], ['me', 'I love you.'], ['love', 'There it is.']], { set: 'terrace', extra: true }),
        s('sky', [['me', 'stand', -0.9, -2.4, Math.PI, 'happy'], ['love', 'stand', -0.15, -2.4, Math.PI, 'happy'], ['pip', 'cheer', 0.55, -2.4, Math.PI, 'happy'], ['nan', 'stand', 1.2, -2.4, Math.PI, 'happy']], [['pip', 'There is a new star. Right on the line.']], { set: 'terrace', sec: 7, extra: true, fx: 'star' }),
        s('crane', table(), [], { set: 'terrace', extra: true, title: 'HORIZON', sub: 'For everyone who saves a seat', sec: 7 }),
        s('close:husk', [['husk', 'stand', 0, 0, 0]], [['husk', 'Hello? Did everyone leave? I am still on the roof. I have eaten the fifth breakfast.']], { title: 'After the credits' }),
      ],
    },
  },
];

// ---------- Home ----------
export const DINNER = [
  s('crane', table(), [], { set: 'terrace', title: 'Family dinner', sec: 4, realm: 4 }),
  s('close:nan', table(), [['nan', 'Mask off at the table, please.']], { set: 'terrace' }),
  s('two:pip,love', table(), [['pip', 'Do you two kiss when you are both upside down?'], ['love', 'Eat your peas.']], { set: 'terrace' }),
  s('close:nan', table(), [['nan', 'I worry, you know. Every siren. I put the kettle on and I count.']], {
    set: 'terrace', choose: [['I always come home', 'home', 'nan', 'See that you do. I only know how to cook for four.'], ['I worry too', 'worry', 'nan', 'Good. Then we will do it together. It is quicker.']],
  }),
  s('wide', table(), [['pip', 'Group photo! Everyone look heroic!'], ['nan', 'I am always heroic.']], { set: 'terrace', sec: 5 }),
];

const pair = (a, b, ta = -0.7, tb = 0.7) => [['me', a, -0.45, -2.1, ta, 'happy'], ['love', b, 0.45, -2.1, tb, 'happy']];
const TALK = {
  wren: ['I parked a tram for this. There are eleven people who think this is an unscheduled stop.', 'When I drive the high line at night, I slow down where you usually land. The timetable hates me.', 'I am not afraid of heights. I am afraid of the last stop.'],
  idris: ['I have had this night off since March. I guarded it like a kidney.', 'All day I tell people to breathe. Then you land, and I forget how.', 'I know what a body can survive. I have seen the list. So come home less brave.'],
  mika: ['No microphones. No callers. You have no idea how rare this is.', 'I say good night to a whole city. It took me a year to notice I only meant one window.', 'I fill silences for a living. With you I do not want to.'],
};
export const DATE = who => { const [a, b, c] = TALK[who]; return [
  s('back', [['me', 'stand', -0.45, -2.4, Math.PI, 'happy'], ['love', 'stand', 0.45, -2.4, Math.PI, 'happy']], [['love', a]], { set: 'terrace', title: 'Date night', realm: 0, sec: 5 }),
  s('two:me,love', pair('stand', 'stand'), [['me', 'I had a line prepared. I practised it on a gargoyle.'], ['love', 'And?'], ['me', 'The gargoyle was not impressed.']], { set: 'terrace' }),
  s('close:love', pair('stand', 'stand'), [['love', b]], { set: 'terrace' }),
  s('close:love', pair('stand', 'stand'), [['love', c]], {
    set: 'terrace', choose: [['I love you', 'love', 'love', 'I know. I just like hearing it from this height.'], ['Dance with me', 'dance', 'love', 'There is no music. Oh. You are humming. Terribly. Do not stop.'], ['Stay a little longer', 'stay', 'love', 'I was never going to be the one who left first.']],
  }),
  s('hug', [['me', 'hold', -0.24, -2.1, -1.57, 'happy'], ['love', 'hold', 0.24, -2.1, 1.57, 'happy']], [], { set: 'terrace', sec: 7, realm: 1, fx: 'light' }),
]; };

// Messages from home, in order.
export const FAMILY = {
  nan: { name: 'Nan', job: 'Your grandmother. Retired. Allegedly.', color: '#e9b87a', chat: [
    ['You left your cape on my washing line. The neighbours have questions.', ['Tell them it is a curtain', 'I told them it was yours. They want a photo.'], ['Is it dry?', 'It is dry, ironed, and I have mended the hole. Do not make another.']],
    ['I saw you on the news. You were not wearing a scarf.', ['Capes count', 'They do not. Your neck was out.'], ['Sorry, Nan', 'Do not be sorry. Be warm.']],
    ['Your grandfather proposed to me on that roof. It rained. He had forgotten the ring.', ['What did you say?', 'I said ask me again when it is dry. It took nine days. I said yes on the first.'], ['Why tell me now?', 'No reason. How is that nice person of yours?']],
    ['Dinner on Sunday. Four plates. No excuses short of the end of the world.', ['I will be there', 'I know. I have already peeled the potatoes.'], ['And if it is the end of the world?', 'Then bring a coat.']],
  ] },
  pip: { name: 'Pip', job: 'Your little sibling, 12', color: '#7ee0ff', chat: [
    ['did u fight a giant today y/n', ['y', 'KNEW IT. i told mr harlow and he said that is not a reason to be late'], ['Do your homework', 'my homework IS about you. ur a C plus']],
    ['can i have a sidekick name. i was thinking Danger Pip', ['Danger Pip is taken', 'BY WHO'], ['Approved', 'i have already made the badge. it is very sharp']],
    ['i stay up till ur window light goes on. dont tell nan', ['She knows', 'yeah she made me hot chocolate. she stays up too'], ['Go to bed, Pip', 'ok. glad ur back']],
    ['if i get scared can i call u even if ur busy', ['Always. Even mid-punch', 'ok but finish the punch'], ['Especially then', 'ok. love u. dont screenshot that']],
  ] },
};
