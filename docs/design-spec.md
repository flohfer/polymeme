# Polymeme design spec (OneClient look)

Legend: **[REF]** = taken from Polyfrost source/screenshots, **[EST]** = measured by eye from the screenshots (oneconfig.jpg is 1920x1080, so px are ~1:1 CSS px), **[REC]** = my recommendation.
Sources: Polyfrost/OneLauncher `packages/oneclient_app/{assets/themes/dark.json, assets/fonts, src/components/*.rs, src/theme/colors.rs}`; Polyfrost/Nexus `apps/website/public/media/blog/oneclient-announcement/{oneconfig,launch}.jpg`. The app is Rust/Freya (not CSS), so values are translated 1:1 to CSS px.

**Scope: there are NO captions, subtitles, counts or counters anywhere** (not on cards, not in the header, not in the viewer). Cards are images only; the viewer shows only the image and its two buttons.

## 1. Tokens

```css
:root {
  color-scheme: dark;
  --page:      #11171C;   /* [REF] dark.json page */
  --elevated:  #151C22;   /* [REF] page_elevated */
  --card:      #1A2229;   /* [REF] card = component */
  --border:    #FFFFFF1A; /* [REF] 10% white */
  --border-hover:   #FFFFFF29; /* [REF] border alpha x1.6; used by Download button only */
  --border-pressed: #FFFFFF39; /* [REF] border alpha x2.2 */
  --text:      #D5DBFF;   /* [REF] */
  --text-2:    #757883;   /* [REF] text_secondary (empty state only) */
  --accent:    #2B4BFF;   /* [REF] */
  --accent-hover:    #2541DE; /* [REF formula] accent mixed 13% with black */
  --accent-press:    #3856FF; /* [REF formula] accent mixed 6% with white */
  --accent-disabled: #1E318E; /* [REF formula] accent mixed 50% with page */
  --hover-bg:   #232B32;  /* [REF formula] card mixed 4% with white */
  --pressed-bg: #2F363C;  /* [REF formula] card mixed 9% with white */
  --font: "Poppins", system-ui, sans-serif;
}
```
- Disabled opacity 0.5 [REF]. Text on accent is `#fff` [REC].
- Ghost overlay (not used): white alpha 12/26/38 of 255 for rest/hover/pressed [REF].

Body: `background:var(--page); color:var(--text); font-family:var(--font); font-weight:400; -webkit-font-smoothing:antialiased;` [REC]

## 2. Font (self-hosted Poppins)

OneClient ships Poppins TTF 100-900 + italics, licence SIL OFL 1.1 (`assets/fonts/Poppins/OFL.txt`, (c) 2020 The Poppins Project Authors, github.com/itfoundry/Poppins) [REF]. UI uses weights 400 (normal), 500 (medium), 600 (semibold), 700 (headings/wordmark) [REF: FontWeight NORMAL/MEDIUM/SEMI_BOLD in components].

Downloaded (fontsource @fontsource/poppins 5.3.1, OFL-1.1, latin subset, woff2) to:
`/tmp/claude-1000/s/034721434816/scratchpad/refs/fonts/`
- `poppins-latin-400-normal.woff2` (7.9 KB), `-500-` (7.7 KB), `-600-` (8.0 KB), `-700-` (7.8 KB)
- `LICENSE` (the OFL text, copy it to `/fonts/OFL.txt` in the site and keep the copyright line)

```css
@font-face{font-family:"Poppins";font-weight:400;font-style:normal;font-display:swap;src:url(fonts/poppins-latin-400-normal.woff2) format("woff2");}
/* repeat for 500, 600, 700 */
```
Add `<link rel="preload" as="font" type="font/woff2" crossorigin href="fonts/poppins-latin-600-normal.woff2">` for the title weight [REC]. Latin subset only: no umlauts beyond Latin-1? (latin subset includes U+00A0-00FF so German umlauts are fine; emoji/other scripts fall back to system).


## 3. Title ("POLYMEME" wordmark)

Reference (launch.jpg, "ONECLIENT" top-left): all caps, geometric Poppins, bold-ish (600-700), wide letter-spacing, colour = text `#D5DBFF`, cap height ~40px at 2100px wide image (~48px font) [EST]. No CSS for the wordmark exists in the repo (it is a logo) so tracking is estimated.
- `font: 700 clamp(1.75rem, 1.2rem + 2.4vw, 3rem)/1 var(--font); text-transform:uppercase; letter-spacing:.06em; color:var(--text);` [EST+REC]
- Colour: whole word `--text` or whole word `--accent` (the "ONECONFIG" wordmark in oneconfig.jpg is entirely accent blue [EST]); pick one, no two-tone [REC].
- No subtitle, no count under the title.
- Header padding: `padding: 32px 24px 16px` desktop, `24px 16px 12px` <600px [REC].

## 4. Filter chips

Measured in oneconfig.jpg ("All mods", "HUD", ... row) [EST]: height ~32-33px (33px acceptable), gap 8px, horizontal padding ~13px (12 + 1 border), label 13px weight 500, radius ~6px, 1px border `#FFFFFF1A`, dark card-like fill, row sits 16px below the header and 16px above the grid.

```css
.chip{
  height:32px; padding:0 13px; display:inline-flex; align-items:center; gap:8px;
  font:500 13px/1 var(--font); color:var(--text);
  background:var(--card); border:1px solid var(--border); border-radius:6px;
  cursor:pointer; transition:background-color .15s ease, border-color .15s ease, color .15s ease;
}
.chip:hover{ background:var(--hover-bg); }
.chip:active{ background:var(--pressed-bg); border-color:var(--border-pressed); }
.chip:focus-visible{ outline:none; border-color:var(--accent); box-shadow:0 0 0 1px var(--accent); }
.chip[aria-pressed="true"]{ background:var(--accent); border-color:var(--accent); color:#fff; }
.chip[aria-pressed="true"]:hover{ background:var(--accent-hover); border-color:var(--accent-hover); }
.chip[aria-pressed="true"]:active{ background:var(--accent-press); border-color:var(--accent-press); }
```
The active (selected) chip is filled with accent. Row: `display:flex;flex-wrap:wrap;gap:8px;padding:0 24px;` (wrap, no scroll) [REC]. Touch: height 36px under `(pointer:coarse)` [REC]. App animation timings are ~150-200 ms ease-out (overlay 200 ms, scrim 180 ms) [REF]; chips use 150 ms [REC].

## 5. Gallery cards + masonry

Reference grid (oneconfig.jpg) [EST]: 4 columns, card ~256 px wide, gap 16px, card radius ~8px, 1px `#FFFFFF1A` border, card bg `#1A2229`. Launcher thumbnails (launch.jpg): radius ~14px [EST]; popup radius 14 [REF].

Polymeme card [REC, image only, no caption]:
```css
.card{ break-inside:avoid; margin:0 0 16px; background:var(--card); border:1px solid var(--border);
  border-radius:12px; overflow:hidden; cursor:zoom-in; position:relative;
  transition:border-color .15s ease; }
.card img{ display:block; width:100%; height:auto; }   /* width/height attrs to avoid CLS */
.card:hover{ border-color:var(--accent); }
.card:focus-visible{ outline:2px solid var(--accent); outline-offset:2px; }
```
No lift, no background change on hover. Skeleton: card bg with `aspect-ratio` from data.

Masonry via CSS columns, container `max-width:1760px;margin:0 auto;padding:0 24px 48px` [REC]:
| viewport | columns | padding | gap | ~card width |
|---|---|---|---|---|
| 360px | 2 | 12px | 12px | ~160px |
| 768px | 3 | 24px | 16px | ~228px |
| 1920px | 6 (container capped 1760px) | 24px | 16px | ~270px (reference ~256px) |
```css
.grid{ column-count:2; column-gap:12px; padding:0 12px; }
@media (min-width:600px){ .grid{ column-count:3; column-gap:16px; padding:0 24px; } }
@media (min-width:1024px){ .grid{ column-count:4; } }
@media (min-width:1400px){ .grid{ column-count:5; } }
@media (min-width:1700px){ .grid{ column-count:6; } }
```
CSS columns fill column-first; for strict left-to-right order use a small JS shortest-column layout [AMBIGUITY]. Images: `loading="lazy" decoding="async"`.

## 6. Viewer (lightbox)

Reference (overlay_popup.rs, screenshot_viewer.rs) [REF]: scrim is plain black alpha 90/255 (35%), fade 180 ms ease-out, NO blur on the scrim. The panel has the blur: `page_elevated` alpha 220 (86%), backdrop blur 12px, radius 14px, 1px inner border, shadow `0 8px 32px rgba(0,0,0,.47)`, intro 200 ms ease-out with 8px slide; viewer padding 16px.

Polymeme viewer [REC]:
```css
.viewer{ position:fixed; inset:0; z-index:100; display:grid; place-items:center; padding:16px;
  background:rgba(0,0,0,.35);            /* [REF] scrim, no blur; raise to .6-.8 if images need contrast [REC] */
  opacity:0; transition:opacity .18s ease-out; }
.viewer[open]{ opacity:1; }
.viewer img{ max-width:min(100%,1600px); max-height:calc(100dvh - 96px); object-fit:contain;
  border-radius:14px; border:1px solid var(--border); box-shadow:0 8px 32px rgba(0,0,0,.47);
  transform:translateY(8px); transition:transform .2s ease-out; }
.viewer[open] img{ transform:none; }
body.viewer-open{ overflow:hidden; }
```
If a panel/frame around the image is wanted, give it `background:rgba(21,28,34,.86); backdrop-filter:blur(12px)` (blur on the panel, not the scrim) [REF]. Close on Esc, scrim click, Close button; trap focus, restore focus to the card; reduced motion: no transform. No caption, no counter, no prev/next (chevron buttons are out of scope; reference only: enabled `rgba(0,0,0,.55)`, disabled `rgba(0,0,0,.27)` with .35 icon).

### Viewer buttons [REF sizes from button.rs; styling REC]
Two buttons, same size, in a row below/over the image (e.g. centred, `gap:12px`): **Copy link** (primary) and **Download** (outlined). Shared: `height:40px; padding:8px 20px; border-radius:10px; font:500 14px/1.4 var(--font); display:inline-flex; align-items:center; gap:8px; cursor:pointer; transition:background-color .15s ease,border-color .15s ease;` (between reference Medium 6x12/r8/14px and Large 8x32/r10/18px).
```css
.btn-primary{ background:var(--accent); color:#fff; border:1px solid transparent; }
.btn-primary:hover{ background:var(--accent-hover); }
.btn-primary:active{ background:var(--accent-press); }
.btn-primary:focus-visible{ outline:2px solid #fff; outline-offset:2px; }
.btn-outline{ background:transparent; color:var(--text); border:1px solid var(--border); }
.btn-outline:hover{ border-color:#FFFFFF29; background:#232B32; }
.btn-outline:active{ border-color:#FFFFFF39; background:#2F363C; }
.btn-outline:focus-visible{ outline:none; border-color:var(--accent); }
.btn-primary:disabled,.btn-outline:disabled{ opacity:.5; }
```
Download is an `<a download>` styled as `.btn-outline`. Copy link copies the image URL (clipboard API) and briefly swaps its label to "Copied" for ~1.5 s [REC].

**Close button** (icon, secondary): top-right `top:16px;right:16px`, 32x32 (44x44 on coarse pointers), radius 8px, bg `var(--card)`, 1px `--border`, X icon 18px, colour `--text`; hover bg `var(--hover-bg)`, active bg `var(--pressed-bg)`, focus-visible border `--accent` [REF sizes, REC colours].

## 7. Misc [REC]
- Focus ring everywhere: accent, 1-2px (app uses a 1px accent border on focus) [REF].
- Scrollbar: thin, thumb `#FFFFFF1A`, track transparent.
- Empty state: `--text-2`, 14px.

## 8. Ambiguities
1. Source app is native Rust, so no real CSS; px come from layout constants (buttons, popup) or my measurement of 1920px screenshots (chips, cards). Chip radius/padding are +-1-2px estimates.
2. Wordmark tracking/weight is estimated from launch.jpg; the real one is probably a logo SVG. "ONECONFIG" is accent blue, "ONECLIENT" is text colour.
3. Masonry reading order (CSS columns are column-first) vs JS layout.
4. Viewer scrim: reference is 35% black, no blur; image contrast may justify a darker scrim.
5. Fonts: woff2 are from fontsource 5.3.1 (same OFL Poppins 2020 family); the repo itself only has TTFs.
