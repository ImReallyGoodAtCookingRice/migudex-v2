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
], t = window.MiguTheme.scenes, n = t.map(({ id: e, name: t }, n) => ({
	name: t + " Miku",
	descriptor: "Studio scenery",
	index: "0" + (n + 1),
	image: "assets/miku/stage-" + e + ".webp",
	href: "pokedex.html#miku-studio"
}));
function r() {
	return Math.max(0, t.findIndex((e) => e.id === window.MiguTheme.scene));
}
function i(i) {
	let a = i.querySelector(".plate-image"), o = i.querySelector(".plate-portrait picture"), [s, c] = o.querySelectorAll("source"), l = i.querySelector(".plate-surface"), u = i.querySelector(".plate-light"), d = i.querySelector(".plate-name"), f = i.querySelector(".plate-types"), p = i.querySelector(".plate-count"), m = i.querySelector(".plate-position"), h = i.querySelector(".plate-status"), g = i.querySelector(".plate-catalog"), _ = i.querySelector(".plate-open"), v = _.querySelector("svg"), y = i.querySelector(".plate-steps"), b = document.body.classList.contains("miku-colors"), x = b ? r() : 0, S = 0, C = 0, w = b ? n[x] : e[0], T, E;
	function D(e) {
		if (T?.src === e) return T.ready;
		let t = new Image();
		t.decoding = "async", t.src = e;
		let n = t.decode().then(() => t).catch((e) => {
			throw T?.ready === n && (T = void 0), e;
		});
		return T = {
			src: e,
			ready: n
		}, n;
	}
	function O() {
		E?.effects.forEach((e) => e.cancel());
	}
	document.addEventListener("migu:motion", () => {
		window.MiguExperience?.enabled() || O();
	}), document.addEventListener("visibilitychange", () => {
		document.hidden && O();
	}), window.addEventListener("pagehide", O);
	function k(e, t, n) {
		let r = u.cloneNode(!1);
		r.dataset.tone = t, u.after(r), e.className = "plate-image-outgoing", e.alt = "", e.setAttribute("aria-hidden", "true"), o.before(e);
		let i = n * 14, s = {
			duration: 260,
			easing: "cubic-bezier(.2,.8,.2,1)"
		}, c = window.MiguExperience, l = [
			c.animate(r, [{ opacity: 1 }, { opacity: 0 }], {
				...s,
				fill: "forwards"
			}),
			c.animate(u, [{ opacity: 0 }, { opacity: 1 }], s),
			c.animate(e, [{
				opacity: 1,
				transform: "none"
			}, {
				opacity: 0,
				transform: "translateX(" + -i + "px)"
			}], {
				...s,
				fill: "forwards"
			}),
			c.animate(a, [{
				opacity: 0,
				transform: "translateX(" + i + "px)"
			}, {
				opacity: 1,
				transform: "none"
			}], s)
		].filter((e) => !!e);
		E = {
			effects: l,
			settled: Promise.allSettled(l.map((e) => e.finished)).then(() => {
				e.remove(), r.remove(), l.forEach((e) => e.cancel()), E?.effects === l && (E = void 0);
			})
		};
	}
	async function A(r = 0) {
		let o = ++C, l = b ? n : e, y = l[x];
		h.textContent = "";
		let S = b ? y.image.replace("miku/", "miku/preview/") : y.image, T = matchMedia("(max-width: 600px)").matches ? S : y.image;
		try {
			a.getAttribute("src") !== y.image && c.getAttribute("srcset") !== y.image && await D(T);
		} catch {
			o === C && (h.textContent = "Couldn’t load " + y.name + ". Showing " + w.name + ".");
			return;
		}
		if (o !== C) return;
		if (E && w !== y) {
			let e = E;
			if (e.effects.forEach((e) => e.updatePlaybackRate(3)), await e.settled, o !== C) return;
		}
		let O = r && w !== y && a.complete && a.naturalWidth && window.MiguExperience?.enabled() && !document.hidden ? a.cloneNode(!1) : null;
		O && (O.src = a.currentSrc);
		let A = u.dataset.tone || "victini", j = b ? t[x].id : y.name.toLowerCase();
		if (w = y, i.toggleAttribute("data-miku", b), b ? delete i.dataset.subject : i.dataset.subject = j, u.dataset.tone = j, i.dataset.tone = j, i.setAttribute("aria-label", b ? "Featured Miku studio scene" : "Featured Pokémon"), d.textContent = y.name, f.textContent = y.descriptor, m.textContent = x + 1 + " of " + l.length, p.textContent = String(x + 1).padStart(2, "0") + " / " + String(l.length).padStart(2, "0"), a.alt = y.name, s.srcset = S, c.srcset = y.image, a.getAttribute("src") !== y.image && (a.src = y.image), b) g.textContent = "Miku studio";
		else {
			let e = document.createElement("b");
			e.textContent = "№ " + y.index.padStart(4, "0");
			let t = document.createElement("span");
			t.className = "catalog-source", t.textContent = "National Pokédex ", g.replaceChildren(t, e);
		}
		_.href = y.href, _.replaceChildren(document.createTextNode(b ? "Open studio " : "View builds "), v.cloneNode(!0)), _.setAttribute("aria-label", b ? "Open studio for " + y.name : "View builds for " + y.name), O && k(O, A, r), a.decode().catch(() => {
			o === C && (h.textContent = y.name + " artwork is unavailable.");
		});
	}
	function j(t) {
		let r = t.target instanceof Element && t.target.closest("[data-plate-step]");
		if (!r) return;
		let i = b ? n : e, a = i[(x + Number(r.dataset.plateStep) + i.length) % i.length];
		D(b && matchMedia("(max-width: 600px)").matches ? a.image.replace("miku/", "miku/preview/") : a.image).catch(() => {});
	}
	y.addEventListener("pointerover", j), y.addEventListener("focusin", j);
	function M(t) {
		let r = b ? n.length : e.length;
		x = (x + t + r) % r, b || (S = x), A(t);
	}
	y.addEventListener("click", (e) => {
		let t = e.target instanceof Element && e.target.closest("button[data-plate-step]");
		t && M(Number(t.dataset.plateStep));
	}), y.addEventListener("keydown", (e) => {
		(e.key === "ArrowRight" || e.key === "ArrowLeft") && (e.preventDefault(), M(e.key === "ArrowRight" ? 1 : -1));
	});
	let N = null;
	l.addEventListener("pointerdown", (e) => {
		e.pointerType === "touch" && (N = !e.isPrimary || e.target instanceof Element && e.target.closest("a, button") ? null : {
			id: e.pointerId,
			x: e.clientX,
			y: e.clientY
		});
	}), l.addEventListener("pointercancel", () => {
		N = null;
	}), l.addEventListener("pointerup", (e) => {
		if (!N || e.pointerId !== N.id) return;
		let t = e.clientX - N.x, n = e.clientY - N.y;
		N = null, Math.abs(t) >= 48 && Math.abs(t) > Math.abs(n) * 1.6 && M(t < 0 ? 1 : -1);
	}), _.addEventListener("click", (e) => {
		!b || e.defaultPrevented || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || (e.preventDefault(), window.MiguTheme.openStudio(_, i.dataset.tone));
	}), document.addEventListener("migu:theme", () => {
		let e = document.body.classList.contains("miku-colors");
		O(), b = e, x = b ? r() : S, A();
	}), A(), y.hidden = !1;
}
var a = document.getElementById("feature-plate");
a && i(a);
