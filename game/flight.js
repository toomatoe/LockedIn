import * as T from "three";
import { mat, group, box, ring, mesh, halo, cyan, gold } from "./city.js";
import { courses } from "./transfer.js";
export function tunnel(scene, zone) {
  const dark = mat(0x0d1223, false),
    metal = mat(zone ? 0x493a39 : 0x253559, false),
    bright = mat(zone ? gold : cyan, false),
    amber = mat(0xffbd64, false);
  scene.background = new T.Color(zone ? 0x462531 : 0x1c2443);
  scene.fog = new T.FogExp2(scene.background, 0.012);
  amber.fog = false;
  const shell = group(scene);
  for (let j = 0; j < 28; j++) {
    const a = (j * Math.PI) / 14,
      r = 10.8 + (j % 3) * 0.46;
    const x = r * Math.cos(a),
      y = r * Math.sin(a);
    box(shell, dark, x, y, -210, 0.62, 2.9, 510).rotation.z = a;
    box(shell, metal, x * 0.965, y * 0.965, -210, 0.65, 1.32, 505).rotation.z =
      a;
    if (j % 2 === 0)
      box(
        shell,
        bright,
        x * 0.92,
        y * 0.92,
        -210,
        0.055,
        0.065,
        510,
      ).rotation.z = a;
  }
  for (let j = 0; j < 37; j++) {
    ring(shell, 0, 0, -j * 12, 10.4, 0.88, metal, 28);
    ring(shell, 0, 0, -j * 12 + 0.74, 9.86, 0.075, j % 3 ? bright : amber, 28);
  }
  const hoops = courses[zone].map(([x, y], i) => {
    const g = group(scene, x, y, -(3 + i * 2.3) * 25);
    ring(g, 0, 0, 0, 2.22, 0.125, amber, 48);
    ring(g, 0, 0, 0, 2.51, 0.035, amber, 48);
    for (let j = 0; j < 4; j++) {
      const a = (j * Math.PI) / 2;
      box(
        g,
        amber,
        Math.cos(a) * 2.7,
        Math.sin(a) * 2.7,
        0,
        0.58,
        0.25,
        0.29,
      ).rotation.z = a;
    }
    return g;
  });
  const sun = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      color: zone ? 0xffbd71 : 0x94caff,
      transparent: true,
      fog: false,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  );
  sun.scale.set(36, 36, 1);
  scene.add(sun);
  const craft = group(scene);
  for (const side of [-1, 1]) {
    const panel = mesh(
      craft,
      new T.ConeGeometry(0.44, 2.55, 4),
      metal,
      side * 1.12,
      0,
      0.3,
    );
    panel.rotation.z = -side * 1.49;
    panel.rotation.y = 0.36;
    panel.scale.z = 0.46;
    box(craft, bright, side * 1.1, 0, 0.82, 2.15, 0.07, 0.062).rotation.z =
      side * 0.08;
    box(craft, amber, side * 0.42, 0, 1.52, 0.06, 0.09, 2.4);
  }
  box(craft, metal, 0, 0, 0, 0.92, 0.41, 1.68);
  box(craft, bright, 0, 0, 0.87, 0.71, 0.12, 0.04);
  mesh(craft, new T.SphereGeometry(0.34, 18, 10), amber, 0, 0.29, 0);
  const indicator = ring(scene, 0, 0, 0, 0.29, 0.025, bright, 32);
  return (f, camera, dt) => {
    const z = -25 * f.time;
    shell.rotation.z = f.time * 0.17;
    craft.position.set(f.x, f.y, z);
    craft.rotation.z = -f.vx * 0.045;
    craft.rotation.x = f.vy * 0.034;
    indicator.position.set(f.x, f.y, z - 8);
    sun.position.z = z - 59;
    hoops.forEach((g, i) => {
      g.visible = i >= f.index;
      g.rotation.z += dt;
    });
    camera.position.set(f.x * 0.68, f.y * 0.68 + 1.85, z + 7.6);
    camera.lookAt(f.x * 0.55, f.y * 0.55, z - 11);
    camera.fov = 79;
    camera.updateProjectionMatrix();
  };
}
