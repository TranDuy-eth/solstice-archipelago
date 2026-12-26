import { sampleTerrainHeight, LANDMARK_SPECS, ROAD_POLYLINES, MAP_EXTENT, getRoadProximity } from './terrain.js';
import { getActiveRoutePoints } from './quests.js';

export function createCartographySystem() {
  const terrainCanvas = bakeTerrainChartCanvas(520);
  return { terrainCanvas, worldExtent: MAP_EXTENT };
}

export function renderMinimap(carto, ctx, w, h, state) {
  ctx.clearRect(0, 0, w, h);
  // Show tight, crisp archipelago chart matching exact 3D terrain & roads
  ctx.drawImage(carto.terrainCanvas, 0, 0, w, h);

  const toX = (wx) => ((wx + carto.worldExtent) / (carto.worldExtent * 2)) * w;
  const toY = (wz) => ((wz + carto.worldExtent) / (carto.worldExtent * 2)) * h;

  // Plotted route
  const routePts = getActiveRoutePoints(state.quests, state.px, state.pz);
  drawDashedRoute(ctx, routePts, toX, toY, 2.2);

  // Landmarks
  for (const lm of LANDMARK_SPECS) {
    const mx = toX(lm.x);
    const my = toY(lm.z);
    const isLit = state.quests.lit.has(lm.id);
    ctx.beginPath();
    ctx.arc(mx, my, lm.isBeacon ? 4.4 : 3.2, 0, Math.PI * 2);
    ctx.fillStyle = isLit ? '#4cf0e6' : lm.isBeacon ? '#ffd666' : '#f4ecd8';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#112030';
    ctx.stroke();
  }

  // Custom waypoint pin
  if (state.quests.customPin) {
    const cx = toX(state.quests.customPin.x);
    const cy = toY(state.quests.customPin.z);
    ctx.fillStyle = '#ff5ca8';
    ctx.beginPath();
    ctx.arc(cx, cy, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 1.4;
    ctx.stroke();
  }

  // Wind-Skiff icon
  const sx = toX(state.skiff.x);
  const sy = toY(state.skiff.z);
  ctx.fillStyle = '#ff7c57';
  ctx.beginPath();
  ctx.arc(sx, sy, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#112030';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  // Player heading cone & dot
  const px = toX(state.px);
  const py = toY(state.pz);
  const fx = Math.sin(state.headingYaw);
  const fz = -Math.cos(state.headingYaw);
  const ang = Math.atan2(fz, fx);
  ctx.fillStyle = 'rgba(60, 242, 226, 0.28)';
  ctx.beginPath();
  ctx.moveTo(px, py);
  ctx.arc(px, py, 16, ang - 0.55, ang + 0.55);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#3cf2e2';
  ctx.beginPath();
  ctx.arc(px, py, 4.1, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0a1622';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // North arrow indicator
  ctx.fillStyle = 'rgba(10, 18, 28, 0.72)';
  ctx.fillRect(w * 0.5 - 10, 3, 20, 13);
  ctx.fillStyle = '#ffe194';
  ctx.font = 'bold 10px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', w * 0.5, 13);
}

export function renderWorldMap(carto, ctx, w, h, state) {
  ctx.clearRect(0, 0, w, h);
  ctx.fillStyle = '#13384c';
  ctx.fillRect(0, 0, w, h);

  // Keep square terrain mapping centered inside the chart frame with clean ocean margins
  const size = Math.min(w, h) - 24;
  const ox = (w - size) * 0.5;
  const oy = (h - size) * 0.5;
  carto.lastRect = { ox, oy, size };

  ctx.drawImage(carto.terrainCanvas, ox, oy, size, size);

  // Subtle nautical latitude / longitude rhumb lines
  ctx.strokeStyle = 'rgba(243, 215, 152, 0.16)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 6; i++) {
    const gx = ox + (size / 6) * i;
    const gy = oy + (size / 6) * i;
    ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(w, gy); ctx.stroke();
  }

  // Ornate border frame
  ctx.strokeStyle = 'rgba(243, 198, 105, 0.52)';
  ctx.lineWidth = 2;
  ctx.strokeRect(10, 10, w - 20, h - 20);

  const toX = (wx) => ox + ((wx + carto.worldExtent) / (carto.worldExtent * 2)) * size;
  const toY = (wz) => oy + ((wz + carto.worldExtent) / (carto.worldExtent * 2)) * size;

  // Draw active plotted course
  const routePts = getActiveRoutePoints(state.quests, state.px, state.pz);
  drawDashedRoute(ctx, routePts, toX, toY, 4.0);

  // Draw all 5 landmarks with clear nautical medallions & crisp labels
  ctx.textAlign = 'center';
  for (const lm of LANDMARK_SPECS) {
    const mx = toX(lm.x);
    const my = toY(lm.z);
    const isLit = state.quests.lit.has(lm.id);
    const isTarget = lm.id === state.quests.activeBeaconId && !state.quests.customPin;

    if (isTarget || isLit) {
      ctx.beginPath();
      ctx.arc(mx, my, 17, 0, Math.PI * 2);
      ctx.strokeStyle = isLit ? 'rgba(76, 240, 230, 0.85)' : 'rgba(255, 214, 102, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    ctx.beginPath();
    ctx.arc(mx, my, 10.5, 0, Math.PI * 2);
    ctx.fillStyle = isLit ? '#26b8b0' : lm.isBeacon ? '#e0a938' : '#dcd0b4';
    ctx.fill();
    ctx.lineWidth = 2.2;
    ctx.strokeStyle = '#111e2c';
    ctx.stroke();

    ctx.fillStyle = '#111e2c';
    ctx.font = 'bold 12px Georgia, serif';
    ctx.fillText(isLit ? '✓' : lm.isBeacon ? '✦' : '∩', mx, my + 4);

    // High-contrast label pill so text stays razor sharp on contact sheets
    ctx.font = 'bold 13px "Segoe UI", sans-serif';
    const tw = ctx.measureText(lm.shortName).width + 14;
    const ly = my + (lm.id === 'aqueduct' ? -24 : lm.id === 'lighthouse' ? -24 : -24);
    ctx.fillStyle = 'rgba(12, 22, 34, 0.88)';
    roundRect(ctx, mx - tw / 2, ly - 11, tw, 21, 6);
    ctx.fill();
    ctx.strokeStyle = isLit ? '#4cf0e6' : 'rgba(243, 198, 105, 0.72)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#fff9ec';
    ctx.fillText(lm.shortName, mx, ly + 4);
  }

  // Custom waypoint pin
  if (state.quests.customPin) {
    const cx = toX(state.quests.customPin.x);
    const cy = toY(state.quests.customPin.z);
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fillStyle = '#ff5ca8';
    ctx.fill();
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 2.2;
    ctx.stroke();
    ctx.font = 'bold 11px sans-serif';
    ctx.fillStyle = '#fff';
    ctx.fillText('WAYPOINT', cx, cy - 13);
  }

  // Wind-Skiff marker
  const sx = toX(state.skiff.x);
  const sy = toY(state.skiff.z);
  ctx.fillStyle = '#ff7c57';
  ctx.beginPath();
  ctx.moveTo(sx, sy - 8);
  ctx.lineTo(sx + 7, sy + 6);
  ctx.lineTo(sx - 7, sy + 6);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#111e2c';
  ctx.lineWidth = 1.8;
  ctx.stroke();

  // Player marker
  const px = toX(state.px);
  const py = toY(state.pz);
  ctx.fillStyle = '#3cf2e2';
  ctx.beginPath();
  ctx.arc(px, py, 7.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0d1926';
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.fillStyle = 'rgba(12, 22, 34, 0.85)';
  roundRect(ctx, px - 28, py + 12, 56, 17, 5);
  ctx.fill();
  ctx.fillStyle = '#3cf2e2';
  ctx.font = 'bold 10px sans-serif';
  ctx.fillText('YOU', px, py + 24);

  // Decorative cartographic Compass Rose in bottom-right ocean corner
  drawCompassRose(ctx, w - 76, h - 76, 42);
  // Scale bar in bottom-left
  ctx.strokeStyle = '#ffe194';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(32, h - 34); ctx.lineTo(132, h - 34);
  ctx.moveTo(32, h - 40); ctx.lineTo(32, h - 28);
  ctx.moveTo(132, h - 40); ctx.lineTo(132, h - 28);
  ctx.stroke();
  ctx.fillStyle = '#ffe194';
  ctx.font = 'bold 11px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('~50 METERS', 82, h - 42);
}

export function mapClickToWorld(carto, canvas, clientX, clientY) {
  if (!carto.lastRect) return null;
  const rect = canvas.getBoundingClientRect();
  const x = ((clientX - rect.left) / rect.width) * canvas.width;
  const y = ((clientY - rect.top) / rect.height) * canvas.height;
  const { ox, oy, size } = carto.lastRect;
  const wx = ((x - ox) / size) * (carto.worldExtent * 2) - carto.worldExtent;
  const wz = ((y - oy) / size) * (carto.worldExtent * 2) - carto.worldExtent;
  if (Math.abs(wx) > carto.worldExtent || Math.abs(wz) > carto.worldExtent) return null;
  return { x: wx, z: wz };
}

function bakeTerrainChartCanvas(size) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(size, size);
  const d = img.data;

  for (let py = 0; py < size; py++) {
    const wz = (py / (size - 1)) * (MAP_EXTENT * 2) - MAP_EXTENT;
    for (let px = 0; px < size; px++) {
      const wx = (px / (size - 1)) * (MAP_EXTENT * 2) - MAP_EXTENT;
      const h = sampleTerrainHeight(wx, wz);
      const road = getRoadProximity(wx, wz);
      const calD = Math.hypot(wx - 24, wz + 74);
      let r = 20; let g = 74; let b = 102;

      if (h < 0) {
        // Bathymetric Aegean depth rings
        const depth = -h;
        if (depth < 1.8) { r = 68; g = 192; b = 186; }
        else if (depth < 4.2) { r = 34; g = 142; b = 158; }
        else if (depth < 6.5) { r = 24; g = 102; b = 128; }
        else { r = 18; g = 70; b = 96; }
        // Crisp foam contour ring right along coastlines
        if (depth < 0.45) { r = 228; g = 236; b = 224; }
      } else {
        // Topographic terraced elevation bands + hill shading
        const hE = sampleTerrainHeight(wx + 2.2, wz);
        const hN = sampleTerrainHeight(wx, wz - 2.2);
        const shade = Math.max(0.75, Math.min(1.22, 1.0 + (hN - hE) * 0.08));
        if (h < 1.4) { r = 228; g = 206; b = 158; }
        else if (h < 6.5) { r = 138; g = 162; b = 92; }
        else if (h < 13.5) { r = 166; g = 172; b = 102; }
        else { r = 198; g = 184; b = 152; }

        if (calD < 34) {
          r = 76; g = 72; b = 78;
          if (h > 18) { r = 176; g = 92; b = 62; }
        }
        if (road > 0.35 && h > 0.4) {
          r = 236; g = 212; b = 156;
        }
        // Subtle topographic contour rings every 4 meters
        const frac = (h % 4 + 4) % 4;
        if (frac < 0.28) { r *= 0.78; g *= 0.78; b *= 0.78; }
        r *= shade; g *= shade; b *= shade;
      }

      const idx = (py * size + px) * 4;
      d[idx] = Math.min(255, Math.max(0, r));
      d[idx + 1] = Math.min(255, Math.max(0, g));
      d[idx + 2] = Math.min(255, Math.max(0, b));
      d[idx + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);

  // Crisp road causeway overlay lines
  ctx.strokeStyle = 'rgba(248, 228, 176, 0.85)';
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  for (const poly of ROAD_POLYLINES) {
    ctx.beginPath();
    poly.forEach(([wx, wz], i) => {
      const mx = ((wx + MAP_EXTENT) / (MAP_EXTENT * 2)) * size;
      const my = ((wz + MAP_EXTENT) / (MAP_EXTENT * 2)) * size;
      if (i === 0) ctx.moveTo(mx, my);
      else ctx.lineTo(mx, my);
    });
    ctx.stroke();
  }
  return c;
}

function drawDashedRoute(ctx, pts, toX, toY, width) {
  if (!pts || pts.length < 2) return;
  ctx.save();
  ctx.setLineDash([7, 5]);
  ctx.strokeStyle = '#152230';
  ctx.lineWidth = width + 2.4;
  ctx.beginPath();
  pts.forEach(([wx, wz], i) => (i === 0 ? ctx.moveTo(toX(wx), toY(wz)) : ctx.lineTo(toX(wx), toY(wz))));
  ctx.stroke();

  ctx.strokeStyle = '#ffe073';
  ctx.lineWidth = width;
  ctx.beginPath();
  pts.forEach(([wx, wz], i) => (i === 0 ? ctx.moveTo(toX(wx), toY(wz)) : ctx.lineTo(toX(wx), toY(wz))));
  ctx.stroke();
  ctx.restore();
}

function drawCompassRose(ctx, cx, cy, r) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(12, 22, 34, 0.84)';
  ctx.fill();
  ctx.strokeStyle = '#f3c669';
  ctx.lineWidth = 2;
  ctx.stroke();
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 2);
    ctx.fillStyle = i === 0 ? '#ff7c57' : '#f3c669';
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.78);
    ctx.lineTo(6, 0);
    ctx.lineTo(-6, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#fff9ec';
  ctx.font = 'bold 12px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('N', 0, -r + 12);
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
