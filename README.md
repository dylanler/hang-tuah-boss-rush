# Taming Sari • Cinder of Ledang

An original Vite, TypeScript and Three.js duel on Gunung Ledang. The Warden waits for your first move. The camera stays locked on him as you circle the courtyard.

## Run locally

Use Node 22.12+ or Node 24 with npm. A WebGL 2 browser with hardware acceleration is recommended.

```sh
npm ci
npm run dev
```

| Input | Action |
| --- | --- |
| W / A / S / D | Approach, circle or retreat |
| Left mouse | Slash. Tap in sequence or hold to chain three hits |
| Right mouse | Parry when the attack sector turns gold |
| Shift | Roll in the movement direction or roll backward when stationary |
| Q or E | Release Keris Spirit when the gold meter is full |
| Escape or P | Pause, resume or restart from the menu |
| M | Toggle sound |

Touch screens show a virtual stick and four combat buttons. Audio starts with the first gameplay input.

The Warden stops tracking you on the gold chime. Parry inside the marked sector or move clear. After a parry, tap Slash for **Balas**, a free rising counter that deals heavy posture damage. If wounded, tap Parry again to spend 25 Spirit and mend up to 12 health instead. Holding Slash saves the choice until the opening closes.

The red, green and gold meters track health, stamina and spirit. Strikes and parries build posture pressure below the Warden's health. When the strip fills, it turns copper and drains as he recovers. Strike during this opening for 1.6× damage. At half health he ignites and releases a wave. Roll through it, then move out of the triangular runes before they erupt.

After each phase's opening pair, the Warden answers circling and retreat with wide sweeps and a close press with overheads. He changes tactics after two identical blows. In the second phase he can call runes to punish keeping your distance.

## Checks and distribution

- `npm test` runs combat simulation and audio lifecycle tests with Node and tsx.
- `npm run build` checks types and bundles the app into `dist/`. Serve this directory over HTTP at the site root or run `npm run preview`.
- `npm run portable` bundles the scripts, fonts and textures into `Taming-Sari.html` for offline play.

## Art and audio

The fighters, palace buildings, banners and particles are generated in code. The scene uses ACES tone mapping, bloom, rim highlights and contact shadows. The software WebGL fallback reduces combat resolution and omits dynamic shadow maps. Web Audio synthesizes the combat cues. Optional files in `public/` supply the looping `score.mp3`, opening `intro.mp3` and `payoff.mp3` on the first parry or posture break. The portable build embeds available tracks. If the score fails to load, procedural percussion and gongs take over.

All required textures are included in `public/`. Optional regeneration uses `python scripts/textures.py` with NumPy and OpenCV. The fonts are Cinzel and IBM Plex Sans from Fontsource.
