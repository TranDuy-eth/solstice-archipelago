import * as THREE from 'three';
import { sampleTerrainHeight, SEA_LEVEL } from './terrain.js';

export function createExplorer(scene) {
  const root = new THREE.Group();
  const cloakMat = new THREE.MeshStandardMaterial({ color: '#1f4f85', roughness: 0.72 });
  const tunicMat = new THREE.MeshStandardMaterial({ color: '#f3ead6', roughness: 0.82 });
  const sashMat = new THREE.MeshStandardMaterial({ color: '#d85d3c', roughness: 0.65 });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#e8bc96', roughness: 0.78 });
  const brassMat = new THREE.MeshStandardMaterial({ color: '#e6b85a', metalness: 0.75, roughness: 0.28 });
  const bootMat = new THREE.MeshStandardMaterial({ color: '#4c3322', roughness: 0.88 });

  // Sculpted torso & tunic
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.92, 10), tunicMat);
  torso.position.y = 1.18;
  torso.castShadow = true;
  root.add(torso);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.37, 0.16, 10), sashMat);
  belt.position.y = 0.86;
  root.add(belt);

  // Iconic hooded cobalt explorer cloak + billowing cape mantle
  const cape = new THREE.Mesh(new THREE.ConeGeometry(0.56, 1.18, 10, 1, true, Math.PI * 0.15, Math.PI * 1.7), cloakMat);
  cape.position.set(0, 1.05, 0.12);
  cape.rotation.x = 0.18;
  cape.castShadow = true;
  root.add(cape);

  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.1, 8, 16), sashMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 1.62;
  root.add(scarf);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27, 12, 10), skinMat);
  head.position.y = 1.88;
  head.castShadow = true;
  root.add(head);

  const hood = new THREE.Mesh(new THREE.SphereGeometry(0.31, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), cloakMat);
  hood.position.set(0, 1.92, 0.03);
  hood.rotation.x = -0.25;
  hood.castShadow = true;
  root.add(hood);

  // Brass astrolabe pack with glowing solar core
  const pack = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.52, 0.24), brassMat);
  pack.position.set(0, 1.24, 0.32);
  pack.castShadow = true;
  root.add(pack);
  const core = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.14, 0),
    new THREE.MeshStandardMaterial({ color: '#fff3ba', emissive: '#ffbc3b', emissiveIntensity: 2.2 }),
  );
  core.position.set(0, 1.25, 0.46);
  root.add(core);

  // Articulated legs & arms
  const legGeo = new THREE.CapsuleGeometry(0.11, 0.46, 4, 8);
  const leftLeg = new THREE.Mesh(legGeo, bootMat);
  leftLeg.position.set(-0.17, 0.44, 0);
  leftLeg.castShadow = true;
  const rightLeg = new THREE.Mesh(legGeo, bootMat);
  rightLeg.position.set(0.17, 0.44, 0);
  rightLeg.castShadow = true;
  root.add(leftLeg, rightLeg);

  const armGeo = new THREE.CapsuleGeometry(0.085, 0.44, 4, 8);
  const leftArm = new THREE.Mesh(armGeo, cloakMat);
  leftArm.position.set(-0.42, 1.22, 0);
  leftArm.castShadow = true;
  const rightArm = new THREE.Mesh(armGeo, cloakMat);
  rightArm.position.set(0.42, 1.22, 0);
  rightArm.castShadow = true;
  root.add(leftArm, rightArm);

  // Grounded contact shadow disc
  const shadowDisc = new THREE.Mesh(
    new THREE.CircleGeometry(0.58, 16),
    new THREE.MeshBasicMaterial({ color: '#0c1824', transparent: true, opacity: 0.32, depthWrite: false }),
  );
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.04;
  root.add(shadowDisc);

  scene.add(root);

  const state = {
    x: -3.2,
    y: sampleTerrainHeight(-3.2, 86),
    z: 86,
    vy: 0,
    yaw: 0.14, // slightly looking toward Aqueduct & Lighthouse
    speed: 0,
    grounded: true,
    animPhase: 0,
    mounted: false,
    celebrating: false,
    mesh: root,
    parts: { leftLeg, rightLeg, leftArm, rightArm, cape, core },
  };
  root.position.set(state.x, state.y, state.z);
  root.rotation.y = state.yaw;
  return state;
}

export function updateExplorer(state, input, cameraYaw, dt, time) {
  if (state.mounted) {
    state.mesh.visible = false;
    return 0;
  }
  state.mesh.visible = true;

  let moveX = 0;
  let moveZ = 0;
  // +X right, -Z forward matching cameraYaw = atan2(fx, -fz)
  const fx = Math.sin(cameraYaw);
  const fz = -Math.cos(cameraYaw);
  const rx = Math.cos(cameraYaw);
  const rz = Math.sin(cameraYaw);

  if (input.forward) { moveX += fx; moveZ += fz; }
  if (input.back) { moveX -= fx; moveZ -= fz; }
  if (input.right) { moveX += rx; moveZ += rz; }
  if (input.left) { moveX -= rx; moveZ -= rz; }

  const moving = Math.hypot(moveX, moveZ) > 0.01;
  const targetSpeed = moving ? (input.sprint ? 11.8 : 7.4) : 0;
  state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 10);

  if (moving) {
    const len = Math.hypot(moveX, moveZ);
    const nx = moveX / len;
    const nz = moveZ / len;
    state.x += nx * state.speed * dt;
    state.z += nz * state.speed * dt;
    const targetYaw = Math.atan2(nx, -nz);
    let diff = targetYaw - state.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    state.yaw += diff * Math.min(1, dt * 11);
  }

  // Soft boundary keep-in-world
  const dist = Math.hypot(state.x, state.z);
  if (dist > 142) {
    state.x = (state.x / dist) * 142;
    state.z = (state.z / dist) * 142;
  }

  const floorY = Math.max(SEA_LEVEL - 0.15, sampleTerrainHeight(state.x, state.z));
  if (input.jump && state.grounded) {
    state.vy = 9.2;
    state.grounded = false;
  }
  state.vy -= 22.5 * dt;
  state.y += state.vy * dt;
  if (state.y <= floorY) {
    state.y = floorY;
    state.vy = 0;
    state.grounded = true;
  }

  state.mesh.position.set(state.x, state.y, state.z);
  state.mesh.rotation.y = -state.yaw;

  // Articulated stride / celebratory arm raise
  const speedRatio = Math.min(1, state.speed / 10);
  state.animPhase += dt * (4.0 + speedRatio * 9.5);
  const swing = Math.sin(state.animPhase) * 0.65 * speedRatio;
  state.parts.leftLeg.rotation.x = swing;
  state.parts.rightLeg.rotation.x = -swing;
  if (state.celebrating) {
    state.parts.leftArm.rotation.x = -2.4 + Math.sin(time * 3.2) * 0.14;
    state.parts.rightArm.rotation.x = -2.4 - Math.sin(time * 3.2) * 0.14;
  } else {
    state.parts.leftArm.rotation.x = -swing * 0.85;
    state.parts.rightArm.rotation.x = swing * 0.85;
  }
  state.parts.cape.rotation.x = 0.18 + speedRatio * 0.45 + Math.sin(time * 4.4) * 0.08;
  state.parts.core.rotation.y += dt * 2.4;

  return moving && state.grounded ? state.speed : 0;
}

export function poseExplorerForShowcase(state, x, z, yaw, celebrating = false) {
  state.mounted = false;
  state.x = x;
  state.z = z;
  state.y = Math.max(SEA_LEVEL, sampleTerrainHeight(x, z));
  state.yaw = yaw;
  state.vy = 0;
  state.grounded = true;
  state.celebrating = celebrating;
  state.mesh.visible = true;
  state.mesh.position.set(state.x, state.y, state.z);
  state.mesh.rotation.y = -yaw;
  if (celebrating) {
    state.parts.leftArm.rotation.x = -2.5;
    state.parts.rightArm.rotation.x = -2.5;
    state.parts.cape.rotation.x = 0.56;
  }
}
