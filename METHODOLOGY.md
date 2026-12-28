# Methodology

## The problem

A booth game has to work for the person playing, the people waiting and the staff. Long games make long queues, and people in a queue leave when they have nothing to do.

## How the design answers it

- **Short sessions.** A game takes about 40 to 60 seconds, and every part has a time limit, so nobody can hold up the queue.
- **Readable from a distance.** The board copies the flip-dot signs once used on buses: large dots in black and yellow. A crowd can follow a game from a few steps back.
- **Something to do in the queue.** The QR code opens the same game on a phone, with the same leaderboard.
- **Three different skills.** Reflex, aim and judgement each count for a third, so a slow hand can still win with a good decision.
- **It teaches a little.** After the clutch round the game shows the best play and one sentence on why it works.
- **Little work for staff.** The screen restarts itself, filters nicknames, and keeps working when the Wi-Fi drops.

## How we tested it

- Unit tests cover the scoring, timing, nickname filter, leaderboard and offline queue. The rules are kept apart from the drawing, so tests can run a 15-second round instantly.
- Every clutch situation is checked: one best, one fair and one poor play, and no path that goes through a wall.
- An automated browser played whole games at four sizes: a laptop, a 1920 by 1080 booth screen, a phone and a small phone. The typical frame took 16.7 ms, which is 60 frames a second.
- Those games found problems the unit tests missed, such as plays that were off the screen on phones.
- The booth version was cut off from the network right after a game. It kept the score, survived a reload and sent the score once the connection was back.

## Not tested yet

- Real players at a real booth
- A real phone
