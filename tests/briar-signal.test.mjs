import assert from "node:assert/strict";
import test from "node:test";
import { LEVELS } from "../public/levels.mjs";
import { advance, finishSummary, formatTime, newRun, pulse, PULSE, restoreProgress } from "../public/model.mjs";

const idle = { x: 0, y: 0 };

test("the gate opens after collecting all three lights and ends the run once", () => {
  const run = newRun();
  Object.assign(run.player, run.level.gate);
  assert.deepEqual(advance(run, idle, .01), ["locked"]);
  assert.deepEqual(advance(run, idle, .01), []);
  for (const light of run.lights) {
    Object.assign(run.player, { x: light.x, y: light.y });
    assert.ok(advance(run, idle, .01).some(event => event === "light" || event === "gate"));
    assert.equal(light.taken, true);
    assert.deepEqual(advance(run, idle, .01), []);
  }
  Object.assign(run.player, run.level.gate);
  assert.deepEqual(advance(run, idle, .01), ["won"]);
  assert.equal(run.status, "won");
  assert.deepEqual(advance(run, idle, .01), []);
});

test("pulse stuns nearby roots and recharges before it can fire again", () => {
  const run = newRun();
  const [near, far] = run.roots;
  Object.assign(near, { x: run.player.x + 48, y: run.player.y, awake: true });
  assert.equal(pulse(run), true);
  assert.equal(near.stun, PULSE.stun);
  assert.equal(far.stun, 0);
  assert.equal(pulse(run), false);
  const before = near.x;
  advance(run, idle, .05);
  assert.equal(near.x, before);
  // Park all roots away from the player for the cooldown.
  run.roots.length = 0;
  for (let i = 0; i < 105; i++) advance(run, idle, .05);
  assert.equal(run.cooldown, 0);
  assert.equal(pulse(run), true);
});

test("root contact respects invulnerability and three hits end a run", () => {
  const run = newRun();
  for (const root of run.roots) Object.assign(root, run.player);
  assert.deepEqual(advance(run, idle, .05), ["hit"]);
  assert.equal(run.player.hearts, 2);
  assert.deepEqual(advance(run, idle, .05), []);
  for (let i = 0; i < 65; i++) advance(run, idle, .05);
  assert.equal(run.status, "lost");
  assert.equal(pulse(run), false);
  assert.equal(newRun().player.hearts, 3);
});

test("movement is normalized, bounded and blocked by scenery", () => {
  const run = newRun();
  advance(run, { x: 1, y: 1 }, .05);
  assert.ok(Math.abs(Math.hypot(run.player.x - 105, run.player.y - 445) - 8.9) < .0001);
  run.player.x = 40;
  advance(run, { x: -1, y: 0 }, .05);
  assert.equal(run.player.x, 40);
  const rock = run.level.scenery[0];
  run.player.x = rock.x - rock.r - 10;
  run.player.y = rock.y;
  const before = run.player.x;
  advance(run, { x: 1, y: 0 }, .05);
  assert.equal(run.player.x, before);
  assert.equal(formatTime(67.9), "01:07");
  assert.equal(formatTime(67.9, true), "01:07.9");
});

test("bogs slow movement and brambles damage the player once per grace period", () => {
  const bog = newRun(LEVELS[1]);
  Object.assign(bog.player, bog.level.bogs[0]);
  const before = bog.player.x;
  advance(bog, { x: 1, y: 0 }, .05);
  assert.ok(Math.abs(bog.player.x - before - 5.2) < .0001);

  const thorn = newRun(LEVELS[2]);
  Object.assign(thorn.player, thorn.level.thorns[0]);
  assert.deepEqual(advance(thorn, idle, .05), ["thorn"]);
  assert.deepEqual(advance(thorn, idle, .05), []);
  assert.equal(thorn.player.hearts, 2);
});

const escapeRoutes = [
  [62, [[105,148],[221,148],[250,210],[260,405],[300,410],[485,409],[619,370],[713,260],[744,259],[850,195],[859,130]]],
  [125, [[267,116],[159,110],[142,464],[456,441],[535,346],[673,371],[747,348],[834,335],[871,435]]],
  [145, [[201,373],[433,153],[504,324],[748,380],[821,307],[869,125]]],
  [62, [[99,404],[181,416],[249,286],[267,208],[406,137],[459,190],[538,190],[549,309],[616,412],[635,350],[750,345],[859,308],[863,176],[807,171],[870,221],[859,455]]],
  [139, [[59,103],[151,132],[48,337],[231,372],[372,440],[428,408],[429,276],[469,184],[585,130],[617,304],[653,285],[673,306],[791,427],[886,308],[909,160],[871,109]]]
];

for (const [index, level] of LEVELS.slice(0, escapeRoutes.length).entries()) {
  test(`${level.name} has a playable route through all lights and to the exit`, () => {
    const [pulseDistance, route] = escapeRoutes[index];
    const run = newRun(level);
    for (const [x, y] of route) {
      for (let frame = 0; frame < 450 && run.status === "playing"; frame++) {
        const dx = x - run.player.x;
        const dy = y - run.player.y;
        const gap = Math.hypot(dx, dy);
        if (gap < 3) break;
        if (run.roots.some(root => root.awake && !root.stun &&
          Math.hypot(root.x - run.player.x, root.y - run.player.y) < pulseDistance)) pulse(run);
        advance(run, { x: dx / gap, y: dy / gap }, .016);
      }
    }
    assert.equal(run.collected, level.lights.length);
    assert.equal(run.status, "won");
  });
}

test("finishing the former finale unlocks Firefly Bend and keeps best times", () => {
  const progress = restoreProgress({ highest: 4, records: { "old-heart": 20.1, "lantern-trail": 9 } });
  assert.equal(progress.highest, 5);
  assert.equal(progress.records.get("old-heart"), 20.1);
  assert.equal(progress.records.get("lantern-trail"), 9);
  assert.equal(restoreProgress({ highest: 4, records: {} }).highest, 4);
  assert.equal(restoreProgress({ highest: 4, records: { "old-heart": -1 } }).highest, 4);
  assert.equal(restoreProgress(null).highest, 0);
  assert.equal(restoreProgress({ highest: 7, records: { dawnspire: 30 } }).highest, 7);
});

test("a firefly only restores a spent pulse, once per run, without opening the gate", () => {
  const run = newRun(LEVELS[5]);
  const fly = run.fireflies[0];
  Object.assign(run.player, { x: fly.x, y: fly.y });
  assert.deepEqual(advance(run, idle, .01), []);
  assert.equal(fly.used, false);
  assert.ok(pulse(run));
  assert.deepEqual(advance(run, idle, .01), ["recharge"]);
  assert.equal(run.collected, 0);
  assert.ok(pulse(run));
  assert.deepEqual(advance(run, idle, .01), []);
  assert.equal(pulse(run), false);
  assert.equal(newRun(LEVELS[5]).fireflies[0].used, false);
});

const keyboardRoutes = {
  "firefly-bend": [[100,124],[288,105],[468,98],[840,130],[855,280],[842,432],[482,455]],
  "split-hollow": [[120,435],[120,112],[287,185],[480,278],[620,342],[840,435],[826,265],[840,112],[655,90],[480,85]],
  "dawnspire": [[152,432],[141,361],[100,140],[303,112],[411,99],[475,90],[669,110],[845,130],[842,224],[818,440],[658,391],[480,270]],
};

for (const level of LEVELS.slice(escapeRoutes.length)) {
  test(`${level.name} can be cleared with eight-way controls at 30, 60 and 120 fps`, () => {
    for (const fps of [30, 60, 120]) {
      const run = newRun(level);
      for (const [x, y] of keyboardRoutes[level.id]) {
        for (let frame = 0; frame < fps * 6 && run.status === "playing"; frame++) {
          const dx = x - run.player.x, dy = y - run.player.y;
          const gap = Math.hypot(dx, dy);
          if (gap < 7) break;
          if (run.roots.some(root => root.awake && !root.stun &&
            Math.hypot(root.x - run.player.x, root.y - run.player.y) < 100)) pulse(run);
          advance(run, { x: Math.round(dx / gap), y: Math.round(dy / gap) }, 1 / fps);
        }
      }
      assert.equal(run.status, "won", `${level.name} at ${fps} fps`);
      assert.equal(run.collected, level.lights.length);
      assert.ok(run.fireflies.some(fly => fly.used));
    }
  });
}

test("finish compares the two displayed times across a minute boundary", () => {
  assert.equal(finishSummary(60.11), "Escaped in 01:00.1. First clear!");
  assert.equal(finishSummary(59.99, 60.11), "Escaped in 00:59.9. New personal best by 0.2s!");
  assert.equal(finishSummary(60.11, 59.99), "Escaped in 01:00.1. 0.2s behind your best.");
  assert.equal(finishSummary(60.11, 60.19), "Escaped in 01:00.1. Matched your best to the tenth.");
});

test("valid best times recover unlocked stages if the saved highest value is missing", () => {
  const progress = restoreProgress({ records: { "old-heart": 20.1, "dawnspire": -1 } });
  assert.equal(progress.highest, 5);
  assert.equal(progress.records.get("old-heart"), 20.1);
  assert.equal(progress.records.has("dawnspire"), false);
  assert.equal(restoreProgress({ highest: 6, records: { "old-heart": 20.1 } }).highest, 6);
  assert.equal(restoreProgress({ highest: "invalid", records: { dawnspire: 30 } }).highest, LEVELS.length - 1);
});
