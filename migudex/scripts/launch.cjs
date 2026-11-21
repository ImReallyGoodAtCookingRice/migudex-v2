/* Prasant Baral | Open the local app when its rules server is ready. */
const { spawn } = require("node:child_process");
const url = `http://127.0.0.1:${Number(process.env.PORT || 5502)}`;
async function running() {
  try {
    const response = await fetch(`${url}/api/meta`, {
      signal: AbortSignal.timeout(1800),
    });
    return (await response.json()).engine?.startsWith("Pokémon Showdown");
  } catch {
    return false;
  }
}
async function launch() {
  const alreadyRunning = await running();
  if (alreadyRunning) {
    const bundle = await fetch(url + "/assets/creative/stage.js", {
      method: "GET", signal: AbortSignal.timeout(3000),
    });
    await bundle.body?.cancel();
    if (!bundle.ok)
      throw Error("An older MIGUDEX copy is running at " + url + ". Stop its server and launch this copy again.");
  } else {
    await require("../server.cjs").startServer({ watch: true });
    if (!(await running()))
      throw Error("MIGUDEX could not start on the selected port.");
  }
  const open = spawn("explorer.exe", [url], {
    windowsHide: true,
    stdio: "ignore",
  });
  open.on("error", () => console.log(`Open ${url} in your browser.`));
}
launch().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
