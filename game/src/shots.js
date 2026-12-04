// The screenshot scenes behind ?shot=start|play|survey|complete. Each one plays the real
// rules forward from a fresh world for a fixed number of steps, steered by a simple
// autopilot (thrust toward the nearest unscanned planet, brake inside its scan ring,
// wait for the scan to land), so the frame is what a real game looks like and the same
// seed always gives the same frame.

import { STEP, STATIONS, WORLD } from './config.js';
import { EVENT_COMPLETE, EVENT_OVER } from './world.js';
import { SCREEN_COMPLETE, SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const START_SECONDS = 8;
const PLAY_SECONDS = 30;
const SURVEY_SECONDS = 150;
const COMPLETE_LIMIT_SECONDS = 900;
const SAMPLE = 1 / 30;

/** Steer toward the nearest unscanned planet and hold still inside its scan ring.
 *  When fuel runs low (or the hull is battered) the pilot diverts to the nearest
 *  station first and waits there until tanks and hull are full again. */
function autopilotThrust(state, world) {
  const ship = state.ship;
  const needsStation = ship.fuel < 45 || ship.hull < 40;
  let target = null;
  let bestDist = Infinity;
  if (needsStation) {
    for (const station of STATIONS) {
      const dist = Math.hypot(station.x - ship.x, station.y - ship.y);
      if (dist < bestDist) {
        bestDist = dist;
        target = { x: station.x, y: station.y, radius: 0, station: true };
      }
    }
    if (bestDist < 140) return { x: 0, y: 0 };
  } else {
    for (const planet of state.planets) {
      if (planet.surveyed) continue;
      const pos = world.planetPos(planet);
      const dist = Math.hypot(pos.x - ship.x, pos.y - ship.y);
      if (dist < bestDist) {
        bestDist = dist;
        target = { x: pos.x, y: pos.y, radius: planet.radius };
      }
    }
  }
  if (!target) return { x: 0, y: 0 };
  const dx = target.x - ship.x;
  const dy = target.y - ship.y;
  const dist = Math.hypot(dx, dy);
  const speed = Math.hypot(ship.vx, ship.vy);
  const scanDist = target.radius + 60;
  if (!target.station && dist < scanDist) {
    // Inside the ring: brake to a stop so the scan can run.
    if (speed < 12) return { x: 0, y: 0 };
    return { x: -ship.vx / speed, y: -ship.vy / speed };
  }
  // Far away: thrust toward the target, easing off as it nears the ring.
  const want = 1 - Math.max(0, Math.min(1, (dist - scanDist) / 500));
  const arrive = Math.max(0.25, want);
  const tx = (dx / dist) * arrive;
  const ty = (dy / dist) * arrive;
  if (speed > 300 && (ship.vx * dx + ship.vy * dy) / (speed * dist) > 0.9) {
    return { x: 0, y: 0 };
  }
  return { x: tx, y: ty };
}

/**
 * Set `world` to the named scene (start, play, survey or complete; any other name is
 * start) and return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name !== 'play' && name !== 'survey' && name !== 'complete') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) world.step(STEP, { x: 0, y: 0 }, false);
    return { screen: SCREEN_TITLE, best: 0 };
  }
  const limit = name === 'play' ? PLAY_SECONDS : name === 'survey' ? SURVEY_SECONDS : COMPLETE_LIMIT_SECONDS;
  let events = 0;
  for (let i = 0; i < limit / STEP; i += 1) {
    const thrust = autopilotThrust(world.state, world);
    // The autopilot pretends the player holds the thrust keys; it never uses the beacon.
    events = world.step(STEP, thrust, false);
    // Survey shot: stop mid-scan on the second planet, so the scan ring and the
    // "SCANNING…" label are in the frame with one discovery already in the log.
    if (name === 'survey' && world.state.discoveries >= 1 && world.state.scanTarget && world.state.scanProgress > 0.3) break;
    // Play shot: stop early, mid-survey, so it reads as a game in progress.
    if (name === 'play' && world.state.discoveries >= 3) break;
    if (events & (EVENT_OVER | EVENT_COMPLETE)) break;
  }
  const over = world.state.over !== null;
  if (name === 'complete' && world.state.complete) return { screen: SCREEN_COMPLETE, best: world.state.score };
  if (over) return { screen: SCREEN_OVER, best: world.state.score };
  return { screen: SCREEN_PLAY, best: world.state.score };
}

export { SAMPLE, WORLD };
