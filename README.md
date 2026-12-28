# Nine Second Clutch

A one-minute browser game for an event booth. A fan walks up, plays three quick rounds, and sees their name on the big screen. Everyone in the queue can play the same game on their own phone.

**Play it:** https://nine-second-clutch.netlify.app

Watch the demo (1:35): https://www.youtube.com/watch?v=nuJ1Nl1iYpA

**Booth screen:** https://nine-second-clutch.netlify.app/?booth

Made for the Cloud9 x JetBrains "Sky's the Limit" hackathon, category 3 (Event Mini Game).

![The title on the flip-dot board](docs/images/title.png)

## The three rounds

1. **Reflex.** Wait, then tap when the whole board turns yellow. Three tries. Tapping early scores nothing.
2. **Aim.** Hit shrinking targets for 15 seconds. Faster hits are worth more, and wrong taps cost points.
3. **Clutch.** You are alone against three rivals. Look at the field, then pick one of three plays in five seconds. The game shows what happens and why.

Each round is worth up to 1000 points.

![Picking a play in the clutch round](docs/images/clutch.png)

## At a booth

Open the game with `?booth` at the end of the address. This adds:

- the leaderboard and a QR code beside the board, so people can join from their phones
- a restart after 20 seconds without a press
- full screen on the first press

![The booth screen](docs/images/booth.png)

If the Wi-Fi drops, the game keeps working and scores wait on the device until the connection is back. The game must have been opened online once first.

## Run it

You need Node.js 24.

```
npm install
npm run dev
```

`npm test` runs the tests. In development the leaderboard is kept in memory, so it is empty again after a restart.

`npm run pack` makes `dist-netlify`, a folder ready for Netlify. The leaderboard then runs as an edge function and keeps its scores in Netlify Blobs.

## Controls

| | Touch or mouse | Keyboard |
|---|---|---|
| Start, reflex | Tap the board | Space or Enter |
| Aim | Tap the target | Q W E / A S D / Z X C, laid out like the board |
| Clutch | Tap a play | 1, 2, 3 |

The game uses brightness and shape, never colour alone. It turns off the flipping and shaking for people who ask their device for less motion.

## JetBrains tools

- **WebStorm** runs the tests from the arrows beside them, and its debugger was used to check how the reaction time is measured.

Pictures of both are in [docs/images](docs/images), and [AI_WORKFLOW_LOG.md](AI_WORKFLOW_LOG.md) lists who did what.

## Limits

- Scores are counted in the player's browser. The server checks that they are possible, not that they were earned. Someone with technical skill could send a made-up score, so staff should check before giving out prizes.
- The nickname filter stops common rude words in English and Bangla, not every possible one.

## Credits

The artwork, sounds and situations were made for this game. The sounds are generated in code. The game uses no Riot Games names, art or data.

Libraries: [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) and [@netlify/blobs](https://github.com/netlify/primitives), both MIT. Built with Vite, TypeScript and Vitest.

Claude Code wrote most of the code and tests.

Licensed under [MIT](LICENSE).
