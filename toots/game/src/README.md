# Toots: Arena Escape (story idea by Alex)
Side-scrolling escape runner: Dad, Alex, Zoe and Doodle (a boy cat) flee Little Caesars Arena after Dad's legendary toot.
- 4 levels: Center Ring, Snack Stands, Upper Seats (toot cannon), Out the Doors (Ringmaster boss + MEGA TOOT finale). Checkpoint at halfway; getting caught just restarts from the checkpoint.
- Controls: JUMP (or tap anywhere / Space), TOOT (X / Enter), tap a face (1-4) to switch runners. Dad = biggest toots, Alex = double jump, Zoe = bean magnet, Doodle = super float.
- Learning: Alex (?kid=alex) gets math gates (add within 10, add within 20, subtract, times tables); Zoe (?kid=zoe) collects number balloons 1-10 or letters (TOOTS, DAD).
- Saves to localStorage key `toots_arena_v1`. Own service worker (prefix `toots-game-`).
Rebuild: copy this src/ next to img/ a/ v/ m/ f/ in a build folder, then `python3 src/build.py <outdir> <suffix>` (bump the suffix so the SW version changes).
Audio: intro song + 2 loops = ElevenLabs Music v2.5; farts = shared ElevenLabs SFX set (/workspace/toots/sfx/farts); voices = edge-tts (same voices as the comic); misc SFX from the hub pack.
Art: our own generated cartoon art, no photos, no Ringling logos.
