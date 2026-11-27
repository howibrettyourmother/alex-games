# Sound credits

## Intro soundtracks (hub/intro1-3.mp3)
Each intro is one pre-mixed track (loudness-normalized to about -16 LUFS, true peak under -1.5 dBTP), played with WebAudio. Tapping fades it out over 0.4 s. If nobody taps, the intro stays silent.

**Music:** "Alex Adventures" is an original theme composed for this hub. It was written programmatically as MIDI (kids-hubs/music/compose.py) and rendered with the FluidR3_GM SoundFont (MIT license) through FluidSynth. The three variations share the same brass hook with different lead voices: (1) brass + trumpets + trombones, (2) synth brass + saw lead + synth bass, (3) French horns + trumpets + choir.

**Sound effects:** real recordings from Wikimedia Commons, trimmed, pitched, and mixed:

| Sound | Source | License |
|---|---|---|
| T-rex roar (tiger growl, pitched down) | https://commons.wikimedia.org/wiki/File:439280_schots_angry-tiger.wav | CC0 |
| Explosion / title slam / stomp | https://commons.wikimedia.org/wiki/File:Explosion_10.ogg | Public domain |
| Title-slam blast | https://commons.wikimedia.org/wiki/File:Explosion-LS100155.ogg (Fg2) | Public domain |
| Fireworks | https://commons.wikimedia.org/wiki/File:Fireworks_piece.ogg | Public domain |
| Wave crash | https://commons.wikimedia.org/wiki/File:Ocean_Waves_on_a_Tropical_Beach.ogg | CC0 |
| Jet flyby with afterburner (Saab J35D Draken) | https://commons.wikimedia.org/wiki/File:WWS_SaabJ35DDraken8211passingtwotimes.ogg (Work With Sounds / Torsten Nilsson) | CC BY 4.0 |

Tile chimes are synthesized tones. Voice clips are Piper TTS (offline).

## Alex's Amazing Mazes (mazes/)
- Intro song and four world loops (Dino Jungle, Pirate Cove, Space Station, Robot Factory): ElevenLabs Music v2.5, generated Nov 27, 2026.
- Voice lines: Kokoro TTS (am_puck for Alex, am_michael narrator). SFX: shared kids pack from adventure/.
- Alex and Doodle art: the same vector character code as Alex & Doodle's Big Adventure. Tile art: AI-generated cartoon (no real photos).

## Hub intro (Nov 27, 2026)
The opening cinematic is a short skippable sizzle built from existing game art and song clips (Go, Alex, Go! plus a Toots hook), mixed with a free edge-tts greeting. The first open each day (America/New_York) plays the full ~12s version; later opens play a ~4s logo + greeting. The NEW! strip is filled from tiles marked `new` in the hub data. Tap anywhere skips; the first tap unlocks iOS audio.
