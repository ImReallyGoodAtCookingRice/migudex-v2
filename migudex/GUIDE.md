# Prasant Baral | MIGUDEX

## Open the creative edition

In **creative-web**, double-click **Start MIGUDEX.cmd**. The browser opens **http://127.0.0.1:5502**. Return to that address in the same browser profile for your existing teams, favorites and settings. Keep the server window open while you play. Press Ctrl+C in that window to stop it.

On a clean checkout, install Node.js 22.12 or later with npm, then run these commands in the creative-web folder beside the Windows launcher.

```sh
npm run setup
npm run build
npm start
```

Use the Home artwork’s arrows to browse featured Pokémon. You can also swipe across the portrait or focus an arrow and use the left and right keys. The colors follow your selection. **View builds** opens the corresponding species and generation. In Miku colors, browse Classic, Sakura, Snow and Night, then use **Open studio** to save a preferred scene.

Scroll down to **Trainer tools** or **Play by generation** for direct links. Victini opens Black & White in Unova. **Build sources & legality** links to the pinned moveset snapshot, the Showdown engine and the format picker. A corner glow marks the hovered or focused link. **Motion** in the header and your system’s reduced-motion setting both turn off the scroll movement and gallery fades.

See the [workspace README](../README.md) for development, browser tests and generation and format registries, and the [design guide](../designs.md) for the page layouts.

## Explore the 3D scenes

- On **Home** and **Team builder**, move the pointer across the stage to shift the camera. In Team builder, hover over a featured Pokémon or use Tab to focus its link and bring it into the spotlight.
- In the **Pokédex**, hover over a card or use Tab to focus it. A holographic platform follows the active card. On touchscreens, the platform appears on a visible card and follows your touch.
- In **Battle room**, start a match to see the arena. The lights follow field conditions and hit effects use the move’s type. Read the HP values and battle log for the outcome of each turn.

Use **Motion** in the header to keep the scenes still. The app also respects your device’s reduced-motion setting. If your browser cannot draw the 3D stage, the regular illustrations and controls remain available. You can play with the supplied files without installing Blender.

## Navigate the player tools

**Home**, **Pokédex**, **Team builder** and **Battle room** appear in the same order on every page. In the Pokédex collection, use **Favorites** and **Dex team** for your saved species. Open a species to find its competitive or playthrough builds. A Dex team stores species, while a builder team stores movesets for a particular battle format.

In **Team builder**, use **Rules**, **Pokémon**, **Builds**, **Editor** and **Team** to move between tasks. The hero’s **Choose a Pokémon** opens the picker. After a slot is filled, it points to the next slot. A full team changes the action to **Review your team**. On a phone, the **Pokémon** section link opens the compact species picker. Choose a strategy, apply it to your draft, then use **Add to team** after it passes the format check. The Team link shows how many of the six slots are filled.

From your team, **Open battle room** carries the battle format and selects your saved roster. Set the opponent, review both lineups and press **Start battle**. During a turn, select a move or switch, choose a target when offered and commit your choice. **Edit my team** returns to the matching format’s bench.

## Build and refine a team

1. Open **Team builder** and choose a generation and battle format. **Playthrough** lets you choose a game and enter the resources available in your save. Switching from OU to Doubles OU opens a separate six-slot bench.
2. Select an empty slot to browse the roster. Open a sourced set or use the custom workshop. Change its moves, item and training as needed. **Check legality** tests the concrete set for this format. Add the checked build to your team.
3. Open **Type coverage**. For example, a Ground/Flying teammate supplies an Electric immunity by typing. A single teammate with two super-effective attacks counts once in the Attackers column. The offensive column models single-type targets. Dual defensive typing, historical chart changes and immunities apply to your team’s defensive columns.
4. Open **Team roles** to see the stats and moves behind the labels. Read the suggestion above the table as you edit. In singles it can identify an uncovered switch-in or a hazard problem. In doubles it considers partner turn order. In game mode it can identify a useful attacking type and point you to the chosen game’s learn methods.
5. Select a filled slot, edit the build, run its legality check and save back to that slot. **Check team** evaluates the complete bench under the selected rules, including clauses such as Species Clause.
6. Use **Save JSON** for a local backup. **Import** accepts pasted Showdown text or a versioned team JSON file. Inspect the format and current bench before replacing it. **Export Showdown** provides a text copy and download after whole-team validation.

Coverage describes base typing and selected moves. Abilities, items, transformations, weather, opponent spreads and the actual battle state can alter a matchup. Missing source sets, failed simulator checks and missing move-acquisition records each have their own explanation.

## Explore

- Search by name or number. Press `/` to focus the search box.
- Select multiple types to match all of them (Fire + Psychic includes Victini). Combine these with generation and legendary filters.
- Cards start with static artwork and animate on hover or keyboard focus. Toggle shiny artwork or disable animations. Missing animations fall back to artwork.
- Use **Miku mode** in any page header. New profiles start in Miku colors. Switch it off for Victini colors. Both previous theme keys are read, and switching keeps your studio scene and motion preference.
- The featured hero has its own animation switch. Theme and animation choices persist on this browser.
- Open **Customize** in any page header, then select **Classic**, **Sakura**, **Snow** or **Night**. This switches on Miku mode and saves the scene for all four pages and other open tabs. The Pokédex also has illustrated scene shortcuts below the collection. **Encore!** plays the studio sticker.
- The featured character uses a fixed hover area. GIFs are loaded before display; a failed animation keeps its static portrait.
- Use the random Did you know? entry and its refresh button; each entry names its Pokémon and game. Sixteen authentic entries are cached locally for offline use.
- Open a Pokémon for stats, abilities, weaknesses, its evolution family and live move information.
- Use the heart for favorites, or add up to six Pokémon to your team.
- Select two Pokémon with Compare for side-by-side base stats.
- Export your collection as JSON to keep a backup. Import merges favorites and fills available team slots.
- Use **Motion** in the header on any page. In **Customize → Background**, choose **Solid** for the original Home colors, **Matte grain** for still paper, or **Moving grain** for slow particle motion. Choosing a finish keeps your current scene and palette. **Motion** can pause the moving finish while keeping your selection for later. This preference also controls stat bars, sprites and studio effects. The operating system’s reduced-motion setting also turns these effects off.

## Data and storage

The local snapshot contains 1,025 species across nine generations. Artwork, types, stats and evolution families work offline. PokéAPI supplies extra descriptions, moves, evolution conditions and cries while connected. API responses are cached for seven days. The interface fonts also load from the local server.

Favorites and teams stay in this browser on this exact site address. They are not automatically uploaded to GitHub. Use Export collection before clearing browser data or changing computers.

| What you save | Browser key | Portable file |
| --- | --- | --- |
| Pokédex favorites and six-member collection team | `prasant-fielddex-v1` | JSON with `version: 1`, `favorites` and `team` arrays of National Dex numbers. Import also accepts the original unversioned shape. |
| Competitive benches | `migudex-benches-v2` | JSON with `kind: "migudex-team"`, `version: 1`, `format` and a `team` array of concrete Showdown sets. |
| Theme, studio and motion preferences | `migudex-settings`, `migudex-hub-theme` | Retained on this browser and origin. |

Collection imports validate species numbers, merge unique favorites and fill open team slots in order. Team backups validate slot count, field types, move lists and the selected format before replacement. A team-clause conflict can be restored as a draft when its individual members pass legality. Showdown text imports require the whole team to pass.

The original sprite archive is kept separately. The selected assets needed by this app are in `assets/`.

This guide lists species in their default forms. Alternate varieties are named in live details but do not have separate searchable cards. Type weaknesses ignore abilities and battle conditions; comparisons are not battle predictions.

## Files

- `index.html` and `pokedex.html`: home and Pokédex page structure
- `styles.css`: responsive theme and animations
- `app.js`: search, collections, details and live requests
- `theme.js` and `experience.js` apply the saved theme and motion settings across all four routes.
- `migu.js` / `migu.css` control Pokédex artwork, custom selects and hover sprites.
- `facts.js`: cached Pokédex entries from PokéAPI
- `data.js`: local Pokémon data snapshot
- `assets/`: normal/shiny artwork and animated sprites

For maintainers, `domain/` contains team and collection rules, `data/` contains browser data clients, and `scripts/` contains the local rules and evidence services. Add generation rows in `domain/generations.js`, formats and games in `scripts/registry.cjs`, and browser source policies in `data/pokeapi.js`. Run `npm test` after each change. The README documents required source files, the HTTP contracts and the full source audit.

Data: https://github.com/PokeAPI/pokeapi and https://pokeapi.co/docs/v2
Sprites: supplied PokeAPI sprite archive. See `assets/SPRITE-LICENSE.txt`.
Pokémon imagery belongs to The Pokémon Company. This is an unofficial fan project.
The Miku portrait was supplied by the user. More Miku backgrounds, chibi animations and decorations come from the expanded Miku_Collection folder. The selected app assets are included in local snapshots. Logo source and artwork notes are in `assets/miku/CREDITS.md`.

github: ImReallyGoodAtCookingRice  
discord: imreallygoodatcookingrice

## Choose a build for the next battle

Start at **Plan a playthrough** for a game save or **Build for competition** for an exact format. Pick a Pokémon in the left roster. Read the first strategy sentence on a card, then inspect the moves and its source. **Compare build** shows the changes from your current draft. Choose another Old build to compare two suggestions. On phones, press Escape or the close button to return to the card.

In Playthrough, open **Strategy preferences**. Enter the level and any known ability, Tera type, held items, TM move names or DLC access. Leave unknown inventories blank. Enter **none** for an empty inventory. **Build now only** filters using those answers and the game’s recorded move methods. The S/V story Dragonite starts at level 55. If your save lacks the Dragon Claw TM, enter your inventory to see the Wing Attack alternative. Exact EVs and nature are later training targets.

In competitive play, choose the format first, set a battle goal, and lock any draft fields the recommendation must preserve. The workbench explains when the available data supports fewer than five strategies. **Apply to draft** runs the set check. Use the editor’s team button to save it to a slot. Check the full team for clauses involving multiple members.

**Who moves first?** is a level-50 example with Dragonite and Dragapult. Turn on Tailwind to move from 107 to 214 Speed. Use Haze to clear both Attack boosts. The side’s Tailwind stays active. Use the five links below the field to explore the story, Battle Stadium and VGC examples in their original contexts.

## Play a local battle

Open **Battle room**, choose a singles, doubles or supported historical triples format and select **CPU trainer** or **Two players · one device**. Pick a roster for each side. Generation 9 OU and Doubles OU include practice rosters. In other formats, use your saved bench or import a compatible team. The room checks both rosters and reports which side needs attention before play begins.

Choose your opening order if the format offers Team Preview. Select a move or switch for each active Pokémon. In doubles, use each partner’s name to see its order and pick a target when the move requires one. **Terastallize** is a separate checkbox beside the eligible Pokémon. It starts off. Review the partner orders, then press **Commit choice**. In two-player mode, use the handoff before showing the next player's choices. Read the Battle record to review turns, weather, status and the outcome. Matches are temporary. Returning to setup or refreshing ends the session. Your saved teams remain available in the workbench.
