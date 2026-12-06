import { R as e, Z as t, st as n } from "./three.module-DOBo3XaL.js";
// src/stage-lights.ts
function r(r, i, a, o) {
	let s = { value: 0 }, c = new t(o ? 8.6 : 10, o ? 6.9 : 6), l = (e, t) => new n({
		transparent: !0,
		depthWrite: !1,
		blending: 2,
		uniforms: {
			tint: { value: e },
			side: { value: t },
			time: s,
			court: { value: Number(o) }
		},
		vertexShader: "\n      varying vec2 vUv;\n      void main(){\n        vUv = uv;\n        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);\n      }",
		fragmentShader: "\n      uniform vec3 tint;\n      uniform float side, time, court;\n      varying vec2 vUv;\n      void main() {\n        vec2 uv = vec2((vUv.x-.5)*side, vUv.y);\n        float sway = .075*sin(time*.43 + side);\n        float h = 1. - uv.y;\n        float x = uv.x - .26 + (.40+sway)*h;\n        float beam = exp(-pow(abs(x)/(.046+.15*h),2.))*.21;\n        float edge = x + .14 - .08*h;\n        beam += exp(-pow(abs(edge)/(.011+.04*h),2.))*.15;\n        vec2 d = vec2(uv.x,uv.y-.31);\n        float glow = exp(-dot(d,d)*11.)*.23;\n        float fade = smoothstep(0.,.19,uv.y)*(1.-smoothstep(.80,1.,uv.y))\n                   * (1.-smoothstep(.32,.50,abs(uv.x)));\n        gl_FragColor = vec4(tint, (beam + glow) * fade * mix(.78,1.,court));\n      }"
	});
	for (let t of [-1, 1]) {
		let n = new e(c, l(t < 0 ? i : a, t));
		n.position.set(t * (o ? 3.95 : 5.45), o ? 1.85 : 2.25, o ? -4.4 : -.5), r.add(n);
	}
	return (e) => {
		s.value = e;
	};
}
export { r as t };
