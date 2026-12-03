# MIGUDEX working rules

## Review the skills library before starting a project

At the beginning of each project, and whenever Miku updates the library, inventory the current SKILL.md files recursively. Check the project's skills directory, the shared project library at C:/Users/Miku 01/Documents/Project work/migudex/main/skills, and personal Codex skills. Read the current descriptions and the full instructions and referenced guidance for the work at hand before choosing a tool, making a design decision, or editing project files. Look inside nested collections such as agent-skills. Use the instructions for the current project to resolve overlapping design methods. When the library changes, refresh the inventory from disk.

In this checkout the project library is `migudex/skills`, and the personal library is `~/.codex/skills`. Use a recursive inventory that includes hidden skill directories where present. Review the release skill for milestones. For visual work, use [designs.md](./designs.md) and select guidance for the specific page and interaction.

## Source, commands and recovery

- Work in `creative-web`. The original Project work app and Study Work edition are recovery copies. Keep their website files and historical numbered snapshots intact.
- Keep the root ESM/Vite workspace and the nested CommonJS application boundary. Root setup installs both lockfiles. Build from the root and use the Node server for all normal routes and `/api/*`. Use the same origin, `http://127.0.0.1:5502`, when opening the player's saved data.
- Before an upgrade, run `npm --prefix migudex run backup -- "before <short description>"`. After verification create a descriptively named final snapshot. Run `node migudex/scripts/verify-backup.cjs "back ups/<actual folder name>"`. Keep root Git checkpoints for the authoring source. Treat an incomplete snapshot or checksum mismatch as a recovery failure.
- Keep secrets, dependency directories and local build caches outside commits and snapshots. Keep browser collections and teams portable through their separate JSON exports. Use local recovery checkpoints for this checkout. External delivery or publishing requires the user's specific authorization.

## Preserve player contracts

- Retain the local Node API, competitive source snapshot, `scripts/competitive.cjs` legality contract, `data.js`, `facts.js` and existing JSON shapes. Keep `pokemon-showdown` pinned when changing presentation. New rules or source versions require matching contract and generation checks.
- Preserve `migudex-settings`, `migudex-hub-theme`, `migudex-benches-v2` and `prasant-fielddex-v1`. Retain the 12-second PokéAPI deadline, seven-day cache, loading, empty and recovery states. Keep all four studio scenes, stickers and Encore.
- Expose set sources and revisions. Derive strategy advice from available evidence for the selected game or format. Preserve Gen 1–2 DV/stat-experience conventions and early mechanics. Show when level, move access, source coverage or current rules constrain a recommendation. Keep whole-team and individual legality checks distinct.
- Use the established generation, format, game and data registries. Retain the project credit to Prasant Baral and existing GitHub/Discord and artwork attribution.

## UI and verification

- For a design correction, use the user’s annotated screenshot or description as the brief. Check the complete viewport, equal gutters, visual centring and interrupted transitions. When blending supplied art into a page, inspect the face and all four edges on both phone and desktop. Check keyboard focus, hover and the still state against the actual rendered background.

- Home introduces the two kinds of play. The Pokédex foregrounds the specimen, Competitive foregrounds comparisons, and Battle foregrounds the turn. Preserve these different layouts in both Victini and Miku themes.
- Make Miku the first-visit palette. Honor an explicit choice in the existing settings keys, including saved Victini profiles. Check theme switching across routes and tabs. Match featured region, game and generation labels to the destination reached by their links.
- Keep Home, Pokédex, Team builder and Battle room in the same order. When changing navigation, test the saved-team round trip with a historical format and confirm that mobile section links clear both sticky bars.
- Make core actions keyboard- and touch-accessible. Use the shared motion preference, `prefers-reduced-motion` and the in-app `motion-off` state. Provide static artwork and functional controls when animation or WebGL is unavailable. Release GPU resources and avoid per-frame layout reads.
- Run `npm run lint`, `npm run build`, `npm test` and `npm run test:browser` for a release. Exercise the relevant real page at desktop and narrow phone widths, keyboard access, both themes and reduced motion. Verify a real player path from choosing a Pokémon through validated team export when touching the workbench. Report checks actually performed.
