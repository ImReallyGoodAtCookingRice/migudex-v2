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
function i(i) {
	let a = i.querySelector(".plate-image"), o = i.querySelector(".plate-surface"), s = i.querySelector(".plate-light"), c = i.querySelector(".plate-name"), l = i.querySelector(".plate-types"), u = i.querySelector(".plate-count"), d = i.querySelector(".plate-position"), f = i.querySelector(".plate-status"), p = i.querySelector(".plate-catalog"), m = i.querySelector(".plate-open"), h = i.querySelector(".plate-steps"), g = document.body.classList.contains("miku-colors"), _ = g ? r() : 0, v = 0, y = 0, b = e[0], x, S;
	function C(e) {
		if (x?.src === e) return x.ready;
		let t = new Image();
		t.decoding = "async", t.src = e;
		let n = t.decode().then(() => t).catch((e) => {
			throw x?.ready === n && (x = void 0), e;
		});
		return x = {
			src: e,
			ready: n
		}, n;
	}
	function w() {
		S?.effects.forEach((e) => e.cancel());
	}
	document.addEventListener("migu:motion", () => {
		window.MiguExperience?.enabled() || w();
	}), document.addEventListener("visibilitychange", () => {
		document.hidden && w();
	}), window.addEventListener("pagehide", w);
	function T(e, t, n) {
		let r = s.cloneNode(!1);
		r.dataset.tone = t, s.after(r), e.className = "plate-image-outgoing", e.alt = "", e.setAttribute("aria-hidden", "true"), a.before(e);
		let i = n * 14, o = {
			duration: 260,
			easing: "cubic-bezier(.2,.8,.2,1)"
		}, c = window.MiguExperience, l = [
			c.animate(r, [{ opacity: 1 }, { opacity: 0 }], {
				...o,
				fill: "forwards"
			}),
			c.animate(s, [{ opacity: 0 }, { opacity: 1 }], o),
			c.animate(e, [{
				opacity: 1,
				transform: "none"
			}, {
				opacity: 0,
				transform: "translateX(" + -i + "px)"
			}], {
				...o,
				fill: "forwards"
			}),
			c.animate(a, [{
				opacity: 0,
				transform: "translateX(" + i + "px)"
			}, {
				opacity: 1,
				transform: "none"
			}], o)
		].filter((e) => !!e);
		S = {
			effects: l,
			settled: Promise.allSettled(l.map((e) => e.finished)).then(() => {
				e.remove(), r.remove(), l.forEach((e) => e.cancel()), S?.effects === l && (S = void 0);
			})
		};
	}
	async function E(r = 0) {
		let o = ++y, h = g ? n : e, v = h[_];
		f.textContent = "";
		try {
			a.getAttribute("src") !== v.image && await C(v.image);
		} catch {
			o === y && (f.textContent = "Couldn’t load " + v.name + ". Showing " + b.name + ".");
			return;
		}
		if (o !== y) return;
		if (S && b !== v) {
			let e = S;
			if (e.effects.forEach((e) => e.updatePlaybackRate(3)), await e.settled, o !== y) return;
		}
		let x = r && b !== v && a.complete && a.naturalWidth && window.MiguExperience?.enabled() && !document.hidden ? a.cloneNode(!1) : null, w = s.dataset.tone || "victini", E = g ? t[_].toLowerCase() : v.name.toLowerCase();
		if (b = v, i.toggleAttribute("data-miku", g), g ? delete i.dataset.subject : i.dataset.subject = E, s.dataset.tone = E, i.dataset.tone = E, i.setAttribute("aria-label", g ? "Featured Miku studio scene" : "Featured Pokémon"), c.textContent = v.name, l.textContent = v.descriptor, d.textContent = _ + 1 + " of " + h.length, u.textContent = String(_ + 1).padStart(2, "0") + " / " + String(h.length).padStart(2, "0"), a.alt = v.name, a.getAttribute("src") !== v.image && (a.src = v.image), g) p.textContent = "Miku studio";
		else {
			let e = document.createElement("b");
			e.textContent = "№ " + v.index.padStart(4, "0");
			let t = document.createElement("span");
			t.className = "catalog-source", t.textContent = "National Pokédex ", p.replaceChildren(t, e);
		}
		m.href = v.href, m.textContent = g ? "Open studio ↗" : "View builds ↗", m.setAttribute("aria-label", g ? "Open Miku studio" : "View builds for " + v.name), x && T(x, w, r);
		let D = h[(_ + (r || 1) + h.length) % h.length];
		function O() {
			o === y && C(D.image).catch(() => {});
		}
		a.decode().then(() => {
			document.readyState === "complete" ? O() : window.addEventListener("load", O, { once: !0 });
		}).catch(() => {
			o === y && (f.textContent = v.name + " artwork is unavailable.");
		});
	}
	function D(t) {
		let r = g ? n.length : e.length;
		_ = (_ + t + r) % r, g || (v = _), E(t);
	}
	h.addEventListener("click", (e) => {
		let t = e.target instanceof Element && e.target.closest("button[data-plate-step]");
		t && D(Number(t.dataset.plateStep));
	}), h.addEventListener("keydown", (e) => {
		(e.key === "ArrowRight" || e.key === "ArrowLeft") && (e.preventDefault(), D(e.key === "ArrowRight" ? 1 : -1));
	});
	let O = null;
	o.addEventListener("pointerdown", (e) => {
		e.pointerType === "touch" && (O = !e.isPrimary || e.target instanceof Element && e.target.closest("a, button") ? null : {
			id: e.pointerId,
			x: e.clientX,
			y: e.clientY
		});
	}), o.addEventListener("pointercancel", () => {
		O = null;
	}), o.addEventListener("pointerup", (e) => {
		if (!O || e.pointerId !== O.id) return;
		let t = e.clientX - O.x, n = e.clientY - O.y;
		O = null, Math.abs(t) >= 48 && Math.abs(t) > Math.abs(n) * 1.6 && D(t < 0 ? 1 : -1);
	}), document.addEventListener("migu:theme", () => {
		let e = document.body.classList.contains("miku-colors");
		e !== g && (w(), g = e, _ = g ? r() : v, E());
	}), E(), h.hidden = !1;
}
var a = document.getElementById("feature-plate");
a && i(a);
