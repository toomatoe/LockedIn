let ctx,
  bus,
  wind,
  filter,
  beat = 0,
  next = 0;
export function audio(enabled) {
  if (!ctx && enabled && window.AudioContext) {
    ctx = new AudioContext();
    bus = ctx.createGain();
    bus.gain.value = 0;
    bus.connect(ctx.destination);
    const buf = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate),
      data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() - 0.5;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    filter = ctx.createBiquadFilter();
    filter.frequency.value = 490;
    wind = ctx.createGain();
    wind.gain.value = 0.16;
    src.connect(filter).connect(wind).connect(bus);
    src.start();
  }
  if (!ctx) return;
  if (enabled) ctx.resume();
  bus.gain.setTargetAtTime(enabled ? 0.48 : 0, ctx.currentTime, 0.07);
}
function note(f, d, v, type = "sine", delay = 0, end = f) {
  if (!ctx) return;
  const t = ctx.currentTime + delay,
    o = ctx.createOscillator(),
    g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  o.frequency.exponentialRampToValueAtTime(end, t + d);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(v, t + Math.min(0.085, d * 0.15));
  g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g).connect(bus);
  o.start(t);
  o.stop(t + d);
}
export function score(zone, speed) {
  if (!ctx) return;
  filter.frequency.setTargetAtTime(330 + speed * 48, ctx.currentTime, 0.16);
  if (ctx.currentTime < next) return;
  const f = [110, 82.41, 130.81, 98][Math.floor(beat / 8) % 4];
  if (beat % 8 === 0) {
    note(f * 0.5, 6, 0.21, "triangle");
    note(f * 1.5, 5, 0.078);
    note(f * 2.008, 5, 0.054);
  }
  if (beat % 2 === 0 || zone === 2)
    note(f * [2, 3, 4, 6, 3, 4, 2, 4][beat % 8], 2.3, 0.045);
  next = ctx.currentTime + 0.52 - zone * 0.045;
  beat++;
}
export function sound(s) {
  if (s === "fire") note(680, 0.14, 0.085, "triangle", 0, 139);
  if (s === "hurt" || s === "burst") note(92, 0.42, 0.32, "sawtooth", 0, 25);
  if (s === "wave") note(63, 1.6, 0.29, "triangle", 0, 245);
  if (s === "scan" || s === "ward") note(188, 0.55, 0.15, "sine", 0, 720);
  if (s === "step") {
    note(103, 0.095, 0.13, "triangle", 0, 47);
    note(990, 0.044, 0.025, "sine", 0, 410);
  }
  if (s === "jump") note(128, 0.24, 0.22, "sine", 0, 340);
  if (s === "land") note(120, 0.15, 0.32, "triangle", 0, 34);
  if (s === "dash" || s === "spring")
    note(
      s === "dash" ? 420 : 180,
      0.37,
      0.13,
      "triangle",
      0,
      s === "dash" ? 60 : 760,
    );
  if (s === "fall") note(234, 0.7, 0.23, "sine", 0, 54);
  if (["save", "gate", "echo"].includes(s))
    [1, 1.5, 2, 3].forEach((n, i) =>
      note(n * (s === "gate" ? 220 : 330), 1.7, 0.13, "sine", i * 0.12),
    );
}
