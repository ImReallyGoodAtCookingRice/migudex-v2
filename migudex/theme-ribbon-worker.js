/* Render a small light field once per palette, away from clicks and scrolling. */
self.onmessage = ({data: miku}) => {
  let gl;
  try {
    const canvas = new OffscreenCanvas(480, 240);
    gl = canvas.getContext("webgl", {alpha: true, antialias: false, premultipliedAlpha: false, depth: false});
    if (!gl) throw Error("No worker WebGL");
    function shader(type, source) {
      const handle = gl.createShader(type);
      gl.shaderSource(handle, source);
      gl.compileShader(handle);
      if (!gl.getShaderParameter(handle, gl.COMPILE_STATUS)) throw Error("Shader unavailable");
      return handle;
    }
    const program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, `
      attribute vec2 position;
      varying vec2 uv;
      void main(){ uv = position * .5 + .5; gl_Position = vec4(position, 0., 1.); }`));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, `
      precision mediump float;
      varying vec2 uv;
      uniform vec3 cool;
      uniform vec3 warm;
      void main() {
        float x = uv.x * 1.25;
        float path = .18 + .55*x + .20*sin(5.6*x - .8);
        float fold = uv.y - path;
        float veil = exp(-abs(fold)*8.);
        float edge = exp(-abs(fold - .024*sin(x*16.))*78.);
        float echo = exp(-abs(fold + .11*sin(3.7*x+.3))*41.);
        float light = (.44*veil + .48*edge + .25*echo)
                    * smoothstep(0., .17, uv.x) * (1.-smoothstep(.78, 1., uv.x))
                    * smoothstep(0., .12, uv.y) * (1.-smoothstep(.85, 1., uv.y));
        gl_FragColor = vec4(mix(cool, warm, smoothstep(-.09,.12,fold)), min(light, .78));
      }`));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error("No shader program");
    gl.useProgram(program);
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 3,-1, -1,3]), gl.STATIC_DRAW);
    const position = gl.getAttribLocation(program, "position");
    gl.enableVertexAttribArray(position);
    gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
    gl.uniform3fv(gl.getUniformLocation(program, "cool"), miku ? [.16,.95,.86] : [1.,.50,.20]);
    gl.uniform3fv(gl.getUniformLocation(program, "warm"), miku ? [.98,.54,.83] : [1.,.88,.62]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    const bitmap = canvas.transferToImageBitmap();
    self.postMessage(bitmap, [bitmap]);
  } catch { self.postMessage(null); }
  finally { gl?.getExtension("WEBGL_lose_context")?.loseContext(); self.close(); }
};
