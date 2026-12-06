import { $ as e, I as t, Q as n, R as r, V as i, f as a, g as o, ht as s, l as c, m as l, o as u, s as d, st as f } from "./three.module-DOBo3XaL.js";
import { t as p } from "./stage-lights-CBch2dwq.js";
// src/arena.ts
var m = {
	Normal: 16774607,
	Fire: 16736825,
	Water: 4509695,
	Grass: 10747496,
	Electric: 16768816,
	Flying: 11400703,
	Ice: 7274495,
	Steel: 12245247,
	Ground: 16759403,
	Rock: 14794129,
	Poison: 13073151,
	Ghost: 8670207,
	Psychic: 16738763,
	Dragon: 10324991,
	Bug: 14216273,
	Fighting: 16748647,
	Fairy: 16752342,
	Dark: 8811500
};
function h(t) {
	let n = new d(), r = new Float32Array(t * 3);
	for (let e = 0; e < t; e++) r.set([
		e / t,
		e * .61803399 % 1,
		e * .38139 % 1
	], e * 3);
	n.setAttribute("position", new u(r, 3));
	let i = {
		source: { value: new s() },
		travel: { value: new s() },
		tint: { value: new c() },
		age: { value: 1 },
		aspect: { value: 1 },
		size: { value: 1 },
		mode: { value: 0 }
	}, a = new f({
		uniforms: i,
		depthTest: !1,
		depthWrite: !1,
		transparent: !0,
		blending: 2,
		vertexShader: "\n      uniform vec2 source, travel;\n      uniform float age, aspect, size, mode;\n      varying float fade;\n      void main() {\n        float phase = position.x;\n        float angle = position.y * 6.28318;\n        float energy = position.z;\n        float hit = clamp((age - .44) / .56, 0., 1.);\n        float s = clamp(age / .44 - phase * .32, 0., 1.);\n        vec2 direction = vec2(cos(angle), sin(angle));\n        vec2 spread = vec2(1. / aspect, 1.);\n        vec2 arc = vec2(0., sin(s * 3.14159) * .12);\n        if (mode == 1.) {\n          arc.y = sin(s * 28.) * .034 + sin(s * 53.) * .015;\n        } else if (mode == 2.) {\n          arc.y *= 1.45;\n          arc.y += .05 * sin(17. * s + angle);\n        } else if (mode == 3.) {\n          arc.y += sin(angle) * phase * .15;\n        }\n        vec2 trail = source + s * travel + arc + direction * spread * energy * phase * .062;\n        vec2 burst = source + travel + direction * spread * sqrt(hit) * (.1 + .36 * energy);\n        burst.y -= hit * hit * .145;\n        vec2 point = mix(trail, burst, smoothstep(0., .24, hit));\n        gl_Position = vec4(point * 2. - 1., 0., 1.);\n        gl_PointSize = size * (2. + 10. * energy) * (1. - hit * .62);\n        fade = smoothstep(.0, .1, age) * (1. - smoothstep(.16, 1., hit)) * (.85 - .49 * phase);\n      }",
		fragmentShader: "\n      uniform vec3 tint;\n      varying float fade;\n      void main() {\n        float d = length(gl_PointCoord - .5) * 2.;\n        float strength = 1. - smoothstep(.04, 1., d);\n        gl_FragColor = vec4(mix(tint, vec3(1.), .68 * pow(strength, 6.)), fade * strength);\n      }"
	}), o = new e(n, a);
	return o.frustumCulled = !1, o.renderOrder = 5, o.visible = !1, {
		particles: o,
		uniforms: i
	};
}
function g(t) {
	let n = new Float32Array(t * 3);
	for (let e = 0; e < t; e++) n.set([
		e * .61803 % 1 * 19 - 9.5,
		e * .93722 % 1,
		e * .21451 % 1 * 9 - 6
	], e * 3);
	let r = new d();
	r.setAttribute("position", new u(n, 3));
	let i = {
		clock: { value: 0 },
		speed: { value: .06 },
		tint: { value: new c() },
		rain: { value: 0 },
		size: { value: 1 }
	}, a = new f({
		transparent: !0,
		blending: 2,
		depthWrite: !1,
		uniforms: i,
		vertexShader: "\n      uniform float clock, speed, rain, size;\n      varying float opacity;\n      void main() {\n        vec3 p = position;\n        float h = fract(p.y - clock * speed);\n        p.y = h * 7.;\n        p.x += .25 * sin(position.z + clock * .88) + rain * h * 1.2;\n        opacity = .63 * sin(h * 3.14159);\n        gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);\n        gl_PointSize = size * (3. + rain * 6.) * (1. + .14 * p.z);\n      }",
		fragmentShader: "\n      varying float opacity;\n      uniform vec3 tint;\n      uniform float rain;\n      void main() {\n        vec2 q = gl_PointCoord - .5;\n        q.x = (q.x + rain * .18 * q.y) * (1. + rain * 5.);\n        gl_FragColor = vec4(tint, opacity * (1. - smoothstep(.12, .5, length(q))));\n      }"
	}), o = new e(r, a);
	return o.frustumCulled = !1, {
		particles: o,
		uniforms: i
	};
}
function _({ scene: e, model: s, camera: u, low: d, host: f, pointer: _, signal: v, renderer: y, invalidate: b }) {
	let x = f.querySelector("#field"), S = new l(1253964, .028);
	e.fog = S, e.background = new c(792118);
	let C = new o(10669567, 6635917, 1.55), w = new a(14215935, 2.2);
	w.position.set(-3, 9, 4);
	let T = new n(16777215, 0, 7, 2), E = new c(), D = new c(), O = p(e, E, D, !0), k = [E, D].map((e, t) => {
		let r = new n(e, 14, 5.4);
		return r.position.set(t ? 3.27 : -3.27, 1.6, -.4), r;
	});
	e.add(...k);
	let A = h(d ? 95 : 205), j = g(d ? 142 : 365);
	e.add(C, w, T, A.particles, j.particles);
	let M = /* @__PURE__ */ new Map();
	s.traverse((e) => {
		if (!(e instanceof r)) return;
		let t = e.material;
		t instanceof i && M.set(t.name, t);
	});
	function N() {
		let e = getComputedStyle(x);
		for (let t of ["Home", "Away"]) {
			let n = e.getPropertyValue("--arena-" + t.toLowerCase()).trim(), r = M.get(t);
			if (r && n) {
				let e = t === "Home" ? E : D;
				e.setStyle(n), k[t === "Home" ? 0 : 1].color.copy(e), r.emissive.copy(e).multiply(e), r.emissiveIntensity = 1.45, r.color.copy(e).multiplyScalar(.16), r.toneMapped = !1;
			}
		}
		let t = x.dataset.weather || "", n = ["raindance", "primordialsea"].includes(t), r = ["snow", "hail"].includes(t), i = t === "sandstorm";
		j.particles.visible = n || r || i, j.uniforms.speed.value = n ? .87 : r ? .13 : -.21, j.uniforms.rain.value = +!!n, j.uniforms.tint.value.set(n ? 8899583 : r ? 15663103 : 16757615);
		let a = e.getPropertyValue("--weather-light").trim() || "#a2cdff", o = e.getPropertyValue("--terrain-light").trim() || "#65418d";
		C.color.setStyle(a), C.groundColor.setStyle(o), S.color.set(1253964).lerp(C.color, t ? .18 : .012), b();
	}
	let P = .64;
	function F() {
		let e = f.getBoundingClientRect(), n = x.querySelector(".fighter-art")?.getBoundingClientRect();
		e.height && (P = n ? t.clamp((n.bottom - n.height * .07 - e.top) / e.height, .43, .74) : .72, b());
	}
	let I = new ResizeObserver(F);
	I.observe(f), I.observe(x), v.addEventListener("abort", () => I.disconnect(), { once: !0 }), document.addEventListener("migu:theme", N, { signal: v }), f.addEventListener("migu:arena-turn", () => {
		A.uniforms.age.value = 1, F(), N();
	}, { signal: v }), f.addEventListener("migu:arena-hit", (e) => {
		let { x: t, y: n, dx: r, dy: i, type: a } = e.detail, o = A.uniforms;
		o.source.value.set(t, n), o.travel.value.set(r, i), o.tint.value.set(m[a] ?? 15400959), o.mode.value = a === "Electric" ? 1 : [
			"Water",
			"Ice",
			"Flying"
		].includes(a) ? 2 : ["Fire", "Dragon"].includes(a) ? 3 : 0, o.age.value = 0, T.color.copy(o.tint.value), T.position.set((t + r - .5) * 12.5, 1.1, 0), b();
	}, { signal: v }), N(), F();
	let L = 0;
	return (e, n) => {
		let r = A.uniforms, i = !e && !n;
		O(n), r.age.value = i ? 1 : Math.min(1, r.age.value + e / .72), r.aspect.value = u.aspect, r.size.value = y.getPixelRatio();
		let a = Math.exp(-(((r.age.value - .48) * 8) ** 2));
		T.intensity = a * 21, A.particles.visible = r.age.value < 1, j.uniforms.clock.value = n, j.uniforms.size.value = r.size.value;
		let o = i ? 0 : Math.exp(-n * 2.55);
		L = i ? 0 : t.damp(L, _.x * .72, 4, e), u.position.set(L - 2.15 * o, 3.68 + 3.4 * o + a * .18, 13.25 - a * .62), u.lookAt(0, 0, 0), u.fov = t.radToDeg(2 * Math.atan(6.3 / (13.75 * u.aspect))), u.setViewOffset(u.aspect, 1, 0, .5 - P, u.aspect, 1);
	};
}
export { _ as create };
