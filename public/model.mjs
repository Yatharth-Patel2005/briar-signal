import { LEVELS } from "./levels.mjs";

export const SIZE = { width: 960, height: 560 };
export const PULSE = { radius: 164, stun: 1.8, cooldown: 5 };

const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));

export function restoreProgress(saved) {
  let highest = Number.isInteger(saved?.highest) ? clamp(saved.highest, 0, LEVELS.length - 1) : 0;
  const records = new Map();
  for (const [index, level] of LEVELS.entries()) {
    const time = saved?.records?.[level.id];
    if (!Number.isFinite(time) || time <= 0) continue;
    records.set(level.id, time);
    // A recorded clear proves the next stage was unlocked, even if the
    // separately saved highest index is missing or stale after an upgrade.
    highest = Math.max(highest, Math.min(index + 1, LEVELS.length - 1));
  }
  return { highest, records };
}

export function newRun(level = LEVELS[0]) {
  return {
    status: "playing", level,
    player: { ...level.start, facing: 0, hearts: 3, grace: 0 },
    fireflies: level.fireflies.map(fly => ({ ...fly, used: false })),
    lights: level.lights.map(light => ({ ...light, taken: false })),
    roots: level.roots.map(root => ({ ...root, awake: false, stun: 0 })),
    collected: 0, time: 0, cooldown: 0, wave: null, atGate: false
  };
}

export function pulse(run) {
  if (run.status !== "playing" || run.cooldown > 0) return false;
  const { x, y } = run.player;
  run.cooldown = PULSE.cooldown;
  run.wave = { x, y, age: 0 };
  for (const root of run.roots) {
    if (distance(run.wave, root) <= PULSE.radius) root.stun = PULSE.stun;
  }
  return true;
}

function movePlayer(player, scenery, dx, dy) {
  const x = clamp(player.x + dx, 40, SIZE.width - 40);
  const y = clamp(player.y + dy, 40, SIZE.height - 40);
  if (scenery.every(rock => distance({ x, y: player.y }, rock) >= rock.r + 10)) player.x = x;
  if (scenery.every(rock => distance({ x: player.x, y }, rock) >= rock.r + 10)) player.y = y;
}

export function advance(run, direction, seconds) {
  if (run.status !== "playing") return [];
  const dt = clamp(seconds, 0, 0.05);
  const events = [];
  const { player, level } = run;
  run.time += dt;
  run.cooldown = Math.max(0, run.cooldown - dt);
  player.grace = Math.max(0, player.grace - dt);
  if (run.wave) {
    run.wave.age += dt;
    if (run.wave.age >= .48) run.wave = null;
  }

  const strength = Math.hypot(direction.x, direction.y);
  if (strength) {
    const bogged = level.bogs.some(bog => distance(player, bog) < bog.r);
    const pace = (bogged ? 104 : 178) * dt / Math.max(strength, 1);
    movePlayer(player, level.scenery, direction.x * pace, direction.y * pace);
    player.facing = Math.atan2(direction.y, direction.x);
  }

  if (run.cooldown > 0) {
    const fly = run.fireflies.find(f => !f.used && distance(f, player) <= 24);
    if (fly) {
      fly.used = true;
      run.cooldown = 0;
      events.push("recharge");
    }
  }

  for (const light of run.lights) {
    if (light.taken || distance(light, player) > 24) continue;
    light.taken = true;
    run.collected++;
    events.push(run.collected === run.lights.length ? "gate" : "light");
  }

  const nextToGate = distance(player, level.gate) <= 28;
  if (nextToGate && run.collected === run.lights.length) {
    run.status = "won";
    events.push("won");
    return events;
  }

  if (nextToGate && !run.atGate) events.push("locked");
  run.atGate = nextToGate;

  if (player.grace === 0 && level.thorns.some(patch => distance(player, patch) < patch.r + 6)) {
    hit(run, events, "thorn");
    if (run.status === "lost") return events;
  }

  for (const root of run.roots) {
    const gap = distance(player, root);
    if (gap <= 148 + (level.wakeBonus || 0) + run.collected * 20) root.awake = true;
    const stunned = root.stun > 0;
    root.stun = Math.max(0, root.stun - dt);
    if (!root.awake || stunned) continue;
    if (gap > 1) {
      const step = Math.min(gap, (root.speed + run.collected * 8) * dt);
      root.x += (player.x - root.x) * step / gap;
      root.y += (player.y - root.y) * step / gap;
    }
    if (distance(player, root) < 25 && player.grace === 0) {
      hit(run, events, "hit");
      if (run.status === "lost") return events;
    }
  }
  return events;
}

function hit(run, events, source) {
  run.player.hearts--;
  run.player.grace = 1.45;
  events.push(source);
  if (run.player.hearts === 0) {
    run.status = "lost";
    run.defeatSource = source;
    events.push("lost");
  }
}

export function finishSummary(seconds, previousBest) {
  const finish = `Escaped in ${formatTime(seconds, true)}.`;
  if (previousBest === undefined) return finish + " First clear!";
  const delta = Math.floor(seconds * 10) - Math.floor(previousBest * 10);
  if (delta === 0) return finish + " Matched your best to the tenth.";
  const gap = (Math.abs(delta) / 10).toFixed(1);
  return finish + (delta < 0 ? ` New personal best by ${gap}s!` : ` ${gap}s behind your best.`);
}

export function formatTime(seconds, showTenths = false) {
  const whole = Math.floor(seconds);
  const clock = String(Math.floor(whole / 60)).padStart(2, "0") + ":" + String(whole % 60).padStart(2, "0");
  return showTenths ? `${clock}.${Math.floor(seconds * 10) % 10}` : clock;
}
