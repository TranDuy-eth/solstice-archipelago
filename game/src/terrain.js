import * as THREE from 'three';

export function sampleTerrainHeight(x, z) {
  return computeArchipelagoHeight(x, z);
}

export function getTerrainSurfaceInfo(x, z) {
  const h = computeArchipelagoHeight(x, z);
  const road = getRoadProximity(x, z);
  return { height: h, roadWeight: road, isWater: h < SEA_LEVEL + 0.05 };
}

export function buildArchipelagoWorld(scene) {
  const textures = createProceduralTextures();
  const sky = createAtmosphericSky(scene);
  const terrain = createTerrainMesh(scene, textures);
  const water = createTurquoiseSea(scene);
  const props = populateArchipelagoProps(scene, textures);
  const causeways = buildStoneCauseways(scene, textures);
  return { textures, sky, terrain, water, props, causeways };
}

export const SEA_LEVEL = 0;
export const WORLD_RADIUS = 160;
export const MAP_EXTENT = 148;

export const LANDMARK_SPECS = [
  {
    id: 'lighthouse',
    name: 'Great Solar Lighthouse',
    shortName: 'Solar Lighthouse',
    routeName: 'West Aqueduct Run',
    x: -58,
    z: -10,
    radius: 16,
    isBeacon: true,
    color: '#ffcf5c',
    summary: 'Striped coastal tower with rotating golden crystal lantern',
  },
  {
    id: 'aqueduct',
    name: 'Sunken Aqueduct Arch',
    shortName: 'Sunken Aqueduct',
    routeName: 'Strait Crossing',
    x: -10,
    z: 20,
    radius: 14,
    isBeacon: false,
    color: '#e8dcc0',
    summary: 'Multi-tier vaulted limestone arches spanning the central strait',
  },
  {
    id: 'windmills',
    name: 'Windmill Terraces',
    shortName: 'Windmill Terraces',
    routeName: 'East Terrace Trail',
    x: 58,
    z: 8,
    radius: 18,
    isBeacon: true,
    color: '#ff8a5b',
    summary: 'Whitewashed Cycladic hill towers turning broad canvas sails',
  },
  {
    id: 'caldera',
    name: 'Obsidian Caldera Spire',
    shortName: 'Caldera Spire',
    routeName: 'North Volcanic Passage',
    x: 24,
    z: -74,
    radius: 22,
    isBeacon: true,
    color: '#ff6433',
    summary: 'Basalt volcanic peak crowned by a glowing geothermal ring',
  },
  {
    id: 'citadel',
    name: 'Astral Sundial Citadel',
    shortName: 'Sundial Citadel',
    routeName: 'Outer Sanctuary Loop',
    x: -54,
    z: -78,
    radius: 18,
    isBeacon: true,
    color: '#4de4da',
    summary: 'Ancient marble column ring with brass zodiac arcs & obelisk',
  },
];

export const ROAD_POLYLINES = [
  // Main scenic ridge road from Solstice Overlook down to the central pier
  [
    [0, 114], [0, 96], [-2, 82], [6, 66], [-4, 52], [-12, 38],
  ],
  // West branch across Aqueduct strait toward Great Solar Lighthouse
  [
    [-12, 38], [-12, 20], [-22, 8], [-38, 2], [-50, -2], [-58, -10],
  ],
  // East branch toward Windmill Terraces
  [
    [6, 66], [22, 54], [38, 38], [50, 22], [58, 8],
  ],
  // North volcanic crossing from Aqueduct to Obsidian Caldera
  [
    [-12, 20], [4, -4], [14, -28], [18, -50], [24, -74],
  ],
  // Western sanctuary loop from Lighthouse to Astral Sundial Citadel
  [
    [-58, -10], [-62, -32], [-60, -54], [-54, -78], [-18, -80], [24, -74],
  ],
];

const ISLANDS = [
  // Solstice Ridge (start peninsula, raised scenic overlook facing north)
  { x: 0, z: 92, rx: 46, rz: 42, h: 12.2, flat: 0.34, skew: 0.08 },
  { x: -16, z: 50, rx: 22, rz: 18, h: 4.5, flat: 0.28, skew: 0 },
  { x: 26, z: 68, rx: 24, rz: 20, h: 7.4, flat: 0.22, skew: -0.1 },
  // Great Solar Lighthouse promontory
  { x: -58, z: -10, rx: 32, rz: 28, h: 10.6, flat: 0.42, skew: 0 },
  { x: -34, z: 6, rx: 16, rz: 14, h: 4.2, flat: 0.2, skew: 0 },
  // Windmill Terraces island (east)
  { x: 58, z: 8, rx: 32, rz: 30, h: 13.8, flat: 0.38, skew: 0.05 },
  { x: 42, z: 34, rx: 17, rz: 15, h: 5.2, flat: 0.2, skew: 0 },
  // Obsidian Caldera volcanic island (north-east)
  { x: 24, z: -74, rx: 42, rz: 38, h: 24.5, flat: 0.14, skew: 0 },
  { x: 10, z: -42, rx: 16, rz: 16, h: 3.4, flat: 0.2, skew: 0 },
  // Astral Sundial Citadel plateau (north-west)
  { x: -54, z: -78, rx: 32, rz: 30, h: 13.8, flat: 0.46, skew: 0 },
  { x: -78, z: -44, rx: 14, rz: 18, h: 5.0, flat: 0.15, skew: 0 },
  // Scenic outer islets & sea stacks framing horizon
  { x: 96, z: -48, rx: 20, rz: 18, h: 11.2, flat: 0.1, skew: 0 },
  { x: -106, z: 22, rx: 22, rz: 16, h: 9.8, flat: 0.1, skew: 0 },
  { x: -102, z: -48, rx: 16, rz: 16, h: 12.5, flat: 0.05, skew: 0 },
  { x: 94, z: 72, rx: 18, rz: 14, h: 6.8, flat: 0.1, skew: 0 },
  { x: -56, z: 68, rx: 14, rz: 12, h: 5.2, flat: 0.1, skew: 0 },
];

function hash2(x, z) {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

function smoothNoise(x, z) {
  const xi = Math.floor(x);
  const zi = Math.floor(z);
  const xf = x - xi;
  const zf = z - zi;
  const u = xf * xf * (3 - 2 * xf);
  const v = zf * zf * (3 - 2 * zf);
  const a = hash2(xi, zi);
  const b = hash2(xi + 1, zi);
  const c = hash2(xi, zi + 1);
  const d = hash2(xi + 1, zi + 1);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

function fbm(x, z) {
  let val = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < 4; i++) {
    val += (smoothNoise(x * freq, z * freq) - 0.5) * 2 * amp;
    freq *= 2.07;
    amp *= 0.48;
  }
  return val;
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return Math.hypot(px - (ax + t * dx), pz - (az + t * dz));
}

export function getRoadProximity(x, z) {
  let minD = 999;
  for (const poly of ROAD_POLYLINES) {
    for (let i = 0; i < poly.length - 1; i++) {
      const d = distToSegment(x, z, poly[i][0], poly[i][1], poly[i + 1][0], poly[i + 1][1]);
      if (d < minD) minD = d;
    }
  }
  return 1 - smoothstep(2.2, 5.4, minD);
}

function computeArchipelagoHeight(x, z) {
  let h = -8.5;
  const warpX = x + fbm(x * 0.025, z * 0.025) * 7.5;
  const warpZ = z + fbm(x * 0.025 + 19.3, z * 0.025 - 11.7) * 7.5;

  for (const isl of ISLANDS) {
    const dx = (warpX - isl.x) / isl.rx;
    const dz = (warpZ - isl.z) / isl.rz;
    const d = Math.hypot(dx, dz);
    if (d < 1.38) {
      const falloff = Math.pow(Math.max(0, 1 - d / 1.38), 1.65);
      const shaped = Math.min(1, falloff / (1 - isl.flat * 0.55));
      const terrace = shaped * isl.h;
      const contrib = -8.5 + terrace + 8.5 * smoothstep(0.0, 0.42, falloff);
      if (contrib > h) h = contrib;
      else h += Math.max(0, falloff - 0.35) * 1.4;
    }
  }

  // Organic cliff ridges and Mediterranean terrace steps
  const detail = fbm(x * 0.065, z * 0.065) * 1.55 + fbm(x * 0.16, z * 0.16) * 0.42;
  if (h > -1.2) {
    h += detail * smoothstep(-1.2, 4.5, h);
  }

  // Flatten Solstice Ridge start overlook smoothly so hero framing is razor clean
  const startD = Math.hypot((x - 0) / 20, (z - 86) / 22);
  if (startD < 1.0) {
    const blend = 1 - smoothstep(0.38, 1.0, startD);
    const slopeTarget = 8.4 + (z - 86) * 0.18;
    h = h * (1 - blend) + slopeTarget * blend;
  }

  // Flatten landmark courtyards so structures sit flush on solid ground
  const flats = [
    { x: -58, z: -10, r: 12.5, y: 10.2 },
    { x: 58, z: 8, r: 15.0, y: 13.2 },
    { x: -54, z: -78, r: 16.0, y: 13.0 },
  ];
  for (const f of flats) {
    const fd = Math.hypot(x - f.x, z - f.z);
    if (fd < f.r * 1.45) {
      const b = 1 - smoothstep(f.r * 0.65, f.r * 1.45, fd);
      h = h * (1 - b) + f.y * b;
    }
  }

  // Caldera dramatic stepped cone & sunken crater lip
  const calD = Math.hypot(x - 24, z + 74);
  if (calD < 34) {
    const cone = (1 - smoothstep(5, 34, calD)) * 22.0;
    const craterDip = (1 - smoothstep(0, 10.5, calD)) * 6.5;
    h = Math.max(h, -4.0 + cone - craterDip + fbm(x * 0.11, z * 0.11) * 1.9);
  }

  return h;
}

function makeCanvasTexture(size, drawFn, repeat = 1) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createProceduralTextures() {
  const ground = makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#e7e2d5';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 4200; i++) {
      const x = Math.random() * s;
      const y = Math.random() * s;
      const r = 1 + Math.random() * 2.8;
      const v = 205 + Math.floor(Math.random() * 44);
      ctx.fillStyle = `rgba(${v},${v - 4},${v - 12},0.35)`;
      ctx.fillRect(x, y, r, r);
    }
  }, 18);

  const limestone = makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#ede3cf';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const rh = s / rows;
    ctx.strokeStyle = '#c5b496';
    ctx.lineWidth = 2;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * 28;
      for (let c = -1; c < 5; c++) {
        const shade = 225 + Math.floor(Math.random() * 24);
        ctx.fillStyle = `rgb(${shade},${shade - 10},${shade - 28})`;
        ctx.fillRect(c * 64 + off + 1, r * rh + 1, 62, rh - 2);
        ctx.strokeRect(c * 64 + off, r * rh, 64, rh);
      }
    }
  }, 2);

  const stripe = makeCanvasTexture(256, (ctx, s) => {
    const bands = 6;
    const bh = s / bands;
    for (let i = 0; i < bands; i++) {
      ctx.fillStyle = i % 2 === 0 ? '#f4ebda' : '#c95e42';
      ctx.fillRect(0, i * bh, s, bh);
      ctx.fillStyle = 'rgba(0,0,0,0.08)';
      ctx.fillRect(0, (i + 1) * bh - 3, s, 3);
    }
  }, 1);

  const basalt = makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#2d3138';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 160; i++) {
      const y = Math.random() * s;
      ctx.fillStyle = Math.random() > 0.5 ? 'rgba(72,62,58,0.28)' : 'rgba(20,22,28,0.35)';
      ctx.fillRect(0, y, s, 2 + Math.random() * 7);
    }
  }, 2);

  const sail = makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#f8ecd4';
    ctx.fillRect(0, 0, s, s);
    ctx.fillStyle = '#dc5a3c';
    ctx.fillRect(0, s * 0.14, s, s * 0.16);
    ctx.fillRect(0, s * 0.44, s, s * 0.11);
    ctx.fillStyle = '#265c78';
    ctx.fillRect(0, s * 0.72, s, s * 0.09);
  }, 1);

  const wood = makeCanvasTexture(128, (ctx, s) => {
    ctx.fillStyle = '#6f4b2f';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 24; i++) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(92,62,38,0.5)' : 'rgba(130,90,56,0.35)';
      ctx.fillRect(0, i * (s / 24), s, s / 24 - 1);
    }
  }, 1);

  const glow = makeCanvasTexture(64, (ctx, s) => {
    const g = ctx.createRadialGradient(s / 2, s / 2, 1, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,255,245,1)');
    g.addColorStop(0.35, 'rgba(255,232,175,0.85)');
    g.addColorStop(0.7, 'rgba(255,190,95,0.28)');
    g.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
  }, 1);
  glow.wrapS = THREE.ClampToEdgeWrapping;
  glow.wrapT = THREE.ClampToEdgeWrapping;

  return { ground, limestone, stripe, basalt, sail, wood, glow };
}

function createAtmosphericSky(scene) {
  const skyGeo = new THREE.SphereGeometry(950, 40, 24);
  const sunDir = new THREE.Vector3(-0.36, 0.28, -0.89).normalize();
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uSunDir: { value: sunDir },
      uTime: { value: 0 },
    },
    vertexShader: `
      varying vec3 vWorldDir;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(position);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform vec3 uSunDir;
      uniform float uTime;
      varying vec3 vWorldDir;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
      }
      void main() {
        vec3 d = normalize(vWorldDir);
        float h = clamp(d.y, 0.0, 1.0);
        vec3 horizon = vec3(0.99, 0.80, 0.58);
        vec3 mid = vec3(0.45, 0.74, 0.88);
        vec3 zenith = vec3(0.14, 0.36, 0.66);
        vec3 col = mix(horizon, mid, pow(h, 0.42));
        col = mix(col, zenith, pow(h, 1.15));
        float sunAmt = max(dot(d, normalize(uSunDir)), 0.0);
        col += vec3(1.0, 0.76, 0.42) * pow(sunAmt, 12.0) * 0.34;
        col += vec3(1.0, 0.92, 0.72) * smoothstep(0.9986, 0.9997, sunAmt) * 0.92;
        if (d.y > 0.04) {
          vec2 uv = d.xz / (d.y + 0.16) * 1.65 + vec2(uTime * 0.004, 0.0);
          float c = noise(uv) * 0.6 + noise(uv * 2.3 + 4.1) * 0.4;
          float cloudMask = smoothstep(0.56, 0.84, c) * smoothstep(0.04, 0.24, d.y) * (1.0 - smoothstep(0.68, 0.98, d.y));
          vec3 cloudCol = mix(vec3(1.0, 0.95, 0.87), vec3(1.0, 0.81, 0.58), pow(sunAmt, 2.0));
          col = mix(col, cloudCol, cloudMask * 0.48);
        }
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(skyGeo, skyMat);
  scene.add(mesh);
  return { mesh, material: skyMat, sunDir };
}

function createTerrainMesh(scene, textures) {
  const size = 320;
  const segs = 200;
  const geo = new THREE.PlaneGeometry(size, size, segs, segs);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  const cDeep = new THREE.Color('#13465a');
  const cSand = new THREE.Color('#ead4a2');
  const cGrass = new THREE.Color('#7f9b4c');
  const cOlive = new THREE.Color('#a8ab5e');
  const cCliff = new THREE.Color('#d2c09d');
  const cRoad = new THREE.Color('#e3c994');
  const cBasalt = new THREE.Color('#34363d');
  const cLavaTint = new THREE.Color('#5a342c');

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = computeArchipelagoHeight(x, z);
    pos.setY(i, h);
  }
  geo.computeVertexNormals();

  const norm = geo.attributes.normal;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const h = pos.getY(i);
    const ny = norm.getY(i);
    const slope = 1 - ny;
    const road = getRoadProximity(x, z);
    const calD = Math.hypot(x - 24, z + 74);
    const volcanic = 1 - smoothstep(14, 42, calD);

    if (h < -0.6) c.copy(cDeep);
    else if (h < 1.5) c.copy(cSand).lerp(cGrass, smoothstep(0.65, 1.85, h));
    else {
      const grassMix = smoothstep(5, 14, h);
      c.copy(cGrass).lerp(cOlive, grassMix * 0.72);
      if (slope > 0.16) c.lerp(cCliff, smoothstep(0.16, 0.42, slope));
    }
    if (volcanic > 0.05 && h > 0.2) {
      c.lerp(cBasalt, volcanic * 0.88);
      if (h > 13.5) c.lerp(cLavaTint, smoothstep(13.5, 20, h) * volcanic * 0.65);
    }
    if (road > 0.02 && h > 0.5) {
      c.lerp(cRoad, road * 0.82);
    }
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    map: textures.ground,
    roughness: 0.9,
    metalness: 0.02,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  mesh.castShadow = false;
  scene.add(mesh);
  return mesh;
}

function createTurquoiseSea(scene) {
  // Bake terrain height texture for crisp coastal shallows & animated foam rings
  const res = 256;
  const data = new Uint8Array(res * res * 4);
  const half = 160;
  for (let py = 0; py < res; py++) {
    const z = (py / (res - 1)) * (half * 2) - half;
    for (let px = 0; px < res; px++) {
      const x = (px / (res - 1)) * (half * 2) - half;
      const h = computeArchipelagoHeight(x, z);
      const normH = Math.max(0, Math.min(1, (h + 9) / 22));
      const idx = (py * res + px) * 4;
      const v = Math.floor(normH * 255);
      data[idx] = v; data[idx + 1] = v; data[idx + 2] = v; data[idx + 3] = 255;
    }
  }
  const depthTex = new THREE.DataTexture(data, res, res);
  depthTex.magFilter = THREE.LinearFilter;
  depthTex.minFilter = THREE.LinearFilter;
  depthTex.wrapS = THREE.ClampToEdgeWrapping;
  depthTex.wrapT = THREE.ClampToEdgeWrapping;
  depthTex.needsUpdate = true;

  const waterGeo = new THREE.PlaneGeometry(1800, 1800, 110, 110);
  waterGeo.rotateX(-Math.PI / 2);
  const sunDir = new THREE.Vector3(-0.36, 0.28, -0.89).normalize();

  const waterMat = new THREE.ShaderMaterial({
    transparent: true,
    uniforms: {
      uTime: { value: 0 },
      uDepthMap: { value: depthTex },
      uSunDir: { value: sunDir },
    },
    vertexShader: `
      uniform float uTime;
      varying vec3 vWorldPos;
      varying float vWave;
      void main() {
        vec3 p = position;
        float w = sin(p.x * 0.08 + uTime * 1.4) * 0.14
                + cos(p.z * 0.11 - uTime * 1.1) * 0.11
                + sin((p.x + p.z) * 0.05 + uTime * 0.8) * 0.09;
        p.y += w;
        vec4 wp = modelMatrix * vec4(p, 1.0);
        vWorldPos = wp.xyz;
        vWave = w;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform sampler2D uDepthMap;
      uniform vec3 uSunDir;
      varying vec3 vWorldPos;
      varying float vWave;
      void main() {
        vec2 uv = (vWorldPos.xz + 160.0) / 320.0;
        float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
        float rawH = mix(0.0, texture2D(uDepthMap, clamp(uv, 0.0, 1.0)).r, inside);
        float groundY = rawH * 22.0 - 9.0;
        float depth = max(0.0, -groundY);

        vec3 deepCol = vec3(0.06, 0.30, 0.46);
        vec3 midCol = vec3(0.09, 0.56, 0.64);
        vec3 shallowCol = vec3(0.26, 0.80, 0.78);
        vec3 col = mix(shallowCol, midCol, smoothstep(0.4, 3.8, depth));
        col = mix(col, deepCol, smoothstep(3.2, 8.2, depth));

        // Animated shoreline foam ring
        float foamBand = (1.0 - smoothstep(0.0, 1.45, depth)) * inside;
        float ripple = sin(depth * 7.5 - uTime * 2.8 + vWorldPos.x * 0.25) * 0.5 + 0.5;
        float foam = foamBand * smoothstep(0.32, 0.85, ripple + foamBand * 0.45);
        col = mix(col, vec3(0.95, 0.96, 0.93), foam * 0.78);

        // Specular sun shimmer & Fresnel horizon reflection
        vec3 n = normalize(vec3(
          cos(vWorldPos.x * 0.28 + uTime * 1.9) * 0.07 + cos(vWorldPos.z * 0.16 - uTime * 1.4) * 0.04,
          1.0,
          sin(vWorldPos.z * 0.26 - uTime * 1.7) * 0.07
        ));
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 halfV = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(dot(n, halfV), 0.0), 140.0);
        float broadSpec = pow(max(dot(n, halfV), 0.0), 26.0);
        float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.4);
        col = mix(col, vec3(0.93, 0.79, 0.60), fresnel * 0.28);
        col += vec3(1.0, 0.86, 0.58) * (spec * 1.15 + broadSpec * 0.14);

        // Subtle atmospheric distance fade
        float dist = length(vWorldPos.xz - cameraPosition.xz);
        col = mix(col, vec3(0.84, 0.78, 0.68), smoothstep(190.0, 760.0, dist) * 0.72);
        gl_FragColor = vec4(col, 0.93);
      }
    `,
  });

  const water = new THREE.Mesh(waterGeo, waterMat);
  water.position.y = SEA_LEVEL;
  scene.add(water);
  return { mesh: water, material: waterMat };
}

function buildStoneCauseways(scene, textures) {
  const group = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({
    map: textures.limestone,
    roughness: 0.84,
    color: '#efe3cb',
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#d9b56c',
    roughness: 0.65,
    metalness: 0.12,
  });

  // Low stepping piers & scenic ridge road bollards
  const pierGeo = new THREE.BoxGeometry(5.6, 1.2, 4.2);
  const bollardGeo = new THREE.CylinderGeometry(0.24, 0.3, 1.35, 8);
  const capGeo = new THREE.SphereGeometry(0.28, 8, 8);

  const lanternMat = new THREE.MeshStandardMaterial({
    color: '#ffd978',
    emissive: '#ffaa30',
    emissiveIntensity: 1.4,
    roughness: 0.2,
  });

  for (let pIdx = 0; pIdx < ROAD_POLYLINES.length; pIdx++) {
    const poly = ROAD_POLYLINES[pIdx];
    for (let i = 0; i < poly.length - 1; i++) {
      const [ax, az] = poly[i];
      const [bx, bz] = poly[i + 1];
      const len = Math.hypot(bx - ax, bz - az);
      const steps = Math.max(2, Math.floor(len / 5.5));
      const ang = Math.atan2(bx - ax, bz - az);
      for (let s = 0; s < steps; s++) {
        const t = (s + 0.5) / steps;
        const x = ax + (bx - ax) * t;
        const z = az + (bz - az) * t;
        const h = computeArchipelagoHeight(x, z);
        if (h < 0.8 && h > -3.5) {
          const slab = new THREE.Mesh(pierGeo, stoneMat);
          slab.position.set(x, 0.35, z);
          slab.rotation.y = ang;
          slab.receiveShadow = true;
          slab.castShadow = true;
          group.add(slab);
        }
        // Place warm brass lantern bollards along scenic ridge & approaches
        if (pIdx === 0 && s % 2 === 0 && h > 1.5) {
          const sideX = Math.cos(ang) * 3.4;
          const sideZ = -Math.sin(ang) * 3.4;
          for (const side of [-1, 1]) {
            const px = x + sideX * side;
            const pz = z + sideZ * side;
            const py = computeArchipelagoHeight(px, pz);
            const post = new THREE.Mesh(bollardGeo, stoneMat);
            post.position.set(px, py + 0.62, pz);
            post.castShadow = true;
            group.add(post);
            const orb = new THREE.Mesh(capGeo, lanternMat);
            orb.position.set(px, py + 1.42, pz);
            group.add(orb);
            const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.14, 8), trimMat);
            collar.position.set(px, py + 1.24, pz);
            group.add(collar);
          }
        }
      }
    }
  }

  scene.add(group);
  return group;
}

function populateArchipelagoProps(scene, textures) {
  const group = new THREE.Group();
  const cypressPts = [];
  const olivePts = [];
  const rockPts = [];

  // Deterministic pseudo-random scatter grounded strictly via sampleTerrainHeight
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  for (let i = 0; i < 480; i++) {
    const x = (rand() - 0.5) * 240;
    const z = (rand() - 0.5) * 240;
    const h = computeArchipelagoHeight(x, z);
    const road = getRoadProximity(x, z);
    if (h < 1.4 || road > 0.25) continue;
    // Keep landmark plazas & overlook camera sightlines clear
    if (Math.hypot(x - 0, z - 86) < 12) continue;
    if (Math.abs(x + 6) < 16 && z > 20 && z < 84) continue;
    if (Math.hypot(x + 58, z + 10) < 14) continue;
    if (Math.hypot(x - 58, z - 8) < 15) continue;
    if (Math.hypot(x + 54, z + 78) < 15) continue;
    const calD = Math.hypot(x - 24, z + 74);
    if (calD < 31) {
      if (rand() < 0.25 && h > 2) rockPts.push({ x, y: h, z, s: 1.4 + rand() * 2.1, r: rand() * 6.28, dark: true });
      continue;
    }
    const pick = rand();
    if (pick < 0.42 && cypressPts.length < 95) {
      cypressPts.push({ x, y: h, z, s: 0.8 + rand() * 0.72 });
    } else if (pick < 0.72 && olivePts.length < 65) {
      olivePts.push({ x, y: h, z, s: 0.8 + rand() * 0.55 });
    } else if (rockPts.length < 75) {
      rockPts.push({ x, y: h, z, s: 0.9 + rand() * 1.9, r: rand() * 6.28, dark: false });
    }
  }

  // Instanced Mediterranean Cypress Trees (layered organic canopies)
  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.32, 1.9, 6);
  const cypGeo = new THREE.DodecahedronGeometry(1.18, 1);
  cypGeo.scale(0.82, 2.35, 0.82);
  cypGeo.translate(0, 3.6, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#61442c', roughness: 0.95 });
  const cypMat = new THREE.MeshStandardMaterial({ color: '#3f6e3d', roughness: 0.82 });

  const trunkInst = new THREE.InstancedMesh(trunkGeo, trunkMat, cypressPts.length);
  const cypInst = new THREE.InstancedMesh(cypGeo, cypMat, cypressPts.length);
  const dummy = new THREE.Object3D();
  cypressPts.forEach((p, idx) => {
    dummy.position.set(p.x, p.y + 0.7 * p.s, p.z);
    dummy.scale.set(p.s, p.s, p.s);
    dummy.rotation.set(0, idx * 0.7, 0);
    dummy.updateMatrix();
    trunkInst.setMatrixAt(idx, dummy.matrix);
    dummy.position.set(p.x, p.y + 0.4 * p.s, p.z);
    dummy.scale.set(p.s * 0.95, p.s * 1.15, p.s * 0.95);
    dummy.updateMatrix();
    cypInst.setMatrixAt(idx, dummy.matrix);
  });
  cypInst.castShadow = true;
  cypInst.receiveShadow = true;
  group.add(trunkInst, cypInst);

  // Instanced Olive Shrubs / Trees
  const oliveGeo = new THREE.DodecahedronGeometry(1.65, 1);
  oliveGeo.scale(1.25, 0.78, 1.15);
  const oliveMat = new THREE.MeshStandardMaterial({ color: '#6e8c4b', roughness: 0.9 });
  const oliveInst = new THREE.InstancedMesh(oliveGeo, oliveMat, olivePts.length);
  olivePts.forEach((p, idx) => {
    dummy.position.set(p.x, p.y + 1.15 * p.s, p.z);
    dummy.scale.set(p.s, p.s, p.s);
    dummy.rotation.set(0, idx * 1.3, 0);
    dummy.updateMatrix();
    oliveInst.setMatrixAt(idx, dummy.matrix);
  });
  oliveInst.castShadow = true;
  oliveInst.receiveShadow = true;
  group.add(oliveInst);

  // Limestone boulders & volcanic rocks
  const rockGeo = new THREE.DodecahedronGeometry(1.5, 0);
  const rockMat = new THREE.MeshStandardMaterial({ map: textures.limestone, roughness: 0.94, color: '#d8c9ae' });
  const basaltMat = new THREE.MeshStandardMaterial({ map: textures.basalt, roughness: 0.9, color: '#3b3e46' });
  const lightRocks = rockPts.filter((r) => !r.dark);
  const darkRocks = rockPts.filter((r) => r.dark);

  const lInst = new THREE.InstancedMesh(rockGeo, rockMat, lightRocks.length);
  lightRocks.forEach((p, idx) => {
    dummy.position.set(p.x, p.y + 0.35 * p.s, p.z);
    dummy.scale.set(p.s * 1.1, p.s * 0.65, p.s * 0.95);
    dummy.rotation.set(p.r * 0.2, p.r, 0.15);
    dummy.updateMatrix();
    lInst.setMatrixAt(idx, dummy.matrix);
  });
  lInst.castShadow = true;
  lInst.receiveShadow = true;
  group.add(lInst);

  const dInst = new THREE.InstancedMesh(rockGeo, basaltMat, darkRocks.length);
  darkRocks.forEach((p, idx) => {
    dummy.position.set(p.x, p.y + 0.55 * p.s, p.z);
    dummy.scale.set(p.s * 0.95, p.s * 1.1, p.s * 0.9);
    dummy.rotation.set(p.r * 0.3, p.r, 0.2);
    dummy.updateMatrix();
    dInst.setMatrixAt(idx, dummy.matrix);
  });
  dInst.castShadow = true;
  group.add(dInst);

  // Coastal sea stacks rising from the turquoise straits for parallax depth
  const stackCoords = [
    [-82, 34, 6.2, 12], [92, 42, 5.4, 10], [42, -32, 4.5, 9.5],
    [-28, -42, 4.2, 8.2], [58, -98, 7.5, 16], [-88, -82, 6.5, 14],
  ];
  for (const [sx, sz, rad, ht] of stackCoords) {
    const stack = new THREE.Mesh(
      new THREE.CylinderGeometry(rad * 0.42, rad, ht, 7),
      rockMat,
    );
    stack.position.set(sx, ht * 0.32 - 2.2, sz);
    stack.rotation.y = sx * 0.1;
    stack.castShadow = true;
    stack.receiveShadow = true;
    group.add(stack);
  }

  scene.add(group);
  return group;
}
