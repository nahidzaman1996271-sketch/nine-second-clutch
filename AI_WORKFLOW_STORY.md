# Is the tap fair? How we built Nine Second Clutch with WebStorm and Claude Code

Nine Second Clutch is a one-minute browser game for an event booth. In the first round, the whole board flips to yellow and you tap as fast as you can. A good reaction is around a quarter of a second, so a small mistake in our timing could cost a player their place on the leaderboard.

So one question matters more than any other: is the tap fair?

This is how we worked, with an AI agent writing most of the code and WebStorm showing us what that code really did.

## Who did what

Claude Code wrote most of the game and its tests. Nahid set the direction, shared ideas, approved every step that went public, and approved the narration for the video. In WebStorm, Claude Code did the clicking on Nahid's computer, with Nahid's permission. We did not use Junie or JetBrains Air.

## Tests beside the code

The reflex round has its own file, `src/core/reflex.ts`, and its own tests, `tests/reflex.test.ts`. In WebStorm, each group of tests has a small arrow next to it in the editor. Claude Code clicked the arrow beside "a round", and its 8 tests ran and passed in the panel below, while the code stayed open above.

![WebStorm running the reflex tests from the editor](docs/images/webstorm-tests.png)

Passing tests are a good sign, but the AI wrote both the tests and the code. If it had misunderstood the timing, it could have made the same mistake in both. A debugger shows the real numbers instead.

## Stopping time at the tap

Line 62 of `reflex.ts` is where a tap becomes a reaction time. It takes the moment of the tap and subtracts the moment the board flipped.

Claude Code put a breakpoint on that line and started the same tests in WebStorm's debugger. It stopped there, and the Variables panel showed `at = 1462`. The board had flipped at 1212. The difference is 250 milliseconds, which is exactly the reaction that the test had asked for.

![WebStorm stopped on the line that measures a tap](docs/images/webstorm-debugger.png)

That confirmed the reaction time counts from the frame that showed the flip. In a game about reactions, everything else depends on that.

## What the tests could not see

Unit tests are good at numbers and blind to layout. So Claude Code also played whole games in an automated browser, at four screen sizes, and looked at the pictures. That found problems that every test had missed:

- On phones, two of the three plays in the last round were off the screen.
- The sound button could cover a target.
- Reloading the page without a connection gave an empty page.

After we went online, playing on the live site showed one more: a badge from our hosting service covered part of the third play. All of these are fixed.

## When the first version was wrong

Nahid shared two short videos about animation and game graphics, and Claude Code took a few ideas from them for our board of flipping discs. Two did not work the first time.

The score is meant to roll up like an old departure board. In the first version it was nearly invisible, because the discs could not turn fast enough. We only noticed in recorded frames.

Then we gave every disc light and shadow. It looked better, but on a phone-sized screen it had about twice as many slow frames as before, 19 against 9. In a reaction game, that matters more than looks. Painting each disc position once and copying it brought the new look level with the old one, 11 against 13 in the next run.

## What we would tell another team

- **Ask one sharp question.** "Is the tap fair?" led us to one line of code and one breakpoint.
- **Do not let the AI mark its own work.** Tests written by the same agent can share its mistakes. A breakpoint shows what the code really did.
- **Look at the screen.** The layout bugs above all got past our unit tests, and pictures of real games showed them.
- **Write it down as you go.** We kept a log of each step, including what went wrong. This story comes from it.

The full log is in [AI_WORKFLOW_LOG.md](AI_WORKFLOW_LOG.md). You can play the game at https://nine-second-clutch.netlify.app.
