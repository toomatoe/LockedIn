// Gameplay uses one coordinate system throughout the continuous flight volume.
import { Vector3 as V } from "three";
export { V };
export const TAU = Math.PI * 2;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const polar = (r, y, a) => new V(Math.sin(a) * r, y, Math.cos(a) * r);
export const angle = (p) => Math.atan2(p.x, p.z);
export const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
export const districts = [
  {
    name: "The Lifeline",
    label: "01",
    at: new V(-216, 168, 226),
    color: 0x54f4ef,
    desc: "Protect the last civilian barge as it crosses the intake. Stay near its hull to keep it moving. Clear the interceptors and repair damage with F.",
  },
  {
    name: "Mirror Choir",
    label: "02",
    at: new V(286, 344, 64),
    color: 0xffc16d,
    desc: "Realign the three linked mirrors. Each actuator moves two reflectors. Point every ray upward to return sunlight to the residential tiers.",
  },
  {
    name: "Black Foundry",
    label: "03",
    at: new V(-28, 478, -287),
    color: 0xff8373,
    desc: "Occupy all three forge seals to cut power to the guardian. Keep within each field until it turns blue. Defend yourself while the link builds.",
  },
  {
    name: "Crown chamber",
    label: "04",
    at: new V(0, 670, 263),
    color: 0xff5850,
    desc: "The Warden is awake. Break its three golden locks, survive its summons, then overload the eye. Your barrier can absorb an incoming shock front.",
  },
];
export const sites = [
  polar(274, 475, 3.24),
  polar(296, 514, 3.76),
  polar(280, 548, 2.79),
];
export const relics = [
  [1.78, 119, "The engineers built a second sky. The original was still blue."],
  [
    -1.78,
    320,
    "The first pilots called this place the Well. No one ever saw the bottom.",
  ],
  [
    2.45,
    421,
    "The city sealed its doors to keep the storms out. Then someone lost the override.",
  ],
  [
    -0.57,
    533,
    "We gave the Warden one order. Keep the city alive. We forgot to tell it about the people.",
  ],
  [
    -2.11,
    701,
    "The second key was never a machine. It was the chorus of the five flight recorders.",
  ],
].map(([a, h, text], i) => ({ p: polar(354, h, a), text, i }));
export const chips = [
  ["Arc amplifier", "Increase pulse damage by 45%."],
  ["Regrowth", "Add 55 hull and restore 3 hull per second out of danger."],
  ["Phase drive", "Shorten barrier recharge and double boost recovery."],
  ["Resonator", "Add 80 m of lock range and make scans stun nearby units."],
];
export const mirrorBanks = [
  [3, 1, 2],
  [3, 3, 2, 2],
  [2, 3, 1, 3, 1],
];
export const fresh = () => ({
  done: [],
  chips: [],
  logs: [],
  time: 0,
  downs: 0,
  kills: 0,
  phase: 0,
  checkpoint: 0,
  seals: [],
  bank: 0,
  dials: [...mirrorBanks[0]],
  ending: "",
});
export function rotate(d, i) {
  d[i] = (d[i] + 1) % 4;
  d[(i + 1) % d.length] = (d[(i + 1) % d.length] + 1) % 4;
}
export function barge(t) {
  return polar(313, 168 + 94 * t, -0.76 - 1.82 * t);
}
export const radius = (v) => Math.hypot(v.x, v.z);
export function confine(v) {
  v.y = clamp(v.y, 55, 794);
  const r = radius(v),
    limit = clamp(r, 189, 399);
  if (!r) v.z = 189;
  else if (r !== limit) {
    v.x *= limit / r;
    v.z *= limit / r;
  }
  return v;
}
function unobstructed(a, b) {
  const dx = b.x - a.x,
    dz = b.z - a.z,
    t = clamp(-(a.x * dx + a.z * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return Math.hypot(a.x + dx * t, a.z + dz * t) > 105;
}
export class Campaign {
  constructor(data = fresh(), emit = () => {}) {
    this.d = data;
    this.emit = emit;
    this.time = 0;
    this.assist = false;
    this.seq = 0;
    this.selected =
      data.done.length === 3
        ? 3
        : [0, 1, 2].find((i) => !data.done.includes(i));
    this.mode = "roam";
    this.reset();
  }
  get maxHP() {
    return this.d.chips.includes(1) ? 155 : 100;
  }
  get range() {
    return this.d.chips.includes(3) ? 300 : 220;
  }
  get phase() {
    return this.d.phase;
  }
  get available() {
    return this.d.done.length === 3
      ? [3]
      : [0, 1, 2].filter((i) => !this.d.done.includes(i));
  }
  reset() {
    this.mode = "roam";
    this.p = this.d.checkpoint
      ? districts[this.d.checkpoint - 1].at.clone()
      : new V(0, 232, 362);
    this.boost = false;
    this.exhausted = false;
    this.v = new V();
    this.hp = this.maxHP;
    this.fuel = 100;
    this.cd = 0;
    this.guard = 0;
    this.ward = 0;
    this.scan = 0;
    this.ping = 0;
    this.grace = 2;
    this.hurt = 0;
    this.units = [];
    this.bullets = [];
    this.rings = [];
    this.locks = [];
    this.target = null;
    this.beam = null;
    this.alert = 0;
    this.open = 0;
    this.focus = 6;
    this.core = 100;
    this.bossYaw = angle(this.p);
    this.wave = 0;
    this.progress = 0;
    this.tow = 0;
    this.ship = barge(0);
    this.integrity = 100;
    this.round = 0;
    this.charge = 0;
    if (!this.available.includes(this.selected) && this.selected < 4)
      this.selected = this.available[0];
  }
  get needed() {
    if (this.mode !== "boss" || this.phase !== 0) return null;
    return this.locks
      .slice()
      .sort((a, b) => this.p.distanceTo(a.p) - this.p.distanceTo(b.p))[0];
  }
  get objective() {
    if (this.mode === "escort") return this.ship;
    if (this.mode === "forge") return sites[this.seal];
    if (this.mode === "boss")
      return this.target?.p || this.needed?.p || this.units[0]?.p || this.eye;
    if (this.selected >= 4) return relics[this.selected - 4].p;
    return districts[this.selected].at;
  }
  get eye() {
    return polar(82, 670, this.bossYaw);
  }
  get seal() {
    return this.d.seals.length;
  }
  get near() {
    if (this.mode !== "roam") return -1;
    return (
      this.available.find((i) => this.p.distanceTo(districts[i].at) < 40) ?? -1
    );
  }
  select(i) {
    if (
      this.mode === "roam" &&
      (this.available.includes(i) ||
        (i >= 4 && i <= 8 && !this.d.logs.includes(i - 4)))
    )
      this.selected = i;
  }
  guide() {
    let b = this.objective;
    if (this.mode === "escort")
      b = barge(Math.max(0, this.tow - 0.057)).add(
        polar(32, 19, angle(this.ship)),
      );
    if (this.mode === "roam" && this.selected < 4)
      b = b.clone().add(polar(22, 0, angle(b)));
    if (this.mode === "boss" && this.phase !== 1)
      b = polar(221, b.y, angle(this.p));
    const delta = wrap(angle(b) - angle(this.p));
    if (Math.abs(delta) > 1.1 && radius(b) > 110)
      return polar(
        Math.max(220, radius(this.p)),
        b.y,
        angle(this.p) + Math.sign(delta) * 0.77,
      );
    return b;
  }
  interact() {
    if (this.mode === "escort") {
      if (
        this.p.distanceTo(this.ship) < 65 &&
        this.fuel >= 25 &&
        this.integrity < 100
      ) {
        this.fuel -= 25;
        this.integrity = Math.min(100, this.integrity + 32);
        this.emit("repair");
      }
      return;
    }
    const i = this.near;
    if (i === -1) return;
    this.selected = i;
    if (i === 1) {
      this.emit("puzzle");
      return;
    }
    if (i === 0) {
      this.mode = "escort";
      this.round = 0;
      this.tow = 0;
      this.integrity = 100;
      this.ship = barge(0);
    }
    if (i === 2) {
      this.mode = "forge";
      this.charge = 0;
      this.spawnPack(3, this.objective);
    }
    if (i === 3) {
      this.mode = "boss";
      this.bossYaw = angle(this.p);
      this.beginPhase();
    }
    this.emit("link", i);
  }
  dial(i) {
    if (
      this.near !== 1 ||
      !Number.isInteger(i) ||
      i < 0 ||
      i >= this.d.dials.length
    )
      return;
    rotate(this.d.dials, i);
    if (this.d.dials.every((v) => v === 0)) {
      if (this.d.bank === mirrorBanks.length - 1) this.complete(1);
      else {
        this.d.bank++;
        this.d.dials = [...mirrorBanks[this.d.bank]];
        this.emit("tune");
      }
    } else this.emit("tune");
  }
  complete(i) {
    if (this.d.done.includes(i)) return;
    this.d.done.push(i);
    this.d.checkpoint = i + 1;
    this.mode = "roam";
    this.units = [];
    this.rings = [];
    this.bullets = [];
    this.target = null;
    this.selected = this.available[0];
    this.hp = this.maxHP;
    this.emit("upgrade", i);
  }
  upgrade(i) {
    if (
      !chips[i] ||
      this.d.chips.includes(i) ||
      this.d.chips.length >= this.d.done.length
    )
      return;
    this.d.chips.push(i);
    this.hp = this.maxHP;
    this.emit("install");
  }
  spawnPack(count, center) {
    for (let i = 0; i < count; i++) {
      const id = ++this.seq,
        pos = confine(
          center
            .clone()
            .add(polar(68, ((i % 3) - 1) * 19, (i * TAU) / count + id * 0.16)),
        );
      this.units.push({
        id,
        p: pos,
        hp: i === 2 ? 74 : 44,
        heavy: i === 2,
        cd: 1.6 + i * 0.62,
        stun: 0,
      });
    }
  }
  beginPhase() {
    this.bullets = [];
    this.rings = [];
    this.units = [];
    this.target = null;
    this.locks = [];
    this.focus = 4;
    this.open = 0;
    this.wave = 5;
    this.burst = 1.7;
    this.summon = 10;
    this.core = 100;
    if (this.phase === 0)
      for (const [i, [x, y]] of [
        [-65, 14],
        [65, 14],
        [0, 78],
      ].entries())
        this.locks.push({ id: 1000 + i, p: new V(), x, y, hp: 132 });
    if (this.phase === 1) this.spawnPack(6, polar(221, 667, this.bossYaw));
    if (this.phase === 2)
      this.locks.push({ id: 1100, p: this.eye, x: 0, y: 0, hp: 600 });
    this.moveLocks();
    this.emit("phase", this.phase);
  }
  moveLocks() {
    for (const l of this.locks) {
      l.p.copy(this.eye).add(polar(l.x, l.y, this.bossYaw + Math.PI / 2));
    }
  }
  shot(from, to, power, speed, ship = false) {
    this.bullets.push({
      p: from.clone(),
      v: to.clone().sub(from).normalize().multiplyScalar(speed),
      power,
      ship,
      life: 6,
    });
  }
  enemies(dt) {
    for (const u of this.units) {
      u.stun -= dt;
      if (u.stun > 0) continue;
      const hunt = this.mode === "escort" && u.id % 2 === 1;
      const aim = hunt ? this.ship : this.p,
        goal = confine(
          aim
            .clone()
            .add(
              polar(
                u.heavy ? 70 : 49,
                Math.sin(this.time * 0.8 + u.id) * 24,
                u.id * 2.37 + this.time * (u.heavy ? 0.18 : 0.38),
              ),
            ),
        );
      u.p.lerp(goal, Math.min(1, dt * 0.85));
      u.cd -= dt;
      if (u.cd <= 0 && unobstructed(u.p, aim)) {
        this.shot(u.p, aim, u.heavy ? 16 : 10, u.heavy ? 50 : 64, hunt);
        u.cd = (u.heavy ? 2.9 : 2.3) + (u.id % 3) * 0.19;
      }
    }
  }
  boss(dt) {
    if (this.phase === 2) {
      this.open -= dt;
      this.focus -= dt;
      if (this.focus <= 0) {
        if (this.ward > 0) {
          this.open = 5.8;
          this.emit("reflect");
        } else {
          this.grace = 0;
          this.damage(35);
          this.emit("miss");
        }
        this.focus = 9;
      }
    }
    this.bossYaw += clamp(
      wrap(angle(this.p) - this.bossYaw),
      -dt * 0.85,
      dt * 0.85,
    );
    this.moveLocks();
    this.wave -= dt;
    this.burst -= dt;
    this.summon -= dt;
    if (this.wave <= 0) {
      this.rings.push({ r: 73 });
      this.wave = 7 - this.phase;
      this.emit("wave");
    }
    if (this.burst < 0) {
      for (let i = -1; i <= 1; i++)
        this.shot(
          this.eye,
          this.p.clone().add(polar(i * 26, 0, this.bossYaw + Math.PI / 2)),
          16,
          85,
        );
      this.burst = 2.65 - this.phase * 0.4;
    }
    if (this.phase === 2 && this.summon <= 0 && this.units.length < 3) {
      this.spawnPack(3, this.p);
      this.summon = 13;
    }
    for (const ring of this.rings) {
      ring.r += 85 * dt;
      if (!ring.used && Math.abs(radius(this.p) - ring.r) < 6) {
        ring.used = true;
        if (Math.abs(this.p.y - 670) < 40) this.damage(31);
      }
    }
    this.rings = this.rings.filter((r) => r.r < 420);
    if ((this.phase === 1 ? this.units : this.locks).length === 0) {
      if (this.phase === 2) {
        this.units = [];
        this.rings = [];
        this.bullets = [];
        this.beam = null;
        this.mode = "won";
        this.emit("won");
        return;
      }
      this.d.phase++;
      this.hp = Math.min(this.hp + 42, this.maxHP);
      this.beginPhase();
    }
  }
  damage(n) {
    if (this.ward > 0 || this.grace > 0) return;
    this.grace = 0.35;
    this.hp = Math.max(0, this.hp - n * (this.assist ? 0.42 : 1));
    this.hurt = 4;
    this.emit("hurt");
  }
  combat(dt, k) {
    this.cd -= dt;
    this.ward -= dt;
    this.guard -= dt;
    this.scan -= dt;
    this.ping -= dt;
    this.grace -= dt;
    this.hurt -= dt;
    if (k.barrier && this.guard <= 0) {
      this.guard = this.d.chips.includes(2) ? 3.8 : 6;
      this.ward = 1.85;
      this.emit("ward");
    }
    if (k.scan && this.scan <= 0) {
      this.scan = 8;
      this.ping = 3;
      for (const u of this.units)
        if (this.p.distanceTo(u.p) < 158) {
          u.stun = this.d.chips.includes(3) ? 4 : 1.6;
          u.hp -= 13;
        }
      this.emit("scan");
    }
    if (this.mode === "boss") {
      this.boss(dt);
      if (this.mode === "won") return;
    }
    this.enemies(dt);
    let best = Infinity;
    this.target = null;
    for (const u of [...this.units, ...this.locks]) {
      const dist = this.p.distanceTo(u.p);
      if (u.id === 1100 && this.open <= 0) continue;
      if (u.id >= 1000 && u.id < 1100 && Math.abs(this.p.y - u.p.y) > 39)
        continue;
      if (
        dist > this.range ||
        u.hp <= 0 ||
        (u.id < 1000 && !unobstructed(this.p, u.p))
      )
        continue;
      const weight = dist * (u.id >= 1000 ? 0.84 : 1);
      if (weight < best) {
        best = weight;
        this.target = u;
      }
    }
    if (k.fire && this.target && this.cd <= 0) {
      const hit = this.target;
      hit.hp -= this.d.chips.includes(0) ? 11.6 : 8;
      this.cd = 0.165;
      this.beam = { to: hit.p.clone(), t: 0.1 };
      this.emit("fire");
    }
    if (this.beam) {
      this.beam.t -= dt;
      if (this.beam.t < 0) this.beam = null;
    }
    const alive = (u) => {
      if (u.hp > 0) return true;
      this.d.kills++;
      this.fuel = Math.min(100, this.fuel + 12);
      this.emit("burst", u.p);
      return false;
    };
    this.units = this.units.filter(alive);
    this.locks = this.locks.filter(alive);
    this.bullets = this.bullets.filter((b) => {
      b.p.addScaledVector(b.v, dt);
      b.life -= dt;
      if (b.p.distanceTo(this.p) < (this.ward > 0 ? 18 : 5.5)) {
        this.damage(b.power);
        return false;
      }
      if (b.ship && b.p.distanceTo(this.ship) < 9) {
        this.integrity -= b.power * 0.72;
        return false;
      }
      return b.life > 0;
    });
  }
  step(dt, k = {}) {
    if (this.mode === "won") return;
    this.time += dt;
    this.d.time += dt;
    const dir = new V(k.x || 0, k.y || 0, k.z || 0).clampLength(0, 1);
    if (this.fuel < 1) this.exhausted = true;
    if (this.fuel >= 25) this.exhausted = false;
    const boost = k.boost && !this.exhausted && dir.lengthSq() > 0.1;
    this.boost = boost;
    this.fuel = clamp(
      this.fuel + dt * (boost ? -23 : this.d.chips.includes(2) ? 27 : 14),
      0,
      100,
    );
    this.v.lerp(dir.multiplyScalar(boost ? 102 : 42), 1 - Math.exp(-dt * 6));
    this.p.addScaledVector(this.v, dt);
    confine(this.p);
    if (this.hurt <= 0 && this.d.chips.includes(1))
      this.hp = Math.min(this.maxHP, this.hp + 3 * dt);
    for (const r of relics)
      if (!this.d.logs.includes(r.i) && this.p.distanceTo(r.p) < 25) {
        this.d.logs.push(r.i);
        if (this.selected === r.i + 4) this.selected = this.available[0];
        this.hp = this.maxHP;
        this.emit("log", r.i);
      }
    if (k.use) this.interact();
    if (this.mode === "escort") {
      const close = this.p.distanceTo(this.ship) < 103;
      if (close && this.tow < 1) this.tow = Math.min(1, this.tow + dt / 48);
      this.ship = barge(this.tow);
      // Keep both the suit and its trailing camera outside the moving barge.
      const separation = this.p.clone().sub(this.ship);
      if (separation.length() < 35) {
        if (separation.length() < 10)
          separation.copy(this.guide()).sub(this.ship);
        separation.normalize();
        this.p.copy(this.ship).addScaledVector(separation, 35);
        this.v.addScaledVector(
          separation,
          -Math.min(0, this.v.dot(separation)),
        );
      }
      if (this.round < 3 && this.tow >= [0, 0.34, 0.68][this.round]) {
        this.round++;
        this.spawnPack(this.round + 1, this.ship);
        this.emit("pack", this.round);
      }
      if (this.tow >= 1 && !this.units.length && this.integrity > 0)
        this.complete(0);
    }
    if (this.mode === "forge") {
      if (this.p.distanceTo(this.objective) < 38) this.charge += dt / 9;
      if (this.charge >= 1) {
        this.d.seals.push(this.seal);
        this.charge = 0;
        if (this.seal === 3) this.complete(2);
        else {
          this.spawnPack(3, this.objective);
          this.emit("seal");
        }
      }
    }
    this.combat(dt, k);
    if (this.mode !== "won" && (this.hp <= 0 || this.integrity <= 0)) {
      this.d.downs++;
      this.emit("down");
      this.reset();
    }
  }
}
