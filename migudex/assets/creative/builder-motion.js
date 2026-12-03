// src/builder-motion.ts
var e = document.querySelector(".builder-duo");
e && t(e);
function t(e) {
	let t = matchMedia("(prefers-reduced-motion: reduce)"), n = !1, r = !1, i = 0, a;
	function o() {
		return !document.hidden && !t.matches && !document.body.classList.contains("motion-off") && (window.MiguExperience?.enabled() ?? !0);
	}
	async function s() {
		let t = ++i;
		if (!n || !o()) a?.revert(), a = void 0;
		else if (!r) try {
			let { gsap: s } = await import("./gsap-EF8x58Sv.js");
			if (t !== i || !n || !o()) return;
			r = !0, a = s.timeline({ defaults: { ease: "power3.out" } }).from(e.querySelector(".builder-ribbon"), {
				xPercent: -6,
				opacity: .6,
				duration: .92
			}, 0).from(e.querySelector(".builder-scout img"), {
				x: -19,
				y: 7,
				rotation: -5,
				duration: .74
			}, .06).from(e.querySelector(".builder-lead img"), {
				x: 24,
				y: -9,
				rotation: 3,
				duration: .86
			}, .14).set(e.querySelectorAll(".builder-ribbon, .builder-subject img"), { clearProps: "transform,opacity" });
		} catch {
			r = !0;
		}
	}
	let c = new IntersectionObserver(([e]) => {
		n = e.isIntersecting, s();
	});
	c.observe(e), t.addEventListener("change", s), document.addEventListener("migu:motion", s), document.addEventListener("visibilitychange", s), window.addEventListener("pagehide", () => {
		n = !1, s();
	}), window.addEventListener("pageshow", () => {
		c.unobserve(e), c.observe(e);
	});
}
