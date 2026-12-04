// The survey simulation: one ship, seven orbiting planets, two stations, an asteroid
// belt and three signal anomalies, all inside the Aurelia Reach star system. The ship
// flies with thrust and drift; flying close to a planet (or a rock, or an anomaly) and
// holding still runs the scanner, and a finished scan writes a discovery into the log.
// Fuel burns on thrust and refills at a station; hull breaks on rocks and the star.
// Survey all seven planets and the mission is complete.

import {
  ANOMALY_COUNT, ASTEROID_COUNT, PLANETS, SCAN, SCORE, SHIP, STATIONS,
  STATION, SYSTEM_NAME, WORLD,
} from './config.js';

export const EVENT_DISCOVERY = 1;
export const EVENT_HIT = 2;
export const EVENT_OVER = 4;
export const EVENT_COMPLETE = 8;
export const EVENT_COLLECT = 16;
export const EVENT_DOCK = 32;

const STAR_HIT_DPS = 30;
const ROCK_HIT = 12;
const INVULNERABLE = 1.2;
const STRANDED_SECONDS = 4;
const STRANDED_SPEED = 10;

function planetPos(planet) {
  return {
    x: WORLD.starX + Math.cos(planet.angle) * planet.orbit,
    y: WORLD.starY + Math.sin(planet.angle) * planet.orbit,
  };
}

export function createWorld(random) {
  const state = {
    ship: { x: 0, y: 0, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: SHIP.fuelMax, hull: SHIP.hullMax },
    planets: [],
    asteroids: [],
    anomalies: [],
    log: [],
    ore: 0,
    data: 0,
    score: 0,
    discoveries: 0,
    time: 0,
    over: null,
    complete: false,
    scanTarget: null,
    scanProgress: 0,
    docked: null,
    invulnerable: 0,
    stranded: 0,
    thrusting: false,
    beacon: null,
  };

  function log(text) {
    state.log.push({ time: state.time, text });
    if (state.log.length > 40) state.log.shift();
  }

  function buildField() {
    state.planets = PLANETS.map((def) => ({
      ...def,
      angle: def.angle,
      speed: 0.05 * Math.pow(310 / def.orbit, 1.5),
      surveyed: false,
      seed: random(),
    }));
    state.asteroids = [];
    for (let i = 0; i < ASTEROID_COUNT; i += 1) {
      const belt = i % 2 === 0 ? 500 : 880;
      const angle = random() * Math.PI * 2;
      const radius = belt + (random() - 0.5) * 70;
      state.asteroids.push({
        x: WORLD.starX + Math.cos(angle) * radius,
        y: WORLD.starY + Math.sin(angle) * radius,
        vx: 0, vy: 0,
        r: 9 + random() * 11,
        ore: 3 + Math.floor(random() * 6),
        drift: (random() - 0.5) * 6,
        seed: random(),
      });
    }
    state.anomalies = [];
    for (let i = 0; i < ANOMALY_COUNT; i += 1) {
      let x = 0;
      let y = 0;
      do {
        x = 300 + random() * (WORLD.width - 600);
        y = 300 + random() * (WORLD.height - 600);
      } while (Math.hypot(x - WORLD.starX, y - WORLD.starY) < 260);
      state.anomalies.push({ x, y, scanned: false, phase: random() * Math.PI * 2 });
    }
  }

  function reset() {
    state.ship = { x: 780, y: 480, vx: 0, vy: 0, angle: -Math.PI / 2, fuel: SHIP.fuelMax, hull: SHIP.hullMax };
    state.log = [];
    state.ore = 0;
    state.data = 0;
    state.score = 0;
    state.discoveries = 0;
    state.time = 0;
    state.over = null;
    state.complete = false;
    state.scanTarget = null;
    state.scanProgress = 0;
    state.docked = null;
    state.invulnerable = 0;
    state.stranded = 0;
    state.thrusting = false;
    state.beacon = null;
    buildField();
    log(`Survey of ${SYSTEM_NAME} begins. Chart all 7 planets.`);
    log('Haven Station refuels and repairs — dock within its ring.');
  }

  function finishDiscovery(planet, pos) {
    planet.surveyed = true;
    state.discoveries += 1;
    const dataGain = planet.kind === 'both' ? 40 : 25;
    state.data += dataGain;
    state.score += SCORE.discovery;
    log(`DISCOVERED ${planet.name} — ${planet.note} (+${SCORE.discovery} pts, +${dataGain} data)`);
    state.scanTarget = null;
    state.scanProgress = 0;
    if (state.discoveries >= PLANETS.length) {
      state.complete = true;
      state.score += SCORE.completeBonus;
      log(`SURVEY COMPLETE — all 7 planets charted. Bonus +${SCORE.completeBonus} pts.`);
      return EVENT_DISCOVERY | EVENT_COMPLETE;
    }
    return EVENT_DISCOVERY;
  }

  function step(dt, thrust, autopilot) {
    if (state.over || state.complete) return 0;
    let events = 0;
    state.time += dt;
    if (state.invulnerable > 0) state.invulnerable -= dt;
    const ship = state.ship;

    // Planets drift along their orbits; asteroids drift slowly with their belt.
    for (const planet of state.planets) planet.angle += planet.speed * dt;
    for (const rock of state.asteroids) {
      rock.x += rock.drift * dt;
      rock.y += Math.sin(state.time * 0.4 + rock.seed * 9) * 2 * dt;
    }
    for (const anomaly of state.anomalies) anomaly.phase += dt;

    // Thrust: keys, or the autopilot steering to the beacon while Space/mouse is held.
    let tx = thrust.x;
    let ty = thrust.y;
    if (autopilot && state.beacon) {
      const dx = state.beacon.x - ship.x;
      const dy = state.beacon.y - ship.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 24) {
        const want = Math.atan2(dy, dx);
        let diff = want - ship.angle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ship.angle += Math.max(-SHIP.turnRate * dt, Math.min(SHIP.turnRate * dt, diff));
        const speed = Math.hypot(ship.vx, ship.vy);
        if (Math.abs(diff) < 0.6 && speed < SHIP.maxSpeed * 0.75) {
          tx = Math.cos(ship.angle);
          ty = Math.sin(ship.angle);
        }
      } else {
        state.beacon = null;
      }
    }
    const wantThrust = tx !== 0 || ty !== 0;
    state.thrusting = false;
    if (wantThrust && ship.fuel > 0) {
      const len = Math.hypot(tx, ty) || 1;
      ship.vx += (tx / len) * SHIP.thrust * dt;
      ship.vy += (ty / len) * SHIP.thrust * dt;
      ship.fuel = Math.max(0, ship.fuel - SHIP.fuelBurn * dt);
      state.thrusting = true;
      const speed = Math.hypot(ship.vx, ship.vy);
      if (speed > 1) ship.angle = Math.atan2(ship.vy, ship.vx);
    }
    // Drag and the speed cap, then move.
    const drag = Math.exp(-SHIP.drag * dt);
    ship.vx *= drag;
    ship.vy *= drag;
    const speed = Math.hypot(ship.vx, ship.vy);
    if (speed > SHIP.maxSpeed) {
      ship.vx = (ship.vx / speed) * SHIP.maxSpeed;
      ship.vy = (ship.vy / speed) * SHIP.maxSpeed;
    }
    ship.x += ship.vx * dt;
    ship.y += ship.vy * dt;
    if (ship.x < 40) { ship.x = 40; ship.vx = Math.abs(ship.vx) * 0.5; }
    if (ship.x > WORLD.width - 40) { ship.x = WORLD.width - 40; ship.vx = -Math.abs(ship.vx) * 0.5; }
    if (ship.y < 40) { ship.y = 40; ship.vy = Math.abs(ship.vy) * 0.5; }
    if (ship.y > WORLD.height - 40) { ship.y = WORLD.height - 40; ship.vy = -Math.abs(ship.vy) * 0.5; }

    // The star burns: too close and the hull cooks.
    const starDist = Math.hypot(ship.x - WORLD.starX, ship.y - WORLD.starY);
    if (starDist < WORLD.starR + SHIP.radius + 6) {
      ship.hull -= STAR_HIT_DPS * dt;
      const push = Math.atan2(ship.y - WORLD.starY, ship.x - WORLD.starX);
      ship.vx += Math.cos(push) * 260 * dt;
      ship.vy += Math.sin(push) * 260 * dt;
      if (state.invulnerable <= 0) {
        state.invulnerable = 0.5;
        events |= EVENT_HIT;
      }
    }

    // Rocks: a bump costs hull and bounces the ship away.
    for (const rock of state.asteroids) {
      const dx = ship.x - rock.x;
      const dy = ship.y - rock.y;
      const dist = Math.hypot(dx, dy);
      if (dist < rock.r + SHIP.radius && dist > 0.01) {
        if (state.invulnerable <= 0) {
          ship.hull -= ROCK_HIT;
          state.invulnerable = INVULNERABLE;
          events |= EVENT_HIT;
          log(`Hull strike — rock impact, -${ROCK_HIT} hull.`);
        }
        const nx = dx / dist;
        const ny = dy / dist;
        ship.vx = nx * 240 + rock.drift;
        ship.vy = ny * 240;
        ship.x = rock.x + nx * (rock.r + SHIP.radius + 2);
        ship.y = rock.y + ny * (rock.r + SHIP.radius + 2);
      }
    }

    // Stations refuel and repair while the ship sits inside the dock ring.
    state.docked = null;
    for (const station of STATIONS) {
      const dist = Math.hypot(ship.x - station.x, ship.y - station.y);
      if (dist < STATION.dockRange) {
        state.docked = station;
        const wasLow = ship.fuel < SHIP.fuelMax - 1 || ship.hull < SHIP.hullMax - 1;
        ship.fuel = Math.min(SHIP.fuelMax, ship.fuel + STATION.refuelRate * dt);
        ship.hull = Math.min(SHIP.hullMax, ship.hull + STATION.repairRate * dt);
        if (wasLow && ship.fuel >= SHIP.fuelMax && ship.hull >= SHIP.hullMax) {
          log(`${station.name}: tanks full, hull patched. Fly safe, surveyor.`);
        }
        events |= EVENT_DOCK;
        break;
      }
    }

    // Scanning: the nearest unscanned thing in range fills the scan ring.
    let target = null;
    let targetKind = null;
    let targetSeconds = SCAN.seconds;
    let bestDist = Infinity;
    for (const planet of state.planets) {
      if (planet.surveyed) continue;
      const pos = planetPos(planet);
      const dist = Math.hypot(ship.x - pos.x, ship.y - pos.y) - planet.radius;
      if (dist < SCAN.range && dist < bestDist) {
        bestDist = dist;
        target = planet;
        targetKind = 'planet';
        targetSeconds = SCAN.seconds;
      }
    }
    if (!target) {
      for (const rock of state.asteroids) {
        if (rock.ore <= 0) continue;
        const dist = Math.hypot(ship.x - rock.x, ship.y - rock.y) - rock.r;
        if (dist < SCAN.asteroidRange && dist < bestDist) {
          bestDist = dist;
          target = rock;
          targetKind = 'rock';
          targetSeconds = SCAN.asteroidSeconds;
        }
      }
    }
    if (!target) {
      for (const anomaly of state.anomalies) {
        if (anomaly.scanned) continue;
        const dist = Math.hypot(ship.x - anomaly.x, ship.y - anomaly.y);
        if (dist < SCAN.range && dist < bestDist) {
          bestDist = dist;
          target = anomaly;
          targetKind = 'anomaly';
          targetSeconds = SCAN.seconds;
        }
      }
    }
    if (target && ship.fuel > 0) {
      if (state.scanTarget !== target) {
        state.scanTarget = target;
        state.scanProgress = 0;
      }
      state.scanProgress += dt / targetSeconds;
      ship.fuel = Math.max(0, ship.fuel - SHIP.scanDrain * dt);
      if (state.scanProgress >= 1) {
        if (targetKind === 'planet') {
          const pos = planetPos(target);
          events |= finishDiscovery(target, pos);
        } else if (targetKind === 'rock') {
          state.ore += target.ore;
          state.score += target.ore * SCORE.ore;
          log(`Mined asteroid — +${target.ore} ore (+${target.ore * SCORE.ore} pts).`);
          target.ore = 0;
          state.scanTarget = null;
          state.scanProgress = 0;
          events |= EVENT_COLLECT;
        } else {
          target.scanned = true;
          state.data += 50;
          state.score += SCORE.anomaly;
          log(`ANOMALY decoded — a signal older than the Reach. +50 data, +${SCORE.anomaly} pts.`);
          state.scanTarget = null;
          state.scanProgress = 0;
          events |= EVENT_DISCOVERY;
        }
      }
    } else {
      state.scanTarget = null;
      state.scanProgress = 0;
    }

    // Losing: hull gone, or fuel gone and adrift.
    if (ship.hull <= 0) {
      ship.hull = 0;
      state.over = 'destroyed';
      log('KESTREL LOST — hull breached. The Reach keeps its secrets.');
      return events | EVENT_OVER;
    }
    if (ship.fuel <= 0) {
      if (Math.hypot(ship.vx, ship.vy) < STRANDED_SPEED) {
        state.stranded += dt;
        if (state.stranded >= STRANDED_SECONDS) {
          state.over = 'stranded';
          log('Out of fuel, adrift between the stars. Rescue beacon sent.');
          return events | EVENT_OVER;
        }
      } else {
        state.stranded = 0;
      }
    } else {
      state.stranded = 0;
    }
    if (state.complete) return events | EVENT_COMPLETE;
    return events;
  }

  function setBeacon(worldPos) {
    state.beacon = worldPos;
  }

  reset();

  return {
    state,
    reset,
    step,
    setBeacon,
    planetPos,
  };
}
