const point = ([x, y]) => ({ x, y });

function level({ start, gate, lights, roots, scenery, bogs = [], thorns = [], ...details }) {
  const circle = ([x, y, r]) => ({ x, y, r });
  return {
    ...details, start: point(start), gate: point(gate), lights: lights.map(point),
    roots: roots.map(([x, y, speed]) => ({ x, y, speed })),
    scenery: scenery.map(circle), bogs: bogs.map(circle), thorns: thorns.map(circle)
  };
}

export const LEVELS = [
  level({
    id: "lantern-trail", name: "Lantern Trail",
    intro: "Keep moving. A lantern pulse stops nearby roots for a moment.",
    start: [105, 445], gate: [859, 130],
    lights: [[221, 148], [491, 409], [744, 259]],
    roots: [[322, 208, 84], [412, 345, 94], [579, 140, 88], [630, 438, 101], [811, 336, 108]],
    scenery: [[166, 283, 33], [359, 459, 25], [463, 132, 31], [557, 302, 27], [697, 132, 24], [753, 450, 33]],
    colors: ["#2f4734", "#293d2d", "#223a2a"]
  }),
  level({
    id: "mosswater", name: "Mosswater",
    intro: "Blue pools slow you down. Stay on the dry banks while the roots approach.",
    start: [92, 110], gate: [871, 435],
    lights: [[267, 116], [456, 441], [747, 348]],
    roots: [[338, 157, 91], [274, 394, 92], [562, 393, 98], [692, 216, 100], [791, 436, 104]],
    scenery: [[352, 270, 36], [627, 118, 42], [617, 448, 28], [818, 248, 32]],
    bogs: [[219, 282, 71], [484, 261, 89], [715, 420, 53]],
    colors: ["#28454a", "#233b3b", "#233a35"]
  }),
  level({
    id: "thornwake", name: "Thornwake",
    intro: "Red brambles take a life on contact. Your pulse still stuns moving roots.",
    start: [99, 450], gate: [869, 125],
    lights: [[201, 373], [433, 153], [748, 380]],
    roots: [[228, 229, 91], [356, 416, 97], [520, 193, 97], [649, 412, 105], [804, 274, 98]],
    scenery: [[334, 189, 31], [509, 427, 29], [617, 255, 44], [779, 166, 31]],
    thorns: [[333, 331, 39], [532, 115, 31], [718, 255, 35]],
    colors: ["#4b3c36", "#3e342b", "#34352a"]
  }),
  level({
    id: "moonfen", name: "Moonfen",
    intro: "Find four lights through pools and brambles. Leave room to circle back.",
    start: [94, 104], gate: [859, 455],
    lights: [[181, 416], [406, 137], [616, 412], [807, 171]],
    roots: [[221, 177, 95], [276, 401, 99], [475, 201, 101], [548, 419, 104], [722, 183, 106], [792, 376, 109]],
    scenery: [[180, 246, 37], [363, 354, 39], [540, 131, 40], [687, 407, 31], [793, 276, 34]],
    bogs: [[382, 243, 66], [638, 252, 74]],
    thorns: [[299, 136, 28], [477, 340, 35], [743, 115, 23]],
    colors: ["#393d53", "#333b4c", "#273747"]
  }),
  level({
    id: "old-heart", name: "The Old Heart",
    intro: "The oldest roots wake sooner here. Gather four lights and make for the last gate.",
    start: [96, 443], gate: [871, 109], wakeBonus: 20,
    lights: [[151, 132], [372, 440], [585, 130], [791, 427]],
    roots: [[261, 166, 97], [246, 375, 100], [462, 360, 105], [555, 217, 98], [702, 137, 109], [722, 416, 101], [845, 285, 112]],
    scenery: [[197, 259, 32], [381, 320, 33], [464, 133, 33], [614, 386, 38], [778, 235, 33]],
    bogs: [[305, 228, 55], [518, 268, 55], [674, 286, 56]],
    thorns: [[285, 462, 26], [472, 453, 29], [703, 482, 27], [805, 150, 32]],
    colors: ["#483b48", "#3b303b", "#2f2e38"]
  })
];
