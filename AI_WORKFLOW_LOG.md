# AI workflow log

What was asked, who did it, and which JetBrains features helped. Only things that happened.

- **2026-12-28, project setup:** Claude Code created the empty Vite and TypeScript project. No JetBrains tool was used for this step.
- **2026-12-28, round 1:** Claude Code wrote the reflex round, the flip-dot board and 9 tests, and played it in an automated browser at laptop and phone sizes. That showed two layout bugs, both fixed: a word cut off on phones, and numbers running into the try marks.
- **2026-12-28, rounds 2 and 3, leaderboard, booth mode:** Claude Code wrote the aim and clutch rounds, score card, nickname filter, leaderboard, QR join, offline queue and sounds. Whole games played in an automated browser at four sizes showed three bugs that the unit tests missed, all fixed: two of the three plays were off the screen on phones, the sound button could cover a target, and an offline reload came up empty.
