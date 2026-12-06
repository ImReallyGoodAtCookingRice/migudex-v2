# MIGUDEX design guide

MIGUDEX serves four different moments in a player's session. Home invites a choice, the Pokédex rewards browsing, the workbench helps a player compare a decision, and the battle room makes the next action legible. Each page gets its own composition. The two themes, species art, navigation, controls and motion preference connect them.

## Four page compositions

| Page | What the player needs first | Composition and interaction |
| --- | --- | --- |
| Home | Choose a playthrough, competitive build or species | The masthead and feature share a centreline. The featured character stands in colored light with its name and controls below. The two trainer tools and the generation links share the page ground. Corner lights identify the active link. |
| Pokédex | Recognize a species and find another | A field guide pairs one featured portrait with a caption on the page. Each studio scene frames Miku independently. The collection keeps tabular numbers for easy comparison, with search, favorites and shiny forms beside the grid. |
| Team builder | Find a species, choose a strategy and fill a team slot | Rotom and Scizor introduce the workspace. A pinned section bar connects rules, the species picker, recommended builds, the editor and the six slots. The roster collapses on phones. The selected species gives the profile its type color. |
| Battle room | Review both lineups and choose the next action | Two illustrated lineups share the page with format and opponent controls. Lime and coral distinguish the trainers, switching to cyan and pink in Miku mode. In battle the active side, HP readings, action choices and legal targets stay together. |

Keep every piece of display copy tied to an action or a game fact. A catalogue number identifies the featured species. A block of display typography inside a moveset form would get in the way of comparing four moves.

## Color and type

Miku is the first-visit palette. An explicit saved theme wins on subsequent visits. The same labelled switch, focus treatment and track position identify the setting on every route.

| Use | Victini | Miku |
| --- | --- | --- |
| Main ground | `#0D1113` | `#090F20` |
| Data panel | `#161D20` | `#111C2D` |
| Primary text | `#F5F6ED` | `#EFF9FB` |
| Secondary text | `#A4B5B0` | `#A8BBCE` |
| Action / player one | `#E4FC70` | `#6BF5DF` |
| Emphasis / opposing side | `#FF845E` | `#FF9ED6` |
| Home feature lighting | Apricot, cream and ember for Victini | Per-scene colors from mint to night blue |

Using WCAG relative luminance on the solid swatches, primary text on its ground measures **17.4:1** for Victini and **17.8:1** for Miku. Secondary text measures **8.9:1** and **9.7:1**. Position captions, actions and catalogue labels where colored light has faded into the dark page. Retain visible keyboard outlines and text labels.

Home uses local variable Mona Sans. A lighter ampersand separates the two tools named in the title. Header navigation, the masthead and the featured subject use the same horizontal centreline. The main column stops growing at 77 rem and shares its outer gutters with the header and trainer tools.

## Artwork and movement

The original Pokémon artwork and the four supplied Miku stage images stay local. Home previews Classic, Sakura, Snow and Night on demand. The Customize button in every header opens the same studio and background choices. Browsing Home portraits is temporary. Selecting a scene in the studio or the Pokédex scene strip saves the artwork and palette across routes and open tabs.

Each subject supplies three CSS colors for the lit center, midtone and shadow. Victini combines cream with apricot and ember. Thin curved highlights and a reflected floor line give the stage depth. Miku mode displays one original still at a time. Horizontal and vertical alpha masks blend its edges into a palette keyed to the selected scene. Adjust the subject’s horizontal offset to keep its face in frame on phones.

Previous and Next keep their position as the subject changes. The current image stays visible until its replacement decodes, then the portrait and lighting fade together. The default picture and build link also work with JavaScript disabled. Rapid reversals, touch gestures, OS reduced motion and the in-app preference are part of the interaction check.

For scroll depth, mark the stationary frame with `data-scroll-scene` and its decorative child with `data-scroll-layer`. The shared experience code selects a native view timeline where supported. Its fallback caches scene geometry. Mark a heading with `data-scroll-reveal` for a single entrance. Keep reading, navigation and touch scrolling native.

The portfolio recording informed scale, pacing and the use of one interactive focal point. The user's screenshots of MIGUDEX set the final constraints on placement and balance. [Mona Sans](https://github.com/github/mona-sans) · [Overrrides](https://overrrides.com/) · [Apple](https://www.apple.com/apple-intelligence/) · [Lusion](https://lusion.co/)

## Interaction details

The builder’s six-light meter reflects the occupied slots for the selected format. Its main action moves from choosing a species to filling the next slot, then to reviewing a complete team. Keep the featured artwork links usable with a keyboard. The battle console gives each active Pokémon its own order, with a separate Tera checkbox and target control. Keep the field visible while switching between partners.

Solid restores the pre-grain Home ground across all four routes. Classic Miku uses deep navy, aqua and pink. Victini uses charcoal, lime and coral. Keep character lighting within each illustration. Matte grain adds stationary paper tooth. Moving grain frames each page with a different dotted illustration. Home has a folded ribbon, the Pokédex has topographic contours, the Team builder has six connected team slots, and the Battle room has a ring of impact waves. All four inherit the current palette and drift at the same pace. Reduced motion and the header’s Motion control keep a still finish while preserving the player’s choice. Each background has an isometric swatch in Customize.

## Extending the design

- Add a Home feature to the typed species list in `src/creative-stage.ts`. Supply its local image, National Pokédex number, types and a supported workbench URL. In `src/creative-stage.css`, add a matching `[data-tone]` rule for its three colors. If the first entry changes, update the default figure and link in the HTML.
- Edit the home composition in `src/creative-stage.css`, the destination spreads in `src/home-explore.css`, and the route-specific treatments in `migudex/page-identities.css`. Use the page's body class to keep treatments local.
- Reuse `migudex/experience.js` for controlled animation. Commit the final DOM state first. Try OS reduced motion, the in-app motion control, keyboard focus, touch, and a failed or slow image request.
- Keep sources, generation, format and cartridge availability visible beside recommendations. Show the premise and trade-off before presenting the set. A legal Showdown build and a move obtainable in a particular save answer different player questions.
- Run the root build, lint, Node and browser suites. Inspect the built CSS in the browser, including visual centring, artwork bounds, a 320 px layout, an ultrawide viewport and both themes. Build output in `migudex/assets/creative/` ships beside the original static routes. The font's license is in the same directory.
