# සීගිරිය 3D (Sigiriya)

Sigiriya, the Lion Rock of Sri Lanka, as a 3D place you can walk through in the browser. Everything is in one file, [`index.html`](index.html). It needs no server and works offline.

![Sigiriya from the air in the evening](docs/orbit.jpg)

| | |
|---|---|
| ![Lotus pond in the water gardens](docs/lotus.jpg) | ![Forest path in the morning](docs/forest.jpg) |
| ![The lion paws](docs/lion.jpg) | ![The palace on the summit](docs/summit.jpg) |
| ![Wild elephants](docs/elephants.jpg) | ![A storm seen from Pidurangala](docs/storm.jpg) |

## What is in it

- The rock, the gardens and the country around them, built from real elevation data and maps.
- Any hour, any month and six kinds of weather, with wind that moves the trees and the grass.
- The water gardens, the boulder garden, the frescoes, the mirror wall, the lion paws and the palace on the summit.
- A short film of the place, and a walk on foot from the gate to the summit.
- The story of King Kashyapa told in 22 drawings with a Sinhala voice, with its sources listed.

The page is in Sinhala.

## Run it

Download [`index.html`](index.html) and open it in a current Chrome, Edge or Firefox. It needs WebGL 2 and a real graphics card. The file is 28 MB, so a hosted copy takes a while on a slow line; the loading screen shows what is being downloaded.

| Key | |
|---|---|
| `W` `A` `S` `D` | walk |
| mouse | look around |
| `Shift` | faster |
| `Space` | jump, or climb when flying |
| `M` | map |
| `C` | film |
| `H` | hide the controls |

Useful addresses: `?nostory` skips the story, `?t=17.5` sets the hour, `?m=6` sets the month (0 is January), `?w=storm` sets the weather (`clear`, `fair`, `overcast`, `mist`, `rain`, `storm`).

## Build it

```sh
npm install
npm run build
```

This writes `index.html` from `src/`.

| File | |
|---|---|
| `src/main.js` | drawing, camera, light, weather, controls |
| `src/glsl.js` | all shaders |
| `src/world.js`, `src/struct.js`, `src/lion.js`, `src/iron.js`, `src/edges.js` | the ground, the rock and everything built on it |
| `src/veg.js`, `src/ezt.js`, `src/lotus.js` | trees, bushes, grass and lotus |
| `src/ele.js` | the elephant herd |
| `src/film.js`, `src/walk.js`, `src/map.js` | film, walking and the map |
| `src/intro.js`, `src/story.js` | the opening screen and the story |
| `src/*_data.js`, `src/assets.js`, `src/data.js` | pictures, models, voice and elevation data, packed as text |

If you publish your own version, put the address of your source code in `repository.url` in `package.json`. The build puts that link on the page.

## License

Copyright (C) 2026 00sanoj00

This project is free software under the [GNU Affero General Public License](LICENSE), version 3 or later. In short:

- You may use it, change it and share it, also commercially.
- **If you publish it or anything built on it, including on a web site, you must give people the complete source code under this same license.**
- You must keep the copyright and license notices.

The text in `LICENSE` is what counts, not this summary.

Photographs, models, fonts and libraries made by others keep their own licenses. They are listed in [THIRD_PARTY.md](THIRD_PARTY.md), and their credits must stay as well.

## සිංහලෙන්

මේක ඕනම කෙනෙකුට නොමිලේ පාවිච්චි කරන්න, වෙනස් කරන්න, බෙදාගන්න පුළුවන්. **එකම නීතිය: මේක හරි, මේකෙන් හදපු දෙයක් හරි ප්‍රසිද්ධ කරනවා නම් (වෙබ් අඩවියක දැම්මත්), ඒකේ සම්පූර්ණ source code එකත් මේ license එකෙන්ම දෙන්න ඕන.**
