import { I as e, J as t, R as n, V as r, X as i, Z as a, d as o, f as s, g as c, ht as l, l as u, mt as d, ot as f, q as p, st as m, t as h, y as g, z as _ } from "./three.module-DOBo3XaL.js";
// src/dex-world.ts
function v(e) {
	let h = new f(), v = new i(36, 1, .1, 18);
	v.position.set(0, .74, 6.6), v.lookAt(0, 0, 0);
	let y = new s(16775924, 3.5), b = new s(16777215, 3.8);
	b.position.set(-3, 1.5, -2), h.add(y, b, new c(15398143, 5399448, 1.1));
	let x = new u(), S = new u(), C = new l(), w = new m({
		transparent: !0,
		depthWrite: !1,
		uniforms: {
			primary: { value: x },
			secondary: { value: S },
			aim: { value: C },
			time: { value: 0 }
		},
		vertexShader: "\n      varying vec2 positionOnFoil;\n      void main() {\n        positionOnFoil = uv * 2.0 - 1.0;\n        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);\n      }",
		fragmentShader: "\n      varying vec2 positionOnFoil;\n      uniform vec3 primary, secondary;\n      uniform vec2 aim;\n      uniform float time;\n      void main() {\n        vec2 p = positionOnFoil;\n        float r = length(p);\n        float angle = atan(p.y, p.x) + time * .12;\n        float aa = max(fwidth(r), .002);\n        float fresnel = smoothstep(.39, .84, r);\n        float glare = exp(-16.0 * pow(abs(dot(p, vec2(.81,.59)) - dot(aim,vec2(.44,.35))), 2.0));\n        float groove = cos(39.0 * r + angle * 3.0 + aim.x);\n        vec3 dye = mix(primary, secondary, .5 + .5 * sin(angle * 2.0 + aim.y));\n        vec3 spectral = .5 + .5 * cos(vec3(0.,2.09,4.19) + 4.0*r + groove*.45 + angle);\n        float edge = 1.0 - smoothstep(.003, .004 + aa, abs(r - .825));\n        float marks = smoothstep(.845,.85,r) * (1.0 - smoothstep(.89,.90,r))\n                    * smoothstep(.32,.82,cos(72.0*angle));\n        float light = (.13 + .18 * glare + .04 * groove) * fresnel * (1.0-smoothstep(.79,.99,r));\n        vec3 ink = mix(dye, spectral, .2 + glare*.25) + glare * .35;\n        gl_FragColor = vec4(ink, light + (.52 + .28 * glare) * edge + .58 * marks);\n        #include <colorspace_fragment>\n      }"
	}), T = new n(new a(4.36, 4.36), w);
	T.position.set(0, .06, -.66), h.add(T);
	let E = new r({
		color: 2765638,
		metalness: .58,
		roughness: .31
	}), D = new n(new o(1.48, 1.31, .105, 64), E);
	D.position.y = -1.25, h.add(D);
	let O = new n(new d(1.46, .023, 6, 72), new _());
	O.position.y = -1.19, O.rotation.x = Math.PI / 2, h.add(O);
	let k = new r({
		roughness: .18,
		metalness: .25,
		flatShading: !0,
		emissiveIntensity: .16
	}), A = new g(new t(1), k, 12), j = new p();
	A.frustumCulled = !1, h.add(A);
	function M(e) {
		let t = getComputedStyle(e);
		x.set(t.getPropertyValue("--wash").trim()), S.set(t.getPropertyValue("--wash-alt").trim()), x.equals(S) && S.offsetHSL(.103, .18, .04), b.color.copy(S), O.material.color.copy(x), k.emissive.copy(x);
		for (let e = 0; e < A.count; e++) A.setColorAt(e, e % 2 ? x : S);
		A.instanceColor.needsUpdate = !0;
	}
	function N(t, n, r) {
		n ? C.lerp(t, 1 - Math.exp(-n * 7)) : C.set(0, 0), y.position.set(C.x * 5 + 1, 3.6 + C.y * 3.2, 4), w.uniforms.time.value = r, T.rotation.set(-C.y * .22, C.x * .26, 0);
		for (let e = 0; e < A.count; e++) {
			let t = e >= 6, n = e % 6 * Math.PI / 3 + .26 + r * .13 + (t ? .17 : 0), i = t ? 1.92 : 1.72, a = t ? .054 : .145, o = Math.sin(2 * n + .5) * .36;
			j.position.set(Math.cos(n) * i + C.x * o, Math.sin(n) * i * .84 + C.y * o, o), j.scale.set(a * .73, a * 1.45, a), j.rotation.set(.22, r * .62 + e, n - Math.PI / 2), j.updateMatrix(), A.setMatrixAt(e, j.matrix);
		}
		A.instanceMatrix.needsUpdate = !0, e.render(h, v);
	}
	return {
		tint: M,
		draw: N,
		resize(t, n) {
			e.setSize(t, n, !1), v.aspect = t / n, v.zoom = Math.min(1, v.aspect), v.updateProjectionMatrix();
		},
		dispose() {
			A.dispose();
			for (let e of [
				A,
				D,
				O,
				T
			]) e.material.dispose(), e.geometry.dispose();
			e.dispose();
		}
	};
}
function y() {
	let t = document.getElementById("grid");
	if (!t) return;
	let n = new AbortController(), { signal: r } = n, i = matchMedia("(hover: none)"), a = /* @__PURE__ */ new Set(), o = document.createElement("canvas");
	o.className = "dex-world-canvas", o.setAttribute("aria-hidden", "true");
	let s = new l(), c, u, d, f, p = !1, m = 0, g = 0, _ = 0;
	function y(e) {
		if (g = 0, !u || !c || p || document.hidden) return;
		let t = window.MiguExperience?.enabled() ?? !1, n = t ? Math.min((e - m) / 1e3, .05) : 0;
		m = e, _ = t ? _ + n : 0, c.draw(s, n, _), t && (g = requestAnimationFrame(y));
	}
	function b() {
		u && !p && !g && !document.hidden && (g = requestAnimationFrame(y));
	}
	let x = new ResizeObserver(() => {
		u && (f = void 0, c?.resize(u.clientWidth, u.clientHeight), b());
	});
	function S(e) {
		if (e !== u && (cancelAnimationFrame(g), g = 0, x.disconnect(), o.remove(), u = void 0, e)) {
			if (!c) {
				let e = o.getContext("webgl2", {
					alpha: !0,
					antialias: !0,
					powerPreference: "low-power"
				});
				if (!e) return O();
				let t = new h({
					canvas: o,
					context: e,
					alpha: !0
				});
				t.setPixelRatio(Math.min(devicePixelRatio, i.matches ? 1.25 : 1.6)), c = v(t);
			}
			u = e, s.set(0, 0), f = void 0, c.tint(e), c.resize(e.clientWidth, e.clientHeight), e.append(o), x.observe(e), b();
		}
	}
	function C(e) {
		if (e instanceof Element) return e.closest(".pokemon-card")?.querySelector(".card-stage") ?? void 0;
	}
	function w() {
		if (document.hidden || document.querySelector("dialog[open]")) return S();
		let e = C(document.activeElement), n = i.matches ? d : t.querySelector(".pokemon-card:hover .card-stage"), r = n && a.has(n) ? n : e;
		r && a.has(r) ? S(r) : S(i.matches ? a.values().next().value : void 0);
	}
	let T = new IntersectionObserver((e) => {
		for (let t of e) {
			let e = t.target;
			t.intersectionRatio >= .32 && e.isConnected ? a.add(e) : a.delete(e);
		}
		w();
	}, { threshold: .32 });
	function E() {
		T.disconnect(), a.clear(), d = void 0, S(), t.querySelectorAll(".card-stage").forEach((e) => T.observe(e));
	}
	let D = new MutationObserver(E);
	D.observe(t, { childList: !0 }), E(), t.addEventListener("pointerover", w, { signal: r }), t.addEventListener("pointerleave", w, { signal: r }), t.addEventListener("pointerdown", (e) => {
		d = C(e.target), w();
	}, { signal: r }), t.addEventListener("pointermove", (t) => {
		u && t.pointerType !== "touch" && window.MiguExperience?.enabled() && (f ??= u.getBoundingClientRect(), s.set(e.clamp((t.clientX - f.left) * 2 / f.width - 1, -1, 1), e.clamp(1 - (t.clientY - f.top) * 2 / f.height, -1, 1)));
	}, {
		signal: r,
		passive: !0
	}), t.addEventListener("focusin", (e) => {
		let t = C(e.target);
		t && a.has(t) && S(t);
	}, { signal: r }), t.addEventListener("focusout", () => queueMicrotask(w), { signal: r }), window.addEventListener("scroll", () => {
		f = void 0;
	}, {
		signal: r,
		passive: !0
	}), document.addEventListener("visibilitychange", w, { signal: r }), document.addEventListener("toggle", w, {
		signal: r,
		capture: !0
	}), document.addEventListener("migu:motion", b, { signal: r }), o.addEventListener("webglcontextlost", (e) => {
		e.preventDefault(), p = !0, o.hidden = !0;
	}, { signal: r }), o.addEventListener("webglcontextrestored", () => {
		p = !1, o.hidden = !1, b();
	}, { signal: r });
	function O() {
		n.abort(), D.disconnect(), T.disconnect(), S(), c?.dispose();
	}
	window.addEventListener("pagehide", (e) => {
		e.persisted ? S() : O();
	}, { signal: r }), window.addEventListener("pageshow", w, { signal: r });
}
export { y as mount };
