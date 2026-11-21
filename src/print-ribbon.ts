// A twisted strip printed behind the featured portrait. Sample its two surface
// tangents in the vertex shader so the same mesh works at every viewing angle.
const vertex = `
attribute vec2 samplePoint;
uniform vec2 tilt;
varying float lighting;
varying float silk;

vec3 surface(vec2 uv) {
  float t = uv.x, s = uv.y;
  float radius = 0.89 + 0.23 * s * cos(t * 0.5);
  vec3 p = vec3(radius * cos(t), radius * sin(t), 0.24 * s * sin(t * 0.5));
  float pitch = 0.99 + tilt.y * 0.08;
  vec3 turned = vec3(p.x, cos(pitch)*p.y - sin(pitch)*p.z, sin(pitch)*p.y + cos(pitch)*p.z);
  float roll = 0.36 + tilt.x * 0.065;
  return vec3(cos(roll)*turned.x - sin(roll)*turned.y, sin(roll)*turned.x + cos(roll)*turned.y, turned.z);
}
void main() {
  vec3 p = surface(samplePoint);
  vec3 u = surface(samplePoint + vec2(0.002, 0.0)) - p;
  vec3 v = surface(samplePoint + vec2(0.0, 0.002)) - p;
  vec3 normal = normalize(cross(u, v));
  lighting = abs(dot(normal, normalize(vec3(-0.4, 0.8, 0.45))));
  silk = samplePoint.y;
  gl_Position = vec4(p.x*1.20, p.y*1.37 - 0.035, -p.z*0.5, 1.0);
}`
const fragment = `
precision mediump float;
uniform vec3 pigment;
varying float lighting;
varying float silk;
void main() {
  float sheen = smoothstep(0.15, 0.93, lighting);
  float band = 0.026 * cos(silk*22.0);
  vec3 base = mix(pigment*0.48, pigment, 0.18 + 0.82*sheen);
  vec3 color = mix(base, vec3(0.98, 0.98, 0.88), 0.57*pow(lighting, 5.0) + band);
  gl_FragColor = vec4(color, 1.0);
}`
const pigments = [[.50, .61, .25], [.32, .53, .56], [.54, .42, .67]]
const divisions = 192

function shader(gl: WebGLRenderingContext, type: number, text: string) {
  const result = gl.createShader(type)
  if (!result) return null
  gl.shaderSource(result, text)
  gl.compileShader(result)
  if (gl.getShaderParameter(result, gl.COMPILE_STATUS)) return result
  gl.deleteShader(result)
  return null
}

function createPrint(gl: WebGLRenderingContext) {
  const program = gl.createProgram()
  if (!program) return null
  const vs = shader(gl, gl.VERTEX_SHADER, vertex)
  const fs = shader(gl, gl.FRAGMENT_SHADER, fragment)
  if (vs && fs) {
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
  }
  gl.deleteShader(vs)
  gl.deleteShader(fs)
  if (!vs || !fs || !gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }
  const buffer = gl.createBuffer()
  if (!buffer) { gl.deleteProgram(program); return null }
  const geometry = new Float32Array((divisions + 1) * 4)
  for (let i = 0; i <= divisions; i++) {
    const u = 2 * Math.PI * i / divisions
    geometry.set([u, -1, u, 1], i * 4)
  }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, geometry, gl.STATIC_DRAW)
  const points = gl.getAttribLocation(program, 'samplePoint')
  gl.enableVertexAttribArray(points)
  gl.vertexAttribPointer(points, 2, gl.FLOAT, false, 0, 0)
  gl.enable(gl.DEPTH_TEST)
  const color = gl.getUniformLocation(program, 'pigment')
  const tilt = gl.getUniformLocation(program, 'tilt')
  return {
    draw(rgb: number[], x: number, y: number) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
      gl.uniform3f(color, rgb[0], rgb[1], rgb[2])
      gl.uniform2f(tilt, x, y)
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, (divisions + 1) * 2)
    },
    dispose() { gl.deleteBuffer(buffer); gl.deleteProgram(program) },
  }
}

export function attachRibbon(canvas: HTMLCanvasElement) {
  const surface = canvas.parentElement!
  const fine = matchMedia('(hover: hover) and (pointer: fine)')
  const systemStill = matchMedia('(prefers-reduced-motion: reduce)')
  let resource: ReturnType<typeof createPrint> = null
  let available = true, visible = false, frame = 0
  let width = 0, height = 0, x = 0, y = 0, rgb = pigments[0]
  function canMove() {
    return !systemStill.matches && (window.MiguExperience?.enabled() ?? !document.body.classList.contains('motion-off'))
  }
  function requestDraw() {
    if (!visible || document.hidden || !available || frame || !width || !height) return
    frame = requestAnimationFrame(() => {
      frame = 0
      if (!visible || document.hidden || !available) return
      const dpr = Math.min(devicePixelRatio || 1, 1.5)
      const w = Math.max(1, Math.round(width * dpr)), h = Math.max(1, Math.round(height * dpr))
      if (canvas.width !== w) canvas.width = w
      if (canvas.height !== h) canvas.height = h
      if (!resource) {
        const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' })
        resource = gl && createPrint(gl)
        if (!resource) { available = false; return }
      }
      resource.draw(rgb, x, y)
      canvas.dataset.drawn = ''
    })
  }
  function resetTilt() { x = 0; y = 0; requestDraw() }
  surface.addEventListener('pointermove', event => {
    if (!visible || document.hidden || !available || !fine.matches || !canMove() || event.pointerType === 'touch' || !width || !height) return
    x = 2 * event.offsetX / width - 1
    y = 1 - 2 * event.offsetY / height
    requestDraw()
  })
  surface.addEventListener('pointerleave', resetTilt)
  document.addEventListener('migu:motion', resetTilt)
  systemStill.addEventListener('change', resetTilt)
  document.addEventListener('visibilitychange', requestDraw)
  const sizes = new ResizeObserver(([entry]) => {
    width = entry.contentRect.width
    height = entry.contentRect.height
    requestDraw()
  })
  sizes.observe(surface)
  const visibility = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    requestDraw()
  })
  visibility.observe(surface)
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault()
    available = false
    resource = null
    delete canvas.dataset.drawn
  })
  canvas.addEventListener('webglcontextrestored', () => { available = true; requestDraw() })
  window.addEventListener('pagehide', () => {
    cancelAnimationFrame(frame)
    frame = 0
    resource?.dispose()
    resource = null
    delete canvas.dataset.drawn
    sizes.disconnect()
    visibility.disconnect()
    visible = false
  })
  window.addEventListener('pageshow', event => {
    if (event.persisted) { sizes.observe(surface); visibility.observe(surface) }
  })
  return {
    select(index: number, miku: boolean) {
      rgb = miku ? [.32, .59, .56] : pigments[index % pigments.length]
      resetTilt()
    },
  }
}
