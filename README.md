# A Town by Christmas

**[▶ Play it](https://ngtrhieu.github.io/a-town-by-christmas/)** (about three minutes, sound on)

![A snow globe with a lit town, a lighthouse, a balloon and the northern lights](og.jpg)

Here is an empty snow globe and twenty-four days. Put down one thing a day. By Christmas Eve there is a town in there, and you can post it to someone.

![The same globe on day 3, 10, 17 and 24](docs/days.jpg)

## How to play

1. Pick a material: **house**, **pine**, **ice** or **light**.
2. Tap the snow. Then try tapping something you already built.
3. After day 24, write the postcard and send the link.

Materials change each other, and order matters. A house on a light is not a light on a house. There are 24 wonders to find, and the stamp album keeps a riddle for each.

| | Touch or mouse | Keyboard |
| --- | --- | --- |
| Build | tap | arrows, then Enter |
| Choose a material | the tray | `1` to `4` |
| Turn, zoom | drag, pinch or scroll | |
| Undo | the tray | `Z` |
| Shake | the button, a quick drag, or shake an Android phone | |

## The postcard

| | |
| --- | --- |
| ![Postcard front showing the globe](docs/globe.jpg) | ![Big-letter postcard with the town inside each letter](docs/letters.jpg) |

![Postcard back with a message, a postmark and stamps of the town](docs/back.jpg)

The stamps are photographs of your own town. Whoever opens your link gets a snowed-under globe, shakes it, and watches the town build itself in time with the music.

The whole town is 26 bytes, so it travels in the link after the `#` along with your message, and is never sent to a server. It is encoded, not encrypted: anyone who has the link can read it.

## The town is the arrangement

*Silent Night* (Gruber, 1818) is twenty-four bars long, and Advent here is twenty-four days. The accompaniment plays softly while you build. Each new building takes up the tune wherever the song has got to and carries it to the end of a phrase: a music box for houses, a recorder for pines, wine glasses for ice, handbells for lights.

When Christmas Eve is done the bells ring, and the town performs the whole carol. Each day's bar goes to whatever you built that day, and every building hops on its own.

## How it is made

No libraries, no build step, no models, no sound files. Two web fonts come from Google Fonts.

| File | What it does |
| --- | --- |
| `js/town.js` | the rules, the 24 wonders, the town's name |
| `js/grid.js` | the irregular ground plan, new for every globe |
| `js/mesh.js`, `js/models.js` | a small modelling kit, and everything built with it |
| `js/render.js` | WebGL2: shadows, soft occlusion, lamplight on snow, refracting glass, bloom |
| `js/world.js` | snow, people, the train, and the light from morning to midnight |
| `js/song.js` | the carol and its four instruments |
| `js/card.js`, `js/letters.js`, `js/link.js` | the postcard, its hand-drawn alphabet, and the link |

```sh
npm start   # http://localhost:4224, needs Node 20 or newer
npm test    # the rules, the ground plans, the links and the song
```

MIT licensed. Made with Claude, Christmas Eve 2026.
