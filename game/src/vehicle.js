import * as THREE from 'three';
import { sampleTerrainHeight, SEA_LEVEL } from './terrain.js';

export function createWindSkiff(scene, textures) {
  const root = new THREE.Group();
  const hullMat = new THREE.MeshStandardMaterial({ color: '#faf2e2', roughness: 0.48, metalness: 0.08 });
  const woodMat = new THREE.MeshStandardMaterial({ map: textures.wood, roughness: 0.72 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#e4b451', metalness: 0.78, roughness: 0.25 });
  const sailMat = new THREE.MeshStandardMaterial({ map: textures.sail, side: THREE.DoubleSide, roughness: 0.72 });
  const glowMat = new THREE.MeshStandardMaterial({
    color: '#6ffaf0', emissive: '#1fd6cb', emissiveIntensity: 1.9, roughness: 0.2,
  });

  const body = new THREE.Group();
  root.add(body);

  // Sleek sculpted ivory hover-hull pointing cleanly FORWARD along -Z (shape +Y maps to -Z after rotateX(-PI/2))
  const hullShape = new THREE.Shape();
  hullShape.moveTo(0, 3.6);
  hullShape.quadraticCurveTo(1.55, 1.3, 1.32, -1.7);
  hullShape.quadraticCurveTo(1.15, -2.55, 0.72, -2.85);
  hullShape.lineTo(-0.72, -2.85);
  hullShape.quadraticCurveTo(-1.15, -2.55, -1.32, -1.7);
  hullShape.quadraticCurveTo(-1.55, 1.3, 0, 3.6);
  const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
    depth: 0.76, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.14, bevelSegments: 2,
  });
  hullGeo.rotateX(-Math.PI / 2);
  const hull = new THREE.Mesh(hullGeo, hullMat);
  hull.position.y = 0.22;
  hull.castShadow = true;
  hull.receiveShadow = true;
  body.add(hull);

  // Brass prow trim & warm stern lantern for crisp silhouette from behind
  const gunwale = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.18, 0.22), brassMat);
  gunwale.position.set(0, 1.04, 2.55);
  body.add(gunwale);
  const sternPost = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.85, 6), brassMat);
  sternPost.position.set(0, 1.4, 2.55);
  body.add(sternPost);
  const sternOrb = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), glowMat);
  sternOrb.position.set(0, 1.9, 2.55);
  body.add(sternOrb);

  // Warm mahogany deck inlay & bench
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.16, 3.9), woodMat);
  deck.position.set(0, 1.0, 0.15);
  deck.receiveShadow = true;
  body.add(deck);

  // Brass bowsprit spear pointing toward -Z
  const bowsprit = new THREE.Mesh(new THREE.ConeGeometry(0.14, 1.85, 8), brassMat);
  bowsprit.rotation.x = -Math.PI / 2;
  bowsprit.position.set(0, 0.92, -3.55);
  body.add(bowsprit);

  // Swept lateral hover hydro-fins
  for (const side of [-1, 1]) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.14, 1.6), brassMat);
    fin.position.set(side * 1.48, 0.48, 0.9);
    fin.rotation.z = side * -0.18;
    fin.castShadow = true;
    body.add(fin);

    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 0.32, 12), glowMat);
    pod.position.set(side * 1.62, 0.32, 0.9);
    body.add(pod);
  }

  // Luminous turquoise amphibious hover ring underneath hull
  const hoverRing = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.12, 8, 28), glowMat);
  hoverRing.rotation.x = Math.PI / 2;
  hoverRing.scale.set(0.86, 1.55, 1);
  hoverRing.position.set(0, 0.16, 0.15);
  body.add(hoverRing);

  // Tall wooden mast & billowing coral/cream striped lateen sail
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 5.4, 8), woodMat);
  mast.position.set(0, 3.65, -0.35);
  mast.castShadow = true;
  body.add(mast);

  const sailPivot = new THREE.Group();
  sailPivot.position.set(0, 2.2, -0.35);
  const yard = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 4.9, 6), woodMat);
  yard.rotation.x = 0.72;
  yard.position.set(0, 2.5, 0.35);
  sailPivot.add(yard);

  // Curved triangular sail built from custom vertices for genuine billowing shape
  const sailGeo = new THREE.BufferGeometry();
  const sVerts = new Float32Array([
    0.0, 0.3, -1.8,   0.52, 1.85, 0.25,  0.0, 4.25, 1.15,
    0.0, 0.3, -1.8,   0.68, 0.85, 1.25,  0.52, 1.85, 0.25,
    0.68, 0.85, 1.25, 0.0, 0.95, 2.35,   0.52, 1.85, 0.25,
    0.52, 1.85, 0.25, 0.0, 0.95, 2.35,   0.0, 4.25, 1.15,
  ]);
  const sUvs = new Float32Array([
    0, 0,  0.5, 0.5,  0.5, 1,
    0, 0,  0.6, 0.15, 0.5, 0.5,
    0.6, 0.15, 1, 0.15, 0.5, 0.5,
    0.5, 0.5,  1, 0.15, 0.5, 1,
  ]);
  sailGeo.setAttribute('position', new THREE.BufferAttribute(sVerts, 3));
  sailGeo.setAttribute('uv', new THREE.BufferAttribute(sUvs, 2));
  sailGeo.computeVertexNormals();
  const sailMesh = new THREE.Mesh(sailGeo, sailMat);
  sailMesh.castShadow = true;
  sailPivot.add(sailMesh);
  body.add(sailPivot);

  // Seated explorer figure shown only when mounted
  const rider = new THREE.Group();
  const rCloak = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.95, 8), new THREE.MeshStandardMaterial({ color: '#1f4f85', roughness: 0.72 }));
  rCloak.position.set(0, 1.52, 0.72);
  rCloak.castShadow = true;
  const rHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), new THREE.MeshStandardMaterial({ color: '#e8bc96' }));
  rHead.position.set(0, 2.1, 0.7);
  const rHood = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), new THREE.MeshStandardMaterial({ color: '#1f4f85' }));
  rHood.position.set(0, 2.14, 0.74);
  const rScarf = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 1.05), new THREE.MeshStandardMaterial({ color: '#d85d3c' }));
  rScarf.position.set(0, 1.88, 1.25);
  rScarf.rotation.x = 0.25;
  rider.add(rCloak, rHead, rHood, rScarf);
  rider.visible = false;
  body.add(rider);

  // Wake / spray particles trailing behind hull
  const pCount = 48;
  const pPos = new Float32Array(pCount * 3);
  const pVel = [];
  const pAge = new Float32Array(pCount);
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3 + 1] = -999;
    pAge[i] = 99;
    pVel.push(new THREE.Vector3());
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  const wakePoints = new THREE.Points(
    pGeo,
    new THREE.PointsMaterial({
      color: '#e6fffc', map: textures.glow, size: 2.2,
      transparent: true, opacity: 0.78, depthWrite: false,
    }),
  );
  scene.add(wakePoints);

  // Twin bright stern wake ribbons on water/roads
  const ribbonMat = new THREE.MeshBasicMaterial({
    color: '#d9fffc', transparent: true, opacity: 0.55, side: THREE.DoubleSide, depthWrite: false,
  });
  const ribbonGeo = new THREE.PlaneGeometry(0.45, 9.5);
  ribbonGeo.rotateX(-Math.PI / 2);
  const leftRibbon = new THREE.Mesh(ribbonGeo, ribbonMat);
  leftRibbon.position.set(-1.15, 0.12, 6.2);
  const rightRibbon = new THREE.Mesh(ribbonGeo, ribbonMat);
  rightRibbon.position.set(1.15, 0.12, 6.2);
  root.add(leftRibbon, rightRibbon);

  scene.add(root);

  const sx = 4.2;
  const sz = 81.5;
  const state = {
    x: sx,
    y: Math.max(SEA_LEVEL, sampleTerrainHeight(sx, sz)) + 0.55,
    z: sz,
    yaw: 0.42, // angled invitingly beside the ridge overlook road
    speed: 0,
    steer: 0,
    boost: 1.0,
    boosting: false,
    onWater: false,
    occupied: false,
    wakeIdx: 0,
    mesh: root,
    body,
    sailPivot,
    rider,
    hoverRing,
    wakePoints,
    wakeVel: pVel,
    wakeAge: pAge,
    leftRibbon,
    rightRibbon,
  };
  syncSkiffTransform(state, 0);
  return state;
}

export function updateWindSkiff(state, input, dt, time) {
  const maxSpeed = input.jump && state.boost > 0.08 ? 33.5 : 22.0;
  if (state.occupied) {
    state.boosting = Boolean(input.jump && state.boost > 0.06 && input.forward);
    if (state.boosting) state.boost = Math.max(0, state.boost - dt * 0.42);
    else state.boost = Math.min(1, state.boost + dt * 0.22);

    const throttle = (input.forward ? 1 : 0) - (input.back ? 0.6 : 0);
    const accel = throttle > 0 ? (state.boosting ? 28 : 16) : 14;
    state.speed += (throttle * maxSpeed - state.speed) * Math.min(1, dt * (throttle === 0 ? 2.4 : accel / 18));

    const steerInput = (input.left ? 1 : 0) - (input.right ? 1 : 0);
    state.steer += (steerInput - state.steer) * Math.min(1, dt * 8);
    const turnRate = 1.65 * (0.35 + Math.min(1, Math.abs(state.speed) / 14) * 0.65);
    state.yaw -= state.steer * turnRate * dt * (state.speed >= -0.2 ? 1 : -1);
  } else {
    state.speed *= Math.max(0, 1 - dt * 3.8);
    state.steer *= Math.max(0, 1 - dt * 6);
    state.boosting = false;
  }

  const fx = Math.sin(state.yaw);
  const fz = -Math.cos(state.yaw);
  state.x += fx * state.speed * dt;
  state.z += fz * state.speed * dt;

  // Keep inside archipelago sea perimeter
  const dist = Math.hypot(state.x, state.z);
  if (dist > 140) {
    state.x = (state.x / dist) * 140;
    state.z = (state.z / dist) * 140;
    state.speed *= 0.6;
  }

  const groundY = sampleTerrainHeight(state.x, state.z);
  state.onWater = groundY < SEA_LEVEL + 0.12;
  const targetY = Math.max(SEA_LEVEL, groundY) + (state.onWater ? 0.42 : 0.62) + Math.sin(time * 2.8) * 0.12;
  state.y += (targetY - state.y) * Math.min(1, dt * 9);

  state.rider.visible = state.occupied;
  state.sailPivot.rotation.y = Math.sin(time * 2.2) * 0.08 + state.steer * 0.24;
  state.hoverRing.material.emissiveIntensity = state.boosting ? 3.2 : 1.7 + Math.sin(time * 5.0) * 0.25;

  const ribbonScale = Math.min(1.4, Math.abs(state.speed) / 18);
  state.leftRibbon.visible = Math.abs(state.speed) > 3.5;
  state.rightRibbon.visible = Math.abs(state.speed) > 3.5;
  state.leftRibbon.scale.set(1, 1, Math.max(0.2, ribbonScale));
  state.rightRibbon.scale.set(1, 1, Math.max(0.2, ribbonScale));

  syncSkiffTransform(state, time);
  updateWakeParticles(state, dt, fx, fz);
  return state.occupied ? state.speed : 0;
}

export function poseSkiffForShowcase(state, x, z, yaw, speed = 0, time = 0) {
  state.x = x;
  state.z = z;
  const groundY = sampleTerrainHeight(x, z);
  state.onWater = groundY < SEA_LEVEL + 0.12;
  state.y = Math.max(SEA_LEVEL, groundY) + (state.onWater ? 0.42 : 0.62);
  state.yaw = yaw;
  state.speed = speed;
  state.occupied = speed > 1;
  state.rider.visible = state.occupied;
  state.leftRibbon.visible = speed > 3;
  state.rightRibbon.visible = speed > 3;
  state.leftRibbon.scale.set(1, 1, 1.3);
  state.rightRibbon.scale.set(1, 1, 1.3);
  syncSkiffTransform(state, time);

  // Seed a rich instant wake spray behind the skiff when showcasing movement
  if (speed > 4) {
    const fx = Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const arr = state.wakePoints.geometry.attributes.position.array;
    for (let i = 0; i < state.wakeAge.length; i++) {
      const d = 3.2 + (i / state.wakeAge.length) * 16;
      const spread = ((i % 2 === 0 ? -1 : 1) * (0.9 + (d / 16) * 1.9));
      arr[i * 3] = x - fx * d + Math.cos(yaw) * spread;
      arr[i * 3 + 1] = state.y + 0.12 + (i % 4) * 0.18;
      arr[i * 3 + 2] = z - fz * d + Math.sin(yaw) * spread;
      state.wakeAge[i] = 0.2;
    }
    state.wakePoints.geometry.attributes.position.needsUpdate = true;
  }
}

function syncSkiffTransform(state, time) {
  state.mesh.position.set(state.x, state.y, state.z);
  state.mesh.rotation.y = -state.yaw;
  state.body.rotation.z = state.steer * 0.18 + Math.sin(time * 2.1) * 0.025;
  state.body.rotation.x = Math.min(0.08, Math.abs(state.speed) * 0.0025);
}

function updateWakeParticles(state, dt, fx, fz) {
  const arr = state.wakePoints.geometry.attributes.position.array;
  if (Math.abs(state.speed) > 4.0) {
    for (let s = 0; s < 2; s++) {
      const idx = state.wakeIdx;
      state.wakeIdx = (state.wakeIdx + 1) % state.wakeAge.length;
      const side = s === 0 ? -1.1 : 1.1;
      arr[idx * 3] = state.x - fx * 2.7 + Math.cos(state.yaw) * side;
      arr[idx * 3 + 1] = state.y + 0.14;
      arr[idx * 3 + 2] = state.z - fz * 2.7 + Math.sin(state.yaw) * side;
      state.wakeVel[idx].set((Math.random() - 0.5) * 1.8, 1.2 + Math.random() * 1.1, (Math.random() - 0.5) * 1.8);
      state.wakeAge[idx] = 0;
    }
  }
  for (let i = 0; i < state.wakeAge.length; i++) {
    if (state.wakeAge[i] > 1.2) {
      arr[i * 3 + 1] = -999;
      continue;
    }
    state.wakeAge[i] += dt;
    arr[i * 3] += state.wakeVel[i].x * dt;
    arr[i * 3 + 1] += state.wakeVel[i].y * dt;
    arr[i * 3 + 2] += state.wakeVel[i].z * dt;
    state.wakeVel[i].y -= 3.2 * dt;
  }
  state.wakePoints.geometry.attributes.position.needsUpdate = true;
}
