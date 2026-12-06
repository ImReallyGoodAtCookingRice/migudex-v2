import { $ as e, I as t, Q as n, R as r, V as i, f as a, g as o, ht as s, l as c, o as l, s as u, st as d } from "./three.module-DOBo3XaL.js";
import { t as f } from "./stage-lights-CBch2dwq.js";
// src/observatory.ts
var p = {
	classic: [
		"#4dfae3",
		"#ff86be",
		0
	],
	sakura: [
		"#ff89bb",
		"#ffe5bd",
		1
	],
	snow: [
		"#90edff",
		"#b2a7ff",
		2
	],
	night: [
		"#449bff",
		"#a684ff",
		3
	],
	victini: [
		"#ff874b",
		"#ffdd86",
		4
	],
	dragonite: [
		"#ffc674",
		"#59e7cd",
		0
	],
	gengar: [
		"#c698ff",
		"#fa5b91",
		3
	],
	builder: [
		"#55eaca",
		"#ff7c74",
		0
	]
};
function m(n, r, i) {
	let a = new Float32Array(n * 3), o = () => t.seededRandom();
	for (let e = 0; e < a.length; e += 3) a[e] = (o() - .5) * 20, a[e + 1] = o() * 6, a[e + 2] = -3 + o() * 5;
	let s = new u();
	s.setAttribute("position", new l(a, 3));
	let c = new d({
		transparent: !0,
		depthWrite: !1,
		blending: 2,
		uniforms: {
			key: { value: r },
			fill: { value: i },
			clock: { value: 0 },
			season: { value: 0 },
			accent: { value: 0 },
			size: { value: 1 }
		},
		vertexShader: "\n      uniform float clock, season, accent, size;\n      varying float seed, shine;\n      void main() {\n        seed = fract(position.x * 3.81 + position.z * 5.66);\n        vec3 p = position;\n        float fall = (season == 1. || season == 2.) ? -1. : 1.;\n        p.y = mod(p.y + fall * clock * (.17 + seed * .42), 6.);\n        p.x += .38 * sin(clock * .57 + seed * 31.) + accent * position.x * .105;\n        vec4 eye = modelViewMatrix * vec4(p, 1.);\n        gl_Position = projectionMatrix * eye;\n        shine = smoothstep(0.,.6,p.y) * (1. - smoothstep(4.6,5.9,p.y))\n              * (.54 + .34 * sin(clock * 1.7 + seed * 37.) + accent * .26);\n        gl_PointSize = max(1.,size * (2.5 + seed * seed * 7. + accent * 4.) * 20. / -eye.z);\n      }",
		fragmentShader: "\n      uniform vec3 key, fill;\n      uniform float season, clock;\n      varying float seed, shine;\n      void main() {\n        vec2 p = gl_PointCoord * 2. - 1.;\n        float a = seed * 13. + clock * .68;\n        p = mat2(cos(a),-sin(a),sin(a),cos(a)) * p;\n        float r = length(p);\n        float light = exp(-6. * r*r);\n        if (season == 1.) {\n          p.x *= 1.85;\n          light = 1. - smoothstep(.42, .9, length(p) + .3 * abs(p.y));\n        } else if (season == 2. || seed > .91) {\n          light += .65 * exp(-18. * abs(p.x * p.y)) * (1. - smoothstep(.25,1.,r));\n        } else if (season == 4.) {\n          light = exp(-dot(p * vec2(15.,3.),p));\n        }\n        gl_FragColor = vec4(mix(key, fill, seed), light * shine);\n        #include <colorspace_fragment>\n      }"
	});
	return new e(s, c);
}
function h({ host: e, scene: l, camera: u, model: d, pointer: h, low: g, renderer: _, invalidate: v, signal: y }) {
	let b = e.closest(".feature-plate"), x = e.querySelector(".plate-portrait"), S = new c(), C = new c(), w = new c(), T = new c(), E = m(g ? 152 : 330, S, C), D = f(l, S, C, !1), O = E.material.uniforms, k = new a(14019327, 2.8);
	k.position.set(-2, 5, 2);
	let A = new a(16777215, 2.1);
	A.position.set(4, 3, -3);
	let j = new n(16777215, 58, 13), M = new o(12506623, 3417169, 1.25);
	l.add(E, M, j, k, A);
	let N = /* @__PURE__ */ new Set();
	d.traverse((e) => {
		if (e instanceof r) for (let t of [e.material].flat()) t instanceof i && /KeyLight|FillLight/.test(t.name) && N.add(t);
	});
	let P = 0, F = 0, I = 0, L = 0, R = 0, z = new s();
	function B() {
		let [e, t, n] = p[b?.dataset.tone ?? "builder"] ?? p.classic;
		w.set(e), T.set(t), O.season.value = n, P = 1, v();
	}
	if (B(), S.copy(w), C.copy(T), b) {
		let e = new MutationObserver(B);
		e.observe(b, {
			attributes: !0,
			attributeFilter: ["data-tone"]
		}), y.addEventListener("abort", () => e.disconnect());
	} else for (let t of e.querySelectorAll(".builder-subject")) {
		let e = () => {
			F = t.classList.contains("builder-scout") ? -1 : 1, P = .75;
		};
		t.addEventListener("pointerenter", e, { signal: y }), t.addEventListener("focus", e, { signal: y }), t.addEventListener("pointerleave", () => {
			F = 0;
		}, { signal: y }), t.addEventListener("blur", () => {
			F = 0;
		}, { signal: y });
	}
	let V = () => {
		R = t.clamp(window.scrollY / window.innerHeight, 0, 1);
	};
	return window.addEventListener("scroll", V, {
		signal: y,
		passive: !0
	}), V(), e.addEventListener("pointerdown", () => {
		P = 1;
	}, { signal: y }), y.addEventListener("abort", () => x?.style.removeProperty("transform")), (e, n) => {
		let r = e ? 1 - Math.exp(-e * 6) : 1;
		e || (P = 0);
		let i = Math.sin(Math.PI * P);
		P = Math.max(0, P - e * 1.25), S.lerp(w, r), C.lerp(T, r), z.lerp(h, r), L = e ? t.lerp(L, R, r) : 0, I = e ? t.lerp(I, F, r) : 0, u.fov = (b ? 18.7 : 21) + (e ? 1.5 * Math.exp(-n * 3) + .6 * i : 0) + L * 1.2 + Math.max(0, 1.85 - u.aspect) * 5, u.position.set(z.x * 1.5 + I * 1.1 + Math.sin(n * .23) * .42, 4.65 + z.y * .6 + L * 1.7, 20), u.lookAt(.3 * I, 2.1 + L * .12, 0), u.updateProjectionMatrix(), j.position.set(z.x * 4 + I * 3, 3.7, 1), j.color.copy(S), j.intensity = 44 + i * 45, A.color.copy(C);
		for (let e of N) e.emissive.copy(e.name.startsWith("KeyLight") ? S : C), e.color.copy(e.emissive).multiplyScalar(.32), e.emissiveIntensity = 1.38 + i * 1.4 + .12 * Math.sin(n * 1.5);
		O.clock.value = n, D(n), O.accent.value = i, O.size.value = _.domElement.height / 380, x && (x.style.transform = e ? `translate3d(${z.x * 6}px,${-z.y * 3 + Math.sin(n * 1.2) * 2}px,0)` : "");
	};
}
export { h as create };
