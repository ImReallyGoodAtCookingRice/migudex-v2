import { AdditiveBlending, Color, Mesh, PlaneGeometry, Scene, ShaderMaterial } from 'three'

// Paired light shafts sit in world space. Analytic falloff keeps the glow within
// each quad and avoids a full-size bloom target or a postprocessing pass.
export function stageLights(scene: Scene, left: Color, right: Color, arena: boolean) {
  const time = {value: 0}
  const shape = new PlaneGeometry(arena ? 8.6 : 10, arena ? 6.9 : 6)
  const material = (tint: Color, side: number) => new ShaderMaterial({
    transparent: true, depthWrite: false, blending: AdditiveBlending,
    uniforms: {tint: {value: tint}, side: {value: side}, time, court: {value: Number(arena)}},
    vertexShader: `
      varying vec2 vUv;
      void main(){
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `
      uniform vec3 tint;
      uniform float side, time, court;
      varying vec2 vUv;
      void main() {
        vec2 uv = vec2((vUv.x-.5)*side, vUv.y);
        float sway = .075*sin(time*.43 + side);
        float h = 1. - uv.y;
        float x = uv.x - .26 + (.40+sway)*h;
        float beam = exp(-pow(abs(x)/(.046+.15*h),2.))*.21;
        float edge = x + .14 - .08*h;
        beam += exp(-pow(abs(edge)/(.011+.04*h),2.))*.15;
        vec2 d = vec2(uv.x,uv.y-.31);
        float glow = exp(-dot(d,d)*11.)*.23;
        float fade = smoothstep(0.,.19,uv.y)*(1.-smoothstep(.80,1.,uv.y))
                   * (1.-smoothstep(.32,.50,abs(uv.x)));
        gl_FragColor = vec4(tint, (beam + glow) * fade * mix(.78,1.,court));
      }`,
  })
  for (const side of [-1,1]) {
    const plane = new Mesh(shape,material(side < 0 ? left : right,side))
    plane.position.set(side * (arena ? 3.95 : 5.45), arena ? 1.85 : 2.25, arena ? -4.4 : -.5)
    scene.add(plane)
  }
  return (seconds: number) => { time.value = seconds }
}
