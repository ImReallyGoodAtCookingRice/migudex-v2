---
name: migudex-build-review
description: Review MIGUDEX competitive recommendations when changing game versions, set generation, moves, validation or Showdown import/export.
---

Start from `06_Projects/migudex/main`. Identify the exact version group, generation, simulator format and selected form. Track source sets and generated starters separately. A format ban, missing set, and missing acquisition record require different UI responses.

When using a Smogon set, resolve its slash options to one concrete spread and move in each slot. Validate a fresh copy: Showdown mutates its input, and normalization can affect Hidden Power. In early generations inspect the displayed DVs, shared Special DV and derived HP. Export the normalized set and round-trip it through Showdown import. Check team clauses separately.

After a rules or data change run `npm test` and `node tests/audit.cjs <report-path-outside-main>`. Compare supported, passing, rejected and unsupported counts against the recorded snapshot. Choose examples that exercise the changed mechanics. For a game-version feature, compare the same species and move across two versions with different acquisition records. Record the upstream revision and explain what each check establishes.
