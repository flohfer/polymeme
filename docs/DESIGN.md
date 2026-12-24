# Design notes

Polymeme is dark-only and takes its look from Polyfrost's OneClient launcher: dark blue-grey surfaces, one electric-blue accent, Poppins.
Only publicly visible colours and proportions were used as inspiration. No source code or assets from Polyfrost projects are included.

| Token | Value | Use |
|---|---|---|
| page | `#11171C` | background |
| elevated | `#151C22` | dialogs |
| card | `#1A2229` | cards, chips, inputs |
| border | `#FFFFFF1A` | all 1px borders (hover/pressed use stronger white alphas) |
| text | `#D5DBFF` | primary text |
| secondary | `#757883` | helper text, footer |
| accent | `#2B4BFF` | active chip, primary button, card hover border (hover `#2541DE`, pressed `#3856FF`) |

- **Type:** Poppins 400/500/700, self-hosted woff2. The title is 700, uppercase, with wide tracking (`.06em`).
- **Chips:** pill shaped, 1px border, active one filled with the accent. The "+ Submit" chip is dashed.
- **Gallery:** CSS-columns masonry (1 column below 520px, up to 6 on wide screens), 12px radius, 1px border, accent border on hover, images never cropped or stretched. `width`/`height` are read at build time so the layout does not shift.
- **Viewer:** image scaled to fit, dimmed and blurred backdrop, "Copy link" filled with the accent, "Download" outlined.
- **Header:** a blurred, dimmed copy of the first still image of the gallery fades into the page.
- **Motion:** short fades only; `prefers-reduced-motion` disables them.
