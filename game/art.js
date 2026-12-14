import * as T from "three";
import { polar, TAU, V } from "./sim.js";
export const cyan = 0x65fffb,
  amber = 0xffb34c,
  red = 0xff3345,
  black = 0x09121f,
  steel = 0x304052,
  bone = 0xe7dfc7,
  blue = 0x72889e,
  copper = 0xb57739;
const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 16, 12),
  tube = new T.CylinderGeometry(1, 1, 1, 32),
  mats = new Map();
export function group(g, x = 0, y = 0, z = 0) {
  const o = new T.Group();
  o.position.set(x, y, z);
  g.add(o);
  return o;
}
export function material(c, lit = false) {
  const key = c + "-" + lit;
  if (!mats.has(key))
    mats.set(
      key,
      lit
        ? new T.MeshBasicMaterial({ color: c })
        : new T.MeshStandardMaterial({
            color: c,
            roughness: 0.52,
            metalness: 0.34,
            side: T.DoubleSide,
          }),
    );
  return mats.get(key);
}
export function obj(g, geo, c, x, y, z, w = 1, h = 1, d = 1, lit = false) {
  const o = new T.Mesh(geo, typeof c === "object" ? c : material(c, lit));
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  g.add(o);
  return o;
}
export const box = (g, c, ...a) => obj(g, cube, c, ...a);
export const orb = (g, c, ...a) => obj(g, ball, c, ...a);
export const cyl = (g, c, x, y, z, r, h, lit = false) =>
  obj(g, tube, c, x, y, z, r, h, r, lit);
const rings = new Map();
export function ring(g, c, x, y, z, r, w, lit = false, flat = false, n = 64) {
  const id = [r, w, n].join();
  if (!rings.has(id)) rings.set(id, new T.TorusGeometry(r, w, 6, n));
  const o = obj(g, rings.get(id), c, x, y, z, 1, 1, 1, lit);
  if (flat) o.rotation.x = Math.PI / 2;
  return o;
}
export function panel(g, c, points, z, depth, lit = false) {
  const shape = new T.Shape(points.map(([x, y]) => new T.Vector2(x, y)));
  const geo = new T.ExtrudeGeometry(shape, {
    depth,
    bevelSize: Math.min(0.3, depth * 0.1),
    bevelThickness: depth * 0.13,
    bevelSegments: 1,
  });
  return obj(g, geo, c, 0, 0, z, 1, 1, 1, lit);
}
let surface;
function facade() {
  if (surface) return surface;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const b = c.getContext("2d");
  b.fillStyle = "#ddd";
  b.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const x = i * 64,
        y = j * 64;
      b.fillStyle = ["#fafafa", "#efefef", "#e7e7e7"][(j * 7 + i * 2) % 3];
      b.fillRect(x, y, 63, 63);
      b.fillStyle = "#bfbfbf";
      b.fillRect(x + 4, y + 1, 2, 51);
      b.fillRect(x + 8, y + 52, 28, 1);
      for (let k = 0; k < 5; k++) b.fillRect(x + 40, y + 4 + k * 4, 20, 2);
    }
  surface = new T.CanvasTexture(c);
  surface.colorSpace = T.SRGBColorSpace;
  return surface;
}
function texture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d"),
    gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [r, a] of [
    [0, 1],
    [0.08, 0.93],
    [0.21, 0.43],
    [0.55, 0.09],
    [1, 0],
  ])
    gradient.addColorStop(r, "rgba(255,255,255," + a + ")");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(canvas);
}
const glowMap = texture();
export function glow(g, c, x, y, z, r, a = 0.8) {
  const o = new T.Sprite(
    new T.SpriteMaterial({
      map: glowMap,
      color: c,
      opacity: a,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  o.position.set(x, y, z);
  o.scale.set(r, r, 1);
  g.add(o);
  return o;
}
export function batch(g, lit = false, geo = cube) {
  const temp = new T.Object3D(),
    items = [];
  function add(color, x, y, z, w, h, d, yaw = 0, roll = 0) {
    temp.position.set(x, y, z);
    temp.scale.set(w, h, d);
    temp.rotation.set(0, yaw, roll);
    temp.updateMatrix();
    items.push([new T.Color(color), temp.matrix.clone()]);
  }
  add.finish = () => {
    const out = new T.InstancedMesh(
      geo,
      lit
        ? new T.MeshBasicMaterial()
        : new T.MeshLambertMaterial({ map: facade() }),
      items.length,
    );
    items.forEach(([c, m], i) => {
      out.setMatrixAt(i, m);
      out.setColorAt(i, c);
    });
    g.add(out);
  };
  return add;
}
export function architecture(scene) {
  let seed = 81;
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  scene.fog = new T.FogExp2(0x547786, 0.00197);
  scene.background = new T.Color(0xb6d0d4);
  const sun = new T.DirectionalLight(0xffe7be, 3.7);
  sun.position.set(-260, 550, 310);
  scene.add(sun);
  scene.add(new T.HemisphereLight(0xcfecff, 0x587185, 1.75));
  const back = new T.DirectionalLight(0x71bfff, 2.1);
  back.position.set(200, 85, -300);
  scene.add(back);
  const solid = batch(scene),
    light = batch(scene, true);
  // Articulated pylons trace the edges of the core. The central channel stays clear.
  for (let i = 0; i < 16; i++) {
    const a = (i * TAU) / 16;
    const r = 129 + (i % 2) * 11;
    for (let j = 0; j < 4; j++) {
      const h = j * 145 + 57;
      const spine = group(scene, Math.sin(a) * r, h, Math.cos(a) * r);
      spine.rotation.y = a;
      const rad = i % 2 ? 3.3 : 5;
      cyl(spine, black, 0, 0, 0, rad, 122);
      cyl(spine, steel, 0, 3, 0, rad + 0.7, 80);
      cyl(spine, i % 3 ? amber : cyan, 0, 40, 0, rad + 0.88, 2, true);
      box(spine, black, 0, -58, (104 - r) * 0.5, 13, 11, r - 92);
    }
  }
  const bar = (fn, c, a, r, y, w, h, d, rot = 0) =>
    fn(c, r * Math.sin(a), y, r * Math.cos(a), w, h, d, a, rot);
  // Vault: stacked buildings grow inward from the circumference.
  for (let i = 0; i < 68; i++) {
    const a = (TAU * i) / 68,
      top = 695 + rand() * 530,
      r = 506 + rand() * 38,
      w = 31 + rand() * 23;
    bar(solid, i % 3 ? steel : blue, a, r, (top - 225) / 2, w, top + 225, 110);
    for (let j = 0; j < 7; j++) {
      const y = j * 130 + rand() * 23 - 53,
        rad = 451 + rand() * 18;
      bar(solid, j % 2 ? 0x172c3f : 0x354655, a, rad, y, w * 0.96, 107, 39);
      bar(solid, black, a, rad - 13, y + 40, w, 9, 26);
      bar(solid, blue, a - 0.021, rad - 21, y, 3, 103, 6);
      for (let k = 0; k < 13; k++)
        bar(
          light,
          rand() > 0.43 ? 0xffc37a : 0x99e7fe,
          a + (rand() - 0.5) * 0.058,
          rad - 20,
          y - 42 + Math.floor(rand() * 16) * 5,
          rand() * 5 + 1.4,
          0.79,
          1.6,
        );
      if ((i + j) % 4 === 0)
        bar(
          light,
          j % 2 ? amber : cyan,
          a + 0.018,
          rad - 21,
          y + 13,
          1.6,
          43,
          2,
        );
    }
    if (i % 4 === 0) {
      bar(solid, black, a, 453, 525, 35, 1410, 44);
      bar(solid, blue, a, 432, 467, 12, 1310, 15);
      bar(light, amber, a, 424, 480, 1.8, 1340, 1);
      for (let j = 0; j < 5; j++)
        bar(solid, steel, a, 434, 150 + j * 147, 48, 21, 40);
    }
  }
  for (const y of [7, 271, 609, 934]) {
    ring(scene, black, 0, y, 0, 451, 24, false, true, 140);
    ring(scene, steel, 0, y + 15, 0, 441, 12, false, true, 140);
    ring(
      scene,
      y === 609 ? amber : cyan,
      0,
      y - 9,
      0,
      427,
      1.2,
      true,
      true,
      140,
    );
    for (let j = 0; j < 120; j++)
      bar(solid, steel, (j * TAU) / 120, 437, y, 7, 42, 32, 0.4);
  }
  // Multiple concentric drums form the central kilometre-long generator.
  cyl(scene, black, 0, 161, 0, 77, 836);
  for (let i = 0; i < 48; i++) {
    const a = (i * TAU) / 48;
    bar(solid, i % 2 ? 0x495565 : steel, a, 83, 171, 10, 795, 14);
    bar(light, i % 3 ? cyan : amber, a, 90, 212, 1.1, 685, 1);
    if (i % 4 === 0) {
      cyl(scene, 0x162230, 94 * Math.sin(a), 170, 94 * Math.cos(a), 6, 820);
      cyl(scene, blue, 99 * Math.sin(a), 174, 99 * Math.cos(a), 2.8, 812);
    }
    for (let j = 0; j < 11; j++) {
      const h = 13 + j * 51 + rand() * 18;
      bar(solid, steel, a, 94, h, 9, 11 + rand() * 14, 9);
      bar(light, amber, a, 99, h - 2, 6, 0.84, 1);
    }
  }
  const drums = [];
  for (const y of [0, 112, 242, 397, 548]) {
    const g = group(scene, 0, y, 0);
    drums.push(g);
    cyl(g, steel, 0, 0, 0, 109, 16);
    for (const sign of [-1, 1]) {
      ring(g, black, 0, sign * 9, 0, 106, 5, false, true, 96);
      ring(g, amber, 0, sign * 6, 0, 111, 1, true, true, 96);
    }
    const ribs = batch(g),
      strips = batch(g, true);
    for (let j = 0; j < 72; j++) {
      const a = (j * TAU) / 72;
      bar(ribs, j % 4 ? 0x19293a : blue, a, 113, 0, 5, j % 4 ? 11 : 31, 9);
      bar(strips, j % 4 ? amber : cyan, a, 118, 0, 1.3, 9, 1);
    }
    ribs.finish();
    strips.finish();
  }
  for (let i = 0; i < 42; i++) {
    const a = (TAU * i) / 42,
      r = 168 + rand() * 216,
      top = -16 - rand() * 98;
    bar(solid, steel, a, r, top - 130, 36, 260, 49);
    for (let j = 0; j < 8; j++)
      bar(light, amber, a, r + 16, top - j * 5, 27, 1, 20);
  }
  // Depth below the intake remains visible when diving.
  cyl(scene, black, 0, -181, 0, 601, 18);
  for (let i = 0; i < 9; i++) {
    const r = 117 + i * 41;
    ring(scene, steel, 0, -149, 0, r, 12, false, true, 112);
    ring(scene, i % 3 ? cyan : amber, 0, -135, 0, r, 1.35, true, true, 112);
  }
  // The ribs of the skylight converge above the playable space.
  for (let i = 0; i < 32; i++) {
    const a = (TAU * i) / 32;
    bar(solid, black, a, 290, 910, 13, 22, 360);
    bar(light, cyan, a, 305, 897, 2, 1, 320);
    if (i % 2 === 0) {
      const path = new T.QuadraticBezierCurve3(
        polar(103, 910, a),
        polar(302, 791, a + 0.24),
        polar(438, 910, a + 0.33),
      );
      obj(scene, new T.TubeGeometry(path, 28, 1.8, 5, false), steel, 0, 0, 0);
    }
  }
  for (const r of [74, 119, 195, 294, 388]) {
    ring(scene, steel, 0, 910, 0, r, 10, false, true, 118);
    ring(scene, 0xffe0a4, 0, 898, 0, r, 2, true, true, 118);
  }
  cyl(scene, 0xffedcc, 0, 926, 0, 113, 9, true);
  glow(scene, 0xffebb1, 0, 888, 0, 730, 0.85);
  glow(scene, cyan, 0, -154, 0, 1000, 0.65);
  const traffic = [];
  for (let j = 0; j < 13; j++) {
    const g = group(scene);
    for (let k = 0; k < 6; k++) {
      const a = k * 0.042;
      bar(solid, steel, a, 432, -173, 3, 1, 2);
      box(
        g,
        black,
        409 * Math.sin(a),
        0,
        409 * Math.cos(a),
        16.7,
        3.7,
        4,
      ).rotation.y = a;
      box(
        g,
        j % 3 ? cyan : amber,
        406.9 * Math.sin(a),
        0.26,
        406.9 * Math.cos(a),
        15,
        0.61,
        0.4,
        true,
      ).rotation.y = a;
    }
    glow(g, 0xffd89b, 0, 0, 408, 16);
    g.position.y = 68 + 53 * j;
    traffic.push(g);
  }
  // Identify each sector by its machinery, silhouette and illuminated tower numbers.
  for (const [a, h, color, id] of [
    [-0.763, 168, cyan, 1],
    [1.35, 344, amber, 2],
    [3.24, 478, red, 3],
  ]) {
    const g = group(scene, Math.sin(a) * 445, h, Math.cos(a) * 445);
    g.rotation.y = a + Math.PI;
    const sign = document.createElement("canvas");
    sign.width = sign.height = 512;
    const ctx = sign.getContext("2d");
    ctx.fillStyle = "#0a202a";
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = "#" + color.toString(16).padStart(6, "0");
    ctx.textAlign = "center";
    ctx.font = "bold 282px Arial";
    ctx.fillText("0" + id, 256, 310);
    ctx.font = "bold 43px Arial";
    ctx.fillText(
      ["L I F E L I N E", "C H O I R", "F O U N D R Y"][id - 1],
      256,
      394,
    );
    for (let n = 0; n < 27; n++)
      ctx.fillRect(53 + 15 * n, 430, 3 + (n % 5), 23);
    const tx = new T.CanvasTexture(sign);
    tx.colorSpace = T.SRGBColorSpace;
    obj(
      g,
      new T.PlaneGeometry(95, 113),
      new T.MeshBasicMaterial({ map: tx }),
      0,
      34,
      27,
    );
    const parts = batch(g),
      strips = batch(g, true);
    for (const s of [-1, 1]) {
      parts(black, 62 * s, 0, 9, 23, 300, 38);
      strips(color, 61 * s, 0, 29, 2, 273, 1);
      for (let j = -6; j < 7; j++) {
        parts(blue, 62 * s, j * 18, 27, 28, 6, 10);
        strips(color, 58 * s, j * 18, 32.1, 11, 1, 1);
      }
      if (id === 1) {
        for (let j = 0; j < 5; j++) {
          const z = 119 * s + j * 42 * s;
          parts(steel, z, 34, 6, 16, 137, 32);
          parts(bone, z, 61, 21, 23, 33, 9);
          strips(color, z, 66, 26, 25, 3, 2);
          for (let n = 0; n < 5; n++)
            strips(amber, z, n * 12 - 28, 23, 9, 1.4, 1);
        }
      }
      if (id === 2) {
        for (let j = 0; j < 3; j++) {
          const vane = group(g, s * (111 + j * 57), 40 + j * 26, -9 - j * 24);
          vane.rotation.y = -s * 0.44;
          ring(vane, steel, 0, 0, 0, 48, 5, false, false, 12);
          ring(vane, amber, 0, 0, 0, 41, 1, true, false, 12);
          for (let k = 0; k < 6; k++)
            box(vane, blue, 0, 0, 0, 3, 94, 5).rotation.z = (k * Math.PI) / 6;
          glow(vane, amber, 0, 0, 6, 92);
        }
      }
      if (id === 3) {
        for (let j = 0; j < 6; j++) {
          const x = s * (95 + 28 * j);
          cyl(g, black, x, -52, -j * 10, 12, 230 + j * 24);
          for (let n = 0; n < 6; n++)
            cyl(g, red, x, 49 + j * 12 - n * 13, -j * 10, 12.8, 3, true);
          glow(g, red, x, 68 + j * 12, -j * 10, 58);
        }
      }
    }
    parts.finish();
    strips.finish();
  }
  solid.finish();
  light.finish();
  const motes = new T.BufferGeometry(),
    points = [];
  for (let i = 0; i < 4400; i++)
    points.push((rand() - 0.5) * 860, rand() * 858, (rand() - 0.5) * 860);
  motes.setAttribute("position", new T.Float32BufferAttribute(points, 3));
  const dust = new T.Points(
    motes,
    new T.PointsMaterial({
      size: 0.56,
      color: 0xffcf83,
      depthWrite: false,
      transparent: true,
      opacity: 0.8,
    }),
  );
  scene.add(dust);
  return (time, y) => {
    dust.rotation.y = time * 0.006;
    dust.position.y = Math.cos(time * 0.3) * 7;
    drums.forEach((d, i) => (d.rotation.y = time * (i % 2 ? 0.045 : -0.06)));
    traffic.forEach(
      (g, i) => (g.rotation.y = i * 1.97 + time * (i % 2 ? 0.147 : -0.179)),
    );
    const t = T.MathUtils.smoothstep(y, 110, 740);
    scene.fog.color.set(0x35596a).lerp(new T.Color(0x928992), t);
    scene.fog.density = 0.00234 - t * 0.00069;
  };
}
