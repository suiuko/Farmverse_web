// Display meshes are loaded one site at a time. The static render is also
// available when the browser does not support WebGL or gzip decompression.
function createViewer(container) {
  const canvas = container.querySelector('canvas');
  const still = container.querySelector('img');
  let gl, program, length, diameter, dragging, pending, current;
  let zoom = 1, yaw = 0, pitch = 0;
  const buffers = {};
  const plus = document.querySelector('#zoom-in');
  const minus = document.querySelector('#zoom-out');

  function shader(type, code) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, code);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
    gl.deleteShader(shader);
  }

  function initialize() {
    gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
    if (!gl) throw new Error('WebGL unavailable');
    program = gl.createProgram();
    shader(gl.VERTEX_SHADER, `#version 300 es
      in vec3 position;
      in vec3 color;
      out vec3 tint;
      uniform vec2 orbit;
      uniform vec3 scale;
      void main() {
        float c = cos(orbit.x), s = sin(orbit.x);
        float t = cos(orbit.y), u = sin(orbit.y);
        vec2 p = mat2(c, s, -s, c) * position.xy;
        vec3 view = vec3(p.x, p.y*u + position.z*t, p.y*t - position.z*u);
        gl_Position = vec4(view*scale, 1.);
        tint = color;
      }`);
    shader(gl.FRAGMENT_SHADER, `#version 300 es
      precision mediump float;
      in vec3 tint;
      out vec4 pixel;
      void main() { pixel = vec4(tint, 1.); }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('WebGL unavailable');
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    for (const name of ['position', 'color', 'index']) buffers[name] = gl.createBuffer();
  }

  function draw() {
    if (!length || !gl || gl.isContextLost()) return;
    const ratio = Math.min(devicePixelRatio, 2);
    const width = Math.round(canvas.clientWidth * ratio);
    const height = Math.round(canvas.clientHeight * ratio);
    if (!width || !height) return;
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
      gl.viewport(0, 0, width, height);
    }
    const scale = zoom * 1.8 * Math.min(width, height / .76) / diameter;
    gl.uniform2f(gl.getUniformLocation(program, 'orbit'), yaw, pitch);
    gl.uniform3f(gl.getUniformLocation(program, 'scale'), scale / width, scale / height, 1 / diameter);
    gl.clear(gl.DEPTH_BUFFER_BIT | gl.COLOR_BUFFER_BIT);
    gl.drawElements(gl.TRIANGLES, length, gl.UNSIGNED_INT, 0);
    plus.disabled = zoom >= 2.4;
    minus.disabled = zoom <= .75;
  }

  function reset() {
    zoom = 1;
    yaw = -.49;
    pitch = .68;
    draw();
  }
  function changeZoom(factor) {
    zoom = Math.max(.75, Math.min(2.4, zoom * factor));
    draw();
  }
  function turn(x, y) {
    yaw += x;
    pitch = Math.min(1.45, Math.max(.24, pitch + y));
    draw();
  }
  plus.onclick = () => changeZoom(1.2);
  minus.onclick = () => changeZoom(1 / 1.2);
  document.querySelector('#reset').onclick = reset;
  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    dragging = {x:e.clientX, y:e.clientY};
  };
  canvas.onlostpointercapture = () => { dragging = null; };
  canvas.onpointermove = e => {
    if (!dragging || !e.isPrimary) return;
    turn((e.clientX - dragging.x) * .009, (e.clientY - dragging.y) * .006);
    dragging = {x:e.clientX, y:e.clientY};
  };
  canvas.onkeydown = e => {
    const actions = {ArrowLeft:()=>turn(-.16,0),ArrowRight:()=>turn(.16,0),
      ArrowUp:()=>turn(0,.1),ArrowDown:()=>turn(0,-.1),'+':plus.onclick,'-':minus.onclick,Home:reset};
    if (Object.hasOwn(actions, e.key)) {
      e.preventDefault();
      actions[e.key]();
    }
  };
  new ResizeObserver(draw).observe(canvas);

  async function unpack(encoded, Type) {
    const raw = Uint8Array.from(atob(encoded), c => c.charCodeAt(0));
    const stream = new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'));
    return new Type(await new Response(stream).arrayBuffer());
  }
  async function readTile(id) {
    if (!FarmAtlas.tiles[id]) {
      await new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'assets/farms/' + id + '.js';
        script.onload = resolve;
        script.onerror = reject;
        document.head.appendChild(script);
      });
    }
    const {points, colors, triangles} = FarmAtlas.tiles[id];
    const [delta, rgb, indices] = await Promise.all([
      unpack(points, Int16Array), unpack(colors, Uint8Array), unpack(triangles, Uint32Array)
    ]);
    // Each coordinate axis is delta coded in decimetres, then interleaved here.
    const xyz = new Float32Array(delta.length);
    const n = xyz.length / 3;
    for (let axis = 0; axis < 3; axis++) {
      let sum = 0;
      for (let i = 0; i < n; i++) xyz[3*i + axis] = (sum += delta[axis*n + i]) / 10;
    }
    for (let i = 1; i < indices.length; i++) indices[i] += indices[i-1];
    return {xyz, rgb, indices};
  }
  function attribute(name, array, type, normalized) {
    const loc = gl.getAttribLocation(program, name);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffers[name]);
    gl.bufferData(gl.ARRAY_BUFFER, array, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 3, type, normalized, 0, 0);
  }
  function fallback() {
    length = 0;
    container.classList.remove('ready');
    container.classList.add('static');
  }
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); fallback(); });
  canvas.addEventListener('webglcontextrestored', () => { program = null; load(current); });

  async function load(site) {
    current = site;
    const request = pending = Symbol();
    still.src = 'assets/farms/' + site.id + '.webp';
    still.alt = site.name;
    fallback();
    if (!window.DecompressionStream) return;
    try {
      if (!program) initialize();
      const {xyz, rgb, indices} = await readTile(site.id);
      if (pending !== request || gl.isContextLost()) return;
      attribute('position', xyz, gl.FLOAT, false);
      attribute('color', rgb, gl.UNSIGNED_BYTE, true);
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers.index);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      diameter = Math.hypot(...site.size);
      length = indices.length;
      container.classList.remove('static');
      container.classList.add('ready');
      reset();
    } catch {
      if (pending === request) fallback();
    }
  }
  return load;
}
