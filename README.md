# for her ♡ (y2k mcbling edition)

just double-click `letter.html` to open it. no install, no build step.

## filling it in

**all the personal stuff is in `js/config.js`:** her name, the date you got together, memories, songs, the letter, and the bouquet messages. edit that file and refresh.

- **photos** go in `assets/photos/`. match the filenames in `config.js` (or change them). any missing photo shows a cute placeholder.
- **songs** go in `assets/music/` as mp3s. add a `link` to a track for an "open ↗" button, or paste a spotify playlist url into `playlist.spotify` to embed it.
- **the letter** is a list of paragraphs. one string = one paragraph.

tip: open `letter.html?skip` to jump past the boot screen while editing.
`letter.html?skip#bouquet` jumps straight to a section.

## files

```
letter.html       page structure
css/style.css     the whole look (colours are variables at the top)
js/config.js      ← your content
js/gift.js        the gift box intro: click it, purple flowers burst out and fill the screen
js/galaxy.js      "our galaxy": the purple galaxy + clickable frames (fill them in config.js → galaxy)
js/main.js        boot screen, sprites, sounds, gallery, player, letter
js/bouquet.js     your bouquet.py wrap + renderer, with purple flowers and hibiscus
assets/bouquet.py the original, downloadable from the bouquet section
```

## little things to know

- 8-bit sounds are generated in code (no files). there's an on/off toggle in the nav.
- the pixel art (heart, crown, star, note, flower) is drawn from tiny text maps
  in `SPRITES` at the top of `main.js`. add your own the same way.
- the "×" buttons on the windows don't close anything. that's on purpose ;)

## putting it online

drag the whole folder onto https://app.netlify.com/drop, or push it to a
github repo and turn on github pages. since the page is `letter.html` (not
index.html), the link to send her ends in `/letter.html`.
