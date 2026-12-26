import * as THREE from 'three';
import { sampleTerrainHeight, SEA_LEVEL } from './terrain.js';

export function createCameraRig(camera) {
  return {
    camera,
    yaw: 0.04,
    pitch: 0.16,
    dist: 12.5,
    currentPos: new THREE.Vector3(0, 16, 100),
    currentLook: new THREE.Vector3(0, 10, 40),
    lockedShowcase: false,
  };
}

export function updateFollowCamera(rig, targetPos, targetYaw, isRiding, speed, dt) {
  if (rig.lockedShowcase) return;

  const desiredDist = isRiding ? 14.2 + Math.min(3.4, Math.abs(speed) * 0.1) : 10.6;
  rig.dist += (desiredDist - rig.dist) * Math.min(1, dt * 5);

  const fx = Math.sin(rig.yaw);
  const fz = -Math.cos(rig.yaw);
  const desiredX = targetPos.x - fx * rig.dist * Math.cos(rig.pitch);
  const desiredZ = targetPos.z - fz * rig.dist * Math.cos(rig.pitch);
  const rawY = targetPos.y + (isRiding ? 3.8 : 2.6) + Math.sin(rig.pitch) * rig.dist;
  const floorAtCam = Math.max(SEA_LEVEL, sampleTerrainHeight(desiredX, desiredZ));
  // Hard camera terrain clearance rule: always >= groundY + 1.8
  const desiredY = Math.max(rawY, floorAtCam + 2.2);

  rig.currentPos.lerp(new THREE.Vector3(desiredX, desiredY, desiredZ), Math.min(1, dt * 7.5));
  const camGround = Math.max(SEA_LEVEL, sampleTerrainHeight(rig.currentPos.x, rig.currentPos.z));
  if (rig.currentPos.y < camGround + 1.85) rig.currentPos.y = camGround + 1.85;

  const lookTarget = new THREE.Vector3(
    targetPos.x + Math.sin(targetYaw) * (isRiding ? 4.8 : 2.4),
    targetPos.y + (isRiding ? 2.6 : 1.9),
    targetPos.z - Math.cos(targetYaw) * (isRiding ? 4.8 : 2.4),
  );
  rig.currentLook.lerp(lookTarget, Math.min(1, dt * 9));

  const targetFov = isRiding ? 58 + Math.min(12, Math.abs(speed) * 0.34) : 56;
  if (Math.abs(rig.camera.fov - targetFov) > 0.08) {
    rig.camera.fov += (targetFov - rig.camera.fov) * Math.min(1, dt * 6);
    rig.camera.updateProjectionMatrix();
  }

  rig.camera.position.copy(rig.currentPos);
  rig.camera.lookAt(rig.currentLook);
}

export function setShowcaseCamera(rig, pos, lookAt, fov = 56) {
  const floorAtPos = Math.max(SEA_LEVEL, sampleTerrainHeight(pos[0], pos[2]));
  const safeY = Math.max(pos[1], floorAtPos + 2.0);
  rig.lockedShowcase = true;
  rig.camera.fov = fov;
  rig.camera.updateProjectionMatrix();
  rig.camera.position.set(pos[0], safeY, pos[2]);
  rig.camera.lookAt(lookAt[0], lookAt[1], lookAt[2]);
  rig.currentPos.copy(rig.camera.position);
  rig.currentLook.set(lookAt[0], lookAt[1], lookAt[2]);
}

export function nudgeCameraOrbit(rig, dx, dy) {
  if (rig.lockedShowcase) return;
  rig.yaw += dx * 0.0048;
  rig.pitch = Math.max(-0.08, Math.min(0.62, rig.pitch + dy * 0.0038));
}
