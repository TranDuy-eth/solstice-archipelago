import * as THREE from 'three';
import { LANDMARK_SPECS, ROAD_POLYLINES, sampleTerrainHeight, SEA_LEVEL } from './terrain.js';

export function createQuestSystem(scene) {
  const beacons = LANDMARK_SPECS.filter((l) => l.isBeacon);
  const discovered = new Set(['aqueduct']); // Sunken Aqueduct immediately visible from ridge
  const lit = new Set();
  const routeRibbon = createRouteChevronRibbon(scene);
  return {
    beacons,
    discovered,
    lit,
    activeBeaconId: beacons[0].id,
    customPin: null,
    routeRibbon,
    bannerTimer: 0,
    bannerInfo: null,
  };
}

export function getActiveRoutePoints(quests, playerX, playerZ) {
  if (quests.customPin) {
    return [[playerX, playerZ], [quests.customPin.x, quests.customPin.z]];
  }
  const id = quests.activeBeaconId;
  if (id === 'lighthouse') {
    return [
      [playerX, playerZ], [-2, 82], [6, 66], [-4, 52], [-12, 38],
      [-12, 20], [-22, 8], [-38, 2], [-50, -2], [-58, -10],
    ];
  }
  if (id === 'windmills') {
    return [[playerX, playerZ], [6, 66], [24, 56], [42, 42], [56, 26], [68, 14]];
  }
  if (id === 'caldera') {
    return [[playerX, playerZ], [-12, 20], [4, -4], [14, -28], [18, -50], [24, -74]];
  }
  if (id === 'citadel') {
    return [[playerX, playerZ], [-12, 20], [-38, 2], [-58, -10], [-62, -32], [-60, -54], [-54, -78]];
  }
  return ROAD_POLYLINES[0];
}

export function updateQuestProgression(quests, playerX, playerZ, dt, time) {
  // Check automatic landmark discovery when approaching
  for (const lm of LANDMARK_SPECS) {
    const d = Math.hypot(playerX - lm.x, playerZ - lm.z);
    if (d < lm.radius + 14 && !quests.discovered.has(lm.id)) {
      quests.discovered.add(lm.id);
      quests.bannerInfo = {
        eyebrow: 'LANDMARK DISCOVERED',
        title: lm.name,
        sub: `${quests.discovered.size} / ${LANDMARK_SPECS.length} Landmarks Charted`,
      };
      quests.bannerTimer = 4.2;
    }
  }

  // Update 3D floating golden route chevron markers leading forward along the chosen route
  const pts = getActiveRoutePoints(quests, playerX, playerZ);
  animateRouteRibbons(quests.routeRibbon, pts, time);

  if (quests.bannerTimer > 0) {
    quests.bannerTimer = Math.max(0, quests.bannerTimer - dt);
  }
}

export function tryActivateNearbyBeacon(quests, playerX, playerZ) {
  for (const lm of quests.beacons) {
    if (quests.lit.has(lm.id)) continue;
    if (Math.hypot(playerX - lm.x, playerZ - lm.z) < lm.radius + 6) {
      quests.lit.add(lm.id);
      quests.discovered.add(lm.id);
      quests.bannerInfo = {
        eyebrow: 'BEACON RESTORED',
        title: lm.name,
        sub: `${quests.lit.size} / ${quests.beacons.length} Sun Beacons Lit · Skyward Beam Active`,
      };
      quests.bannerTimer = 5.4;
      const next = quests.beacons.find((b) => !quests.lit.has(b.id));
      if (next) quests.activeBeaconId = next.id;
      return lm;
    }
  }
  return null;
}

export function getActiveObjective(quests, playerX, playerZ) {
  if (quests.customPin) {
    return {
      name: 'Pinned Waypoint',
      routeName: 'Custom Bearing',
      x: quests.customPin.x,
      z: quests.customPin.z,
      distance: Math.round(Math.hypot(quests.customPin.x - playerX, quests.customPin.z - playerZ)),
    };
  }
  const target = LANDMARK_SPECS.find((l) => l.id === quests.activeBeaconId) || quests.beacons[0];
  return {
    name: target.name,
    routeName: target.routeName,
    x: target.x,
    z: target.z,
    distance: Math.round(Math.hypot(target.x - playerX, target.z - playerZ)),
  };
}

export function cycleActiveRoute(quests) {
  quests.customPin = null;
  const idx = quests.beacons.findIndex((b) => b.id === quests.activeBeaconId);
  const next = quests.beacons[(idx + 1) % quests.beacons.length];
  quests.activeBeaconId = next.id;
  return next;
}

function createRouteChevronRibbon(scene) {
  const count = 24;
  const group = new THREE.Group();
  const geo = new THREE.RingGeometry(0.6, 1.05, 3);
  geo.rotateX(-Math.PI / 2);
  const markers = [];
  for (let i = 0; i < count; i++) {
    const mat = new THREE.MeshBasicMaterial({
      color: i % 2 === 0 ? '#ffe07d' : '#ffbd4a',
      transparent: true,
      opacity: 0.78,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const m = new THREE.Mesh(geo, mat);
    group.add(m);
    markers.push(m);
  }
  scene.add(group);
  return { group, markers };
}

function animateRouteRibbons(ribbon, pts, time) {
  if (!pts || pts.length < 2) return;
  const segLens = [];
  let total = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const d = Math.hypot(pts[i + 1][0] - pts[i][0], pts[i + 1][1] - pts[i][1]);
    segLens.push(d);
    total += d;
  }
  if (total < 1) return;

  const markers = ribbon.markers;
  for (let i = 0; i < markers.length; i++) {
    const tDist = (((i / markers.length) + time * 0.03) % 1) * total;
    let acc = 0;
    let seg = 0;
    while (seg < segLens.length - 1 && acc + segLens[seg] < tDist) {
      acc += segLens[seg];
      seg++;
    }
    const localT = segLens[seg] > 0.001 ? (tDist - acc) / segLens[seg] : 0;
    const ax = pts[seg][0];
    const az = pts[seg][1];
    const bx = pts[seg + 1][0];
    const bz = pts[seg + 1][1];
    const x = ax + (bx - ax) * localT;
    const z = az + (bz - az) * localT;
    const y = Math.max(SEA_LEVEL, sampleTerrainHeight(x, z)) + 1.0 + Math.sin(time * 3.5 + i) * 0.18;
    const yaw = Math.atan2(bx - ax, bz - az);
    const m = markers[i];
    m.position.set(x, y, z);
    m.rotation.set(0, yaw, 0);
    m.material.opacity = 0.35 + (Math.sin(time * 3.8 - i * 0.6) * 0.5 + 0.5) * 0.55;
  }
}
