import * as T from "three";
import { mesh, group, box, mat, halo, cyan, orange } from "./city.js";
import { contains } from "./world.js";
export function pilot(scene, run) {
  const root = group(scene),
    body = group(root, 0, 0.97, 0);
  const suit = mat(0x172235),
    boot = mat(0x090f19),
    shell = mat(0xf5e2bf),
    jacket = mat(0xdc4719),
    gold = mat(orange, false),
    blue = mat(cyan, false);
  const oval = (g, m, x, y, z, w, h, d) => {
    let part = mesh(g, new T.SphereGeometry(1, 14, 10), m, x, y, z);
    part.scale.set(w, h, d);
    return part;
  };
  const head = group(body, 0, 0.87, 0);
  oval(head, shell, 0, 0, 0, 0.268, 0.29, 0.26);
  oval(head, boot, 0, -0.033, -0.089, 0.267, 0.185, 0.23);
  oval(head, blue, 0, -0.004, -0.27, 0.19, 0.027, 0.063);
  box(head, jacket, 0, 0.06, 0.25, 0.071, 0.21, 0.023);
  oval(body, suit, 0, 0.24, 0, 0.325, 0.44, 0.228);
  oval(body, jacket, 0, 0.43, 0, 0.38, 0.265, 0.24);
  oval(body, jacket, 0, 0.64, 0, 0.315, 0.126, 0.295);
  box(body, boot, 0, 0.34, 0.226, 0.45, 0.55, 0.27);
  box(body, shell, 0, 0.35, 0.372, 0.38, 0.42, 0.08);
  box(body, boot, 0, 0.35, 0.419, 0.19, 0.35, 0.036);
  box(body, blue, 0, 0.35, 0.444, 0.069, 0.26, 0.023);
  box(body, boot, 0, 0.025, 0, 0.56, 0.12, 0.42);
  const legs = [],
    arms = [];
  for (const s of [-1, 1]) {
    oval(head, boot, 0.252 * s, 0, 0, 0.054, 0.11, 0.111);
    oval(head, gold, 0.287 * s, 0, 0, 0.033, 0.067, 0.068);
    const thigh = group(body, 0.162 * s, 0, 0),
      calf = group(thigh, 0, -0.43, 0);
    oval(thigh, suit, 0, -0.21, 0, 0.143, 0.31, 0.146);
    box(thigh, jacket, s * 0.115, -0.24, 0, 0.065, 0.19, 0.223);
    oval(calf, boot, 0, -0.177, 0, 0.124, 0.264, 0.12);
    box(calf, shell, 0, -0.154, -0.058, 0.21, 0.25, 0.16);
    oval(calf, boot, 0, -0.427, -0.046, 0.135, 0.107, 0.225);
    box(calf, blue, 0, -0.39, 0.129, 0.16, 0.031, 0.04);
    legs.push({ thigh, calf, s });
    const arm = group(body, 0.361 * s, 0.476, 0),
      hand = group(arm, 0, -0.36, 0);
    oval(arm, jacket, 0, -0.12, 0, 0.132, 0.246, 0.146);
    oval(arm, shell, 0, 0, 0, 0.15, 0.143, 0.17);
    oval(hand, suit, 0, -0.115, 0, 0.105, 0.234, 0.122);
    oval(hand, boot, 0, -0.31, 0, 0.092, 0.13, 0.105);
    arms.push({ arm, hand, s });
  }
  const scarf = [];
  let parent = group(body, -0.215, 0.626, 0.188);
  for (let i = 0; i < 11; i++) {
    const joint = group(parent, 0, 0, i ? 0.145 : 0);
    box(
      joint,
      i === 9 ? shell : jacket,
      0,
      0,
      0.073,
      0.2 - i * 0.005,
      0.028,
      0.16,
    );
    scarf.push(joint);
    parent = joint;
  }
  const shadow = mesh(
    scene,
    new T.PlaneGeometry(3, 2.4),
    new T.MeshBasicMaterial({
      map: halo,
      transparent: true,
      depthWrite: false,
      color: 0x000000,
      opacity: 0.95,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  const trail = [];
  for (let i = 0; i < 10; i++)
    trail.push(box(scene, blue, 0, 0, 0, 0.055, 0.055, 0.28));
  let phase = 0;
  return (t, dt) => {
    const p = run.p,
      running = Math.min(1, Math.hypot(p.vx, p.vz) / 8),
      air = p.on < 0;
    phase += dt * running * 13;
    const step = Math.sin(phase) * running;
    root.position.set(p.x, p.y, p.z);
    root.rotation.y +=
      Math.atan2(
        Math.sin(-p.face - root.rotation.y),
        Math.cos(-p.face - root.rotation.y),
      ) *
      (1 - Math.exp(-dt * 17));
    body.position.y =
      0.97 + (air ? 0.06 : Math.abs(step) * 0.054) + 0.012 * Math.sin(t * 3);
    body.rotation.x = -0.06 - running * 0.16 - (p.dash > 0 ? 0.39 : 0);
    body.rotation.z = air ? 0.03 : step * 0.046;
    head.rotation.x = -body.rotation.x * 0.65;
    for (const { thigh, calf, s } of legs) {
      thigh.rotation.x = air
        ? 0.35 + s * 0.5
        : step * s * 0.74 + 0.22 * running;
      calf.rotation.x = air
        ? -0.92
        : -0.09 - Math.max(0, -Math.cos(phase) * s) * running * 1.06;
    }
    for (const { arm, hand, s } of arms) {
      arm.rotation.x = air ? -0.62 : -step * s * 0.83 - 0.26 * running;
      arm.rotation.z = s * (air ? 0.91 : 0.13 + running * 0.1);
      hand.rotation.x = 0.2 + running * 0.94;
    }
    scarf.forEach((joint, i) => {
      joint.rotation.x = i
        ? Math.sin(t * 6 - i * 0.7) * 0.12
        : 0.19 + 0.69 * (1 - running);
      joint.rotation.y = i ? Math.sin(t * 4 - i * 0.42) * 0.12 : -0.45;
    });
    const ground = run.blocks.find(
      (b) => contains(p, b) && b.y <= p.y + 0.05 && b.collapse < 1.35,
    );
    shadow.visible = !!ground;
    if (ground) shadow.position.set(p.x, ground.y + 0.062, p.z);
    trail.forEach((v, i) => {
      v.visible = p.dash > 0;
      if (v.visible) {
        v.position.set(
          p.x - p.dx * i * 0.32,
          p.y + 1 + Math.sin(i * 4) * 0.22,
          p.z - p.dz * i * 0.32,
        );
        v.rotation.y = -p.face;
      }
    });
  };
}
