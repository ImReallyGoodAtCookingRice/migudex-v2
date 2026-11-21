# MIGUDEX design guide

MIGUDEX serves four different moments in a player's session. Home invites a choice, the Pokédex rewards browsing, the workbench helps a player compare a decision, and the battle room makes the next action legible. Each page gets its own composition. The two themes, species art, navigation, controls and motion preference connect them.

## Four page compositions

| Page | What the player needs first | Composition and interaction |
| --- | --- | --- |
| Home | Choose a playthrough, competitive build or species | An oversized two-line Mona Sans headline sits beside a pale printed plate. The portrait, catalogue number and custom twisted ribbon form one illustration. Previous and Next change the subject and its destination together. The first plate works as a plain HTML link. |
| Pokédex | Recognize a species and find another | A field-guide spread pairs a serif accent with a mounted specimen and a catalogue slip. The collection uses small repeated frames and tabular numbers. In Miku mode the studio backdrop takes over the mount. Search, favorites, shiny forms, details and the studio remain within this layout. |
| Workbench | Understand why a build fits, then compare it | A drafting grid frames the selected species. A strong edge identifies the format controls. Compact, squared comparison panels keep role, premise, moves and training aligned. The existing mobile comparison sheet leaves space for one recommendation at a time. |
| Battle room | Identify each side, its remaining HP, and the legal actions | A coral or pink match poster opens the page. Each side has a labeled score panel and its own edge color. Quarter marks on HP bars let players estimate a hit alongside exact text. The transcript stays chronological. |

Keep every piece of display copy tied to an action or a game fact. A species number belongs on the printed plate. A block of display typography inside a moveset form would get in the way of comparing four moves.

## Color and type

| Use | Victini | Miku |
| --- | --- | --- |
| Main ground | `#0D1113` | `#090F20` |
| Data panel | `#161D20` | `#111C2D` |
| Primary text | `#F5F6ED` | `#EFF9FB` |
| Secondary text | `#A4B5B0` | `#A8BBCE` |
| Action / player one | `#E4FC70` | `#6BF5DF` |
| Emphasis / opposing side | `#FF845E` | `#FF9ED6` |
| Home plate paper and ink | `#E6EBCE` and `#1A231D` | `#CCECE6` and `#132637` |

Using WCAG relative luminance on the solid swatches, primary text on its ground measures **17.4:1** for Victini and **17.8:1** for Miku. Secondary text measures **8.9:1** and **9.7:1**. The home plate ink on its paper measures **13.2:1** and **12.3:1**. Keep captions on an opaque patch of paper when the artwork beneath them changes. Colors supplement species names, labels, focus outlines and health values.

Home loads a local Latin variable Mona Sans face. The cover headline uses a weight of 780 and width of 88. Catalogue numbering uses a heavier, narrower cut. Preserve the inherited DM Sans and Space Grotesk text stack for controls and dense records, with system fallbacks. The Pokédex uses a book-style serif for its short accent. Large display type scales with the viewport and the layout stacks at 680 CSS pixels.

## Artwork and movement

The original Pokémon artwork and the four supplied Miku stage images stay local. Home previews Classic, Sakura, Snow and Night on demand. Opening the studio goes through the same dialog and sticker/encore controls as the Pokédex button. A Home preview never writes a scene preference. The studio's selection controls save the scene.

The ribbon is an original 192-segment parametric strip. The vertex shader twists the strip, derives normals from nearby surface samples and projects the result around the portrait. The fragment shader uses a small ink palette with a woven highlight. The canvas is decorative. The portrait, caption, number, build link and buttons are regular HTML. A CSS ellipse takes over if the GPU is unavailable or its context is lost.

A fine pointer can tilt the strip. Changes request a single drawing frame, with a maximum pixel ratio of 1.5. Resize and intersection observers track dimensions and visibility. Nothing spins at idle. The shared experience layer owns an interruptible 200 ms artwork transition and the existing page and theme transitions. Reduced motion in the OS or the application's motion control turns off pointer movement and animated reveals. Phones have explicit previous and next buttons with 44 px targets. The gallery never advances on a timer.

The supplied recording informed the scale change between the headline and its small caption, the shift from a pale illustration into dark data views, and the decision to put interaction in one place. The sample sites' artwork, videos and code do not ship with MIGUDEX. The recording's Mona Sans specimen, Overrrides demonstrations, Apple product chapters and Lusion ribbon study were references for those choices. [Mona Sans](https://github.com/github/mona-sans) · [Overrrides](https://overrrides.com/) · [Apple](https://www.apple.com/apple-intelligence/) · [Lusion](https://lusion.co/)

## Extending the design

- Add a Home feature to the typed species list in `src/creative-stage.ts`. Supply an existing local image, real National Pokédex number, type names, and a workbench URL that supports that species in its chosen generation. Match the hero's initial HTML to the first entry if it changes.
- Edit the home composition in `src/creative-stage.css`, the GPU geometry or shading in `src/print-ribbon.ts`, and the route-specific treatments in `migudex/page-identities.css`. Use the page's body class to keep treatments local.
- Reuse `migudex/experience.js` for controlled animation. Commit the final DOM state first. Try OS reduced motion, the in-app motion control, keyboard focus, touch, and a browser without WebGL.
- Keep sources, generation, format and cartridge availability visible beside recommendations. Show the premise and trade-off before presenting the set. A legal Showdown build and a move obtainable in a particular save answer different player questions.
- Run the root build, lint, Node and browser suites. Inspect the built CSS in the browser, including font metrics, a 320 px layout and both themes. Build output in `migudex/assets/creative/` ships beside the original static routes. The font's license is in the same directory.
