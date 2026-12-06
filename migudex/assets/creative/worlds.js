// src/worlds.ts
var e = document.querySelector(".plate-surface, .builder-duo, #arena .battle-stage, #grid");
if (e && "IntersectionObserver" in window && "WebGL2RenderingContext" in window) {
	let t = new IntersectionObserver(([n]) => {
		n.isIntersecting && (t.disconnect(), (e.id === "grid" ? import("./dex-world-CVtGtA9r.js").then((e) => e.mount()) : import("./world-runtime-DOjVHf7O.js").then((t) => t.mount(e))).catch((e) => console.warn("Using the illustrated stage.", e)));
	}, { rootMargin: "100px" });
	t.observe(e);
}
