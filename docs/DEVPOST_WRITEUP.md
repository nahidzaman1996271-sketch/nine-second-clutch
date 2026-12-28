# Devpost draft

**Name:** Nine Second Clutch

**Pitch:** A one-minute booth game: test your reflexes, your aim and one quick decision, then see your name on the big screen.

**Category:** 3, Event Mini Game

**Links:** https://nine-second-clutch.netlify.app and https://github.com/nahidzaman1996271-sketch/nine-second-clutch

## Inspiration

[Nahid: one or two true sentences on why you picked a booth game.]

A long game at a booth makes a long queue. We wanted something a fan can finish in a minute, that the people waiting can watch and play too.

## What it does

Three quick rounds, each worth up to 1000 points:

- **Reflex:** tap when the whole board turns yellow.
- **Aim:** hit shrinking targets for 15 seconds.
- **Clutch:** you are alone against three rivals. Pick one of three plays in five seconds, then see the best play and why it works.

The booth screen shows the leaderboard and a QR code, so people in the queue can play on their phones. It restarts itself when someone walks away, and it keeps working without Wi-Fi.

## How we built it

The game is TypeScript with a plain canvas and no game engine. Everything is drawn on one board of flipping dots, like an old bus sign, which only repaints the dots that change. The rules are separate from the drawing, so the tests can check a whole round instantly. The sounds are generated in code. The leaderboard is a small Netlify function.

## JetBrains tools we used

- **WebStorm test runner:** runs a single test or group from the arrow beside it.
- **WebStorm debugger:** we stopped at the line that measures a tap, to check that the time counts from the frame the player saw.

[Add Junie or JetBrains Air only if you really use them.]

Claude Code wrote most of the code and tests. The AI workflow log lists who did what.

## Challenges

- A reaction time is only fair if it starts when the player sees the signal, so we measure from the frame that shows it.
- Our unit tests passed while two of the three plays were off the screen on phones. Playing whole games in a browser at four sizes caught it.

## What we're proud of

- A full game takes about 40 to 60 seconds and runs at 60 frames a second in our tests.
- A score made without a connection still reaches the leaderboard later, exactly once.

## What we learned

[Nahid: two or three true sentences.]

## What's next

More clutch situations, and a test at a real event.

**Built with:** typescript, vite, vitest, canvas, webstorm, claude-code, netlify
