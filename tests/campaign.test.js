import { test } from "node:test";
import assert from "node:assert/strict";
import {
  Campaign,
  fresh,
  rotate,
  V,
  angle,
  wrap,
  radius,
  relics,
} from "../game/sim.js";
const dt = 1 / 90;
function step(s, k = {}) {
  const v = s.guide().clone().sub(s.p).multiplyScalar(0.064).clampLength(0, 1);
  s.step(dt, { ...v, ...k });
  assert.ok(Number.isFinite(s.hp + s.p.x + s.p.y + s.p.z));
  assert.ok(radius(s.p) >= 188.99 && radius(s.p) <= 399.01);
}
function travel(s, id) {
  s.select(id);
  for (let i = 0; i < 5400; i++) {
    step(s);
    if (id >= 4 ? s.d.logs.includes(id - 4) : s.near === id) {
      return;
    }
  }
  assert.fail("cruise stalled " + id + " " + JSON.stringify(s.p));
}
function solve(s) {
  for (const n of [0, 1, 1, 0, 2, 2, 0, 2, 2, 2, 3, 3, 4]) s.dial(n);
}
function perform(s, id) {
  travel(s, id);
  s.interact();
  if (id === 1) solve(s);
  for (let i = 0; i < 90 * 90 && !s.d.done.includes(id); i++) {
    step(s, {
      fire: true,
      scan: s.scan <= 0 && s.units.length > 0,
      barrier: s.guard <= 0,
      use: s.integrity < 90,
    });
  }
  assert.ok(
    s.d.done.includes(id),
    "district " + id + " failed " + JSON.stringify(s.d),
  );
  s.upgrade(id);
}
test("all district orders can reach the Warden with normal movement and damage", () => {
  for (const order of [
    [0, 1, 2],
    [1, 0, 2],
    [2, 0, 1],
    [0, 2, 1],
    [1, 2, 0],
    [2, 1, 0],
  ]) {
    const s = new Campaign();
    for (const id of order) perform(s, id);
    travel(s, 3);
    assert.equal(s.d.downs, 0);
    assert.equal(s.d.chips.length, 3);
  }
});
test("full campaign, five voices, three Warden phases and reflection", () => {
  const events = [];
  const s = new Campaign(fresh(), (n) => events.push(n));
  for (const r of relics) travel(s, r.i + 4);
  assert.equal(s.d.logs.length, 5);
  for (const id of [1, 2, 0]) perform(s, id);
  travel(s, 3);
  s.interact();
  for (let i = 0; i < 90 * 95 && s.mode === "boss"; i++) {
    step(s, {
      fire: true,
      scan: true,
      barrier: s.phase === 2 ? s.focus < 1.4 : s.guard <= 0,
    });
  }
  assert.equal(s.mode, "won", JSON.stringify(s.d));
  assert.equal(s.phase, 2);
  assert.ok(events.includes("reflect"));
  assert.ok(events.includes("won"));
  assert.equal(s.d.downs, 0);
});
test("cannot damage sealed eye by holding pulse", () => {
  const s = new Campaign({ ...fresh(), done: [0, 1, 2], phase: 2 });
  travel(s, 3);
  s.interact();
  for (let i = 0; i < 650; i++) step(s, { fire: true });
  assert.equal(s.locks[0].hp, 600);
  assert.ok(s.hp < 100);
});
test("mirror controls require proximity, solve once, never duplicate upgrades", () => {
  const s = new Campaign();
  solve(s);
  assert.equal(s.d.done.length, 0);
  perform(s, 1);
  solve(s);
  s.upgrade(1);
  assert.equal(s.d.done.length, 1);
  assert.equal(s.d.chips.length, 1);
});
test("dock recovery retains sealed gates and installs a pending module only once", () => {
  const s = new Campaign({
    ...fresh(),
    done: [0],
    seals: [0, 1],
    checkpoint: 1,
  });
  s.upgrade(3);
  s.upgrade(2);
  s.hp = 0;
  step(s);
  assert.equal(s.d.downs, 1);
  assert.deepEqual(s.d.chips, [3]);
  assert.equal(s.seal, 2);
  assert.equal(s.hp, 100);
  assert.equal(s.mode, "roam");
});
test("a barrier stops hits and has a recharge window", () => {
  const s = new Campaign();
  s.grace = 0;
  step(s, { barrier: true });
  s.damage(50);
  assert.equal(s.hp, 100);
  for (let i = 0; i < 190; i++) step(s, { barrier: true });
  s.damage(50);
  assert.equal(s.hp, 50);
});

test("activating the escort from its center does not trap the camera in the hull", () => {
  const s = new Campaign();
  s.p.copy(s.ship);
  s.step(dt, { use: true });
  assert.equal(s.mode, "escort");
  for (let i = 0; i < 600; i++) {
    assert.ok(s.p.distanceTo(s.ship) > 34.99);
    step(s, { fire: true });
  }
});
test("saving a partly solved mirror bank keeps exactly its current alignment", () => {
  const s = new Campaign();
  travel(s, 1);
  for (const n of [0, 1, 1, 0]) s.dial(n);
  const resumed = new Campaign(JSON.parse(JSON.stringify(s.d)));
  assert.equal(resumed.d.bank, 1);
  travel(resumed, 1);
  for (const n of [2, 2, 0, 2, 2, 2, 3, 3, 4]) resumed.dial(n);
  assert.deepEqual(resumed.d.done, [1]);
});
test("holding boost at empty cannot stutter between full speed and idle", () => {
  const s = new Campaign();
  s.fuel = 0.5;
  for (let i = 0; i < 120; i++) {
    s.step(dt, { x: 1, boost: true });
    assert.equal(s.boost, false);
  }
  assert.ok(s.fuel > 15);
});
