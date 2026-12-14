import * as T from "three";
import {
  group,
  box,
  orb,
  ring,
  glow,
  panel,
  cyl,
  material,
  obj,
  cyan,
  amber,
  red,
  black,
  steel,
  bone,
  blue,
  copper,
  batch,
} from "./art.js";
import { TAU, polar } from "./sim.js";
export function seraph(scene) {
  const root = group(scene),
    body = group(root),
    fans = [],
    jets = [];
  const accents = 0xf77a24;
  body.scale.setScalar(0.77);
  // Helmet seams and a single nape light keep the rear from reading as a face.
  orb(body, steel, 0, 1.14, 0.245, 0.278, 0.17, 0.097);
  box(body, cyan, 0, 1.125, 0.345, 0.26, 0.032, 0.02, true);
  orb(body, steel, 0, -0.49, 0, 0.5, 0.26, 0.31);
  box(body, black, 0, -0.385, 0.18, 0.93, 0.16, 0.34);
  orb(body, black, 0, 0.12, 0, 0.64, 1, 0.45);
  box(body, steel, 0, 0.23, 0.18, 0.95, 1.28, 0.8);
  orb(body, bone, 0, 1.23, -0.1, 0.399, 0.46, 0.43);
  orb(body, black, 0, 1.21, -0.23, 0.427, 0.26, 0.425);
  box(body, cyan, 0, 1.19, -0.645, 0.46, 0.065, 0.055, true);
  box(body, accents, 0, 1.46, 0.26, 0.116, 0.27, 0.075);
  cyl(body, black, 0, 0.85, 0, 0.37, 0.29);
  cyl(body, accents, 0, 0.91, 0, 0.46, 0.11, true);
  for (const s of [-1, 1]) {
    const side = group(body);
    side.scale.x = s;
    panel(
      side,
      bone,
      [
        [0.1, 0.78],
        [0.64, 0.71],
        [0.53, 0.22],
        [0.16, -0.3],
      ],
      0.34,
      0.24,
    );
    panel(
      side,
      copper,
      [
        [0.38, 1.16],
        [0.58, 1.69],
        [0.43, 1.53],
        [0.31, 1.3],
      ],
      -0.04,
      0.12,
    );
    box(side, steel, 0.77, 0.09, 0, 0.36, 0.98, 0.41).rotation.z = 0.18;
    panel(
      side,
      bone,
      [
        [0.46, 0.71],
        [0.85, 0.93],
        [1.28, 0.48],
        [0.73, 0.19],
      ],
      -0.33,
      0.62,
    );
    box(side, black, 0.92, -0.46, -0.24, 0.35, 0.62, 0.53).rotation.x = 0.6;
    box(side, bone, 1, -0.29, -0.08, 0.27, 0.55, 0.45).rotation.x = 0.49;
    const leg = group(side, 0.28, -0.51, 0.04);
    orb(leg, black, 0, -0.635, 0, 0.214, 0.213, 0.25);
    orb(leg, copper, 0.18, -0.635, 0, 0.06, 0.115, 0.14);
    panel(
      side,
      steel,
      [
        [0.2, -0.29],
        [0.55, -0.29],
        [0.45, -0.72],
        [0.19, -0.58],
      ],
      0.25,
      0.105,
    );

    box(leg, black, 0, -0.27, 0, 0.45, 0.79, 0.46);
    panel(
      leg,
      bone,
      [
        [-0.2, 0.13],
        [0.31, 0.17],
        [0.22, -0.36],
        [-0.11, -0.54],
      ],
      0.13,
      0.2,
    );
    const shin = group(leg, 0, -0.68, 0);
    box(shin, steel, 0, -0.386, 0, 0.36, 0.89, 0.44);
    panel(
      shin,
      bone,
      [
        [-0.18, 0.11],
        [0.24, 0.18],
        [0.29, -0.48],
        [0.06, -1.02],
        [-0.18, -0.59],
      ],
      0.045,
      0.24,
    );
    const boot = group(shin, 0, -0.84, 0);
    orb(boot, black, 0, -0.12, -0.092, 0.195, 0.197, 0.323);
    panel(
      boot,
      steel,
      [
        [-0.18, -0.04],
        [0.18, -0.04],
        [0.115, -0.34],
        [-0.12, -0.34],
      ],
      -0.18,
      0.31,
    );
    box(boot, cyan, 0, -0.22, 0.14, 0.18, 0.037, 0.02, true);

    box(shin, cyan, 0, -0.32, 0.32, 0.09, 0.35, 0.05, true);
    const wing = group(side, 0.47, 0.44, 0.41);
    for (let i = 0; i < 3; i++) {
      const blade = group(wing, 0.08 * i, -i * 0.21, -i * 0.15);
      const span = 3.5 - i * 0.46;
      panel(
        blade,
        i === 1 ? steel : bone,
        [
          [0, 0],
          [0.54, 0.59],
          [span, 1.36 - i * 0.51],
          [span - 0.78, 0.55 - i * 0.51],
          [1, -0.14],
          [0.25, -0.28],
        ],
        0,
        0.112,
      );
      panel(
        blade,
        black,
        [
          [0.36, 0.12],
          [span - 0.32, 1.17 - i * 0.51],
          [span - 0.84, 0.67 - i * 0.51],
          [0.67, 0.01],
        ],
        0.135,
        0.034,
      );
      panel(
        blade,
        i ? cyan : accents,
        [
          [0.48, 0.13],
          [span - 0.55, 1.02 - i * 0.51],
          [span - 0.85, 0.79 - i * 0.51],
          [0.81, 0.13],
        ],
        0.18,
        0.013,
        true,
      );
    }
    for (let j = 1; j < 6; j++) {
      box(
        wing,
        copper,
        0.75 + j * 0.4,
        0.22 + j * 0.124,
        0.227,
        0.063,
        0.4,
        0.064,
      ).rotation.z = -0.5;
    }
    panel(
      side,
      steel,
      [
        [0.64, 0.64],
        [1.32, 0.47],
        [1.23, 0.29],
        [0.76, 0.21],
      ],
      0.3,
      0.13,
    );
    box(shin, black, 0, -0.74, 0, 0.43, 0.14, 0.52);
    box(shin, accents, 0, -0.74, 0.285, 0.3, 0.043, 0.04, true);
    box(leg, bone, 0.14, -0.17, 0.12, 0.26, 0.4, 0.24);
    const thruster = group(wing, 0.38, -0.05, 0.14);
    cyl(thruster, black, 0, 0, 0, 0.29, 0.99);
    cyl(thruster, copper, 0, -0.45, 0, 0.3, 0.19);
    cyl(thruster, cyan, 0, -0.59, 0, 0.24, 0.1, true);
    const jet = orb(thruster, cyan, 0, -0.9, 0, 0.138, 0.48, 0.143, true);
    glow(thruster, cyan, 0, -0.66, 0.16, 1.94);
    jets.push(jet);
    fans.push({ s, leg, shin, boot, wing, thruster });
  }
  ring(body, copper, 0, 0.3, 0.7, 0.352, 0.083);
  orb(body, cyan, 0, 0.3, 0.68, 0.246, 0.246, 0.1, true);
  glow(body, cyan, 0, 0.3, 0.84, 1.56);
  const barrier = obj(
    root,
    new T.IcosahedronGeometry(5, 1),
    new T.MeshBasicMaterial({
      color: cyan,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      wireframe: true,
    }),
    0,
    0,
    0,
  );
  const pulse = ring(root, cyan, 0, 0, 0, 1, 0.009, true, true);
  return (sim, t, yaw, sideways, visor) => {
    body.visible = !visor;
    const f = sim.v.length() / 100;
    root.position.copy(sim.p);
    root.rotation.y = -yaw;
    body.position.y = Math.sin(t * 2.5) * 0.12;
    body.rotation.z = -sideways * 0.33;
    body.rotation.x = -0.13 - 0.6 * f;
    fans.forEach(({ s, leg, shin, boot, wing, thruster }) => {
      const drift = Math.sin(t * 1.58 + s) * 0.085;
      leg.rotation.x = 0.25 + s * 0.2 + drift - f * 0.18;
      leg.rotation.z = 0.13 + 0.07 * s + 0.07 * f;
      boot.rotation.x = -0.26 - f * 0.24;
      shin.rotation.x = -0.76 - s * 0.15 - drift - f * 0.23;
      wing.rotation.z = 0.08 + Math.cos(t * 2) * 0.047 - 0.24 * f;
      wing.rotation.y = -0.22 - 0.73 * f;
      thruster.rotation.x = -0.2 - 0.22 * f;
    });
    jets.forEach((j) => {
      j.scale.y = 0.4 + f * 1.34 + Math.sin(t * 51) * 0.06;
      j.position.y = -0.6 - j.scale.y * 0.85;
    });
    barrier.visible = sim.ward > 0 && !visor;
    barrier.rotation.y = t;
    pulse.visible = sim.ping > 1.7;
    pulse.scale.setScalar(1 + (3 - sim.ping) * 122);
  };
}
export function warden(scene) {
  const g = group(scene, 0, 670, 0);
  const disk = group(g, 0, 0, -32),
    ribs = batch(disk),
    emit = batch(disk, true);
  const pearl = 0xd6cfbd,
    brass = 0xaf6932;
  for (const [r, w, c, lit] of [
    [126, 5, steel],
    [120, 1.05, amber, true],
    [109, 2, brass],
    [94, 4, black],
    [91, 0.66, red, true],
  ])
    ring(disk, c, 0, 0, 0, r, w, lit, false, 144);
  for (let j = 0; j < 108; j++) {
    const a = (j * TAU) / 108,
      x = Math.cos(a),
      y = Math.sin(a);
    ribs(
      j % 3 ? steel : brass,
      115 * x,
      115 * y,
      0,
      j % 3 ? 13 : 34,
      j % 3 ? 3 : 5,
      11,
      0,
      a,
    );
    emit(
      j % 3 ? amber : red,
      114 * x,
      114 * y,
      5.8,
      j % 3 ? 6 : 22,
      1,
      1,
      0,
      a,
    );
  }
  ribs.finish();
  emit.finish();
  const heart = group(g);
  orb(heart, black, 0, -7, 0, 65, 76, 60);
  for (let i = 0; i < 8; i++)
    ring(
      heart,
      i % 2 ? steel : brass,
      0,
      -57 - i * 5,
      0,
      53 - i * 2,
      3,
      false,
      true,
    );
  for (let i = 0; i < 4; i++)
    ring(heart, i % 2 ? pearl : black, 0, 2, 45 + i * 6, 42 - 4 * i, 5);
  const crown = group(heart, 0, 0, 59);
  orb(crown, black, 0, 0, 0, 32, 32, 19);
  ring(crown, red, 0, 0, 13, 21, 1.25, true);
  const iris = group(crown, 0, 0, 17);
  orb(iris, red, 0, 0, 0, 15, 15, 7, true);
  ring(iris, amber, 0, 0, 5, 12, 0.69, true);
  orb(iris, black, 0, 0, 6.45, 5.7, 11.4, 1.8);
  orb(iris, 0xffeec2, 0, 0, 8.15, 1.65, 8.5, 1, true);
  const flare = glow(iris, 0xff3714, 0, 0, 9, 105, 0.91);
  const veins = batch(heart, true),
    plates = batch(heart);
  for (let j = 0; j < 84; j++) {
    const a = (j * TAU) / 84,
      c = Math.cos(a),
      s = Math.sin(a);
    veins(j % 3 ? amber : red, 24 * c, 24 * s, 74.5, 2.2, 0.39, 0.28, 0, a);
    plates(j % 7 ? black : brass, 33 * c, 33 * s, 62, 6, 1.35, 5, 0, a);
    plates(steel, 55 * c, 55 * s, 20, 13, 1, 9, 0, a);
  }
  veins.finish();
  plates.finish();
  const limbs = [];
  for (const s of [-1, 1]) {
    const half = group(heart);
    half.scale.x = s;
    // Crown, cheek and mandible plates.
    panel(
      half,
      pearl,
      [
        [3, 36],
        [15, 59],
        [42, 62],
        [88, 108],
        [68, 45],
        [47, 24],
        [27, 16],
      ],
      29,
      16,
    );
    panel(
      half,
      brass,
      [
        [13, 37],
        [43, 54],
        [73, 86],
        [53, 45],
        [30, 28],
      ],
      48,
      2,
    );
    panel(
      half,
      black,
      [
        [15, 41],
        [43, 59],
        [65, 77],
        [45, 48],
      ],
      51,
      2,
    );
    panel(
      half,
      pearl,
      [
        [25, 12],
        [53, 33],
        [62, 3],
        [39, -31],
        [10, -56],
        [15, -26],
      ],
      45,
      15,
    );
    panel(
      half,
      steel,
      [
        [24, -13],
        [60, 14],
        [51, -5],
        [30, -27],
      ],
      62,
      2,
    );
    panel(
      half,
      red,
      [
        [27, -11],
        [52, 8],
        [47, 1],
        [29, -15],
      ],
      65,
      1,
      true,
    );
    panel(
      half,
      brass,
      [
        [2, -34],
        [30, -42],
        [7, -85],
      ],
      38,
      15,
    );
    for (let k = 0; k < 7; k++) {
      const a = group(half, 43, -k * 6, -38);
      a.rotation.z = 0.67 - k * 0.2;
      panel(
        a,
        k % 2 ? steel : blue,
        [
          [0, -5],
          [32, 12],
          [103, 8],
          [73, -1],
          [32, -11],
        ],
        0,
        6,
      );
      box(a, amber, 57, 4, 7, 48, 0.8, 1, true);
    }
    for (let k = 0; k < 2; k++) {
      const arm = group(half, 54, 12 - 44 * k, -2);
      orb(arm, black, 0, 0, 0, 21, 21, 21);
      ring(arm, brass, 0, 0, 16, 16, 3);
      orb(arm, red, 0, 0, 19, 6, 6, 5, true);
      box(arm, steel, 24, 0, 0, 53, 18, 21);
      panel(
        arm,
        pearl,
        [
          [9, 13],
          [48, 19],
          [75, 4],
          [52, -14],
          [22, -11],
        ],
        7,
        9,
      );
      for (let i = 0; i < 7; i++) {
        box(arm, black, 25 + i * 4, 0, 17, 1.8, 16, 2).rotation.z = -0.3;
        box(arm, amber, 25 + i * 4, 4, 18.1, 1.4, 4, 0.5, true);
      }
      const elbow = group(arm, 62, 0, 0);
      orb(elbow, black, 0, 0, 0, 14, 14, 14);
      panel(
        elbow,
        brass,
        [
          [3, 7],
          [43, 13],
          [63, 4],
          [45, -15],
          [12, -9],
        ],
        -7,
        17,
      );
      const hand = group(elbow, 54, 0, 1);
      for (let j = -1; j <= 1; j++) {
        const finger = group(hand, 0, j * 5, j * 5);
        finger.rotation.z = j * 0.26;
        panel(
          finger,
          pearl,
          [
            [0, -5],
            [18, -5],
            [33, 5],
            [15, 2],
            [0, 5],
          ],
          0,
          5,
        );
      }
      limbs.push({ arm, elbow, k });
    }
  }
  return (sim, t) => {
    g.rotation.y = sim.mode === "boss" ? sim.bossYaw : angleTo(sim.p);
    disk.rotation.z = t * 0.058;
    heart.position.y = Math.sin(t * 0.68) * 1.35;
    const charged = sim.phase === 2 && sim.open <= 0 && sim.focus < 2.4;
    flare.scale.setScalar(charged ? 198 : 105);
    const hostile = sim.mode === "boss";
    const calm = sim.d.ending === "choir";
    flare.material.color.set(calm || sim.open > 0 ? cyan : 0xff3714);
    iris.children[0].material = material(
      calm || sim.open > 0 ? cyan : red,
      true,
    );
    g.position.y =
      sim.d.ending === "release"
        ? 670 - 32 * (1 - Math.exp(-sim.endTime))
        : 670;
    heart.rotation.x =
      sim.d.ending === "release" ? 0.74 * (1 - Math.exp(-sim.endTime)) : 0;
    iris.scale.setScalar(hostile ? 1.09 + 0.09 * Math.sin(t * 5) : 0.83);
    flare.material.opacity = hostile ? 0.96 : 0.5;
    if (sim.d.ending === "release")
      iris.scale.setScalar(Math.max(0.05, 1 - sim.endTime * 0.56));
    limbs.forEach(({ arm, elbow, k }) => {
      arm.rotation.z =
        (k ? -1 : 0.53) + Math.sin(t * (hostile ? 1.19 : 0.45) + k * 2) * 0.23;
      elbow.rotation.z = (k ? -0.46 : 0.71) + Math.cos(t * 0.88 + k) * 0.31;
    });
  };
}
function angleTo(p) {
  return Math.atan2(p.x, p.z);
}
export function drone() {
  const g = new T.Group();
  orb(g, black, 0, 0, 0, 3, 2.8, 2.8);
  ring(g, red, 0, 0, 2, 2, 0.29, true);
  glow(g, red, 0, 0, 3, 12);
  for (const s of [-1, 1]) {
    const h = group(g);
    h.scale.x = s;
    panel(
      h,
      blue,
      [
        [1, 2],
        [8, 4],
        [6, -1],
        [2, -3],
      ],
      -1,
      2,
    );
    box(h, red, 5, 1, 1.3, 4, 0.51, 0.32, true);
  }
  return g;
}
export function ferry(scene) {
  const g = group(scene);
  box(g, steel, 0, 0, 0, 15, 9, 32);
  box(g, bone, 0, 4, 1, 12, 5, 23);
  box(g, cyan, 0, 5, 1, 12.2, 1, 23.4, true);
  for (const s of [-1, 1]) {
    box(g, black, s * 8, 0, 0, 4, 13, 31);
    for (let i = 0; i < 4; i++) box(g, copper, s * 9, 1, -12 + i * 8, 4, 9, 6);
    box(g, cyan, s * 7, 0, 16, 4, 5, 1, true);
    glow(g, cyan, s * 7, 0, 17, 15);
  }
  return g;
}
