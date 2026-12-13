import { PULSE, SIZE } from "./model.mjs";

const { width, height } = SIZE;
const TAU = Math.PI * 2;
function ellipse(ctx, x, y, rx, ry, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU);
  ctx.fill();
}
function line(ctx, points, color, weight) {
  ctx.strokeStyle = color;
  ctx.lineWidth = weight;
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const point of points.slice(1)) ctx.lineTo(...point);
  ctx.stroke();
}
function glow(ctx, x, y, radius, color) {
  const halo = ctx.createRadialGradient(x, y, 1, x, y, radius);
  halo.addColorStop(0, color);
  halo.addColorStop(1, "transparent");
  ellipse(ctx, x, y, radius, radius, halo);
}
function diamond(ctx, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + size * .69, y);
  ctx.lineTo(x, y + size);
  ctx.lineTo(x - size * .69, y);
  ctx.closePath();
  ctx.fill();
}
function randomSource() {
  let seed = 64317;
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}
function canopy(ctx, x, y, size, palette, rotate = 0) {
  ellipse(ctx, x + 8, y + 10, size * 1.13, size * .84, "#0a1713bb");
  for (let i = 0; i < 8; i++) {
    const angle = i / 8 * TAU + rotate;
    const tipX = x + Math.cos(angle) * size * .63;
    const tipY = y + Math.sin(angle) * size * .55;
    ellipse(ctx, tipX, tipY, size * .46, size * .36, palette[i % 2]);
  }
  ellipse(ctx, x - 2, y - 8, size * .57, size * .40, palette[2]);
  ctx.save();
  ctx.globalAlpha = .42;
  for (let i = 0; i < 5; i++) {
    const angle = i * 1.26 + rotate;
    line(ctx, [[x, y], [x + Math.cos(angle) * size * .68, y + Math.sin(angle) * size * .56]], palette[3], 1.2);
  }
  ctx.restore();
}
function paintBackdrop(level) {
  const layer = document.createElement("canvas");
  layer.width = width;
  layer.height = height;
  const ctx = layer.getContext("2d");
  const rand = randomSource();
  const ground = ctx.createLinearGradient(0, 0, width, height);
  ground.addColorStop(0, level.colors[0]);
  ground.addColorStop(.56, level.colors[1]);
  ground.addColorStop(1, level.colors[2]);
  ctx.fillStyle = ground;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "#aabd8220";
  ctx.lineWidth = 38;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(level.start.x, level.start.y);
  if (level.id === "lantern-trail") {
    ctx.bezierCurveTo(228, 436, 218, 216, 305, 245);
    ctx.bezierCurveTo(420, 274, 405, 492, 575, 376);
    ctx.bezierCurveTo(694, 295, 737, 273, 860, 129);
  } else {
    const gate = level.gate;
    ctx.bezierCurveTo(width * .32, height * .83, width * .62, height * .17, gate.x, gate.y);
  }
  ctx.stroke();

  for (let i = 0; i < 2700; i++) {
    const x = rand() * width;
    const y = rand() * height;
    const size = rand() * 3 + .5;
    const color = rand() < .37 ? "#c1c38d43" : "#102a206a";
    if (i % 5 === 0) line(ctx, [[x, y], [x + size, y - size * 2]], color, 1);
    else ellipse(ctx, x, y, size, size * .45, color);
  }

  for (const pool of level.bogs) {
    const { x, y, r } = pool;
    ellipse(ctx, x, y, r + 2, r + 2, "#192e36");
    ellipse(ctx, x, y, r, r, "#335d66");
    for (let i = 0; i < 12; i++) {
      const offset = (rand() - .5) * r;
      const row = (rand() - .5) * r * 1.4;
      ellipse(ctx, x + offset, y + row, r * .17, 1.4, "#89bbc250");
    }
  }
  for (const patch of level.thorns) {
    const { x, y, r } = patch;
    ellipse(ctx, x, y, r, r, "#3b2526");
    for (let i = 0; i < 24; i++) {
      const a = rand() * TAU;
      const reach = Math.sqrt(rand()) * (r - 5);
      const px = x + Math.cos(a) * reach;
      const py = y + Math.sin(a) * reach;
      line(ctx, [[px - 3, py + 3], [px, py - 4], [px + 3, py + 3]], "#c57469", 1.75);
    }
  }

  for (const rock of level.scenery) {
    const { x, y, r } = rock;
    ellipse(ctx, x + 6, y + 8, r + 7, r * .81, "#102319");
    ellipse(ctx, x, y, r, r * .74, "#566659");
    ellipse(ctx, x - 4, y - 7, r * .76, r * .51, "#738273");
    line(ctx, [[x - r * .64, y + 1], [x - 2, y - 7], [x + r * .46, y + 3]], "#3b5144", 2);
  }
  const foliage = ["#163327", "#1d3b2b", "#264735", "#638061"];
  for (let i = 0; i < 60; i++) {
    const x = i < 42 ? rand() * width : (i % 2 ? width - 3 : 3);
    const y = i < 42 ? (i % 2 ? rand() * 13 : height - rand() * 14) : rand() * height;
    canopy(ctx, x, y, 15 + rand() * 43, foliage, rand() * TAU);
  }
  const shade = ctx.createRadialGradient(width / 2, height / 2, 145, width / 2, height / 2, 548);
  shade.addColorStop(0, "transparent");
  shade.addColorStop(1, "#0717119e");
  ctx.fillStyle = shade;
  ctx.fillRect(0, 0, width, height);
  return layer;
}
function drawGate(ctx, { x, y }, open) {
  glow(ctx, x, y, 58, open ? "#eec67570" : "#bacdd82f");
  ellipse(ctx, x, y + 13, 28, 15, "#12271e");
  const edge = open ? "#efcf83" : "#99b3a2";
  line(ctx, [[x - 21, y + 14], [x - 21, y - 13], [x, y - 33], [x + 21, y - 13], [x + 21, y + 14]], edge, 5);
  if (!open) line(ctx, [[x - 17, y - 3], [x + 17, y - 3]], edge, 4);
  else diamond(ctx, x, y - 4, 8, "#ffe8a6");
}
function drawRoot(ctx, root, time, index) {
  const { x, y, stun, awake } = root;
  const gait = awake && !stun ? Math.sin(time * 13 + index) * 5 : 0;
  const limbs = [[-30,-10], [-32,13], [-15,24], [26,-12], [32,10], [14,22]];
  for (const [i, [dx, dy]] of limbs.entries()) {
    line(ctx, [[x, y], [x + dx * .55, y + dy * .40], [x + dx, y + dy + (i % 2 ? gait : -gait)]], stun ? "#adbc91" : "#121e16", 5);
  }
  const palette = stun ? ["#859974", "#a6b28b", "#bac6a0", "#e7eac2"]
    : awake ? ["#583e2c", "#634a32", "#826543", "#ce9a62"]
    : ["#1b3929", "#24442f", "#34543b", "#7b9460"];
  canopy(ctx, x, y - 7, 23, palette, index);
  if (awake) {
    ellipse(ctx, x - 6, y - 5, 2.5, 1.8, "#ffd18b");
    ellipse(ctx, x + 6, y - 5, 2.5, 1.8, "#ffd18b");
  }
}
export function createRenderer(canvas) {
  const ctx = canvas.getContext("2d");
  let level, backdrop;
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  return run => {
    const time = motion.matches ? 0 : run.time;
    if (run.level !== level) {
      level = run.level;
      backdrop = paintBackdrop(level);
    }
    ctx.drawImage(backdrop, 0, 0);
    drawGate(ctx, level.gate, run.collected === run.lights.length);
    for (const fly of run.fireflies) {
      if (fly.used) continue;
      const x = fly.x, y = fly.y + Math.sin(time * 3) * 3;
      glow(ctx, x, y, 40, "#55dfff8c");
      const wing = 5 + Math.sin(time * 14) * 1.5;
      for (const side of [-1, 1]) {
        ellipse(ctx, x + side * 9, y - 5, 7, wing, "#92f6ff");
        ellipse(ctx, x + side * 7, y + 3, 5, 3, "#55bee9");
      }
      ellipse(ctx, x, y, 4, 8, "#ecffff");
    }
    for (const [i, light] of run.lights.entries()) {
      if (light.taken) continue;
      const x = light.x;
      const y = light.y + Math.sin(time * 4 + i) * 3;
      glow(ctx, x, y, 44, "#ffc96e6b");
      ellipse(ctx, x, y + 10, 15, 6, "#152a1b");
      diamond(ctx, x, y, 13, "#f7c469");
      diamond(ctx, x, y - 2, 6, "#fff1b7");
    }
    run.roots.forEach((root, index) => drawRoot(ctx, root, time, index));
    const { x, y, facing, grace } = run.player;
    ellipse(ctx, x + 3, y + 5, 13, 9, "#0c1913");
    glow(ctx, x, y, 49, "#ffeab349");
    if (grace > 0) ellipse(ctx, x, y, 20, 20, "#ffd1a62e");
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(facing);
    ellipse(ctx, -1, 0, 11, 10, "#eac675");
    ellipse(ctx, 4, -1, 6, 6, "#f6e9bc");
    ellipse(ctx, 8, 4, 3, 3, "#fff6c5");
    ctx.restore();
    if (run.wave) {
      const { x: wx, y: wy, age } = run.wave;
      ctx.strokeStyle = `rgba(255,222,148,${1 - age / .48})`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(wx, wy, motion.matches ? PULSE.radius : Math.max(3, PULSE.radius * age / .48), 0, TAU);
      ctx.stroke();
    }
  };
}
