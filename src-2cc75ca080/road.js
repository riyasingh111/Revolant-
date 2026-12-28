// Riding together: where everybody holds on, and what gets said on the way. Shared by the server and the browser.
export const SEATS = [[0, 1.4, 0.35], [0, 0.93, -1.45], [0, 1, 1.6]]; // roof, bonnet, boot. The front of a car is -z
export const seatAt = (c, i) => { const [x, y, z] = c.k === 'rath' ? [[-0.5, 0.67, 0.75], [0.5, 0.67, 0.75], [0, 0.67, 1]][i] || [0, 0.67, 1] : SEATS[i] || SEATS[0], s = Math.sin(c.yaw), k = Math.cos(c.yaw); return { x: c.x + x * k + z * s, y, z: c.z - x * s + z * k }; };

// Whoever drives, then whoever is holding on.
export const ROAD = [
  ['Do you have a licence?', 'I have a cape. Same thing.'],
  ['Are we there yet?', 'You are driving. You tell me.'],
  ['That light was red.', 'So is my face. Slow down!'],
  ['I know a short cut.', 'That is a building.'],
  ['Seat belts, everyone.', 'I am on the ROOF.'],
  ['Who put the heating on?', 'That is the apocalypse, dear.'],
  ['Hold on tight!', 'To WHAT?'],
  ['I love this song.', 'That is the engine.'],
  ['Did we just hit something?', 'His name was Gary. He had a clipboard.'],
  ['You could have taken the tram.', 'The tram does not do this!'],
  ['I spy with my little eye...', 'If it is a husk again I am getting off.'],
  ['Whose car is this, anyway?', 'I thought it was YOURS.'],
  ['There is a sandwich in the glove box.', 'How old?', ],
  ['What is that smell?', 'Victory. And your brakes.'],
  ['We should do this every Sunday.', 'We should do this never again.'],
  ['I can drive with my knees, look!', 'I can pray with my knees, look.'],
  ['Which one is the brake?', 'WHAT?'],
  ['I am a very careful driver.', 'You just overtook a pigeon. On the pavement.'],
  ['Any requests?', 'Fewer corners.'],
  ['Did you lock the hideout?', 'I thought YOU had the hideout.'],
  ['The map says turn left.', 'You are holding a takeaway menu.'],
  ['Villains hate this one trick.', 'So does your insurance.'],
  ['Be honest. How is my driving?', 'I have made a will since Tuesday Street.'],
  ['Who needs to fly?', 'I do. Constantly. Because of you.'],
  ['Wave at the nice people!', 'They are waving their fists.'],
  ['If we crash, you had the wheel.', 'I am on the bonnet!'],
  ['Next stop, justice!', 'Next stop, toilet. Please.'],
  ['I washed this car for you.', 'With WHAT?'],
];
