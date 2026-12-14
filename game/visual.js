import * as T from "three";
import {
  architecture,
  group,
  box,
  ring,
  orb,
  glow,
  cyan,
  red,
  amber,
  steel,
  bone,
  black,
  material,
  obj,
} from "./art.js";
import { warden, seraph, drone, ferry } from "./models.js";
import { districts, sites, relics, V, angle, TAU } from "./sim.js";

function station(scene, p, color, i) {
  const g = group(scene);
  g.position.copy(p);
  g.rotation.y = angle(p);
  const rot = group(g);
  ring(rot, color, 0, 0, 0, 20, 0.54, true, false, 12);
  ring(rot, steel, 0, 0, 0, 22, 1.35, false, false, 12);
  for (let j = 0; j < 6; j++) {
    const a = (j * Math.PI) / 3;
    const seg = group(rot, 22 * Math.cos(a), 22 * Math.sin(a), 0);
    seg.rotation.z = a;
    box(seg, bone, 0, 0, 0, 6, 4, 6);
    box(seg, color, 0, 0, 3.1, 5, 1, 0.6, true);
  }
  if (i === 1)
    for (let j = 0; j < 3; j++) {
      const vane = group(g, (j - 1) * 8, 0, 0);
      box(vane, steel, 0, 0, 0, 6, 14, 2);
      box(vane, color, 0, 0, 1.1, 3, 11, 0.4, true);
    }
  glow(g, color, 0, 0, 0, 44, 0.3);
  return { g, rot };
}
export function world(scene) {
  const city = architecture(scene),
    suit = seraph(scene),
    boss = warden(scene),
    ship = ferry(scene);
  const ports = districts.map((d, i) => station(scene, d.at, d.color, i));
  const seals = sites.map((p) => station(scene, p, red, 2));
  const logs = relics.map((l) => {
    const g = group(scene);
    g.position.copy(l.p);
    obj(g, new T.OctahedronGeometry(4), amber, 0, 0, 0, 1, 1.6, 1, true);
    ring(g, amber, 0, 0, 0, 9, 0.34, true, false, 4);
    glow(g, amber, 0, 0, 0, 28);
    return g;
  });
  const drones = [],
    shots = [],
    locks = [],
    shock = [];
  const tracer = box(scene, cyan, 0, 0, 0, 1, 1, 1, true);
  const spark = glow(scene, cyan, 0, 0, 0, 11);
  const gaze = box(scene, red, 0, 0, 0, 1, 1, 1, true);
  const wake = group(scene);
  const streaks = [];
  for (let i = 0; i < 70; i++) {
    const o = box(
      wake,
      cyan,
      0,
      0,
      0,
      0.022,
      0.022,
      0.7 + (i % 7) * 0.33,
      true,
    );
    streaks.push(o);
  }
  const sparks = [];
  function burst(p) {
    for (let j = 0; j < 14; j++) {
      const o =
        sparks.find((o) => !o.visible) ||
        box(scene, amber, 0, 0, 0, 0.66, 0.66, 2, true);
      if (!sparks.includes(o)) sparks.push(o);
      o.position.copy(p);
      o.visible = true;
      o.userData.v = new V()
        .randomDirection()
        .multiplyScalar(19 + Math.random() * 26);
      o.userData.tt = 0.28 + Math.random() * 0.46;
      o.lookAt(p.clone().add(o.userData.v));
    }
  }
  function sync(pool, data, create, update) {
    while (pool.length < data.length) {
      const o = create();
      pool.push(o);
      scene.add(o);
    }
    pool.forEach((o, i) => {
      o.visible = i < data.length;
      if (o.visible) update(o, data[i]);
    });
  }
  function render(sim, t, yaw, dt, strafe, visor) {
    city(t, sim.p.y);
    wake.visible = sim.boost;
    if (wake.visible) {
      wake.position.copy(sim.p);
      wake.lookAt(sim.p.clone().add(sim.v));
      streaks.forEach((o, i) => {
        const a = i * 2.39996,
          r = 6 + (i % 11);
        o.position.set(
          Math.cos(a) * r,
          Math.sin(a) * r,
          43 - ((i * 7.13 + t * 80) % 47),
        );
      });
    }
    gaze.visible =
      sim.mode === "boss" &&
      sim.phase === 2 &&
      (sim.focus < 2.25 || sim.focus > 8.6);
    if (gaze.visible) {
      const target = sim.eye,
        hit = sim.focus > 8.6;
      gaze.material = material(hit && sim.open > 0 ? cyan : red, true);
      const w = hit ? 1.75 : 0.12;
      // Terminate at the outside of the visor shield, away from the near plane.
      const endpoint = visor
        ? sim.p.clone().lerp(target, Math.min(1, 11 / target.distanceTo(sim.p)))
        : sim.p;
      gaze.position.lerpVectors(target, endpoint, 0.5);
      gaze.lookAt(target);
      gaze.scale.set(w, w, target.distanceTo(endpoint));
    }
    suit(sim, t, yaw, strafe, visor);
    boss(sim, t);
    ports.forEach(({ g, rot }, i) => {
      g.visible =
        !sim.d.done.includes(i) &&
        sim.mode === "roam" &&
        (i !== 3 || sim.d.done.length === 3);
      if (g.position.distanceTo(sim.p) < 17) g.visible = false;
      rot.rotation.z = t * 0.18;
    });
    seals.forEach(({ g, rot }, i) => {
      g.visible = sim.mode === "forge" && sim.seal === i;
      rot.rotation.z = t * 0.7;
    });
    logs.forEach((g, i) => {
      g.visible = !sim.d.logs.includes(i);
      g.rotation.y = t;
      g.position.y = relics[i].p.y + Math.sin(t) * 1.7;
    });
    ship.visible = sim.mode === "escort";
    ship.position.copy(sim.ship);
    ship.rotation.y = angle(sim.ship) + Math.PI / 2;
    sync(drones, sim.units, drone, (o, u) => {
      o.position.copy(u.p);
      o.lookAt(sim.p);
      o.rotateZ(Math.sin(t * 2 + u.id) * 0.38);
      o.scale.setScalar(u.heavy ? 1.45 : 1);
    });
    sync(
      shots,
      sim.bullets,
      () => {
        const g = new T.Group();
        orb(g, red, 0, 0, 0, 1.35, 1.35, 3, true);
        glow(g, red, 0, 0, 0, 12);
        return g;
      },
      (o, b) => {
        o.position.copy(b.p);
        o.lookAt(b.p.clone().add(b.v));
      },
    );
    sync(
      locks,
      sim.locks,
      () => {
        const g = new T.Group();
        ring(g, amber, 0, 0, 0, 13, 1.45, true, false, 8);
        ring(g, bone, 0, 0, 0, 17, 1, false, false, 4);
        glow(g, amber, 0, 0, 0, 37);
        return g;
      },
      (o, u) => {
        o.position.copy(u.p);
        o.rotation.set(0, sim.bossYaw, t * 0.68, "YXZ");
      },
    );
    sync(
      shock,
      sim.rings,
      () => {
        const g = new T.Group();
        const wave = new T.MeshBasicMaterial({
          color: red,
          transparent: true,
          opacity: 0.22,
          side: T.DoubleSide,
          depthWrite: false,
        });
        obj(g, new T.CylinderGeometry(1, 1, 80, 100, 1, true), wave, 0, 0, 0);
        for (let j = -2; j <= 2; j++)
          ring(g, red, 0, j * 20, 0, 1, 0.004, true, true, 100);
        return g;
      },
      (g, r) => {
        g.position.y = 670;
        g.scale.set(r.r, 1, r.r);
      },
    );
    tracer.visible = spark.visible = !!sim.beam;
    if (sim.beam) {
      const src = sim.p.clone().add(new V(Math.cos(yaw), 0, Math.sin(yaw))),
        to = sim.beam.to;
      tracer.position.lerpVectors(src, to, 0.5);
      tracer.lookAt(to);
      tracer.scale.set(0.17, 0.17, to.distanceTo(src));
      spark.position.copy(to);
    }
    for (const o of sparks)
      if (o.visible) {
        o.position.addScaledVector(o.userData.v, dt);
        o.userData.tt -= dt;
        o.visible = o.userData.tt > 0;
      }
  }
  return { render, burst };
}
