---
name: migudex-release
description: Polish and checkpoint a MIGUDEX upgrade across the Pokédex, competitive hub, and numbered private project backups.
---

Locate `06_Projects/migudex/main` and read its parent `AGENTS.md`. Treat `05_Web` as the preserved study edition. For visuals, test the existing app at desktop and phone widths, including keyboard access and reduced motion. Follow a real path from home to a Pokémon, through a build edit, team validation and export. Confirm stale responses cannot replace the newly selected format or Pokémon.

For a release, run the relevant checks from `main` and collect the actual outcomes. Create the descriptive numbered checkpoint with `node scripts/backup.cjs "<release description>"`. Run `node scripts/verify-backup.cjs "<snapshot path>"` on the resulting folder and confirm the manifest matches the final working files. If private Git backup is within the user's authorized scope, run the parent Study Work backup workflow and verify the remote commit. Record local checkpoint and remote results separately. Browser collections use their own export flow.
