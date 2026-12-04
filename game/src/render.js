// Every pixel of Kestrel Star Atlas: the starfield and the Aurelia system, the survey
// ship, the HUD with fuel / hull / ore / data / discoveries / score, the discovery log
// panel, the minimap, and the title / pause / game-over / complete screens. One canvas,
// one fixed 1280x720 logical view; the camera follows the ship through the system.

import { createRandom } from './random.js';
import { FONT, FONT_MONO, PALETTE, PLANETS, STAR_NAME, STATIONS, SYSTEM_NAME, VIEW, WORLD } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';
export const SCREEN_COMPLETE = 'complete';

const LOG_ROWS = 6;
const PANEL_W = 308;

function makeStars(random, count, w, h) {
  const stars = [];
  for (let i = 0; i < count; i += 1) {
    stars.push({ x: random() * w, y: random() * h, r: 0.5 + random() * 1.6, tw: random() * Math.PI * 2 });
  }
  return stars;
}

function fmtTime(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  // A fixed backing store at the logical size (times the device pixel ratio), so text
  // and lines stay crisp instead of stretching the canvas's 300x150 default.
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  canvas.width = VIEW.width * dpr;
  canvas.height = VIEW.height * dpr;
  const rng = createRandom(20261204);
  const layers = [
    { stars: makeStars(rng, 130, WORLD.width, WORLD.height), factor: 0.25, alpha: 0.45 },
    { stars: makeStars(rng, 110, WORLD.width, WORLD.height), factor: 0.5, alpha: 0.7 },
    { stars: makeStars(rng, 80, WORLD.width, WORLD.height), factor: 0.85, alpha: 1 },
  ];
  const nebulae = [];
  for (let i = 0; i < 7; i += 1) {
    nebulae.push({
      x: rng() * WORLD.width, y: rng() * WORLD.height, r: 260 + rng() * 320,
      color: ['#1c2a55', '#3a1c55', '#123a3a', '#552a1c'][i % 4],
    });
  }

  function cameraFor(state) {
    const ship = state.ship;
    const x = Math.max(0, Math.min(WORLD.width - VIEW.width, ship.x - VIEW.width / 2));
    const y = Math.max(0, Math.min(WORLD.height - VIEW.height, ship.y - VIEW.height / 2));
    return { x, y };
  }

  function drawBackground(cam, time) {
    const grad = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    grad.addColorStop(0, PALETTE.spaceEdge);
    grad.addColorStop(1, PALETTE.space);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    for (const neb of nebulae) {
      const nx = neb.x - cam.x * 0.6;
      const ny = neb.y - cam.y * 0.6;
      if (nx < -neb.r || nx > VIEW.width + neb.r || ny < -neb.r || ny > VIEW.height + neb.r) continue;
      const g = ctx.createRadialGradient(nx, ny, 0, nx, ny, neb.r);
      g.addColorStop(0, neb.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = g;
      ctx.fillRect(nx - neb.r, ny - neb.r, neb.r * 2, neb.r * 2);
      ctx.globalAlpha = 1;
    }
    for (const layer of layers) {
      for (const star of layer.stars) {
        const sx = star.x - cam.x * layer.factor;
        const sy = star.y - cam.y * layer.factor;
        if (sx < -4 || sx > VIEW.width + 4 || sy < -4 || sy > VIEW.height + 4) continue;
        ctx.globalAlpha = layer.alpha * (0.7 + 0.3 * Math.sin(time * 1.5 + star.tw));
        ctx.fillStyle = '#dfe8ff';
        ctx.beginPath();
        ctx.arc(sx, sy, star.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawStar(cam) {
    const x = WORLD.starX - cam.x;
    const y = WORLD.starY - cam.y;
    if (x < -260 || x > VIEW.width + 260 || y < -260 || y > VIEW.height + 260) return;
    const glow = ctx.createRadialGradient(x, y, 0, x, y, WORLD.starR * 2.4);
    glow.addColorStop(0, 'rgba(255, 157, 69, 0.55)');
    glow.addColorStop(0.5, 'rgba(255, 120, 40, 0.16)');
    glow.addColorStop(1, 'rgba(255, 120, 40, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - WORLD.starR * 2.4, y - WORLD.starR * 2.4, WORLD.starR * 4.8, WORLD.starR * 4.8);
    const body = ctx.createRadialGradient(x - 30, y - 30, 10, x, y, WORLD.starR);
    body.addColorStop(0, '#fff3c4');
    body.addColorStop(0.55, PALETTE.star);
    body.addColorStop(1, '#ff7a2f');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(x, y, WORLD.starR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff8e0';
    ctx.font = `600 15px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(STAR_NAME, x, y + WORLD.starR + 24);
  }

  function drawOrbitRings(cam) {
    ctx.strokeStyle = 'rgba(140, 170, 255, 0.10)';
    ctx.lineWidth = 1;
    for (const planet of PLANETS) {
      ctx.beginPath();
      ctx.arc(WORLD.starX - cam.x, WORLD.starY - cam.y, planet.orbit, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function drawPlanet(cam, planet, pos, time) {
    const x = pos.x - cam.x;
    const y = pos.y - cam.y;
    if (x < -120 || x > VIEW.width + 120 || y < -120 || y > VIEW.height + 120) return;
    if (planet.ring) {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(-0.35);
      ctx.strokeStyle = 'rgba(216, 160, 110, 0.55)';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.ellipse(0, 0, planet.radius * 1.9, planet.radius * 0.5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
    const g = ctx.createRadialGradient(x - planet.radius * 0.35, y - planet.radius * 0.4, planet.radius * 0.1, x, y, planet.radius);
    g.addColorStop(0, planet.color);
    g.addColorStop(1, planet.dark);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, planet.radius, 0, Math.PI * 2);
    ctx.fill();
    // Craters / surface marks, seeded per planet so they never move.
    const craters = createRandom(Math.floor(planet.seed * 1e9));
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    for (let i = 0; i < 4; i += 1) {
      const a = craters() * Math.PI * 2;
      const d = craters() * planet.radius * 0.55;
      ctx.beginPath();
      ctx.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, 2.5 + craters() * 4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Labels sit above the planet, unless that would run under the HUD — then they
    // sit below it instead, so they are always readable.
    const labelAbove = y - planet.radius - 12 > 76;
    const nameY = labelAbove ? y - planet.radius - 12 : y + planet.radius + 20;
    const subY = labelAbove ? y + planet.radius + 20 : y + planet.radius + 36;
    if (planet.surveyed) {
      ctx.strokeStyle = PALETTE.good;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 5]);
      ctx.beginPath();
      ctx.arc(x, y, planet.radius + 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = PALETTE.good;
      ctx.font = `700 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('✓ CHARTED', x, nameY);
    } else {
      ctx.fillStyle = PALETTE.text;
      ctx.font = `600 14px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(planet.name, x, nameY);
      ctx.fillStyle = PALETTE.warn;
      ctx.font = `500 11px ${FONT}`;
      ctx.fillText('UNEXPLORED', x, subY);
    }
  }

  function drawStations(cam, state) {
    for (const station of STATIONS) {
      const x = station.x - cam.x;
      const y = station.y - cam.y;
      if (x < -180 || x > VIEW.width + 180 || y < -180 || y > VIEW.height + 180) continue;
      ctx.strokeStyle = station.color;
      ctx.globalAlpha = 0.35;
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.beginPath();
      ctx.arc(x, y, 150, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      ctx.fillStyle = '#1b2742';
      ctx.strokeStyle = station.color;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = station.color;
      ctx.beginPath();
      ctx.moveTo(x - 44, y);
      ctx.lineTo(x + 44, y);
      ctx.moveTo(x, y - 14);
      ctx.lineTo(x, y + 14);
      ctx.stroke();
      ctx.fillStyle = station.color;
      ctx.beginPath();
      ctx.arc(x, y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.text;
      ctx.font = `600 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(station.name, x, y - 34);
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `500 11px ${FONT}`;
      ctx.fillText('DOCK: refuel + repair', x, y + 44);
    }
    if (state.docked) {
      ctx.fillStyle = PALETTE.good;
      ctx.font = `700 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`DOCKED — ${state.docked.name} · refuelling + repairing`, VIEW.width / 2, VIEW.height - 178);
    }
  }

  function drawAsteroids(cam, state) {
    for (const rock of state.asteroids) {
      const x = rock.x - cam.x;
      const y = rock.y - cam.y;
      if (x < -40 || x > VIEW.width + 40 || y < -40 || y > VIEW.height + 40) continue;
      const shape = createRandom(Math.floor(rock.seed * 1e9));
      const points = [];
      for (let i = 0; i < 7; i += 1) {
        const a = (i / 7) * Math.PI * 2;
        const r = rock.r * (0.75 + shape() * 0.45);
        points.push([Math.cos(a) * r, Math.sin(a) * r]);
      }
      ctx.fillStyle = rock.ore > 0 ? '#8d8578' : '#4a463e';
      ctx.strokeStyle = rock.ore > 0 ? '#b8ac96' : '#5c564a';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      points.forEach(([px, py], i) => {
        if (i === 0) ctx.moveTo(x + px, y + py);
        else ctx.lineTo(x + px, y + py);
      });
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      if (rock.ore > 0) {
        ctx.fillStyle = '#ffd27f';
        ctx.beginPath();
        ctx.arc(x - rock.r * 0.3, y - rock.r * 0.2, 2.5, 0, Math.PI * 2);
        ctx.arc(x + rock.r * 0.35, y + rock.r * 0.3, 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function drawAnomalies(cam, state) {
    for (const anomaly of state.anomalies) {
      if (anomaly.scanned) continue;
      const x = anomaly.x - cam.x;
      const y = anomaly.y - cam.y;
      if (x < -40 || x > VIEW.width + 40 || y < -40 || y > VIEW.height + 40) continue;
      const pulse = 0.6 + 0.4 * Math.sin(anomaly.phase * 3);
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(Math.PI / 4);
      ctx.strokeStyle = PALETTE.anomaly;
      ctx.globalAlpha = 0.4 + 0.5 * pulse;
      ctx.lineWidth = 2;
      ctx.strokeRect(-11, -11, 22, 22);
      ctx.globalAlpha = 1;
      ctx.fillStyle = PALETTE.anomaly;
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
      ctx.fillStyle = PALETTE.anomaly;
      ctx.font = `600 12px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('SIGNAL ANOMALY', x, y - 24);
    }
  }

  function drawBeacon(cam, state) {
    const beacon = state.beacon;
    if (!beacon) return;
    const x = beacon.x - cam.x;
    const y = beacon.y - cam.y;
    ctx.strokeStyle = PALETTE.beacon;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(x, y, 12 + 3 * Math.sin(state.time * 5), 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - 18, y);
    ctx.lineTo(x + 18, y);
    ctx.moveTo(x, y - 18);
    ctx.lineTo(x, y + 18);
    ctx.stroke();
    const ship = state.ship;
    ctx.strokeStyle = 'rgba(84, 255, 157, 0.35)';
    ctx.setLineDash([5, 7]);
    ctx.beginPath();
    ctx.moveTo(ship.x - cam.x, ship.y - cam.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.setLineDash([]);
  }

  function drawShip(cam, state, time) {
    const ship = state.ship;
    const x = ship.x - cam.x;
    const y = ship.y - cam.y;
    if (x < -60 || x > VIEW.width + 60 || y < -60 || y > VIEW.height + 60) return;
    const blink = state.invulnerable > 0 && Math.floor(time * 12) % 2 === 0;
    ctx.save();
    ctx.translate(x, y);
    // A soft halo so the ship reads at a glance, even against a bright planet.
    ctx.strokeStyle = 'rgba(232, 242, 255, 0.30)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.rotate(ship.angle + Math.PI / 2);
    if (blink) ctx.globalAlpha = 0.35;
    if (state.thrusting) {
      const flame = 16 + Math.random() * 10;
      const fg = ctx.createLinearGradient(0, 12, 0, 12 + flame);
      fg.addColorStop(0, '#fff3c4');
      fg.addColorStop(0.5, PALETTE.flame);
      fg.addColorStop(1, 'rgba(255, 120, 40, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(-6, 12);
      ctx.lineTo(0, 12 + flame);
      ctx.lineTo(6, 12);
      ctx.closePath();
      ctx.fill();
    }
    // Survey ship silhouette: swept hull, twin solar wings, cockpit.
    ctx.fillStyle = PALETTE.ship;
    ctx.strokeStyle = PALETTE.shipTrim;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.lineTo(10, 6);
    ctx.lineTo(16, 12);
    ctx.lineTo(6, 12);
    ctx.lineTo(4, 6);
    ctx.lineTo(-4, 6);
    ctx.lineTo(-6, 12);
    ctx.lineTo(-16, 12);
    ctx.lineTo(-10, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#1b3a5c';
    ctx.beginPath();
    ctx.arc(0, -6, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.shipTrim;
    ctx.fillRect(-22, 8, 12, 3);
    ctx.fillRect(10, 8, 12, 3);
    ctx.restore();
    ctx.globalAlpha = 1;
    // Scan ring over the target being scanned.
    if (state.scanTarget) {
      let tx = 0;
      let ty = 0;
      if (state.scanTarget.name) {
        const pos = { x: WORLD.starX + Math.cos(state.scanTarget.angle) * state.scanTarget.orbit, y: WORLD.starY + Math.sin(state.scanTarget.angle) * state.scanTarget.orbit };
        tx = pos.x - cam.x;
        ty = pos.y - cam.y;
      } else {
        tx = state.scanTarget.x - cam.x;
        ty = state.scanTarget.y - cam.y;
      }
      const label = state.scanTarget.name ? `SCANNING ${state.scanTarget.name.toUpperCase()}` : state.scanTarget.ore !== undefined ? 'MINING ASTEROID' : 'DECODING ANOMALY';
      const radius = (state.scanTarget.radius || state.scanTarget.r || 14) + 16;
      ctx.strokeStyle = 'rgba(84, 200, 255, 0.35)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tx, ty, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#54c8ff';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(tx, ty, radius, -Math.PI / 2, -Math.PI / 2 + state.scanProgress * Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#54c8ff';
      ctx.font = `700 13px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`${label} ${Math.floor(state.scanProgress * 100)}%`, tx, ty - radius - 10);
    }
  }

  function bar(x, y, w, h, frac, color, label, value) {
    ctx.fillStyle = 'rgba(0,0,0,0.55)';
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = color;
    ctx.fillRect(x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, Math.max(0, frac))), h - 4);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 12px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 6, y + h / 2 + 4);
    ctx.textAlign = 'right';
    ctx.fillText(value, x + w - 6, y + h / 2 + 4);
  }

  function drawHud(state, screen, best) {
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(0, 0, VIEW.width, 52);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, 52.5);
    ctx.lineTo(VIEW.width, 52.5);
    ctx.stroke();
    const fuelColor = state.ship.fuel < 25 ? PALETTE.bad : state.ship.fuel < 50 ? PALETTE.warn : PALETTE.good;
    const hullColor = state.ship.hull < 30 ? PALETTE.bad : state.ship.hull < 60 ? PALETTE.warn : PALETTE.good;
    bar(12, 12, 190, 28, state.ship.fuel / 100, fuelColor, 'FUEL', `${Math.ceil(state.ship.fuel)}`);
    bar(212, 12, 190, 28, state.ship.hull / 100, hullColor, 'HULL', `${Math.ceil(state.ship.hull)}`);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 15px ${FONT_MONO}`;
    ctx.textAlign = 'left';
    ctx.fillText(`ORE ${state.ore}`, 420, 31);
    ctx.fillText(`DATA ${state.data}`, 500, 31);
    ctx.fillStyle = state.discoveries >= 7 ? PALETTE.good : PALETTE.warn;
    ctx.fillText(`CHARTED ${state.discoveries}/7`, 600, 31);
    ctx.fillStyle = PALETTE.text;
    ctx.textAlign = 'right';
    ctx.fillText(`SCORE ${state.score}`, 1010, 31);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 14px ${FONT_MONO}`;
    ctx.fillText(fmtTime(state.time), 1130, 31);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `500 12px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(`Objective: chart all 7 planets of ${SYSTEM_NAME} — dock at a station to refuel & repair`, 12, 68);
    if (state.ship.fuel < 25 && screen === SCREEN_PLAY) {
      ctx.fillStyle = PALETTE.bad;
      ctx.font = `700 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText('LOW FUEL — reach a station!', VIEW.width / 2, 92);
    }
    if (state.stranded > 0 && screen === SCREEN_PLAY) {
      ctx.fillStyle = PALETTE.bad;
      ctx.font = `700 15px ${FONT}`;
      ctx.textAlign = 'center';
      ctx.fillText(`ADRIFT… rescue in ${Math.max(0, STRANDED_SECONDS - state.stranded).toFixed(1)}s`, VIEW.width / 2, 92);
    }
  }

  function drawLog(state) {
    const x = VIEW.width - PANEL_W - 12;
    const y = 76;
    const rowH = 34;
    const h = 30 + LOG_ROWS * rowH;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x, y, PANEL_W, h);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(x + 0.5, y + 0.5, PANEL_W, h);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 13px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText('DISCOVERY LOG', x + 12, y + 20);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `500 11px ${FONT}`;
    ctx.textAlign = 'right';
    ctx.fillText(`${state.discoveries}/7 planets`, x + PANEL_W - 12, y + 20);
    const entries = state.log.slice(-LOG_ROWS);
    ctx.font = `500 12px ${FONT}`;
    ctx.textAlign = 'left';
    entries.forEach((entry, i) => {
      const ey = y + 34 + i * rowH;
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText(fmtTime(entry.time), x + 12, ey + 12);
      ctx.fillStyle = PALETTE.log;
      // Wrap the entry into at most two lines; cut the rest off with an ellipsis so
      // rows never run into each other.
      const maxW = PANEL_W - 66;
      const words = entry.text.split(' ');
      const lines = [];
      let line = '';
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (ctx.measureText(test).width > maxW && line) {
          lines.push(line);
          line = word;
        } else {
          line = test;
        }
      }
      if (line) lines.push(line);
      while (lines.length > 2) {
        lines.pop();
        lines[1] = `${lines[1].replace(/…$/, '')}…`;
      }
      lines.forEach((text, li) => ctx.fillText(text, x + 58, ey + 12 + li * 13));
    });
    if (state.log.length === 0) {
      ctx.fillStyle = PALETTE.muted;
      ctx.fillText('Nothing found yet — fly to a planet.', x + 12, y + 48);
    }
  }

  function drawMinimap(state) {
    const mw = 200;
    const mh = 150;
    const x0 = 12;
    const y0 = VIEW.height - mh - 12;
    const sx = mw / WORLD.width;
    const sy = mh / WORLD.height;
    ctx.fillStyle = PALETTE.panel;
    ctx.fillRect(x0, y0, mw, mh);
    ctx.strokeStyle = PALETTE.panelEdge;
    ctx.strokeRect(x0 + 0.5, y0 + 0.5, mw, mh);
    ctx.fillStyle = PALETTE.star;
    ctx.beginPath();
    ctx.arc(x0 + WORLD.starX * sx, y0 + WORLD.starY * sy, 4, 0, Math.PI * 2);
    ctx.fill();
    for (const planet of state.planets) {
      const px = x0 + (WORLD.starX + Math.cos(planet.angle) * planet.orbit) * sx;
      const py = y0 + (WORLD.starY + Math.sin(planet.angle) * planet.orbit) * sy;
      ctx.fillStyle = planet.surveyed ? PALETTE.good : planet.color;
      ctx.beginPath();
      ctx.arc(px, py, planet.surveyed ? 2.5 : 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
    for (const station of STATIONS) {
      ctx.fillStyle = station.color;
      ctx.fillRect(x0 + station.x * sx - 3, y0 + station.y * sy - 3, 6, 6);
    }
    for (const anomaly of state.anomalies) {
      if (anomaly.scanned) continue;
      ctx.fillStyle = PALETTE.anomaly;
      ctx.fillRect(x0 + anomaly.x * sx - 2, y0 + anomaly.y * sy - 2, 4, 4);
    }
    if (state.beacon) {
      ctx.strokeStyle = PALETTE.beacon;
      ctx.beginPath();
      ctx.arc(x0 + state.beacon.x * sx, y0 + state.beacon.y * sy, 4, 0, Math.PI * 2);
      ctx.stroke();
    }
    const ship = state.ship;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x0 + ship.x * sx, y0 + ship.y * sy, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.strokeRect(x0 + ship.x * sx - 7, y0 + ship.y * sy - 7, 14, 14);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 11px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(SYSTEM_NAME, x0 + 4, y0 - 6);
  }

  function drawControlsHint() {
    ctx.fillStyle = 'rgba(10, 16, 36, 0.75)';
    ctx.fillRect(0, VIEW.height - 30, VIEW.width, 30);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `500 12px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('WASD / arrows — thrust    ·    Click — set nav beacon    ·    Hold SPACE / mouse — autopilot to beacon    ·    P — pause    ·    M — sound    ·    R — restart', VIEW.width / 2, VIEW.height - 11);
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(4, 6, 16, 0.62)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 64px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('KESTREL STAR ATLAS', VIEW.width / 2, 218);
    ctx.fillStyle = PALETTE.shipTrim;
    ctx.font = `600 22px ${FONT}`;
    ctx.fillText(`A survey of the ${SYSTEM_NAME} system`, VIEW.width / 2, 256);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `500 16px ${FONT}`;
    ctx.fillText('Pilot the survey ship Kestrel. Chart all 7 planets, mine the belt, decode the anomalies.', VIEW.width / 2, 300);
    ctx.fillText('Dock at Haven Station or Relay Outpost to refuel and repair. Mind your fuel — the Reach is wide.', VIEW.width / 2, 326);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 20px ${FONT}`;
    ctx.fillText('Press SPACE or click to launch', VIEW.width / 2, 392);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `500 14px ${FONT}`;
    ctx.fillText('WASD / arrows — thrust · Click — nav beacon · Hold SPACE / mouse — autopilot · P — pause · M — sound', VIEW.width / 2, 428);
    if (best > 0) {
      ctx.fillStyle = PALETTE.warn;
      ctx.font = `600 15px ${FONT}`;
      ctx.fillText(`Best survey score: ${best}`, VIEW.width / 2, 466);
    }
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(4, 6, 16, 0.66)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `800 44px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED', VIEW.width / 2, 330);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `500 16px ${FONT}`;
    ctx.fillText('Press P or SPACE to resume · R to restart the survey', VIEW.width / 2, 368);
  }

  function drawOver(state, best) {
    ctx.fillStyle = 'rgba(20, 4, 6, 0.72)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.bad;
    ctx.font = `800 46px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText(state.over === 'stranded' ? 'ADRIFT IN THE REACH' : 'KESTREL LOST', VIEW.width / 2, 280);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `500 17px ${FONT}`;
    ctx.fillText(
      state.over === 'stranded'
        ? 'Out of fuel, adrift between the stars. The rescue beacon did its work — barely.'
        : 'Hull breached. The Reach keeps its secrets this time.',
      VIEW.width / 2, 320,
    );
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText(`Planets charted ${state.discoveries}/7 · Ore ${state.ore} · Data ${state.data} · Score ${state.score} · Best ${best}`, VIEW.width / 2, 362);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 19px ${FONT}`;
    ctx.fillText('Press SPACE or click to survey again', VIEW.width / 2, 414);
  }

  function drawComplete(state, best) {
    ctx.fillStyle = 'rgba(4, 16, 8, 0.66)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = PALETTE.good;
    ctx.font = `800 46px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('SURVEY COMPLETE', VIEW.width / 2, 250);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `500 18px ${FONT}`;
    ctx.fillText(`All 7 planets of ${SYSTEM_NAME} charted by the Kestrel.`, VIEW.width / 2, 292);
    ctx.fillStyle = PALETTE.muted;
    ctx.font = `600 16px ${FONT}`;
    ctx.fillText(`Ore ${state.ore} · Data ${state.data} · Time ${fmtTime(state.time)}`, VIEW.width / 2, 330);
    ctx.fillStyle = PALETTE.warn;
    ctx.font = `700 22px ${FONT}`;
    ctx.fillText(`Final score ${state.score} · Best ${best}`, VIEW.width / 2, 372);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `700 19px ${FONT}`;
    ctx.fillText('Press SPACE or click to survey again', VIEW.width / 2, 424);
  }

  function drawWorld(state, cam, time) {
    drawBackground(cam, time);
    drawOrbitRings(cam);
    drawStar(cam);
    drawStations(cam, state);
    drawAsteroids(cam, state);
    drawAnomalies(cam, state);
    for (const planet of state.planets) {
      const pos = { x: WORLD.starX + Math.cos(planet.angle) * planet.orbit, y: WORLD.starY + Math.sin(planet.angle) * planet.orbit };
      drawPlanet(cam, planet, pos, time);
    }
    drawBeacon(cam, state);
    drawShip(cam, state, time);
  }

  function draw(state, screen, best, muted) {
    const scale = Math.min(canvas.width / VIEW.width, canvas.height / VIEW.height);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    const cam = cameraFor(state);
    const time = state.time;
    if (screen === SCREEN_TITLE) {
      // The title looks over the live system with the star down at the lower right,
      // clear of the title text in the middle.
      const titleCam = { x: WORLD.starX - 1000, y: WORLD.starY - 560 };
      drawBackground(titleCam, time);
      drawOrbitRings(titleCam);
      drawStar(titleCam);
      drawStations(titleCam, state);
      drawAsteroids(titleCam, state);
      drawAnomalies(titleCam, state);
      for (const planet of state.planets) {
        const pos = { x: WORLD.starX + Math.cos(planet.angle) * planet.orbit, y: WORLD.starY + Math.sin(planet.angle) * planet.orbit };
        drawPlanet(titleCam, planet, pos, time);
      }
      drawTitle(state, best);
      return;
    }
    drawWorld(state, cam, time);
    drawHud(state, screen, best);
    drawLog(state);
    drawMinimap(state);
    if (screen === SCREEN_PLAY) drawControlsHint();
    if (screen === SCREEN_PAUSED) drawPaused();
    if (screen === SCREEN_OVER) drawOver(state, best);
    if (screen === SCREEN_COMPLETE) drawComplete(state, best);
    if (muted) {
      ctx.fillStyle = PALETTE.muted;
      ctx.font = `600 12px ${FONT}`;
      ctx.textAlign = 'right';
      ctx.fillText('SOUND OFF (M)', VIEW.width - 12, VIEW.height - 44);
    }
  }

  /** Convert a canvas pixel (CSS pixels) to world coordinates for the click beacon. */
  function toWorld(state, px, py) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = VIEW.width / rect.width;
    const scaleY = VIEW.height / rect.height;
    const cam = cameraFor(state);
    return { x: px * scaleX + cam.x, y: py * scaleY + cam.y };
  }

  return { draw, toWorld };
}
