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
| Right mouse | Parry just before impact |
| Shift | Roll in the movement direction or roll backward when stationary |
| Q or E | Release Keris Spirit when the gold meter is full |
| Escape or P | Pause, resume or restart from the menu |
| M | Toggle sound |

Touch screens show a virtual stick and four combat buttons. Audio starts with the first gameplay input.

The red, green and gold meters track health, stamina and spirit. Strikes and parries add posture pressure below the Warden's health. A full posture meter leaves him staggered and vulnerable. At half health he ignites and releases a wave. Roll through it, then move out of the triangular runes before they erupt.

## Checks and distribution

- `npm test` runs the combat simulation tests with Node and tsx.
- `npm run build` checks types and bundles the app into `dist/`. Serve this directory over HTTP at the site root or run `npm run preview`.
- `npm run portable` bundles the scripts, fonts and textures into `Taming-Sari.html` for offline play.

## Art and audio

The fighters, palace buildings, banners and particles are generated in code. The scene uses ACES tone mapping, bloom, rim highlights and contact shadows. The software WebGL fallback reduces combat resolution and omits dynamic shadow maps. The sound engine synthesizes percussion, gong tones, weapon impacts and movement sounds using Web Audio.

All required textures are included in `public/`. Optional regeneration uses `python scripts/textures.py` with NumPy and OpenCV. The fonts are Cinzel and IBM Plex Sans from Fontsource.
