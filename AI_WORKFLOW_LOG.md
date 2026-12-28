# AI workflow log

What was asked, who did it, and which JetBrains features helped. Only things that happened.

- **2026-12-28, project setup:** Claude Code created the empty Vite and TypeScript project. No JetBrains tool was used for this step.
- **2026-12-28, round 1:** Claude Code wrote the reflex round, the flip-dot board and 9 tests, and played it in an automated browser at laptop and phone sizes. That showed two layout bugs, both fixed: a word cut off on phones, and numbers running into the try marks.
- **2026-12-28, rounds 2 and 3, leaderboard, booth mode:** Claude Code wrote the aim and clutch rounds, score card, nickname filter, leaderboard, QR join, offline queue and sounds. Whole games played in an automated browser at four sizes showed three bugs that the unit tests missed, all fixed: two of the three plays were off the screen on phones, the sound button could cover a target, and an offline reload came up empty.
- **2026-12-28, WebStorm:** Claude Code, with Nahid's permission, clicked through WebStorm. It ran the 8 "a round" tests from the arrow in the editor (all passed), set a breakpoint on line 62 of `src/core/reflex.ts` and debugged the same tests. The debugger stopped there with `at = 1462`, which is 250 ms after the flip at 1212. This confirmed that the reaction time counts from the frame that showed the flip.
- **2026-12-28, fixes:** The pictures of the finished game showed three more layout bugs, fixed by Claude Code: the title was cut off on the score picture, crossed zeros were hard to read, and the sound button covered the score on small phones.
