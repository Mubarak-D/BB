# Bollywood Boutique (concept site)

An unofficial concept website for Bollywood Boutique, an occasion-wear showroom at 17 Hampden Lane, Colombo 6. It was made as a pitch to the owners and is not their official site. The page is set to noindex.

Live preview: https://mubarak-d.github.io/BB/

## What it does

- Collection: eight numbered pieces from their Facebook posts, filtered by type. Open one for a closer look, or keep the ones you like.
- Keep and ask: kept pieces go into one prefilled WhatsApp message, by number and name. They are saved in the browser, so they survive a reload.
- Look closer: close crops of the mirror work, beading and borders. Each opens the piece it belongs to.
- Bridal: pick the functions you need outfits for, and they go into the WhatsApp message.
- Visit: address, directions and contacts, with a fringe that fills up through the opening day in Colombo time.

Nothing is sent until the customer presses send in WhatsApp. There are no prices on the site.

## Run it

Plain HTML, CSS and JavaScript with no build step:

```bash
python3 -m http.server 8773
```

Open http://localhost:8773. After editing `css/site.css` or `js/site.js`, raise the `?v=` number on both links in `index.html` so browsers fetch the new files.

The glass nav bends what is behind it in Chromium browsers only. Others get a plain frosted version.

## Credits

All photos are the boutique's own, from the Bollywood Boutique Facebook page (see `img/CREDITS.md`). Fonts: Italiana and Instrument Sans (SIL Open Font License, texts in `fonts/`).
