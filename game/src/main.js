import * as THREE from 'three';
import { buildArchipelagoWorld, LANDMARK_SPECS } from './terrain.js';
import { buildAllLandmarks, updateLandmarks } from './landmarks.js';
import { createExplorer, updateExplorer, poseExplorerForShowcase } from './character.js';
import { createWindSkiff, updateWindSkiff, poseSkiffForShowcase } from './vehicle.js';
import { createCameraRig, updateFollowCamera, setShowcaseCamera, nudgeCameraOrbit } from './camera.js';
import { createQuestSystem, updateQuestProgression, tryActivateNearbyBeacon, getActiveObjective, cycleActiveRoute } from './quests.js';
import { createCartographySystem, renderMinimap, renderWorldMap, mapClickToWorld } from './map.js';
import { createSoundEngine, unlockSoundEngine, updateSoundscape, playBeaconChord } from './audio.js';

export function bootSolsticeGame() {
  const canvas = document.getElementById('game-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2('#dfcdb1', 0.0034);

  const camera = new THREE.PerspectiveCamera(56, window.innerWidth / window.innerHeight, 0.5, 1300);
  const camRig = createCameraRig(camera);

  setupGoldenHourLighting(scene);
  const world = buildArchipelagoWorld(scene);
  const landmarks = buildAllLandmarks(scene, world.textures);
  const explorer = createExplorer(scene);
  const skiff = createWindSkiff(scene, world.textures);
  const quests = createQuestSystem(scene);
  const carto = createCartographySystem();
  const audio = createSoundEngine();

  const ctx = {
    renderer, scene, camRig, world, landmarks, explorer, skiff, quests, carto, audio,
    input: { forward: false, back: false, left: false, right: false, sprint: false, jump: false },
    started: false,
    mapOpen: false,
    dragging: false,
    lastMouseX: 0,
    lastMouseY: 0,
    time: 0,
  };

  bindUiAndInput(ctx);

  const shotMode = new URLSearchParams(window.location.search).get('shot');
  if (shotMode) applyShowcasePreset(ctx, shotMode);

  let prevMs = performance.now();
  const tick = (nowMs) => {
    const dt = Math.min(0.05, Math.max(0.001, (nowMs - prevMs) / 1000));
    prevMs = nowMs;
    stepSimulation(ctx, dt, shotMode);
    renderer.render(scene, camera);
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return ctx;
}

export function applyShowcasePreset(ctx, shot) {
  ctx.started = true;
  document.getElementById('title-overlay')?.classList.add('hidden');
  ctx.quests.bannerTimer = 0;

  if (shot === 'horizon') {
    // COVER: Explorer on scenic ridge road beside parked Wind-Skiff overlooking ALL 5 landmarks
    poseExplorerForShowcase(ctx.explorer, -2.8, 86.2, -0.08, false);
    poseSkiffForShowcase(ctx.skiff, 4.6, 81.2, -0.42, 0, 0);
    setShowcaseCamera(ctx.camRig, [0.4, 14.5, 97.6], [1.2, 11.4, 4.0], 61);
    ctx.camRig.yaw = 0.04;
    ctx.quests.activeBeaconId = 'lighthouse';
  } else if (shot === 'vehicle') {
    // Riding the Wind-Skiff across the turquoise strait toward the Aqueduct & Lighthouse
    ctx.explorer.mounted = true;
    ctx.explorer.mesh.visible = false;
    poseSkiffForShowcase(ctx.skiff, 8.2, 43.0, -0.48, 26.5, 1.2);
    ctx.skiff.occupied = true;
    ctx.skiff.boost = 0.78;
    ctx.skiff.boosting = true;
    setShowcaseCamera(ctx.camRig, [15.5, 5.8, 54.0], [-10.0, 9.2, 6.0], 60);
    ctx.camRig.yaw = -0.48;
    ctx.quests.activeBeaconId = 'lighthouse';
    document.getElementById('boost-card')?.classList.remove('hidden');
  } else if (shot === 'map') {
    // Full cartographic World Map open showing terrain contours, all 5 landmarks, route & expedition log
    poseExplorerForShowcase(ctx.explorer, -2, 82, 0.25, false);
    poseSkiffForShowcase(ctx.skiff, 12, 68, -0.4, 0, 0);
    ctx.quests.discovered.add('lighthouse');
    ctx.quests.discovered.add('aqueduct');
    ctx.quests.lit.add('lighthouse');
    ctx.quests.activeBeaconId = 'caldera';
    setShowcaseCamera(ctx.camRig, [0, 32, 96], [0, 10, 0], 56);
    setWorldMapOpen(ctx, true);
  } else if (shot === 'landmark') {
    // Character on foot at the Great Solar Lighthouse restoring its golden beacon beam
    ctx.quests.discovered.add('lighthouse');
    ctx.quests.discovered.add('aqueduct');
    ctx.quests.lit.add('lighthouse');
    ctx.quests.activeBeaconId = 'caldera';
    ctx.quests.bannerInfo = {
      eyebrow: 'BEACON RESTORED',
      title: 'Great Solar Lighthouse',
      sub: '1 / 4 Sun Beacons Lit · Skyward Beam Active',
    };
    ctx.quests.bannerTimer = 99;
    poseExplorerForShowcase(ctx.explorer, -48.6, -2.0, -0.82, true);
    poseSkiffForShowcase(ctx.skiff, -41.0, 5.8, -0.9, 0, 0);
    // Offset framing so lighthouse lantern & skyward beam sit cleanly left of the banner, Citadel on right
    setShowcaseCamera(ctx.camRig, [-24.0, 20.5, 25.0], [-45.5, 23.0, -14.0], 60);
    ctx.camRig.yaw = -0.58;
  }
  updateQuestProgression(ctx.quests, ctx.explorer.x, ctx.explorer.z, 0.016, 1.5);
  updateLandmarks(ctx.landmarks, 1.5, 0.016, ctx.quests.lit);
  refreshHud(ctx);
}

export function stepSimulation(ctx, dt, shotMode) {
  ctx.time += dt;
  ctx.world.sky.material.uniforms.uTime.value = ctx.time;
  ctx.world.water.material.uniforms.uTime.value = ctx.time;

  let footSpeed = 0;
  let skiffSpeed = 0;

  if (!shotMode && ctx.started && !ctx.mapOpen) {
    if (ctx.explorer.mounted) {
      skiffSpeed = updateWindSkiff(ctx.skiff, ctx.input, dt, ctx.time);
      ctx.explorer.x = ctx.skiff.x;
      ctx.explorer.y = ctx.skiff.y;
      ctx.explorer.z = ctx.skiff.z;
      ctx.explorer.yaw = ctx.skiff.yaw;
      ctx.camRig.yaw += (ctx.skiff.yaw - ctx.camRig.yaw) * Math.min(1, dt * 3.2);
    } else {
      footSpeed = updateExplorer(ctx.explorer, ctx.input, ctx.camRig.yaw, dt, ctx.time);
      updateWindSkiff(ctx.skiff, { forward: false, back: false, left: false, right: false, jump: false }, dt, ctx.time);
    }
    const focus = ctx.explorer.mounted ? ctx.skiff : ctx.explorer;
    updateFollowCamera(ctx.camRig, focus, focus.yaw, ctx.explorer.mounted, skiffSpeed, dt);
  }

  const px = ctx.explorer.mounted ? ctx.skiff.x : ctx.explorer.x;
  const pz = ctx.explorer.mounted ? ctx.skiff.z : ctx.explorer.z;
  updateQuestProgression(ctx.quests, px, pz, shotMode ? 0 : dt, ctx.time);
  updateLandmarks(ctx.landmarks, ctx.time, dt, ctx.quests.lit);
  updateSoundscape(ctx.audio, footSpeed, skiffSpeed, dt, ctx.time);
  refreshHud(ctx);
}

function setupGoldenHourLighting(scene) {
  const hemi = new THREE.HemisphereLight('#88c8f2', '#c89b62', 0.92);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight('#ffd79a', 2.45);
  sun.position.set(-100, 82, -160);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.near = 20;
  sun.shadow.camera.far = 420;
  const d = 145;
  sun.shadow.camera.left = -d;
  sun.shadow.camera.right = d;
  sun.shadow.camera.top = d;
  sun.shadow.camera.bottom = -d;
  sun.shadow.bias = -0.0005;
  scene.add(sun);

  // Subtle warm sea bounce fill from south so shadowed cliffs retain rich Aegean readability
  const fill = new THREE.DirectionalLight('#ffd6b0', 0.55);
  fill.position.set(80, 42, 130);
  scene.add(fill);
}

function bindUiAndInput(ctx) {
  const startGame = () => {
    ctx.started = true;
    unlockSoundEngine(ctx.audio);
    document.getElementById('title-overlay')?.classList.add('hidden');
  };
  document.getElementById('play-btn')?.addEventListener('click', startGame);
  document.getElementById('minimap-wrap')?.addEventListener('click', () => setWorldMapOpen(ctx, !ctx.mapOpen));
  document.getElementById('close-map-btn')?.addEventListener('click', () => setWorldMapOpen(ctx, false));

  document.getElementById('worldmap-canvas')?.addEventListener('click', (e) => {
    const pt = mapClickToWorld(ctx.carto, e.currentTarget, e.clientX, e.clientY);
    if (pt) {
      ctx.quests.customPin = pt;
      refreshHud(ctx);
    }
  });

  window.addEventListener('resize', () => {
    ctx.camRig.camera.aspect = window.innerWidth / window.innerHeight;
    ctx.camRig.camera.updateProjectionMatrix();
    ctx.renderer.setSize(window.innerWidth, window.innerHeight);
  });

  window.addEventListener('keydown', (e) => {
    if (!ctx.started && ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'Space'].includes(e.code)) startGame();
    if (e.code === 'KeyW' || e.code === 'ArrowUp') ctx.input.forward = true;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') ctx.input.back = true;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') ctx.input.left = true;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') ctx.input.right = true;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') ctx.input.sprint = true;
    if (e.code === 'Space') ctx.input.jump = true;

    if (e.code === 'KeyM') setWorldMapOpen(ctx, !ctx.mapOpen);
    if (e.code === 'Tab') {
      e.preventDefault();
      cycleActiveRoute(ctx.quests);
      refreshHud(ctx);
    }
    if (e.code === 'KeyE') handleInteract(ctx);
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyW' || e.code === 'ArrowUp') ctx.input.forward = false;
    if (e.code === 'KeyS' || e.code === 'ArrowDown') ctx.input.back = false;
    if (e.code === 'KeyA' || e.code === 'ArrowLeft') ctx.input.left = false;
    if (e.code === 'KeyD' || e.code === 'ArrowRight') ctx.input.right = false;
    if (e.code === 'ShiftLeft' || e.code === 'ShiftRight') ctx.input.sprint = false;
    if (e.code === 'Space') ctx.input.jump = false;
  });

  const canvas = document.getElementById('game-canvas');
  canvas.addEventListener('mousedown', (e) => {
    if (!ctx.started) return;
    ctx.dragging = true;
    ctx.lastMouseX = e.clientX;
    ctx.lastMouseY = e.clientY;
  });
  window.addEventListener('mouseup', () => { ctx.dragging = false; });
  window.addEventListener('mousemove', (e) => {
    if (!ctx.dragging || ctx.mapOpen) return;
    nudgeCameraOrbit(ctx.camRig, e.clientX - ctx.lastMouseX, e.clientY - ctx.lastMouseY);
    ctx.lastMouseX = e.clientX;
    ctx.lastMouseY = e.clientY;
  });
}

function handleInteract(ctx) {
  unlockSoundEngine(ctx.audio);
  const px = ctx.explorer.mounted ? ctx.skiff.x : ctx.explorer.x;
  const pz = ctx.explorer.mounted ? ctx.skiff.z : ctx.explorer.z;

  const activated = tryActivateNearbyBeacon(ctx.quests, px, pz);
  if (activated) {
    playBeaconChord(ctx.audio);
    return;
  }

  if (ctx.explorer.mounted) {
    ctx.explorer.mounted = false;
    ctx.skiff.occupied = false;
    ctx.explorer.x = ctx.skiff.x - Math.cos(ctx.skiff.yaw) * 2.8;
    ctx.explorer.z = ctx.skiff.z - Math.sin(ctx.skiff.yaw) * 2.8;
    ctx.explorer.mesh.visible = true;
  } else if (Math.hypot(ctx.explorer.x - ctx.skiff.x, ctx.explorer.z - ctx.skiff.z) < 8.5) {
    ctx.explorer.mounted = true;
    ctx.skiff.occupied = true;
    ctx.explorer.mesh.visible = false;
  }
}

function setWorldMapOpen(ctx, open) {
  ctx.mapOpen = open;
  const el = document.getElementById('world-map-overlay');
  if (el) el.classList.toggle('hidden', !open);
  if (open) {
    populateMapSidebar(ctx);
    refreshHud(ctx);
  }
}

function populateMapSidebar(ctx) {
  const stats = document.getElementById('map-stats');
  if (stats) {
    const pct = Math.round(((ctx.quests.discovered.size + ctx.quests.lit.size) / (LANDMARK_SPECS.length + ctx.quests.beacons.length)) * 100);
    stats.innerHTML = `
      <div class="stat-box"><strong>${ctx.quests.lit.size}/${ctx.quests.beacons.length}</strong><span>Beacons Lit</span></div>
      <div class="stat-box"><strong>${ctx.quests.discovered.size}/${LANDMARK_SPECS.length}</strong><span>Landmarks</span></div>
      <div class="stat-box"><strong>${pct}%</strong><span>Explored</span></div>
      <div class="stat-box"><strong>2</strong><span>Modes</span></div>
    `;
  }
  const list = document.getElementById('map-route-list');
  if (list) {
    list.innerHTML = '';
    for (const b of ctx.quests.beacons) {
      const btn = document.createElement('button');
      btn.type = 'button';
      const isLit = ctx.quests.lit.has(b.id);
      const isAct = ctx.quests.activeBeaconId === b.id && !ctx.quests.customPin;
      btn.className = `route-btn${isAct ? ' active' : ''}`;
      btn.innerHTML = `<div class="rb-name"><span>${b.shortName}</span><span class="rb-done">${isLit ? 'LIT ✓' : 'DORMANT'}</span></div><div class="rb-sub">${b.routeName}</div>`;
      btn.addEventListener('click', () => {
        ctx.quests.customPin = null;
        ctx.quests.activeBeaconId = b.id;
        populateMapSidebar(ctx);
        refreshHud(ctx);
      });
      list.appendChild(btn);
    }
  }
}

function refreshHud(ctx) {
  const px = ctx.explorer.mounted ? ctx.skiff.x : ctx.explorer.x;
  const pz = ctx.explorer.mounted ? ctx.skiff.z : ctx.explorer.z;
  const headingYaw = ctx.explorer.mounted ? ctx.skiff.yaw : ctx.camRig.yaw;
  const obj = getActiveObjective(ctx.quests, px, pz);

  document.getElementById('quest-progress').textContent = `${ctx.quests.lit.size} / ${ctx.quests.beacons.length} SUN BEACONS`;
  document.getElementById('quest-target').textContent = obj.name;
  document.getElementById('quest-dist').textContent = `${obj.distance} m`;
  document.getElementById('quest-route').textContent = obj.routeName;
  document.getElementById('landmark-count').textContent = `${ctx.quests.discovered.size} / ${LANDMARK_SPECS.length} Landmarks`;

  const modeDot = document.getElementById('mode-icon');
  const modeLabel = document.getElementById('mode-label');
  const speedEl = document.getElementById('speed-readout');
  const boostCard = document.getElementById('boost-card');
  if (ctx.explorer.mounted) {
    modeDot.className = 'mode-dot skiff';
    modeLabel.textContent = ctx.skiff.onWater ? 'SKIFF · SEA' : 'SKIFF · LAND';
    speedEl.textContent = `${Math.round(Math.abs(ctx.skiff.speed) * 1.4)} kt`;
    boostCard.classList.remove('hidden');
    const pct = Math.round(ctx.skiff.boost * 100);
    document.getElementById('boost-pct').textContent = `${pct}%`;
    document.getElementById('boost-fill').style.width = `${pct}%`;
  } else {
    modeDot.className = 'mode-dot foot';
    modeLabel.textContent = 'ON FOOT';
    speedEl.textContent = `${Math.round(ctx.explorer.speed * 1.2)} kt`;
    boostCard.classList.add('hidden');
  }

  // Contextual prompt
  const prompt = document.getElementById('interact-prompt');
  const promptTxt = document.getElementById('interact-text');
  const nearBeacon = ctx.quests.beacons.find((b) => !ctx.quests.lit.has(b.id) && Math.hypot(px - b.x, pz - b.z) < b.radius + 6);
  const nearSkiff = !ctx.explorer.mounted && Math.hypot(ctx.explorer.x - ctx.skiff.x, ctx.explorer.z - ctx.skiff.z) < 8.5;
  if (nearBeacon) {
    prompt.classList.remove('hidden');
    promptTxt.textContent = `Restore ${nearBeacon.shortName}`;
  } else if (nearSkiff && !ctx.mapOpen) {
    prompt.classList.remove('hidden');
    promptTxt.textContent = 'Board Solar Wind-Skiff';
  } else {
    prompt.classList.add('hidden');
  }

  // Banner visibility
  const banner = document.getElementById('discovery-banner');
  if (ctx.quests.bannerTimer > 0 && ctx.quests.bannerInfo && !ctx.mapOpen) {
    banner.classList.remove('hidden');
    document.getElementById('banner-eyebrow').textContent = ctx.quests.bannerInfo.eyebrow;
    document.getElementById('banner-title').textContent = ctx.quests.bannerInfo.title;
    document.getElementById('banner-sub').textContent = ctx.quests.bannerInfo.sub;
  } else {
    banner.classList.add('hidden');
  }

  // Draw compass bar
  drawCompassBar(document.getElementById('compass-canvas'), headingYaw, px, pz, ctx.quests);

  // Draw minimap
  const mmCanvas = document.getElementById('minimap-canvas');
  const mmCtx = mmCanvas.getContext('2d');
  renderMinimap(ctx.carto, mmCtx, mmCanvas.width, mmCanvas.height, { px, pz, headingYaw, skiff: ctx.skiff, quests: ctx.quests });

  // Draw full World Map when open
  if (ctx.mapOpen) {
    const wmCanvas = document.getElementById('worldmap-canvas');
    const wmCtx = wmCanvas.getContext('2d');
    renderWorldMap(ctx.carto, wmCtx, wmCanvas.width, wmCanvas.height, { px, pz, headingYaw, skiff: ctx.skiff, quests: ctx.quests });
  }
}

function drawCompassBar(canvas, headingYaw, px, pz, quests) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  const fovRad = Math.PI * 0.92;
  const projectYaw = (targetYaw) => {
    let diff = targetYaw - headingYaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    return w * 0.5 + (diff / (fovRad * 0.5)) * (w * 0.48);
  };

  // Cardinal bearings
  const cardinals = [
    ['N', 0], ['NE', Math.PI * 0.25], ['E', Math.PI * 0.5], ['SE', Math.PI * 0.75],
    ['S', Math.PI], ['SW', -Math.PI * 0.75], ['W', -Math.PI * 0.5], ['NW', -Math.PI * 0.25],
  ];
  ctx.textAlign = 'center';
  for (const [label, yaw] of cardinals) {
    const x = projectYaw(yaw);
    if (x < 18 || x > w - 18) continue;
    ctx.fillStyle = label === 'N' ? '#ff9166' : 'rgba(247, 241, 227, 0.78)';
    ctx.font = label.length === 1 ? 'bold 13px Georgia, serif' : 'bold 10px sans-serif';
    ctx.fillText(label, x, 17);
    ctx.fillStyle = 'rgba(243, 198, 105, 0.45)';
    ctx.fillRect(x - 0.5, 22, 1, 5);
  }

  // Landmark pips
  for (const lm of LANDMARK_SPECS) {
    const bearing = Math.atan2(lm.x - px, -(lm.z - pz));
    const x = projectYaw(bearing);
    if (x < 18 || x > w - 18) continue;
    const isLit = quests.lit.has(lm.id);
    const isTarget = lm.id === quests.activeBeaconId;
    ctx.beginPath();
    ctx.arc(x, 32, isTarget ? 5.2 : 3.8, 0, Math.PI * 2);
    ctx.fillStyle = isLit ? '#4cf0e6' : isTarget ? '#ffe073' : lm.isBeacon ? '#f3b74d' : '#ded4bc';
    ctx.fill();
    ctx.strokeStyle = '#111d29';
    ctx.lineWidth = 1.2;
    ctx.stroke();
  }

  // Center reticle tick
  ctx.fillStyle = '#ffe194';
  ctx.beginPath();
  ctx.moveTo(w * 0.5, 4);
  ctx.lineTo(w * 0.5 - 4, 0);
  ctx.lineTo(w * 0.5 + 4, 0);
  ctx.closePath();
  ctx.fill();
}

bootSolsticeGame();
