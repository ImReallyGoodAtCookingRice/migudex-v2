# MIGUDEX design guide

MIGUDEX serves four different moments in a player's session. Home invites a choice, the Pokédex rewards browsing, the workbench helps a player compare a decision, and the battle room makes the next action legible. Each page gets its own composition. The two themes, species art, navigation, controls and motion preference connect them.

## Four page compositions

| Page | What the player needs first | Composition and interaction |
| --- | --- | --- |
| Home | Choose a playthrough, competitive build or species | A centered masthead introduces a panoramic coastal illustration. The featured character sits on the same centreline as the headline, with its name, types and build link on a stationary rail below. Each Explore destination has a separate area for its illustration and copy. |
| Pokédex | Recognize a species and find another | A field-guide spread pairs a serif accent with a mounted specimen and a catalogue slip. The collection uses small repeated frames and tabular numbers. In Miku mode the studio backdrop takes over the mount. Search, favorites, shiny forms, details and the studio remain within this layout. |
| Workbench | Understand why a build fits, then compare it | A drafting grid frames the selected species. A strong edge identifies the format controls. Compact, squared comparison panels keep role, premise, moves and training aligned. The existing mobile comparison sheet leaves space for one recommendation at a time. |
| Battle room | Identify each side, its remaining HP, and the legal actions | A coral or pink match poster opens the page. Each side has a labeled score panel and its own edge color. Quarter marks on HP bars let players estimate a hit alongside exact text. The transcript stays chronological. |

Keep every piece of display copy tied to an action or a game fact. A catalogue number identifies the featured species. A block of display typography inside a moveset form would get in the way of comparing four moves.

## Color and type

| Use | Victini | Miku |
| --- | --- | --- |
| Main ground | `#0D1113` | `#090F20` |
| Data panel | `#161D20` | `#111C2D` |
| Primary text | `#F5F6ED` | `#EFF9FB` |
| Secondary text | `#A4B5B0` | `#A8BBCE` |
| Action / player one | `#E4FC70` | `#6BF5DF` |
| Emphasis / opposing side | `#FF845E` | `#FF9ED6` |
| Featured artwork caption | `#17201E` | `#16232D` |

Using WCAG relative luminance on the solid swatches, primary text on its ground measures **17.4:1** for Victini and **17.8:1** for Miku. Secondary text measures **8.9:1** and **9.7:1**. Place the catalogue label on its own dark backing over the illustration. Keep names, types and controls on the opaque caption rail. Colors supplement species names, labels, focus outlines and health values.

Home pairs local variable Mona Sans with a short italic serif phrase. Both parts of the headline share a baseline and a single line when space permits. Header navigation, the masthead and the featured subject use the same horizontal centreline. The main column stops growing at 77 rem and shares its outer gutters with the header and Explore. The site's existing body and workbench text stacks remain available for dense records.

## Artwork and movement

The original Pokémon artwork and the four supplied Miku stage images stay local. Home previews Classic, Sakura, Snow and Night on demand. Opening the studio goes through the same dialog and sticker/encore controls as the Pokédex button. A Home preview never writes a scene preference. The studio's selection controls save the scene.

The coast is an original generated background illustration for MIGUDEX. It ships as two local WebP compositions. The phone illustration brings the lighthouse and forest closer together to keep them both in the frame. The lighthouse and forest frame the outside edges of the shot. The existing transparent species artwork is a separate HTML image at the centre, with the feet aligned to the meadow. Miku mode uses the four original studio stills. Each still has its own horizontal crop so an off-centre character in the source also reads correctly on a phone.

Previous and Next keep their position as the subject changes. The current image stays visible while the next image loads. Directional fades and a small background shift connect the two selections. Rapid reversals, touch gestures and the reduced-motion setting are part of the interaction check. All navigation also works with the buttons. The default picture and its build link work with JavaScript disabled.

The portfolio recording informed scale, pacing and the use of one interactive focal point. The user's screenshots of MIGUDEX set the final constraints on placement and balance. [Mona Sans](https://github.com/github/mona-sans) · [Overrrides](https://overrrides.com/) · [Apple](https://www.apple.com/apple-intelligence/) · [Lusion](https://lusion.co/)

## Extending the design

- Add a Home feature to the typed species list in `src/creative-stage.ts`. Supply an existing local image, real National Pokédex number, type names, and a workbench URL that supports that species in its chosen generation. Match the hero's initial HTML to the first entry if it changes.
- Edit the home composition in `src/creative-stage.css`, the destination spreads in `src/home-explore.css`, and the route-specific treatments in `migudex/page-identities.css`. Use the page's body class to keep treatments local.
- Reuse `migudex/experience.js` for controlled animation. Commit the final DOM state first. Try OS reduced motion, the in-app motion control, keyboard focus, touch, and a failed or slow image request.
- Keep sources, generation, format and cartridge availability visible beside recommendations. Show the premise and trade-off before presenting the set. A legal Showdown build and a move obtainable in a particular save answer different player questions.
- Run the root build, lint, Node and browser suites. Inspect the built CSS in the browser, including visual centring, artwork bounds, a 320 px layout, an ultrawide viewport and both themes. Build output in `migudex/assets/creative/` ships beside the original static routes. The font's license is in the same directory.
