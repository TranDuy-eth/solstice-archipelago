import * as THREE from 'three';
import { sampleTerrainHeight } from './terrain.js';

export function buildAllLandmarks(scene, textures) {
  const lighthouse = buildSolarLighthouse(scene, textures);
  const aqueduct = buildSunkenAqueduct(scene, textures);
  const windmills = buildWindmillTerraces(scene, textures);
  const caldera = buildObsidianCaldera(scene, textures);
  const citadel = buildAstralCitadel(scene, textures);
  const birds = createSeagullFlock(scene);
  return { lighthouse, aqueduct, windmills, caldera, citadel, birds };
}

export function updateLandmarks(landmarks, time, dt, litSet) {
  const lhLit = litSet.has('lighthouse');
  landmarks.lighthouse.lanternRing.rotation.y += dt * (lhLit ? 2.1 : 0.45);
  landmarks.lighthouse.beamGroup.rotation.y += dt * (lhLit ? 0.52 : 0.18);
  landmarks.lighthouse.crystal.rotation.y -= dt * 1.4;
  landmarks.lighthouse.crystal.position.y = landmarks.lighthouse.crystalBaseY + Math.sin(time * 2.4) * 0.35;
  landmarks.lighthouse.beaconBeam.visible = lhLit;
  landmarks.lighthouse.pulseRing.visible = lhLit;
  if (lhLit) {
    const s = 1 + (Math.sin(time * 3.0) * 0.5 + 0.5) * 0.35;
    landmarks.lighthouse.pulseRing.scale.set(s, 1, s);
    landmarks.lighthouse.auraMesh.material.opacity = 0.24 + Math.sin(time * 3.6) * 0.08;
    landmarks.lighthouse.beaconParticles.rotation.y += dt * 0.9;
    const pArr = landmarks.lighthouse.beaconParticles.geometry.attributes.position.array;
    for (let i = 1; i < pArr.length; i += 3) {
      pArr[i] += dt * 5.8;
      if (pArr[i] > 38) pArr[i] = 0;
    }
    landmarks.lighthouse.beaconParticles.geometry.attributes.position.needsUpdate = true;
  }
  landmarks.lighthouse.beaconParticles.visible = lhLit;

  // Rotate windmill sails smoothly in the coastal breeze
  for (let i = 0; i < landmarks.windmills.rotors.length; i++) {
    landmarks.windmills.rotors[i].rotation.z -= dt * (0.72 + i * 0.11);
  }
  landmarks.windmills.beam.visible = litSet.has('windmills');

  // Caldera pulsing geothermal crown & rising ash embers
  const lavaPulse = 0.85 + Math.sin(time * 2.8) * 0.22;
  landmarks.caldera.lavaRing.material.emissiveIntensity = (litSet.has('caldera') ? 2.4 : 1.45) * lavaPulse;
  landmarks.caldera.embers.rotation.y += dt * 0.25;
  const eArr = landmarks.caldera.embers.geometry.attributes.position.array;
  for (let i = 1; i < eArr.length; i += 3) {
    eArr[i] += dt * 3.5;
    if (eArr[i] > 26) eArr[i] = 0;
  }
  landmarks.caldera.embers.geometry.attributes.position.needsUpdate = true;
  landmarks.caldera.beam.visible = litSet.has('caldera');

  // Astral Sundial Citadel rotating brass zodiac rings
  landmarks.citadel.ringA.rotation.z += dt * 0.34;
  landmarks.citadel.ringB.rotation.x -= dt * 0.26;
  landmarks.citadel.obeliskGlow.material.emissiveIntensity = litSet.has('citadel') ? 2.1 : 0.85;
  landmarks.citadel.beam.visible = litSet.has('citadel');

  // Seagulls wheeling gracefully over the aqueduct & lighthouse
  for (const b of landmarks.birds) {
    b.angle += dt * b.speed;
    const x = b.cx + Math.cos(b.angle) * b.radius;
    const z = b.cz + Math.sin(b.angle) * b.radius;
    const y = b.y + Math.sin(time * 1.4 + b.phase) * 1.1;
    b.mesh.position.set(x, y, z);
    b.mesh.rotation.y = -b.angle;
    const flap = Math.sin(time * 5.8 + b.phase) * 0.42;
    b.leftWing.rotation.z = flap;
    b.rightWing.rotation.z = -flap;
  }
}

export function createBeaconSkyBeam(colorHex, height = 78, radius = 1.65) {
  const geo = new THREE.CylinderGeometry(radius * 0.42, radius, height, 18, 1, true);
  geo.translate(0, height * 0.5, 0);
  const mat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.34,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  return new THREE.Mesh(geo, mat);
}

function buildSolarLighthouse(scene, textures) {
  const lx = -58;
  const lz = -10;
  const ly = sampleTerrainHeight(lx, lz);
  const group = new THREE.Group();
  group.position.set(lx, ly, lz);

  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.limestone, roughness: 0.8 });
  const stripeMat = new THREE.MeshStandardMaterial({ map: textures.stripe, roughness: 0.72 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#dfa949', metalness: 0.72, roughness: 0.28 });
  const domeMat = new THREE.MeshStandardMaterial({ color: '#c45439', roughness: 0.62 });

  // Octagonal bastion plinth
  const base = new THREE.Mesh(new THREE.CylinderGeometry(8.8, 10.6, 4.2, 8), stoneMat);
  base.position.y = 1.4;
  base.castShadow = true;
  base.receiveShadow = true;
  group.add(base);

  // Courtyard terrace stairs facing southeast toward approach road
  const stairs = new THREE.Mesh(new THREE.BoxGeometry(5.6, 1.8, 6.2), stoneMat);
  stairs.position.set(6.4, 0.5, 5.2);
  stairs.rotation.y = Math.PI * 0.22;
  stairs.receiveShadow = true;
  group.add(stairs);

  // Tapered iconic red-and-ivory striped lighthouse tower
  const tower = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 5.4, 24, 20), stripeMat);
  tower.position.y = 15.2;
  tower.castShadow = true;
  tower.receiveShadow = true;
  group.add(tower);

  // Observation balcony & brass railing ring
  const balcony = new THREE.Mesh(new THREE.CylinderGeometry(5.0, 4.2, 1.4, 16), stoneMat);
  balcony.position.y = 27.0;
  balcony.castShadow = true;
  group.add(balcony);

  const rail = new THREE.Mesh(new THREE.TorusGeometry(4.7, 0.16, 8, 24), brassMat);
  rail.rotation.x = Math.PI / 2;
  rail.position.y = 28.5;
  group.add(rail);

  // Lantern chamber glass pillars
  const glass = new THREE.Mesh(
    new THREE.CylinderGeometry(2.8, 2.8, 4.4, 12),
    new THREE.MeshStandardMaterial({ color: '#fff3c4', transparent: true, opacity: 0.38, roughness: 0.1 }),
  );
  glass.position.y = 29.8;
  group.add(glass);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const mullion = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.8, 6), brassMat);
    mullion.position.set(Math.cos(a) * 2.85, 29.8, Math.sin(a) * 2.85);
    group.add(mullion);
  }

  // Cupola roof & golden finial
  const cupola = new THREE.Mesh(new THREE.SphereGeometry(3.3, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), domeMat);
  cupola.position.y = 32.0;
  cupola.castShadow = true;
  group.add(cupola);
  const finial = new THREE.Mesh(new THREE.ConeGeometry(0.45, 3.6, 8), brassMat);
  finial.position.y = 36.6;
  group.add(finial);

  // Glowing floating Solar Crystal inside lantern
  const crystal = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.65, 0),
    new THREE.MeshStandardMaterial({
      color: '#fff6c7',
      emissive: '#ffb838',
      emissiveIntensity: 2.3,
      roughness: 0.1,
    }),
  );
  const crystalBaseY = 29.8;
  crystal.position.y = crystalBaseY;
  group.add(crystal);

  // Rotating brass reflector ring
  const lanternRing = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.18, 8, 24), brassMat);
  lanternRing.position.y = 29.8;
  lanternRing.rotation.x = Math.PI * 0.25;
  group.add(lanternRing);

  // Sweeping soft golden lighthouse light cones with distance fade shader
  const beamGroup = new THREE.Group();
  beamGroup.position.y = 29.8;
  const coneMat = new THREE.ShaderMaterial({
    transparent: true,
    side: THREE.DoubleSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: { uColor: { value: new THREE.Color('#ffd87a') } },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        vUv = uv;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vNormal = normalize(normalMatrix * normal);
        vView = normalize(-mv.xyz);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormal;
      varying vec3 vView;
      void main() {
        float distFade = smoothstep(0.0, 0.85, vUv.y);
        float edge = pow(abs(dot(vNormal, vView)), 1.6);
        float alpha = distFade * edge * 0.24;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const coneGeo = new THREE.ConeGeometry(5.6, 38, 18, 1, true);
  coneGeo.rotateZ(Math.PI / 2);
  coneGeo.translate(19, 0, 0);
  const c1 = new THREE.Mesh(coneGeo, coneMat);
  const c2 = new THREE.Mesh(coneGeo, coneMat);
  c2.rotation.y = Math.PI;
  beamGroup.add(c1, c2);
  group.add(beamGroup);

  // Dramatic skyward beacon beam when restored (used in Shot 4!)
  const beaconBeam = createBeaconSkyBeam('#ffd86e', 92, 2.2);
  beaconBeam.position.y = 28;
  group.add(beaconBeam);

  // Outer glowing aura shell around lantern
  const auraMesh = new THREE.Mesh(
    new THREE.SphereGeometry(5.2, 16, 12),
    new THREE.MeshBasicMaterial({
      color: '#ffcf5c',
      transparent: true,
      opacity: 0.14,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    }),
  );
  auraMesh.position.y = 29.8;
  group.add(auraMesh);

  // Expanding golden rune ring at courtyard pedestal
  const pulseRing = new THREE.Mesh(
    new THREE.TorusGeometry(9.6, 0.34, 8, 40),
    new THREE.MeshBasicMaterial({ color: '#ffe182', transparent: true, opacity: 0.85 }),
  );
  pulseRing.rotation.x = Math.PI / 2;
  pulseRing.position.y = 3.65;
  group.add(pulseRing);

  // Ground-level Beacon Activation Brazier at front courtyard
  const brazier = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 0.72, 1.8, 8), brassMat);
  brazier.position.set(8.2, 1.2, 7.6);
  brazier.castShadow = true;
  group.add(brazier);
  const flame = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.95, 1),
    new THREE.MeshStandardMaterial({ color: '#fff3ba', emissive: '#ff9b24', emissiveIntensity: 2.5 }),
  );
  flame.position.set(8.2, 2.65, 7.6);
  group.add(flame);

  // Ascending soft golden ember particle column
  const pCount = 90;
  const pPos = new Float32Array(pCount * 3);
  for (let i = 0; i < pCount; i++) {
    const a = (i / pCount) * Math.PI * 10;
    const r = 1.6 + (i % 7) * 0.9;
    pPos[i * 3] = Math.cos(a) * r;
    pPos[i * 3 + 1] = (i / pCount) * 38;
    pPos[i * 3 + 2] = Math.sin(a) * r;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const beaconParticles = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({
      color: '#ffe082', map: textures.glow, size: 2.1,
      transparent: true, opacity: 0.92, depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  beaconParticles.position.y = 2.0;
  group.add(beaconParticles);

  // Warm keeper cottage beside lighthouse
  const cottage = new THREE.Mesh(new THREE.BoxGeometry(7.2, 4.2, 5.2), new THREE.MeshStandardMaterial({ color: '#f7efe0', roughness: 0.85 }));
  cottage.position.set(-7.6, 2.1, 4.2);
  cottage.rotation.y = 0.35;
  cottage.castShadow = true;
  cottage.receiveShadow = true;
  group.add(cottage);
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.5, 4), domeMat);
  roof.position.set(-7.6, 5.3, 4.2);
  roof.rotation.y = 0.35 + Math.PI / 4;
  roof.castShadow = true;
  group.add(roof);

  scene.add(group);
  return { group, lanternRing, beamGroup, crystal, crystalBaseY, beaconBeam, pulseRing, auraMesh, beaconParticles };
}

function buildSunkenAqueduct(scene, textures) {
  const group = new THREE.Group();
  group.position.set(-10, 0, 20);
  group.rotation.y = 0.32;

  const stoneMat = new THREE.MeshStandardMaterial({ map: textures.limestone, roughness: 0.86, color: '#e6d8be' });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#cbb795', roughness: 0.88 });

  const spanCount = 6;
  const spanW = 8.4;
  const totalW = spanCount * spanW;
  const startX = -totalW / 2;

  for (let i = 0; i <= spanCount; i++) {
    const px = startX + i * spanW;
    const pierH = i === 0 || i === spanCount ? 15.5 : 14.5;
    const pier = new THREE.Mesh(new THREE.BoxGeometry(2.4, pierH, 4.2), stoneMat);
    pier.position.set(px, pierH * 0.5 - 3.6, 0);
    pier.castShadow = true;
    pier.receiveShadow = true;
    group.add(pier);

    // Stepped stone footing splashing cleanly into sea foam
    const foot = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 5.2), trimMat);
    foot.position.set(px, 0.2, 0);
    group.add(foot);

    if (i < spanCount) {
      // Vaulted Roman arch span anchored flush inside piers
      const arch = new THREE.Mesh(
        new THREE.TorusGeometry(spanW * 0.44, 0.78, 8, 20, Math.PI),
        stoneMat,
      );
      arch.position.set(px + spanW * 0.5, 6.8, 0);
      arch.castShadow = true;
      group.add(arch);

      // Spandrel stone deck beam above arches
      const deck = new THREE.Mesh(new THREE.BoxGeometry(spanW + 0.6, 2.6, 4.0), trimMat);
      deck.position.set(px + spanW * 0.5, 11.4, 0);
      deck.castShadow = true;
      deck.receiveShadow = true;
      group.add(deck);

      // Second lighter upper arcade tier cleanly seated flush on lower deck
      if (i !== 4) {
        const upArch = new THREE.Mesh(new THREE.TorusGeometry(spanW * 0.36, 0.48, 6, 16, Math.PI), stoneMat);
        upArch.position.set(px + spanW * 0.5, 12.7, 0);
        group.add(upArch);
        const cap = new THREE.Mesh(new THREE.BoxGeometry(spanW + 0.5, 1.35, 3.0), stoneMat);
        cap.position.set(px + spanW * 0.5, 16.3, 0);
        cap.castShadow = true;
        group.add(cap);
        const upPierL = new THREE.Mesh(new THREE.BoxGeometry(1.25, 4.4, 2.8), stoneMat);
        upPierL.position.set(px, 14.3, 0);
        upPierL.castShadow = true;
        group.add(upPierL);
      }
    }
  }

  scene.add(group);
  return { group };
}

function buildWindmillTerraces(scene, textures) {
  const group = new THREE.Group();
  const wx = 58;
  const wz = 8;
  const wy = sampleTerrainHeight(wx, wz);
  group.position.set(wx, wy, wz);

  const whiteMat = new THREE.MeshStandardMaterial({ color: '#fbf5e8', roughness: 0.78 });
  const roofMat = new THREE.MeshStandardMaterial({ color: '#cb5a3c', roughness: 0.65 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.8 });
  const sailMat = new THREE.MeshStandardMaterial({ map: textures.sail, side: THREE.DoubleSide, roughness: 0.78 });

  const specs = [
    { x: 0, z: 0, scale: 1.15, rot: -0.45 },
    { x: -16, z: 12, scale: 0.86, rot: -0.32 },
    { x: 16, z: -10, scale: 0.94, rot: -0.55 },
  ];
  const rotors = [];

  for (const s of specs) {
    const mill = new THREE.Group();
    const gy = sampleTerrainHeight(wx + s.x, wz + s.z) - wy;
    mill.position.set(s.x, gy, s.z);
    mill.rotation.y = s.rot;
    mill.scale.setScalar(s.scale);

    const body = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.1, 12.2, 16), whiteMat);
    body.position.y = 5.6;
    body.castShadow = true;
    body.receiveShadow = true;
    mill.add(body);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(3.7, 3.8, 16), roofMat);
    cap.position.y = 13.5;
    cap.castShadow = true;
    mill.add(cap);

    // Turning 4-blade Cycladic sail rotor facing toward the central bay
    const rotor = new THREE.Group();
    rotor.position.set(0, 10.6, 3.7);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 1.3, 10), woodMat);
    hub.rotation.x = Math.PI / 2;
    rotor.add(hub);

    for (let b = 0; b < 4; b++) {
      const bladeWrap = new THREE.Group();
      bladeWrap.rotation.z = (b * Math.PI) / 2;
      const spar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 9.2, 0.26), woodMat);
      spar.position.y = 4.6;
      bladeWrap.add(spar);
      const canvas = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 7.6), sailMat);
      canvas.position.set(1.05, 5.1, 0.14);
      bladeWrap.add(canvas);
      rotor.add(bladeWrap);
    }
    mill.add(rotor);
    rotors.push(rotor);
    group.add(mill);
  }

  const beam = createBeaconSkyBeam('#ff9b66', 72, 1.9);
  beam.position.set(0, 14, 0);
  beam.visible = false;
  group.add(beam);

  scene.add(group);
  return { group, rotors, beam };
}

function buildObsidianCaldera(scene, textures) {
  const cx = 24;
  const cz = -74;
  const cy = sampleTerrainHeight(cx, cz);
  const group = new THREE.Group();
  group.position.set(cx, 0, cz);

  const basaltMat = new THREE.MeshStandardMaterial({ map: textures.basalt, color: '#33343d', roughness: 0.9 });
  // Sculpted truncated volcano cone with recessed crater glow (no floating ring!)
  const spireGeo = new THREE.CylinderGeometry(7.2, 22, 26, 10);
  const spire = new THREE.Mesh(spireGeo, basaltMat);
  spire.position.set(0, 21, 0);
  spire.castShadow = true;
  spire.receiveShadow = true;
  group.add(spire);

  // Flanking jagged basalt crags creating a dramatic volcanic skyline
  const fangs = [
    [-11, 20, 6, 7.5, 22, 0.24], [10.5, 19, 5, 7, 21, -0.22],
    [-4, 24, -7.5, 6.2, 18, 0.14], [11.5, 16, -6.5, 6, 17, -0.18],
    [-7.5, 28, -1, 3.8, 12, 0.18], [7.2, 28, 1.5, 3.6, 11, -0.16],
  ];
  for (const [fx, fy, fz, r, h, tilt] of fangs) {
    const fang = new THREE.Mesh(new THREE.ConeGeometry(r, h, 6), basaltMat);
    fang.position.set(fx, fy, fz);
    fang.rotation.z = tilt;
    fang.castShadow = true;
    group.add(fang);
  }

  // Molten lava crater pool & glowing inner rim nestled cleanly inside summit bowl
  const lavaRing = new THREE.Mesh(
    new THREE.CylinderGeometry(6.6, 5.2, 1.6, 16),
    new THREE.MeshStandardMaterial({
      color: '#ff9c42',
      emissive: '#ff420f',
      emissiveIntensity: 1.85,
      roughness: 0.2,
    }),
  );
  lavaRing.position.set(0, 33.4, 0);
  group.add(lavaRing);

  // Glowing magma crater rim inside summit bowl (clean silhouette against sky)
  const craterGlow = new THREE.Mesh(
    new THREE.RingGeometry(2.0, 6.2, 18),
    new THREE.MeshBasicMaterial({
      color: '#ff6a24', transparent: true, opacity: 0.45,
      side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  craterGlow.position.set(0, 34.4, 0);
  craterGlow.rotation.x = -Math.PI / 2;
  group.add(craterGlow);

  // Rising soft volcanic embers
  const count = 65;
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const a = i * 1.1;
    const r = 1.6 + (i % 7) * 0.9;
    arr[i * 3] = Math.cos(a) * r;
    arr[i * 3 + 1] = (i / count) * 26;
    arr[i * 3 + 2] = Math.sin(a) * r;
  }
  const eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute('position', new THREE.BufferAttribute(arr, 3));
  const embers = new THREE.Points(
    eGeo,
    new THREE.PointsMaterial({
      color: '#ff8a3d', map: textures.glow, size: 2.3,
      transparent: true, opacity: 0.85, depthWrite: false, blending: THREE.AdditiveBlending,
    }),
  );
  embers.position.y = 32;
  group.add(embers);

  const beam = createBeaconSkyBeam('#ff7a45', 86, 2.1);
  beam.position.y = 26;
  beam.visible = false;
  group.add(beam);

  scene.add(group);
  return { group, lavaRing, embers, beam };
}

function buildAstralCitadel(scene, textures) {
  const ax = -54;
  const az = -78;
  const ay = sampleTerrainHeight(ax, az);
  const group = new THREE.Group();
  group.position.set(ax, ay, az);

  const marbleMat = new THREE.MeshStandardMaterial({ map: textures.limestone, color: '#f3ede0', roughness: 0.68 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#d9b15c', metalness: 0.78, roughness: 0.25 });

  // Stepped circular sanctuary dais
  const dais1 = new THREE.Mesh(new THREE.CylinderGeometry(14.5, 15.6, 1.4, 24), marbleMat);
  dais1.position.y = 0.5;
  dais1.receiveShadow = true;
  group.add(dais1);

  // Outer ring of 10 tall fluted columns & partial architrave
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const h = i === 3 || i === 7 ? 7.2 : 11.4;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.82, h, 10), marbleMat);
    col.position.set(Math.cos(a) * 11.6, 1.0 + h * 0.5, Math.sin(a) * 11.6);
    col.castShadow = true;
    group.add(col);
  }
  const architrave = new THREE.Mesh(new THREE.TorusGeometry(11.6, 0.62, 6, 24, Math.PI * 1.15), marbleMat);
  architrave.rotation.x = Math.PI / 2;
  architrave.rotation.z = -0.3;
  architrave.position.y = 12.6;
  architrave.castShadow = true;
  group.add(architrave);

  // Towering central sundial obelisk
  const obelisk = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 2.0, 21, 4), marbleMat);
  obelisk.position.y = 11.5;
  obelisk.rotation.y = Math.PI / 4;
  obelisk.castShadow = true;
  group.add(obelisk);

  const obeliskGlow = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.75, 0),
    new THREE.MeshStandardMaterial({ color: '#c4fffa', emissive: '#2ae3d8', emissiveIntensity: 1.2 }),
  );
  obeliskGlow.position.y = 24.4;
  group.add(obeliskGlow);

  // Giant rotating brass armillary zodiac rings
  const ringA = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.24, 8, 36), brassMat);
  ringA.position.y = 16.5;
  ringA.rotation.x = 0.5;
  const ringB = new THREE.Mesh(new THREE.TorusGeometry(5.1, 0.2, 8, 32), brassMat);
  ringB.position.y = 16.5;
  ringB.rotation.y = 0.7;
  group.add(ringA, ringB);

  const beam = createBeaconSkyBeam('#4cf0e6', 84, 2.0);
  beam.position.y = 22;
  beam.visible = false;
  group.add(beam);

  scene.add(group);
  return { group, ringA, ringB, obeliskGlow, beam };
}

function createSeagullFlock(scene) {
  const flock = [];
  const wingMat = new THREE.MeshStandardMaterial({ color: '#fbf8f0', roughness: 0.75, side: THREE.DoubleSide });
  const centers = [
    { cx: -32, cz: 8, y: 26, r: 22 },
    { cx: -58, cz: -10, y: 42, r: 16 },
    { cx: 14, cz: 36, y: 22, r: 18 },
  ];
  for (let i = 0; i < 12; i++) {
    const c = centers[i % centers.length];
    const mesh = new THREE.Group();
    const body = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 5), wingMat);
    body.rotation.x = Math.PI / 2;
    mesh.add(body);
    const wingGeo = new THREE.BoxGeometry(1.15, 0.05, 0.32);
    const leftWing = new THREE.Mesh(wingGeo, wingMat);
    leftWing.geometry.translate(-0.55, 0, 0);
    const rightWing = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.32), wingMat);
    rightWing.geometry.translate(0.55, 0, 0);
    mesh.add(leftWing, rightWing);
    scene.add(mesh);
    flock.push({
      mesh, leftWing, rightWing,
      cx: c.cx, cz: c.cz, y: c.y + (i % 3) * 3.2,
      radius: c.r + (i % 4) * 3.5,
      angle: i * 0.9,
      speed: 0.24 + (i % 3) * 0.06,
      phase: i * 1.4,
    });
  }
  return flock;
}
