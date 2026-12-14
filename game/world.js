// Route coordinates are metres. Forward is negative Z. Each row is a landing.
export const zones = [
  {
    name: "The Undertide",
    height: 842,
    task: "Wake the freight lift",
    story: "The tide took the streets first. We moved into the skyways.",
    sky: ["#122b49", "#64869d", "#ffb482", "#ffce9a"],
    fog: 0xb29893,
    light: 0xffcc90,
    sun: 0xffebae,
    route: [
      [0, 0, 0, 14, 16, "start"],
      [0, 11, 0, 6, 9],
      [0, 21, 0, 8, 7, "echo", -2.8],
      [3, 31, 1, 7, 7],
      [3, 40, 1, 8, 8, "save"],
      [-1, 51, 1, 7, 7],
      [-1, 63, 1, 8, 7, "echo", 2.8],
      [-5, 73, 2, 6, 7],
      [-5, 83, 2, 8, 8, "save"],
      [-2, 92, 2, 6, 6, "spring"],
      [1, 102, 6, 9, 8, "echo", -3.2],
      [3, 113, 6, 7, 6],
      [0, 125, 6, 13, 13, "gate"],
    ],
  },
  {
    name: "The Hanging Ward",
    height: 1640,
    task: "Reconnect the skyrail",
    story:
      "Then the lifts stopped. Every night, the upper floors lit a window for us.",
    sky: ["#0b0c27", "#413874", "#cd7696", "#e99d84"],
    fog: 0x827398,
    light: 0xffaaa3,
    sun: 0xffccb9,
    route: [
      [0, 0, 0, 13, 14, "start"],
      [2, 12, 0, 6, 6, "move"],
      [4, 22, 0, 7, 7, "echo", -2.3],
      [0, 32, 1, 6, 6, "move"],
      [-4, 42, 1, 8, 8, "save"],
      [-5, 53, 1, 6, 6, "fragile"],
      [-2, 63, 1, 5, 6, "fragile"],
      [2, 73, 1, 9, 7, "echo", 3.3],
      [4, 83, 2, 8, 8, "save"],
      [3, 94, 2, 6, 6, "spring"],
      [-1, 105, 6, 6, 7, "move"],
      [-5, 115, 6, 8, 8, "echo", -2.7],
      [-3, 127, 6, 6, 6, "fragile"],
      [0, 140, 6, 12, 13, "gate"],
    ],
  },
  {
    name: "Heliostat Nine",
    height: 3090,
    task: "Ignite the Meridian",
    story:
      "The signal is still there, above the clouds. Bring the morning back.",
    sky: ["#072735", "#327e87", "#e3be82", "#fff2c4"],
    fog: 0x91afa9,
    light: 0xffdda4,
    sun: 0xfff6cc,
    route: [
      [0, 0, 0, 12, 14, "start"],
      [0, 13, 0, 6, 6, "fragile"],
      [-3, 24, 0, 6, 6, "move"],
      [-5, 35, 1, 8, 7, "echo", 2.7],
      [-3, 46, 1, 7, 7, "save"],
      [0, 56, 1, 6, 6, "spring"],
      [4, 67, 5, 6, 6, "fragile"],
      [4, 79, 5, 7, 7, "echo", 2.3],
      [1, 90, 5, 6, 6, "move"],
      [-3, 102, 5, 8, 8, "save"],
      [-5, 113, 5, 5, 6, "fragile"],
      [-2, 124, 5, 6, 6, "spring"],
      [2, 135, 9, 6, 7, "move"],
      [4, 146, 9, 8, 8, "echo", -2.7],
      [0, 159, 9, 6, 6, "fragile"],
      [0, 173, 9, 15, 14, "gate"],
    ],
  },
];
export const memories = [
  "01  /  I kept a key to our old apartment. The door is eighty metres underwater.",
  "02  /  There were gardens on the train roofs. You could smell mint at each stop.",
  "03  /  The last freight car carried twelve thousand glass jars of soil.",
  "04  /  The bridge crews left their names on the underside. That was where the next city would see them.",
  "05  /  We made a language of windows. Two lights meant: you can stay here.",
  "06  /  No one knew how to run the sun. Someone had to climb up and ask it.",
  "07  /  There is a room here, full of letters addressed to the ground.",
  "08  /  The mirror is not broken. It is waiting for the voices of the city.",
  "09  /  When you get there, tell them we remember the way home.",
];
export function route(zone) {
  let n = zone * 3;
  return zones[zone].route.map(
    ([x, d, y, w, l, type = "walk", offset = 0], i) => ({
      x,
      base: x,
      z: -d,
      y,
      w,
      l,
      type,
      i,
      offset,
      echo: type === "echo" ? n++ : -1,
      collapse: 0,
    }),
  );
}
export function fresh() {
  return {
    zone: 0,
    save: 0,
    echoes: [],
    falls: 0,
    seconds: 0,
    complete: false,
  };
}
export const contains = (p, b, r = 0) =>
  Math.abs(p.x - b.x) <= b.w / 2 + r && Math.abs(p.z - b.z) <= b.l / 2 + r;
export class Run {
  constructor(data = fresh(), event = () => {}) {
    this.data = data;
    this.event = event;
    this.time = 0;
    this.enter();
  }
  enter() {
    this.blocks = route(this.data.zone);
    this.furthest = this.data.save;
    this.spawn();
  }
  spawn() {
    this.furthest = this.data.save;
    for (const b of this.blocks) b.collapse = 0;
    const b = this.blocks[this.data.save];
    this.p = {
      x: b.x,
      y: b.y,
      z: b.z,
      vx: 0,
      vz: 0,
      vy: 0,
      on: b.i,
      coyote: 0,
      charge: true,
      double: true,
      dash: 0,
      buffer: 0,
      face: 0,
    };
  }
  reset() {
    this.data.falls++;
    this.spawn();
    this.event("fall");
  }
  step(dt, k) {
    if (this.data.complete || this.finished) return;
    this.time += dt;
    this.data.seconds += dt;
    const p = this.p;
    for (const b of this.blocks) {
      if (b.type === "move") {
        const old = b.x;
        b.x = b.base + Math.sin(this.time * 1.23 + b.i) * 2.35;
        if (p.on === b.i) p.x += b.x - old;
      }
      if (b.collapse > 0) {
        b.collapse += dt;
        if (b.collapse > 3.3) b.collapse = 0;
      }
    }
    const speed = 8.4;
    if (p.on >= 0) {
      p.coyote = 0.105;
      if (p.dash <= 0) p.charge = true;
      p.double = true;
    } else p.coyote -= dt;
    p.buffer = k.jump ? 0.14 : p.buffer - dt;
    if (p.buffer > 0 && (p.coyote > 0 || (k.assist && p.double))) {
      if (p.coyote <= 0) p.double = false;
      p.vy = 10.4;
      p.on = -1;
      p.coyote = 0;
      p.buffer = 0;
      this.event("jump");
    }
    if (k.dash && p.charge && p.dash <= 0) {
      p.dash = 0.205;
      p.charge = false;
      p.dx = k.x || k.z ? k.x : Math.sin(p.face);
      p.dz = k.x || k.z ? k.z : -Math.cos(p.face);
      this.event("dash");
    }
    if (k.x || k.z) p.face = Math.atan2(k.x, -k.z);
    const ease = 1 - Math.exp(-(p.on >= 0 ? 27 : 13) * dt);
    p.vx += (k.x * speed - p.vx) * ease;
    p.vz += (k.z * speed - p.vz) * ease;
    if (p.dash > 0) {
      p.x += p.dx * 24 * dt;
      p.z += p.dz * 24 * dt;
      p.dash = Math.max(0, p.dash - dt);
    } else {
      p.x += p.vx * dt;
      p.z += p.vz * dt;
    }
    const old = p.y;
    p.vy -= 23 * dt;
    p.y += p.vy * dt;
    const previous = p.on;
    p.on = -1;
    for (const b of this.blocks) {
      if (
        b.collapse > 1.35 ||
        !contains(p, b, 0.16) ||
        p.vy > 0 ||
        old < b.y - 0.001 ||
        p.y > b.y
      )
        continue;
      p.y = b.y;
      p.vy = 0;
      p.on = b.i;
      if (previous < 0) this.event("land");
      this.furthest = Math.max(this.furthest, b.i);
      if (b.type === "fragile" && !b.collapse && !k.assist) b.collapse = 0.001;
      if (b.type === "save" && this.data.save < b.i) {
        this.data.save = b.i;
        this.event("save");
      }
      if (b.type === "spring") {
        p.vy = 16.3;
        p.coyote = 0;
        p.on = -1;
        p.charge = true;
        this.event("spring");
      }
      if (b.type === "gate" && Math.hypot(p.x - b.x, p.z - b.z) < 2.6) {
        this.finished = true;
        this.event("gate");
      }
      break;
    }
    for (const b of this.blocks) {
      if (b.echo < 0 || this.data.echoes.includes(b.echo)) continue;
      if (Math.hypot(p.x - b.x - b.offset, p.z - b.z, p.y - b.y) < 1.55) {
        this.data.echoes.push(b.echo);
        this.event("echo", b.echo);
      }
    }
    if (
      p.y < this.blocks[this.data.save].y - 8 ||
      Math.abs(p.x) > 36 ||
      p.z > 22 ||
      p.z < this.blocks.at(-1).z - 18
    )
      this.reset();
  }
}
