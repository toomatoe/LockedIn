import test from "node:test";
import assert from "node:assert/strict";
import { fresh, Run, route, zones } from "../game/world.js";
const dt = 1 / 120;
const idle = { x: 0, z: 0 };
for (let zone = 0; zone < zones.length; zone++) {
  test(
    "walk every crossing and recover all echoes in " + zones[zone].name,
    () => {
      const data = { ...fresh(), zone };
      const run = new Run(data);
      let next = 1,
        airborne = false,
        dashed = false,
        jumpAt = 0,
        prev = 0;
      for (let tick = 0; tick < 120 * 100 && !run.finished; tick++) {
        const p = run.p;
        if (run.furthest > prev) {
          prev = run.furthest;
          airborne = false;
          dashed = false;
        }
        const here = run.blocks[prev];
        const need = here.echo >= 0 && !data.echoes.includes(here.echo);
        next = Math.min(run.blocks.length - 1, prev + 1);
        const b = run.blocks[next];
        const tx = need ? here.x + here.offset : b.x,
          tz = need ? here.z : b.z;
        const dx = tx - p.x,
          dz = tz - p.z,
          dist = Math.hypot(dx, dz);
        const edge = p.z - here.z + here.l / 2;
        const jump = !need && !airborne && p.on >= 0 && edge < 1.15;
        if (jump || (!airborne && here.type === "spring")) {
          airborne = true;
          jumpAt = tick;
        }
        const boost = airborne && !dashed && tick - jumpAt >= 15 && dist > 6.4;
        if (boost) dashed = true;
        const n = Math.max(dist, 1);
        run.step(dt, { x: dx / n, z: dz / n, jump, dash: boost });
        assert.equal(data.falls, 0, "fall after " + prev);
      }
      assert.equal(run.finished, true, "stalled at " + prev);
      assert.equal(data.echoes.length, 3);
      assert.equal(
        data.save,
        run.blocks.filter((b) => b.type === "save").at(-1).i,
      );
    },
  );
}
test("fall recovery and retry reset fragile tiles and preserve previous progress", () => {
  const r = new Run({ ...fresh(), zone: 1, save: 4, echoes: [3] });
  r.blocks[5].collapse = 1.9;
  for (let i = 0; i < 400 && !r.data.falls; i++) r.step(dt, { x: 1, z: 0 });
  assert.equal(r.data.falls, 1);
  assert.equal(r.p.on, 4);
  assert.deepEqual(r.data.echoes, [3]);
  assert.equal(r.blocks[5].collapse, 0);
});
test("jump and air dash only recharge on landing", () => {
  const r = new Run();
  r.step(dt, { ...idle, jump: true, dash: true });
  for (let i = 0; i < 40; i++) r.step(dt, { ...idle, jump: true, dash: true });
  assert.equal(r.p.dash, 0);
  assert.equal(r.p.charge, false);
  assert.ok(r.p.vy < 4);
  for (let i = 0; i < 90; i++) r.step(dt, idle);
  assert.ok(r.p.charge);
  assert.equal(r.p.on, 0);
});
test("assist grants a second jump and stable red floors", () => {
  const r = new Run({ ...fresh(), zone: 1, save: 5 });
  for (let i = 0; i < 250; i++) r.step(dt, { ...idle, assist: true });
  assert.equal(r.p.on, 5);
  r.step(dt, { ...idle, jump: true });
  for (let i = 0; i < 45; i++) r.step(dt, idle);
  r.step(dt, { ...idle, jump: true, assist: true });
  assert.ok(r.p.vy > 10);
  assert.equal(r.p.double, false);
});
import { Flight, courses } from "../game/transfer.js";
for (const zone of [0, 1]) {
  test("all transfer rings reachable on " + zone, () => {
    const f = new Flight(zone);
    for (let i = 0; i < 2000; i++) {
      const [x, y] = courses[zone][f.index] || [0, 0];
      const dir = (a) => (Math.abs(a) < 0.5 ? 0 : Math.sign(a));
      if (f.step(dt, dir(x - f.x), dir(y - f.y)) === "end") break;
    }
    assert.equal(f.hits, 6);
    assert.ok(f.time >= 15);
  });
}
