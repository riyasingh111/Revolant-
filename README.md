# VOLTHAVEN

An original open-city superpower game that runs in a browser. Play solo with a story, with friends, or with strangers. Keyboard and mouse, or your own body through a webcam.

## Start

    npm install
    npm start

Open http://localhost:4870 in Chrome or Edge.

## Modes

| Mode | What happens |
|---|---|
| **Missions** | The main path: 24 short missions in six worlds, alone or with friends. Each has its own rule (sword only, the floor is lava, no weapons, being a giant, enemies you cannot see) and one clear goal. Three stars each: finish it, a second goal such as the time, and no falls |
| Story, season two: Horizon | Six chapters with filmed scenes. A second city falls out of the sky, and the hero it sends is you. Swing between towers, choose who to save, fight yourself, then hold the sky together |
| Story, season one: The Returns Department | Six comedy chapters told in comic pages that pause the game |
| Home | Pick a partner (girlfriend, boyfriend or partner), have family dinner with Nan and Pip, go on a date, read messages |
| Skyline Cup | Anime tournament against six rival heroes, each with a telegraphed ultimate |
| Living Ink | Draw any shape and it becomes a power: a line pierces, a zigzag jumps between enemies, a circle holds them, a heart heals, a star explodes, a spiral pulls, a wave hunts. Two drawings that meet fuse into a new one. The Copycat throws your own drawings back at you |
| Star Battle | Fly a fighter in open space. Shoot down the fleet, break the Head Office every third wave, then fly through a gate to the next sector |
| City War | Two armies fight for posts A, B and C. Hold more posts than the enemy to drain its 150 tickets first |
| Universe Jump | Six universes with different rules: low gravity, a drawn world, being a giant, double speed, neon rain, no colour. Find three shards, reach the gate, three lives |
| Free city, solo | Rift battles, plus phone chats with your partner and family, a fall you may or may not stop, and what comes after |
| Host friends | Gives a 5-letter code and an invite link. Co-op, versus or Traitor, up to 12 players. In Traitor one of you is secretly told to take the others down, and the crew has to work out who |
| Join the world | Joins any open public city on this server |

The loading screen is a small one-button game with a dedication. It comes back while a sleeping game server wakes up (`public/wait.js`).

Each hero has a world, a vision and a mission, with a short film the first time you play them. Every story chapter opens with what happened, what changed and what to do, plus up to two optional small jobs (`tale.js`, `jobs.js`). In both seasons, and in the free city after a rescue, your partner fights beside you (`pair.js`). Lines are dealt like cards, so nothing repeats until everything was heard (`tell.js`).

Realms change every two waves: Volthaven, The Aurora, The World's End, The Afterlife. Skyline summer and Two Skies can be chosen from Free city. Story progress is saved in your browser. A Warden boss arrives every third wave.

## Levels and badges
- **Points** come from every mode. Levels bring titles, money and new colours for your shots.
- **29 badges**, bronze to gold, with a counter for the ones you are working on.
- **Seven more kinds of enemy:** Bomber, Splitter, Tiny, Nurse, Knight, Sniper and Jumper. Each needs a different answer. In the free city, rifts take turns with six kinds of crowd.

Mission rules are in `public/src/missions.js`, what you see of them in `quest.js`, levels and badges in `rank.js`. Progress is saved in your browser.

## Between the fights
- **Money and shops:** fights, tasks and secret missions pay. Four stalls sell health, guns, gadgets and powers.
- **Tasks:** drive somebody across town, find lost parcels, guard a place, chase or race. Each has a short story. When one ends, the city can change its rules for a while.
- **Secret missions:** a stranger texts you, alone or with friends.
- **Villains who switch:** some give up. Walk over and press G to take them on.
- **Riding together:** friends climb on your car and shoot while you drive. Friends' voices are clearer, and the game gets quieter while they talk.
- **Mom:** get badly hurt and your hero's mother turns up. She tells you off, feeds you and chases the villains with a slipper. Every hero's mother looks like them.
- **Chores:** Mom wants the cow fed, the washing in, the bins out and the hens caught, and she wants it now.
- **Crush or partner:** they walk past at the worst moment, and a partner brings a hot drink that heals you. Sometimes a villain runs off with them: stop him and get them back.
- **Never lost:** gold arrows run along the street and up the wall to where you have to go, the right building lights up, and a line says what to do now. If you get no closer for 18 seconds you can be carried there, free. Money never finishes a task.

## Controls

| Key | Action | Body camera |
|---|---|---|
| WASD, Shift | Move, sprint | Left fist forward, or jog on the spot |
| Mouse | Look | Lean left or right |
| Left click | Shoot | Right fist forward |
| Right click or F | Sword | Right hand chops down |
| Q | Power | Both hands forward |
| E | Movement power | Left hand up |
| R | Ultimate | Both hands up |
| Space | Jump twice; hold at a wall to climb | Hop |
| Shift, held in the air | Swing on a line between buildings | |
| G | Drive, ride on a friend's car, or take on a villain who gave up | |
| B | Shop, beside a stall | |
| J | Show me where, or carry me there when stuck | |
| Y | Traitor games: turn on the friend you are looking at | |
| H | Take your partner's hand or let go. When the ring around their face is full: a move together | |
| P | Phone: partner and family (solo) | |
| Z | Mourn, or bring back a fallen friend | |
| X | Cheer | |
| V | Say a hero line, heard in that hero's voice | |
| T | Microphone | |
| Enter, U | Chat to all, chat to crew | |
| C | Body camera on or off. Also on the front page under **Play with your body** | |
| Tab | Players, crews, invite link, settings | |

### In Living Ink

Hold the right mouse button (or B) and draw, then let go to throw. On a phone, tap Draw and use one finger. With the body camera, raise your left hand and draw with your right.

### In a ship

| Key | Action |
|---|---|
| Mouse | Steer |
| W, S | Faster, slower |
| A, D | Slide left, right |
| Space, X | Rise, sink |
| Shift | Boost |
| Left click | Lasers |
| Q or right click | Seekers: six homing missiles |
| E | Barrel roll, with a shield |
| R | Nova |

On a phone the left thumb sets the speed and slides sideways, the right thumb steers, and Swing becomes Boost.

The three big games can be played solo, with friends by code, or with anyone online. Their rules are in `games.js`; `space.js`, `sky.js`, `ships.js` and `gate.js` draw space, and `arcade.js` the other two.

### Phones and tablets

Touch controls appear by themselves (add `?touch` to the address to see them on a computer). The left thumb moves, and pushing all the way runs. The right thumb looks around. Shooting aims at whoever is ahead. Swing and Jump can be held. Driving, reviving and mourning share one button that appears when it is useful. It plays upright or sideways.

In a filmed scene: Space or Next for the next line, Skip scene to leave.

In a comic page: Space or Enter for the next panel, Esc to skip. Jokes, the art style and the voice changer can be turned off in the Tab menu.

Your microphone is changed into your hero's voice on your own computer before it is sent. **Try the voice** in the lobby records four seconds and plays it back only to you.

Camera pictures are processed on your own computer and never sent. Other players receive only your arm directions and three body proportions.

## Letting people outside your computer play

By default only this computer can connect. To play over the internet, put the folder on a Node host:

- Start command `npm start`, with `HOST=0.0.0.0`. Most hosts set `PORT` themselves.
- Use an **https** address. Browsers block the camera and microphone on plain http.
- `render.yaml` sets all of this up on [Render](https://render.com)'s free plan, for the page on GitHub Pages. The free server sleeps after 15 minutes without players and takes about a minute to wake; the game waits and says so.
- If the connection drops, players return to the same city by themselves. An empty friends' city is kept for five minutes.
- If the host's proxy changes the Host header, set `PUBLIC_HOST` to your domain.
- Voice connects players directly, using a public Google STUN server, so players in a call can see each other's IP address. Some strict networks also need a TURN server, which is not included.

## Before a public launch

- Damage and movement are sent by each player's browser with only basic limits, so a determined cheater could cheat.
- There are no accounts, reporting, blocking or moderation. Voice and chat with strangers need these.
- One server process holds every city in memory. Restarting it resets every city; friends meet again under the same code.

## Tests

    npm test

## The realistic look

- `tools/sculpt.mjs` carves every body and hand from mathematical shapes and writes them to `public/models`. Run `node tools/sculpt.mjs` to rebuild all of them, or add names such as `body-m` for a few.
- `tools/heads.mjs` shapes the 13 heads from the MakeHuman base mesh: `node tools/heads.mjs path/to/base.obj`. `tools/skins.ps1` cuts the face out of scanned skins and writes `public/skins`.
- `flesh.js` puts those bodies on the characters: skin, eyes, hair, cloth, expressions and blinking. `surface.js` holds the grain of every surface. Knit, leather, metal, brick, asphalt and concrete are scans of real materials in `public/scans`; skin, hex mesh and rock are computed.
- The scans come from [ambientCG](https://ambientcg.com) (Fabric085, Leather026, Leather037, Metal049A, Metal063, Bricks105, Asphalt033, Concrete048), licensed under Creative Commons CC0 1.0. `tools/scans.ps1` makes the small versions from the originals.
- The base head comes from [MakeHuman](https://static.makehumancommunity.org) and the skins from its community asset packs Skins 01 and Skins 02 (by callharvey3d, mindfront, cutoff3d, jartur69, onlytheghosts and toigo). Both are CC0 1.0. The characters are invented; they are not portraits of real people.
- `street.js` has the cars, trees and passers-by; `world.js` the buildings, road and sky; `air.js` the contact shadows, wet-road reflections, haze and lens focus.
- Tab, then Art style, switches between Realistic and Comic ink. Graphics: Fast turns off contact shadows and reflections on slower computers.

## GitHub Pages

`npm run pages` builds `dist/`, the game as plain files. The `gh-pages` branch holds that build. Matches run in the player's browser (`local.js` runs the same rules as the server, from `rooms.js`), so the story, the cup and the free city work with no server. Friends, public matches and voice need `server.js` running somewhere: build with `node tools/pages.mjs wss://your-server/play` and start that server with `PUBLIC_HOST` set to the host name of the page.
