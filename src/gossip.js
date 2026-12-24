// Everything the city says between fights: small stories, secret messages, shopkeepers and villains with regrets.
export const TASK = {
  drive: [
    { who: 'nan', title: 'Nan\'s Bingo Run', goal: ['Get a car and pick up Nan', 'Drive Nan to bingo'], open: ['Bingo started ten minutes ago and the bus has been eaten.', 'Bring a car. Nothing sporty. Well, a bit sporty.'], trip: ['Overtake him! He took my parking space in 1987!', 'I have a sherry in this handbag and I am not afraid to use it.', 'Is that a villain? Wave. It is only polite.', 'You drive like your grandfather. He was a sailor.'], won: 'Two minutes early! Here, petrol money. Do not tell your mother.', lost: 'I have missed the first house. I am not cross. I am writing it down.' },
    { who: 'pip', title: 'The Volcano', goal: ['Get a car and pick up Pip', 'Drive Pip to the science fair'], open: ['I built a volcano and the fair starts NOW and it is already making a noise!', 'Please bring a car! A fast one! With a bucket!'], trip: ['Do not brake! It does not like braking!', 'It is meant to smoke. I think. Is it meant to smoke?', 'My teacher said no real lava. She did not say it BEFORE.', 'If I win I get a voucher! For BOOKS! It is a trap!'], won: 'FIRST PRIZE! And the hall needs a new roof! Best day ever!', lost: 'It went off in the street. It was beautiful. The street is not.' },
    { who: 'mika', title: 'Live In Five', goal: ['Get a car and pick up Mika', 'Drive Mika to the radio station'], open: ['I am on air in five minutes and I am standing next to a dustbin.', 'Get me to the station. I will tell the whole city you are handsome.'], trip: ['Traffic report: we ARE the traffic.', 'Say hello to the listeners! No, do not say THAT!', 'I have done whole shows from worse cars. Not many.', 'Turn left! I mean, coming up next, a left turn!'], won: 'And we are live! This next song goes out to the maniac who drove me here.', lost: 'They played whale noises for an hour. It was our best show this year.' },
  ],
  parcels: [
    { who: 'wren', title: 'Lost Property', goal: 'Find what the tram lost', open: ['The back doors opened on the bend, and now half my tram is in the street.', 'Four bags. One of them is ticking. It is probably an alarm clock.'], won: 'All four! And it WAS an alarm clock. I have been awake since.', lost: 'Never mind. Somebody out there has a very nice accordion now.' },
    { who: 'idris', title: 'House Calls', goal: 'Collect the medical bags', open: ['Our van met a giant foot. The foot won.', 'Four medical bags, all over the district. Please hurry. The plasters are in one of them.'], won: 'You have just made a waiting room very happy. Well. Less unhappy.', lost: 'We managed with tea towels and optimism. Mostly tea towels.' },
    { who: 'nan', title: 'The Secret Recipe', goal: 'Find the four recipe pages', open: ['The wind has taken my recipe book. The WIND, or that woman from number nine.', 'Four pages. Do not read page three. Page three is personal.'], won: 'You read page three. I can see it on your face. Sit down.', lost: 'Then the city will never have gravy like that again. I hope you are happy.' },
  ],
  hold: [
    { who: 'mika', title: 'The Last Antenna', goal: 'Stay by the antenna', open: ['They want my antenna! It is the only station that plays requests!', 'Stand next to it and look expensive. I just need half a minute. Or so.'], won: 'Still broadcasting! That noise you hear is me kissing the antenna.', lost: 'Off the air. For now I will be shouting out of a window.' },
    { who: 'idris', title: 'Quiet Please', goal: 'Guard the field hospital', open: ['I have set up a clinic in the road, because of course I have.', 'Keep them off me while I work. And please fight QUIETLY.'], won: 'Everybody is breathing. Even him. He is one of theirs, but he said sorry.', lost: 'We moved everyone in time. The good chairs are gone. I liked those chairs.' },
    { who: 'pip', title: 'Fort Pip', goal: 'Defend Fort Pip', open: ['I built a FORT! And now there are BAD GUYS at my fort!', 'There is a password but I forgot it, so just stand near it!'], won: 'FORT PIP STANDS! You are a General now. You get a biscuit.', lost: 'They sat on it. My FORT. This means war, tomorrow, after school.' },
  ],
  chase: [
    { who: 'wren', title: 'Stop That Trolley', goal: 'Catch the ticket thief', open: ['He took my ticket machine! Who steals a ticket MACHINE?', 'He is running! He is quite good at it! After him!'], won: 'Got it! He had printed himself nine hundred day passes. I respect that.', lost: 'He got away. He is now legally allowed on every tram until 2060.' },
    { who: 'nan', title: 'The Cardigan Job', goal: 'Get Nan\'s washing back', open: ['A husk has gone off with my washing. The GOOD cardigan is in there.', 'He is wearing it, isn\'t he. I can tell from your voice. GET HIM.'], won: 'It has stretched. Never mind. It looked better on him. Do not repeat that.', lost: 'I see it on the news now. He wears it to work.' },
    { who: 'pip', title: 'Homework Heist', goal: 'Catch the homework thief', open: ['A villain ate my homework! No, wait, he is CARRYING it!', 'Nobody will EVER believe me! Catch him! Get a photo!'], won: 'You saved it! Oh. I got two out of ten. Can he have it back?', lost: 'My teacher said "a villain, really?" and then one walked past the window.' },
  ],
  race: [
    { who: 'mika', title: 'Midnight Mile', goal: 'Hit every light', open: ['Listeners want a race, so I have drawn a route on the city. In real paint.', 'Six lights. Car, cape, whatever you have. Go go GO!'], won: 'What a finish! The crowd goes wild! The crowd is a man with a dog!', lost: 'So close! In the sense that the lights were in the same city as you.' },
    { who: 'idris', title: 'Blue Light Run', goal: 'Clear the ambulance route', open: ['I need every light on this road green, and the lights have stopped listening.', 'Six of them. Touch each one. There is a baby on the way and it is impatient.'], won: 'It is a girl! They named her after you. Your REAL name. Do not ask how.', lost: 'She was born in the lift. Mother, child and lift are doing well.' },
    { who: 'wren', title: 'Beat the Tram', goal: 'Beat the number 7', open: ['My depot says no hero can beat the number 7 on a dry evening.', 'I have bet a whole week of sandwiches on you. Do not brake.'], won: 'YES! Cheese and pickle for EVERYONE!', lost: 'I am eating plain bread until Friday. I am not bitter. The bread is.' },
  ],
};

// Your secret contact. The messages come in this order and then start again, a little more tired.
export const AGENT = [
  ['Agent. You do not know me. I know you. You left your window open.', 'Good work. This message will now destroy itself. Any second. It does that sometimes.'],
  ['They have a list, agent. Your name is on it. Spelled wrong.', 'You are quick. The last one took all day and stopped for chips.'],
  ['Someone inside the Returns Department is helping us. I call them the Mole. They hate it.', 'The Mole says thank you. Also: "Please stop calling me the Mole."'],
  ['Trust nobody. Not your friends. Not the pigeons. ESPECIALLY not the pigeons.', 'Clean work. A pigeon saw you, but I have spoken to it.'],
  ['The Registrar keeps a second notebook. In it: every hero, and what they are afraid of. Yours says "small talk".', 'We have a page of the notebook now. It is mostly drawings of cats. Good cats.'],
  ['I am closer than you think. I have ALWAYS been closer than you think. Wear a scarf.', 'Your country thanks you. So does your neck.'],
  ['One more job and you may ask me one question. Do not waste it on "who are you".', 'You asked who I am. Honestly. Did you eat today?'],
  ['Last one, agent. After this you will know my face.', 'It is me, love. It is Nan. Somebody had to run this city. There is soup.'],
];
export const SECRET = { roof: 'Get up on the marked roof', stash: 'Pick up the case. Let nobody see you', bug: 'Stand close to the marked villain and plant the bug' };
export const GONE = ['Our target has been... retired. I will find you another.', 'You were meant to FOLLOW him, agent. Not that.', 'That one will not be talking. Stand by.'];

export const PALS = ['Norman', 'Linda from Returns', 'Unit 12', 'Kevin', 'The Intern', 'Big Susan', 'Clive', 'Little Dennis'];
export const QUIPS = {
  yield: ['Wait! WAIT! I hate this job!', 'I give up! They do not even pay for parking!', 'Stop! I have been thinking about my life!', 'Hands up! Look! Both of them!', 'Is your side hiring?', 'I only came for the free lanyard!'],
  join: ['I am a good guy now! How does it work? Do I get a cape?', 'Right. Who are we hitting? Oh. Steve. Sorry, Steve.', 'I have waited YEARS to switch sides.', 'Do you people have lunch breaks?', 'I know where they keep the biscuits. All of them.', 'My mother is going to be so confused.'],
  off: ['Fine! I will join the circus!', 'Nobody? Really? Rude.', 'I am going home. Tell them I died bravely.', 'I will be at the pub if anyone changes their mind.'],
  bye: ['This has been lovely. I am off to open a bakery.', 'My shift is over. Same time tomorrow?', 'I have learned so much. Mostly ducking.', 'I got the job at the library! Goodbye, violence!'],
  betray: ['Sorry! They offered me DENTAL!', 'Nothing personal! They found my browser history!', 'Surprise! I am bad again! I feel terrible about it!', 'They gave me a chair with WHEELS!'],
};
export const DRONE = ['Beep. That one was mine.', 'I have four propellers and no regrets.', 'Low battery. Just kidding. Imagine, though.', 'Gary sees all. Gary judges some.', 'Did you know I was a toaster?', 'Target acquired. Target rude.', 'I would like a tiny hat.'];
export const KEEPER = {
  nan: ['You look thin. Buy something.', 'No refunds. No swearing. Wipe your feet.', 'For you, dear, full price.', 'The soup is hot, and so is that car. I saw nothing.'],
  pip: ['Everything here is safe! Mostly! Do not press the red one!', 'I made this one MYSELF! Stand back a bit!', 'It works nine times out of eight!', 'Buy two and I will tell you what it does!'],
};
export const POOR = ['You are a little short. In money, I mean.', 'Come back when you have saved more people.', 'I accept coins, notes, and heroic deeds with a receipt.'];
export const ROLE = {
  bad: ['You work for them now. Smile.', 'Tonight, you are the villain. Your friends do not know.', 'Congratulations. You are the worst.'],
  good: ['One of you works for the other side.', 'Somebody here is lying. It might be the quiet one.', 'There is a traitor in the crew. Count your friends.'],
  oops: ['Innocent. That was an innocent person. Awkward.', 'Wrong one! Say sorry! Say it LOUDER!', 'That was your actual friend.'],
};
