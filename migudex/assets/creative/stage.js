// src/creative-stage.ts
var e = [
	{
		name: "Victini",
		descriptor: "Psychic / Fire",
		index: "494",
		image: "assets/art/494.webp",
		href: "competitive.html?gen=8&species=victini"
	},
	{
		name: "Dragonite",
		descriptor: "Dragon / Flying",
		index: "149",
		image: "assets/art/149.webp",
		href: "competitive.html?gen=9&species=dragonite"
	},
	{
		name: "Gengar",
		descriptor: "Ghost / Poison",
		index: "094",
		image: "assets/art/94.webp",
		href: "competitive.html?gen=9&species=gengar"
	}
], t = [
	"Classic",
	"Sakura",
	"Snow",
	"Night"
], n = t.map((e, t) => ({
	name: e + " Miku",
	descriptor: "Studio scenery",
	index: "0" + (t + 1),
	image: "assets/miku/stage-" + e.toLowerCase() + ".webp",
	href: "pokedex.html#miku-studio"
}));
function r() {
	try {
		let e = JSON.parse(localStorage.getItem("migudex-settings") || "{}")?.scene;
		return Math.max(0, t.findIndex((t) => t.toLowerCase() === e));
	} catch {
		return 0;
	}
}
function i(t) {
	let i = t.querySelector(".plate-image"), a = t.querySelector(".plate-surface"), o = t.querySelector(".plate-name"), s = t.querySelector(".plate-types"), c = t.querySelector(".plate-count"), l = t.querySelector(".plate-position"), u = t.querySelector(".plate-status"), d = t.querySelector(".plate-catalog"), f = t.querySelector(".plate-open"), p = t.querySelector(".plate-steps"), m = document.body.classList.contains("miku-colors"), h = m ? r() : 0, g = 0, _ = 0, v = e[0], y, b;
	function x(e) {
		if (y?.src === e) return y.ready;
		let t = new Image();
		t.decoding = "async", t.src = e;
		let n = t.decode().then(() => t).catch((e) => {
			throw y?.ready === n && (y = void 0), e;
		});
		return y = {
			src: e,
			ready: n
		}, n;
	}
	function S() {
		b?.effects.forEach((e) => e.cancel());
	}
	document.addEventListener("migu:motion", () => {
		window.MiguExperience?.enabled() || S();
	}), document.addEventListener("visibilitychange", () => {
		document.hidden && S();
	}), window.addEventListener("pagehide", S);
	function C(e, t) {
		e.className = "plate-image-outgoing", e.alt = "", e.setAttribute("aria-hidden", "true"), i.before(e);
		let n = t * 14, r = {
			duration: 260,
			easing: "cubic-bezier(.2,.8,.2,1)"
		}, a = window.MiguExperience, o = [a.animate(e, [{
			opacity: 1,
			transform: "none"
		}, {
			opacity: 0,
			transform: "translateX(" + -n + "px)"
		}], {
			...r,
			fill: "forwards"
		}), a.animate(i, [{
			opacity: 0,
			transform: "translateX(" + n + "px)"
		}, {
			opacity: 1,
			transform: "none"
		}], r)].filter((e) => !!e);
		b = {
			effects: o,
			settled: Promise.allSettled(o.map((e) => e.finished)).then(() => {
				e.remove(), o.forEach((e) => e.cancel()), b?.effects === o && (b = void 0);
			})
		};
	}
	async function w(r = 0) {
		let a = ++_, p = m ? n : e, g = p[h];
		u.textContent = "";
		try {
			i.getAttribute("src") !== g.image && await x(g.image);
		} catch {
			a === _ && (u.textContent = "Couldn’t load " + g.name + ". Showing " + v.name + ".");
			return;
		}
		if (a !== _) return;
		if (b && v !== g) {
			let e = b;
			if (e.effects.forEach((e) => e.updatePlaybackRate(3)), await e.settled, a !== _) return;
		}
		let y = r && v !== g && i.complete && i.naturalWidth && window.MiguExperience?.enabled() && !document.hidden ? i.cloneNode(!1) : null;
		if (v = g, t.toggleAttribute("data-miku", m), m ? (delete t.dataset.subject, t.style.setProperty("--studio-art", "url(" + JSON.stringify(new URL(g.image, document.baseURI).href) + ")")) : (t.dataset.subject = g.name.toLowerCase(), t.style.removeProperty("--studio-art")), t.setAttribute("aria-label", m ? "Featured Miku studio scene" : "Featured Pokémon"), o.textContent = g.name, s.textContent = g.descriptor, l.textContent = h + 1 + " of " + p.length, c.textContent = String(h + 1).padStart(2, "0") + " / " + String(p.length).padStart(2, "0"), i.alt = g.name, i.getAttribute("src") !== g.image && (i.src = g.image), m) d.textContent = "Miku studio";
		else {
			let e = document.createElement("b");
			e.textContent = "№ " + g.index.padStart(4, "0");
			let t = document.createElement("span");
			t.className = "catalog-source", t.textContent = "National Pokédex ", d.replaceChildren(t, e);
		}
		f.href = g.href, f.textContent = m ? "Open studio ↗" : "View builds ↗", f.setAttribute("aria-label", m ? "Open Miku studio" : "View builds for " + g.name), y && C(y, r);
		let S = p[(h + (r || 1) + p.length) % p.length];
		function w() {
			a === _ && x(S.image).catch(() => {});
		}
		i.decode().then(() => {
			document.readyState === "complete" ? w() : window.addEventListener("load", w, { once: !0 });
		}).catch(() => {
			a === _ && (u.textContent = g.name + " artwork is unavailable.");
		});
	}
	function T(t) {
		let r = m ? n.length : e.length;
		h = (h + t + r) % r, m || (g = h), w(t);
	}
	p.addEventListener("click", (e) => {
		let t = e.target instanceof Element && e.target.closest("button[data-plate-step]");
		t && T(Number(t.dataset.plateStep));
	}), p.addEventListener("keydown", (e) => {
		(e.key === "ArrowRight" || e.key === "ArrowLeft") && (e.preventDefault(), T(e.key === "ArrowRight" ? 1 : -1));
	});
	let E = null;
	a.addEventListener("pointerdown", (e) => {
		e.pointerType === "touch" && (E = !e.isPrimary || e.target instanceof Element && e.target.closest("a, button") ? null : {
			id: e.pointerId,
			x: e.clientX,
			y: e.clientY
		});
	}), a.addEventListener("pointercancel", () => {
		E = null;
	}), a.addEventListener("pointerup", (e) => {
		if (!E || e.pointerId !== E.id) return;
		let t = e.clientX - E.x, n = e.clientY - E.y;
		E = null, Math.abs(t) >= 48 && Math.abs(t) > Math.abs(n) * 1.6 && T(t < 0 ? 1 : -1);
	}), document.addEventListener("migu:theme", () => {
		let e = document.body.classList.contains("miku-colors");
		e !== m && (S(), m = e, h = m ? r() : g, w());
	}), w(), p.hidden = !1;
}
var a = document.getElementById("feature-plate");
a && i(a);
