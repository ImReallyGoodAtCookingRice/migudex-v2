// src/print-ribbon.ts
var e = [
	[
		.5,
		.61,
		.25
	],
	[
		.32,
		.53,
		.56
	],
	[
		.54,
		.42,
		.67
	]
], t = 192;
function n(e, t, n) {
	let r = e.createShader(t);
	return r ? (e.shaderSource(r, n), e.compileShader(r), e.getShaderParameter(r, e.COMPILE_STATUS) ? r : (e.deleteShader(r), null)) : null;
}
function r(e) {
	let r = e.createProgram();
	if (!r) return null;
	let i = n(e, e.VERTEX_SHADER, "\nattribute vec2 samplePoint;\nuniform vec2 tilt;\nvarying float lighting;\nvarying float silk;\n\nvec3 surface(vec2 uv) {\n  float t = uv.x, s = uv.y;\n  float radius = 0.89 + 0.23 * s * cos(t * 0.5);\n  vec3 p = vec3(radius * cos(t), radius * sin(t), 0.24 * s * sin(t * 0.5));\n  float pitch = 0.99 + tilt.y * 0.08;\n  vec3 turned = vec3(p.x, cos(pitch)*p.y - sin(pitch)*p.z, sin(pitch)*p.y + cos(pitch)*p.z);\n  float roll = 0.36 + tilt.x * 0.065;\n  return vec3(cos(roll)*turned.x - sin(roll)*turned.y, sin(roll)*turned.x + cos(roll)*turned.y, turned.z);\n}\nvoid main() {\n  vec3 p = surface(samplePoint);\n  vec3 u = surface(samplePoint + vec2(0.002, 0.0)) - p;\n  vec3 v = surface(samplePoint + vec2(0.0, 0.002)) - p;\n  vec3 normal = normalize(cross(u, v));\n  lighting = abs(dot(normal, normalize(vec3(-0.4, 0.8, 0.45))));\n  silk = samplePoint.y;\n  gl_Position = vec4(p.x*1.20, p.y*1.37 - 0.035, -p.z*0.5, 1.0);\n}"), a = n(e, e.FRAGMENT_SHADER, "\nprecision mediump float;\nuniform vec3 pigment;\nvarying float lighting;\nvarying float silk;\nvoid main() {\n  float sheen = smoothstep(0.15, 0.93, lighting);\n  float band = 0.026 * cos(silk*22.0);\n  vec3 base = mix(pigment*0.48, pigment, 0.18 + 0.82*sheen);\n  vec3 color = mix(base, vec3(0.98, 0.98, 0.88), 0.57*pow(lighting, 5.0) + band);\n  gl_FragColor = vec4(color, 1.0);\n}");
	if (i && a && (e.attachShader(r, i), e.attachShader(r, a), e.linkProgram(r)), e.deleteShader(i), e.deleteShader(a), !i || !a || !e.getProgramParameter(r, e.LINK_STATUS)) return e.deleteProgram(r), null;
	let o = e.createBuffer();
	if (!o) return e.deleteProgram(r), null;
	let s = /* @__PURE__ */ new Float32Array(772);
	for (let e = 0; e <= t; e++) {
		let n = 2 * Math.PI * e / t;
		s.set([
			n,
			-1,
			n,
			1
		], e * 4);
	}
	e.useProgram(r), e.bindBuffer(e.ARRAY_BUFFER, o), e.bufferData(e.ARRAY_BUFFER, s, e.STATIC_DRAW);
	let c = e.getAttribLocation(r, "samplePoint");
	e.enableVertexAttribArray(c), e.vertexAttribPointer(c, 2, e.FLOAT, !1, 0, 0), e.enable(e.DEPTH_TEST);
	let l = e.getUniformLocation(r, "pigment"), u = e.getUniformLocation(r, "tilt");
	return {
		draw(t, n, r) {
			e.viewport(0, 0, e.drawingBufferWidth, e.drawingBufferHeight), e.clearColor(0, 0, 0, 0), e.clear(e.COLOR_BUFFER_BIT | e.DEPTH_BUFFER_BIT), e.uniform3f(l, t[0], t[1], t[2]), e.uniform2f(u, n, r), e.drawArrays(e.TRIANGLE_STRIP, 0, 386);
		},
		dispose() {
			e.deleteBuffer(o), e.deleteProgram(r);
		}
	};
}
function i(t) {
	let n = t.parentElement, i = matchMedia("(hover: hover) and (pointer: fine)"), a = matchMedia("(prefers-reduced-motion: reduce)"), o = null, s = !0, c = !1, l = 0, u = 0, d = 0, f = 0, p = 0, m = e[0];
	function h() {
		return !a.matches && (window.MiguExperience?.enabled() ?? !document.body.classList.contains("motion-off"));
	}
	function g() {
		c && !document.hidden && s && !l && u && d && (l = requestAnimationFrame(() => {
			if (l = 0, !c || document.hidden || !s) return;
			let e = Math.min(devicePixelRatio || 1, 1.5), n = Math.max(1, Math.round(u * e)), i = Math.max(1, Math.round(d * e));
			if (t.width !== n && (t.width = n), t.height !== i && (t.height = i), !o) {
				let e = t.getContext("webgl", {
					alpha: !0,
					antialias: !0,
					powerPreference: "low-power"
				});
				if (o = e && r(e), !o) {
					s = !1;
					return;
				}
			}
			o.draw(m, f, p), t.dataset.drawn = "";
		}));
	}
	function _() {
		f = 0, p = 0, g();
	}
	n.addEventListener("pointermove", (e) => {
		c && !document.hidden && s && i.matches && h() && e.pointerType !== "touch" && u && d && (f = 2 * e.offsetX / u - 1, p = 1 - 2 * e.offsetY / d, g());
	}), n.addEventListener("pointerleave", _), document.addEventListener("migu:motion", _), a.addEventListener("change", _), document.addEventListener("visibilitychange", g);
	let v = new ResizeObserver(([e]) => {
		u = e.contentRect.width, d = e.contentRect.height, g();
	});
	v.observe(n);
	let y = new IntersectionObserver(([e]) => {
		c = e.isIntersecting, g();
	});
	return y.observe(n), t.addEventListener("webglcontextlost", (e) => {
		e.preventDefault(), s = !1, o = null, delete t.dataset.drawn;
	}), t.addEventListener("webglcontextrestored", () => {
		s = !0, g();
	}), window.addEventListener("pagehide", () => {
		cancelAnimationFrame(l), l = 0, o?.dispose(), o = null, delete t.dataset.drawn, v.disconnect(), y.disconnect(), c = !1;
	}), window.addEventListener("pageshow", (e) => {
		e.persisted && (v.observe(n), y.observe(n));
	}), { select(t, n) {
		m = n ? [
			.32,
			.59,
			.56
		] : e[t % e.length], _();
	} };
}
// src/creative-stage.ts
var a = [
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
], o = [
	"Classic",
	"Sakura",
	"Snow",
	"Night"
], s = o.map((e, t) => ({
	name: e + " Miku",
	descriptor: "Studio scenery",
	index: "0" + (t + 1),
	image: "assets/miku/stage-" + e.toLowerCase() + ".webp",
	href: "pokedex.html#miku-studio"
}));
function c() {
	try {
		let e = JSON.parse(localStorage.getItem("migudex-settings") || "{}")?.scene;
		return Math.max(0, o.findIndex((t) => t.toLowerCase() === e));
	} catch {
		return 0;
	}
}
function l(e) {
	let t = e.querySelector(".plate-image"), n = e.querySelector(".plate-name"), r = e.querySelector(".plate-types"), o = e.querySelector(".plate-index"), l = e.querySelector(".plate-catalog"), u = e.querySelector(".plate-open"), d = e.querySelector(".plate-steps"), f = e.querySelector(".plate-ribbon"), p = "ResizeObserver" in window && "IntersectionObserver" in window ? i(f) : null, m = document.body.classList.contains("miku-colors"), h = m ? c() : 0, g = 0;
	function _(i = !1) {
		let c = (m ? s : a)[h];
		e.toggleAttribute("data-miku", m), e.setAttribute("aria-label", m ? "Featured Miku studio scene" : "Featured Pokémon"), n.textContent = c.name, r.textContent = c.descriptor, t.alt = c.name, t.getAttribute("src") !== c.image && (t.src = c.image), o.textContent = c.index;
		let d = document.createElement("b");
		d.textContent = m ? c.index + " / 04" : "№ " + c.index.padStart(4, "0"), l.replaceChildren(m ? "Studio scene " : "National Pokédex ", d), u.href = c.href, u.textContent = m ? "Open studio ↗" : "View builds ↗", u.setAttribute("aria-label", m ? "Open Miku studio" : "View builds for " + c.name), p?.select(h, m), i && window.MiguExperience?.preview(t, [{
			opacity: .55,
			transform: "translateY(5px)"
		}, {
			opacity: 1,
			transform: "translateY(0)"
		}], {
			duration: 200,
			easing: "cubic-bezier(.2,.8,.2,1)"
		});
	}
	d.addEventListener("click", (e) => {
		let t = e.target instanceof Element && e.target.closest("button[data-plate-step]");
		if (!t) return;
		let n = m ? s.length : a.length;
		h = (h + Number(t.dataset.plateStep) + n) % n, m || (g = h), _(!0);
	}), document.addEventListener("migu:theme", () => {
		let e = document.body.classList.contains("miku-colors");
		e !== m && (m = e, h = m ? c() : g, _());
	}), _(), d.hidden = !1;
}
var u = document.getElementById("feature-plate");
u && l(u);
