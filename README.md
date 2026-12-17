# Golfsheds showroom photo gallery

Kiosk display for the showroom: four edition cards (Captain, Platinum, Platinum Plus, XLE), a swipeable gallery for each, and a screensaver of random photos after 5 minutes idle. Plain static site served by GitHub Pages; no build needed to view it.

## Built for a slow kiosk
- Photos are resized to 1920px (about 450 KB each instead of 2–7 MB).
- The thumbnail strip uses tiny 144px thumbnails, not full photos.
- Blurred backgrounds are pre-made small images, so the kiosk never has to blur anything live.
- The next and previous photos are loaded ahead of time, and the screensaver loads its next photo before it fades.
- A service worker (`sw.js`) saves every photo on the kiosk after the first visit, so later loads come from its disk and keep working if the internet drops.

## Adding photos
1. Put the full-size original in its edition folder of the originals (kept outside this repo).
2. Add its file name to that edition's `photos` list in `tools/manifest.json` (the list order is the gallery order; `cover` is the landing card photo).
3. Run `python3 tools/build.py <originals folder>` (needs Python 3 and Pillow). It writes the resized images to `img/` (named by edition and gallery position, e.g. `captain-01.jpg`) and updates `photos.js`.
4. Commit and push. The kiosk picks up the new photos on its next reload.
