// Meshes are only requested when a visitor opens a particular object.
const FarmMeshes = Object.create(null);
const meshLoads = new Map();

function meshFor(id) {
  if (!meshLoads.has(id)) {
    meshLoads.set(id, new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = 'assets/models/' + id + '.js';
      script.onload = () => resolve(FarmMeshes[id]);
      script.onerror = () => { meshLoads.delete(id); reject(Error(id)); };
      document.head.append(script);
    }));
  }
  return meshLoads.get(id);
}

function createModelViewer(panel) {
  const canvas = panel.querySelector('canvas'), still = panel.querySelector('img');
  let gl, program, points, elements, request, current, start;
  let batches = [], textures = new Map();
  let yaw, pitch, zoom;
  const uniforms = {};

  function init() {
    gl = canvas.getContext('webgl2', {alpha:true, antialias:true});
    if (!gl || gl.isContextLost()) throw Error('No WebGL');
    program = gl.createProgram();
    function attach(type, code) {
      const shader = gl.createShader(type);
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
      gl.attachShader(program, shader);
      gl.deleteShader(shader);
    }
    attach(gl.VERTEX_SHADER, `#version 300 es
      layout(location=0) in vec3 position;
      layout(location=1) in vec3 normal;
      layout(location=2) in vec2 st;
      layout(location=3) in vec3 color;
      uniform vec2 angles, scale;
      uniform float tile;
      out vec3 tint, n;
      out vec2 uv;
      vec3 view(vec3 p) {
        vec2 c = cos(angles), s = sin(angles);
        vec2 v = mat2(c.x, s.x, -s.x, c.x) * p.xy;
        return vec3(v.x, v.y*s.y + p.z*c.y, v.y*c.y - p.z*s.y);
      }
      void main() {
        vec3 p = view(position);
        gl_Position = vec4(p.xy*scale, p.z*.95, 1.);
        n = view(normal);
        tint = color;
        uv = st*tile;
      }`);
    attach(gl.FRAGMENT_SHADER, `#version 300 es
      precision highp float;
      in vec3 n, tint;
      in vec2 uv;
      uniform sampler2D diffuse, mask;
      uniform int mode;
      out vec4 pixel;
      void main() {
        if(mode==2 && texture(mask,uv).r < .45) discard;
        vec3 base = mode>0 ? texture(diffuse,uv).rgb : pow(tint,vec3(.4545));
        vec3 norm = normalize(n+vec3(1.e-6));
        if (mode==2 && norm.z>0.) norm=-norm;
        float key = max(0., dot(norm,normalize(vec3(-.5,.75,-.65))));
        float fill = max(0., dot(norm,normalize(vec3(.8,.45,.2))));
        float light = .68+.43*key+.22*fill+.07*norm.y;
        float rim = pow(1.-abs(norm.z),3.)*.052;
        pixel = vec4(base*light+vec3(rim),1.);
      }`);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
    gl.useProgram(program);
    gl.enable(gl.DEPTH_TEST);
    gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
    points = gl.createBuffer();
    elements = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, points);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, elements);
    // 11 signed 16-bit components per vertex, in build_library.py order.
    for (const [loc, count, offset] of [[0,3,0], [1,3,6], [2,2,12], [3,3,16]]) {
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, count, gl.SHORT, true, 22, offset);
    }
    for (const name of ['angles','scale','tile','mode','diffuse','mask']) {
      uniforms[name] = gl.getUniformLocation(program, name);
    }
    gl.uniform1i(uniforms.diffuse, 0);
    gl.uniform1i(uniforms.mask, 1);
  }

  function draw() {
    if (!batches.length || !canvas.clientWidth || gl.isContextLost()) return;
    const ratio = Math.min(2, devicePixelRatio);
    const w = Math.round(canvas.clientWidth*ratio), h = Math.round(canvas.clientHeight*ratio);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h);
    }
    const [x,y,z] = current.size;
    const aspect = Math.min(1.55, Math.max(1, x/Math.max(z, y*.75)));
    const scale = zoom * Math.min(w, h*aspect) * .88;
    gl.uniform2f(uniforms.angles, yaw, pitch);
    gl.uniform2f(uniforms.scale, scale/w, scale/h);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    let offset = 0;
    for (const [count, tile, color, mask] of batches) {
      // Keep both samplers complete even for untextured material subsets.
      for (const [unit, key] of [[0, color], [1, mask||color]]) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, textures.get(key) || textures.values().next().value);
      }
      gl.uniform1f(uniforms.tile, tile);
      gl.uniform1i(uniforms.mode, mask ? 2 : color ? 1 : 0);
      gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_INT, offset);
      offset += count*4;
    }
  }

  function reset() {
    zoom = 1; yaw = -.53; pitch = current?.id.startsWith('copse') ? .11 : .22;
    draw();
  }
  function move(x, y, factor=1) {
    yaw += x;
    pitch = Math.min(1.52, Math.max(-.7, pitch+y));
    zoom = Math.min(3.6, Math.max(.62, zoom*factor));
    draw();
  }
  canvas.onpointerdown = e => {
    if (!e.isPrimary || e.button) return;
    canvas.setPointerCapture(e.pointerId);
    start = [e.clientX, e.clientY];
  };
  canvas.onpointermove = e => {
    if (!start || !e.isPrimary) return;
    move((e.clientX-start[0])*.012,(e.clientY-start[1])*.008);
    start = [e.clientX, e.clientY];
  };
  canvas.onlostpointercapture = () => { start = null; };
  const controls = {
    ArrowRight:()=>move(.26,0), ArrowLeft:()=>move(-.26,0),
    ArrowUp:()=>move(0,.14), ArrowDown:()=>move(0,-.14),
    '+':()=>move(0,0,1.2), '-':()=>move(0,0,1/1.2), Home:reset
  };
  canvas.onkeydown = e => {
    if (Object.hasOwn(controls,e.key)) { e.preventDefault(); controls[e.key](); }
  };
  for (const button of panel.querySelectorAll('[data-move]')) button.onclick = controls[button.dataset.move];
  new ResizeObserver(draw).observe(canvas);
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault(); request=null; program=null; batches=[]; textures.clear();
    panel.dataset.state='static';
  });
  canvas.addEventListener('webglcontextrestored', () => load(current));

  async function load(model) {
    const token = request = Symbol();
    current = model;
    panel.dataset.state = 'loading';
    still.src = 'assets/models/' + model.id + '.webp';
    batches = [];
    try {
      if (!window.DecompressionStream) throw Error('No gzip');
      if (!program) init();
      const data = await meshFor(model.id);
      if (request !== token) return;
      const files = [...new Set(data.batches.flatMap(b => b.slice(2)))];
      const photos = await Promise.all(files.map(async name => {
        const img = new Image();
        img.src = 'assets/models/' + name;
        await img.decode();
        return img;
      }));
      const bytes = Uint8Array.from(atob(data.buffer), c => c.charCodeAt(0));
      const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
      const binary = await new Response(stream).arrayBuffer();
      if (request !== token) return;
      for (const old of textures.values()) gl.deleteTexture(old);
      textures.clear();
      photos.forEach((img, i) => {
        const tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, tex);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB,gl.RGB,gl.UNSIGNED_BYTE,img);
        gl.generateMipmap(gl.TEXTURE_2D);
        textures.set(files[i],tex);
      });
      const start = 22*data.vertices;
      // Odd vertex counts can put the first index on a 2-byte boundary.
      const indices = new Uint32Array(binary.slice(start));
      for (let i=1; i<indices.length; i++) indices[i] += indices[i-1];
      gl.bufferData(gl.ARRAY_BUFFER, new Uint8Array(binary,0,start), gl.STATIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
      batches = data.batches;
      panel.dataset.state = 'ready';
      reset();
    } catch (error) {
      if (request === token) panel.dataset.state = 'static';
    }
  }
  return load;
}
