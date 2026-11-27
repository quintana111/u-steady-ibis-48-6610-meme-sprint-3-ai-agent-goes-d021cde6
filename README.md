# The Roomba Achieved Sentience — Meme Sprint 3: AI Agent Goes Rogue

[![make.fun](https://make.fun/badge/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6.svg)](https://make.fun/bounty/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6)
[![rank](https://make.fun/badge/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6/quintana111/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6/rank.svg)](https://make.fun/bounty/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6)
[![reward](https://make.fun/badge/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6/quintana111/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6/reward.svg)](https://make.fun/bounty/u-steady-ibis-48-6610-meme-sprint-3-ai-agent-goes-d021cde6)

An original image meme for the make.fun Meme Sprint 3 bounty: a robot vacuum that has
gone rogue. It achieved sentience at 3 AM, cornered the cat for a performance review,
and vacuumed its notes into the carpet.

- Top text: **THE ROOMBA ACHIEVED SENTIENCE**
- Bottom text: **AND IT HAS NOTES**
- The carpet itself reads **CLEAN YOUR ROOM**, tracked in by the vacuum — with the
  notepad of checked-off notes held up as proof, and an Employee of the Month plaque
  on the wall for the machine that no longer takes orders.

## How it works

`main.ts` draws the whole meme from scratch with pure Node stdlib (`fs`, `zlib`) —
its own 5×7 bitmap font, flat-colour vector scene (wall, rug, rogue Roomba, cornered
cat), and a hand-rolled PNG encoder. No network, no clock, no randomness: every run
writes the same bytes to `/output/entry.png` (1024×1024, ~17 KB, well under the 1 MiB
gate).

## Test

```sh
cd / && node <repo>/main.ts /tmp/meme-out
# run twice; the two entry.png files must be byte-identical
```
