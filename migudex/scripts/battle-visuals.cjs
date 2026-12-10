/* Local asset inventory. Missing or partial packs never affect battle legality. */
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "../assets");
const packs = {art: "webp", shiny: "webp", animated: "gif", "animated-shiny": "gif"};
function battleVisuals() {
  const assets = {};
  for (const [pack, extension] of Object.entries(packs)) {
    const digits = new RegExp("^([1-9][0-9]{0,5})\\." + extension + "$");
    const entries = fs.readdirSync(path.join(root, pack), {withFileTypes: true, throwIfNoEntry: false}) || [];
    assets[pack] = entries.flatMap(file => {
      const match = file.isFile() && digits.exec(file.name);
      return match ? [Number(match[1])] : [];
    }).sort((a, b) => a - b);
  }
  return {version: 1, assets};
}
module.exports = {battleVisuals};
