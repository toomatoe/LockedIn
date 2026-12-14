export const courses = [
  [
    [0, 0],
    [4, 2],
    [4, -3],
    [-2, -3],
    [-4, 2],
    [1, 4],
  ],
  [
    [0, 2],
    [-4, -1],
    [0, -4],
    [4, 0],
    [0, 4],
    [-5, 0],
  ],
];
export class Flight {
  constructor(zone) {
    this.list = courses[zone];
    this.index = 0;
    this.hits = 0;
    this.time = 0;
    this.x = 0;
    this.y = 0;
    this.vx = 0;
    this.vy = 0;
  }
  step(dt, dx, dy) {
    this.time += dt;
    const e = 1 - Math.exp(-dt * 8);
    this.vx += (dx * 8.5 - this.vx) * e;
    this.vy += (dy * 8.5 - this.vy) * e;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const n = Math.max(1, Math.hypot(this.x, this.y) / 7.8);
    this.x /= n;
    this.y /= n;
    if (this.index < this.list.length && this.time >= 3 + this.index * 2.3) {
      const [x, y] = this.list[this.index++];
      if (Math.hypot(x - this.x, y - this.y) < 2.2) {
        this.hits++;
        return "hit";
      }
      return "miss";
    }
    if (this.time > 15.1) return "end";
  }
}
