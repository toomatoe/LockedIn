import * as T from "three";
import { zones } from "./world.js";
const tau = Math.PI * 2,
  V = T.Vector3;
export const orange = 0xff6b27,
  cyan = 0x6cffff,
  gold = 0xffc15b;
export const mat = (color, lit = true) =>
  lit
    ? new T.MeshStandardMaterial({ color, roughness: 0.77, metalness: 0.18 })
    : new T.MeshBasicMaterial({ color });
export function mesh(parent, geo, m, x = 0, y = 0, z = 0) {
  const obj = new T.Mesh(geo, m);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
const cube = new T.BoxGeometry(),
  rod = new T.CylinderGeometry(1, 1, 1, 12);
export function box(g, m, x, y, z, w, h, d) {
  const o = mesh(g, cube, m, x, y, z);
  o.scale.set(w, h, d);
  return o;
}
export function ring(g, x, y, z, r, t, m, n = 96) {
  return mesh(g, new T.TorusGeometry(r, t, 6, n), m, x, y, z);
}
function rng(s) {
  return () => (s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function texture(size, paint) {
  const c = document.createElement("canvas");
  c.width = c.height = size;
  paint(c.getContext("2d"), size);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  return t;
}
export const halo = texture(128, (c, s) => {
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [p, a] of [
    [0, 1],
    [0.09, 0.75],
    [0.23, 0.37],
    [0.47, 0.12],
    [1, 0],
  ])
    g.addColorStop(p, "rgba(255,255,255," + a + ")");
  c.fillStyle = g;
  c.fillRect(0, 0, s, s);
});
function glow(g, x, y, z, r, color, alpha = 0.82) {
  const sprite = new T.Sprite(
    new T.SpriteMaterial({
      map: halo,
      color,
      transparent: true,
      opacity: alpha,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  );
  sprite.scale.set(r, r, 1);
  sprite.position.set(x, y, z);
  g.add(sprite);
  return sprite;
}
// Static detail is batched into a handful of instanced draws.
function batch(g, geo, light = false) {
  const items = [],
    temp = new T.Object3D();
  const add = (x, y, z, w, h, d, color, rx = 0, ry = 0, rz = 0) => {
    temp.position.set(x, y, z);
    temp.scale.set(w, h, d);
    temp.rotation.set(rx, ry, rz);
    temp.updateMatrix();
    items.push([temp.matrix.clone(), new T.Color(color)]);
  };
  add.finish = () => {
    if (!items.length) return;
    const o = new T.InstancedMesh(
      geo,
      light ? new T.MeshBasicMaterial() : new T.MeshLambertMaterial(),
      items.length,
    );
    items.forEach(([matrix, color], i) => {
      o.setMatrixAt(i, matrix);
      o.setColorAt(i, color);
    });
    g.add(o);
    items.length = 0;
  };
  return add;
}
function sky(scene, theme, index) {
  const uniforms = Object.fromEntries(
    theme.sky.map((c, i) => ["c" + i, { value: new T.Color(c) }]),
  );
  const dome = mesh(
    scene,
    new T.SphereGeometry(650, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms: {
        ...uniforms,
        sun: { value: new T.Vector3(0, 0.195, -1).normalize() },
        night: { value: index === 1 ? 1 : 0 },
      },
      vertexShader: `varying vec3 v;
   void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 v;uniform vec3 c0,c1,c2,c3,sun;uniform float night;
  float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
  void main(){
    vec3 d=normalize(v);float h=d.y;
    vec3 col=mix(c2,c1,smoothstep(.0,.37,h));col=mix(col,c0,smoothstep(.23,.75,h));
    vec2 uv=d.xz/(abs(h)+.075)*2.;
    float f=noise(uv)*.52+noise(uv*2.2)*.25+noise(uv*4.5)*.15+noise(uv*9.)*.08;
    col=mix(col,c3,smoothstep(.46,.76,f)*.5*smoothstep(-.01,.25,h));
    float a=length(d-sun);
    col+=c3*(.051/(a+.04)+.6*exp(-a*14.));
    col=mix(col,vec3(2.,1.86,1.64),1.-smoothstep(.06,.062,a));
    if(night>.5)col=mix(col,c0,1.-smoothstep(.051,.053,a));
    col+=smoothstep(.998,1.,hash(floor(d.xy*720.)))*smoothstep(.18,.5,h)*.55;
    col=mix(col,c1*.37,smoothstep(.0,.45,-h));
    gl_FragColor=vec4(col,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`,
    }),
  );
  return dome;
}
export function city(scene, run) {
  const index = run.data.zone,
    theme = zones[index],
    random = rng(850 + index * 97);
  const dome = sky(scene, theme, index);
  scene.fog = new T.FogExp2(theme.fog, index === 1 ? 0.006 : 0.0057);
  scene.add(new T.HemisphereLight(0xc3dcff, 0x544157, 1.48));
  const key = new T.DirectionalLight(theme.light, 3.2);
  key.position.set(35, 45, -24);
  scene.add(key);
  const rim = new T.DirectionalLight(0x6eafff, 0.8);
  rim.position.set(-1, 1, 2);
  scene.add(rim);
  const solid = batch(scene, cube),
    lit = batch(scene, cube, true),
    pillar = batch(scene, rod);
  const steel = 0x273447,
    dark = 0x101a29,
    edge = 0x536375;
  const signal = mat(cyan, false),
    sunmat = mat(theme.sun, false),
    iron = mat(steel),
    voidmat = mat(dark);
  const pick = (a) => a[Math.floor(random() * a.length)];
  function tower(x, z, w, d, top, near) {
    const base = -156,
      mid = (top + base) / 2,
      h = top - base,
      col = pick([0x233147, 0x354457, 0x29384c, 0x182536, 0x455467]);
    solid(x, mid, z, w, h, d, col);
    solid(x, top + 1, z, w * 0.76, 2, d * 0.8, dark);
    const sx = -Math.sign(x),
      front = z + d / 2;
    for (let j = 0; j < (near ? 7 : 3); j++) {
      const xx = x + w * ((j + 0.5) / (near ? 7 : 3) - 0.5);
      solid(xx, mid, front + 0.12, 0.4, h, 0.4, dark);
      if (near)
        solid(
          x + sx * w * 0.51,
          mid,
          z + d * ((j + 0.5) / 7 - 0.5),
          0.55,
          h,
          0.5,
          steel,
        );
      if (random() < 0.54)
        lit(
          xx,
          top - random() * 35,
          front + 0.39,
          0.11,
          random() * 15 + 0.4,
          0.12,
          pick([gold, cyan, orange]),
        );
    }
    for (
      let j = top - 1;
      j > Math.max(-95, top - 130);
      j -= 5 + random() * 13
    ) {
      solid(x, j, z, w + 1, 0.64, d + 1, dark);
      if (random() < 0.45) solid(x, j - 1, z, w + 0.4, 0.29, d + 0.4, edge);
      for (let k = 0; k < (near ? 6 : 2); k++) {
        const yy = j - 1.3 - Math.floor(random() * 3) * 0.65;
        const c = pick([0xffc782, 0x97cddd, 0xff9252]);
        lit(
          x + (random() - 0.5) * w * 0.9,
          yy,
          front + 0.05,
          0.22 + random() * 1.3,
          0.14,
          0.12,
          c,
        );
        if (near)
          lit(
            x + sx * (w * 0.5 + 0.06),
            yy,
            z + (random() - 0.5) * d,
            0.1,
            0.15,
            0.6 + random() * 1.2,
            c,
          );
      }
    }
    for (let j = 0; j < 3; j++) {
      const xx = x + (random() - 0.5) * w * 0.6,
        hh = 2 + random() * 8;
      solid(xx, top + hh / 2, z, 0.18, hh, 0.18, dark);
      lit(xx, top + hh, z, 0.24, 0.24, 0.24, orange);
    }
  }
  for (let i = 0; i < 118; i++) {
    const side = random() > 0.5 ? 1 : -1;
    const z = random() * 420 - 325,
      x = side * (38 + random() * 176);
    tower(
      x,
      z,
      6 + random() * 21,
      9 + random() * 22,
      random() * 114 - 52 - index * 9,
      false,
    );
  }
  for (let i = 0; i < 40; i++)
    tower(
      (random() - 0.5) * 73,
      37 - random() * 288,
      4 + random() * 10,
      6 + random() * 10,
      -21 - random() * 64,
      false,
    );
  for (const side of [-1, 1]) {
    for (let i = 0; i < 8; i++) {
      const z = 13 - i * 32,
        w = 10 + random() * 8,
        x = side * (24 + w / 2 + random() * 9 + index * 3);
      const top = (i % 3 === 1 ? 67 : random() * 60) - 12 - index * 5;
      tower(x, z, w, 18, top, true);
      if (i % 2 === 1) {
        const anchor = side * 18;
        const height = 18 + random() * 9;
        solid(anchor, height / 2 - 1, z, 3.1, height, 4, steel);
        solid(
          anchor - side * 1.47,
          height / 2 - 1,
          z,
          0.42,
          height + 2,
          4.5,
          dark,
        );
        solid(anchor, height - 1, z, 4.2, 0.95, 5, edge);
        solid(anchor + side * 5, height - 3, z, 10, 1, 2, dark);
        lit(
          anchor - side * 1.72,
          height / 2,
          z + 1.8,
          0.06,
          height - 0.6,
          0.11,
          index === 1 ? 0xff8ca4 : gold,
        );
        const flag = texture(256, (ctx, size) => {
          ctx.fillStyle = ["#9f3616", "#782057", "#154953"][index];
          ctx.fillRect(0, 0, size, size);
          ctx.fillStyle = "#ffe2a6";
          ctx.textAlign = "center";
          ctx.font = "bold 110px sans-serif";
          ctx.fillText("0" + (index + 1), 128, 108);
          ctx.fillRect(42, 128, 172, 4);
          for (let n = 0; n < 9; n++)
            ctx.fillRect(43 + n * 20, 146, 3 + (n % 3) * 3, 28);
          ctx.font = "bold 21px sans-serif";
          ctx.fillText("M E R I D I A N", 128, 208);
        });
        const banner = mesh(
          scene,
          new T.PlaneGeometry(3.3, 6.7),
          new T.MeshBasicMaterial({ map: flag }),
          anchor,
          height - 5,
          z + 2.18,
        );
        banner.rotation.y = -side * 0.22;
        for (let j = 0; j < 8; j++)
          lit(
            anchor + 0.64 - side * 0.5,
            1 + j * 0.78,
            z + 2.08,
            0.58,
            0.12,
            0.08,
            cyan,
          );
        for (let j = 0; j < 3; j++) {
          const path = new T.QuadraticBezierCurve3(
            new V(anchor, height - 1, z + j),
            new V(anchor + side * 8, height - 19, z - 8),
            new V(side * 34, height, z - 22),
          );
          mesh(scene, new T.TubeGeometry(path, 18, 0.065, 4, false), voidmat);
        }
      }
      for (let j = 0; j < 4; j++) {
        const len = 15 + random() * 32;
        solid(
          x - side * w * 0.5 + side * j * 0.75,
          top - len / 2,
          z + 9.6,
          0.62,
          len,
          1.1,
          edge,
        );
      }
      if (i % 2 === 1) {
        const n = group(scene, x - side * w * 0.5, 12, z);
        for (let j = 0; j < 4; j++) box(n, iron, 0, 0, j * 1.3, 0.55, 40, 0.65);
      }
    }
  }
  const end = run.blocks.at(-1),
    gateZ = end.z - 38;
  // Orbital counterweight, radial ribs and inner glowing collector rings.
  const wheel = group(scene, 0, 34, gateZ);
  for (const [r, t, m] of [
    [40, 3, iron],
    [36.6, 0.26, sunmat],
    [34, 1.25, voidmat],
    [32.45, 0.18, signal],
    [46, 0.4, iron],
    [30, 0.13, sunmat],
  ])
    ring(wheel, 0, 0, 0, r, t, m, 144);
  const teeth = batch(wheel, cube),
    ticks = batch(wheel, cube, true);
  for (let i = 0; i < 120; i++) {
    const a = (i * tau) / 120,
      s = Math.sin(a),
      c = Math.cos(a);
    teeth(
      40 * c,
      40 * s,
      0,
      i % 5 ? 4 : 11,
      i % 5 ? 0.85 : 1.8,
      7,
      steel,
      0,
      0,
      a,
    );
    ticks(
      37 * c,
      37 * s,
      3.6,
      i % 5 ? 0.75 : 3,
      0.28,
      0.2,
      i % 5 ? gold : cyan,
      0,
      0,
      a,
    );
  }
  teeth.finish();
  ticks.finish();
  for (const side of [-1, 1]) {
    tower(side * 42, gateZ, 13, 19, 53, true);
    for (let j = 0; j < 4; j++)
      pillar(side * (15 + j * 1.5), -49, gateZ + 4, 1.1, 114, 1.1, steel);
  }
  // The monumental transverse bridges are high enough to clear the entire route.
  for (let i = 0; i < 4; i++) {
    const z = -26 - i * 46,
      y = i % 2 ? 58 : -14;
    solid(0, y, z, 118, 2, 6, dark);
    solid(0, y + 1.25, z, 118, 0.5, 7, edge);
    for (let j = -12; j <= 12; j++) {
      solid(j * 4, y - 1, z, 1, 3, 7, steel, 0, 0, j % 2 ? 0.55 : -0.55);
      lit(j * 4, y, z + 3.55, 2.5, 0.12, 0.12, cyan);
    }
    for (let j = 0; j < 3; j++) {
      const points = [];
      for (let t = -20; t <= 20; t++)
        points.push(
          new V(t * 1.5, y - 10 - j * 1.7 + t * t * 0.026, z + 3 + j),
        );
      mesh(
        scene,
        new T.TubeGeometry(new T.CatmullRomCurve3(points), 40, 0.09, 5, false),
        voidmat,
      );
    }
  }
  const shuttles = [];
  for (let i = 0; i < 9; i++) {
    const train = group(
      scene,
      0,
      i % 2 ? 22 + random() * 8 : -9 - random() * 12,
      -i * 26,
    );
    for (let j = 0; j < 4; j++) {
      box(train, voidmat, j * 5, 0, 0, 4.93, 1, 1.1);
      box(train, signal, j * 5, 0.15, 0.56, 4.5, 0.15, 0.05);
    }
    glow(train, -2.4, 0, 0, 5, theme.sun);
    shuttles.push(train);
  }
  function platform(b) {
    const g = group(scene, b.x, b.y, b.z),
      w = b.w,
      l = b.l;
    const dynamic = b.type === "move" || b.type === "fragile";
    const body = dynamic ? batch(g, cube) : solid,
      lamps = dynamic ? batch(g, cube, true) : lit;
    const put = (fn, x, y, z, ...rest) =>
      fn(
        x + (dynamic ? 0 : b.x),
        y + (dynamic ? 0 : b.y),
        z + (dynamic ? 0 : b.z),
        ...rest,
      );
    const color =
      b.type === "fragile" ? 0xff5541 : b.type === "spring" ? 0xffb937 : cyan;
    put(body, 0, -0.63, 0, w, 1.12, l, dark);
    const nx = Math.ceil(w / 2.5),
      nz = Math.ceil(l / 3);
    for (let i = 0; i < nx; i++)
      for (let j = 0; j < nz; j++) {
        const x = ((i + 0.5) * w) / nx - w / 2,
          z = ((j + 0.5) * l) / nz - l / 2;
        put(
          body,
          x,
          -0.08,
          z,
          w / nx - 0.038,
          0.16,
          l / nz - 0.035,
          pick([0x435265, 0x4c5a6c, 0x445268, 0x37485c]),
        );
      }
    for (const s of [-1, 1]) {
      put(body, s * (w / 2 - 0.15), 0, 0, 0.3, 0.1, l, edge);
      put(lamps, s * (w / 2 - 0.32), 0.013, 0, 0.045, 0.025, l - 0.4, color);
      put(lamps, 0, -0.27, s * (l / 2 + 0.01), w * 0.69, 0.085, 0.04, color);
      put(body, 0, -0.74, (s * l) / 2, w * 0.74, 0.34, 0.24, steel);
      for (let j = 0; j < nz; j++) {
        const z = ((j + 0.5) * l) / nz - l / 2;
        put(body, (s * w) / 2, -0.54, z, 0.47, 1.35, 0.77, steel);
        put(lamps, s * (w / 2 - 0.13), 0.08, z, 0.16, 0.05, 0.48, color);
        for (let k = 0; k < 5; k++)
          put(
            body,
            s * (w / 2 - 0.76),
            0.013,
            z + k * 0.14 - 0.3,
            0.36,
            0.026,
            0.075,
            dark,
          );
      }
    }
    if (dynamic) {
      body.finish();
      lamps.finish();
    } else {
      const y = b.y - 55;
      solid(b.x, y, b.z, w * 0.61, 107, l * 0.61, steel);
      for (const s of [-1, 1])
        pillar(b.x + s * w * 0.32, y, b.z + l * 0.28, 0.35, 108, 0.35, dark);
      solid(b.x, b.y - 1.55, b.z, w * 0.88, 1.2, l * 0.88, edge);
    }
    for (let j = 0; j < (b.type === "spring" ? 3 : 1); j++)
      for (const s of [-1, 1]) {
        const strip = box(
          g,
          b.type === "fragile"
            ? mat(orange, false)
            : b.type === "spring"
              ? sunmat
              : signal,
          s * 0.34,
          0.036,
          -l * 0.26 + j * 0.65,
          0.85,
          0.035,
          0.135,
        );
        strip.rotation.y = -s * 0.52;
      }
    if (b.type === "start" || b.type === "save") {
      for (const s of [-1, 1])
        for (let j = 0; j < 7; j++) {
          put(
            body,
            s * (w * 0.5 - 1.28),
            0.024,
            l * 0.22 - j * 0.37,
            0.52,
            0.014,
            0.16,
            0xbb773f,
            0,
            s * 0.46,
          );
        }
    }
    if (b.type === "save" || b.type === "gate" || b.type === "start") {
      const gate = b.type === "gate";
      for (const s of [-1, 1]) {
        const x = s * (gate ? 3.55 : w / 2 - 0.5);
        box(g, iron, x, 1.35, 0, 0.58, 2.7, 0.66);
        box(g, signal, x, 1.65, 0.35, 0.14, 1.8, 0.04);
        glow(g, x, 2, 0.5, 2.4, cyan, 0.5);
      }
      if (gate) {
        ring(g, 0, 2.7, -0.5, 3.5, 0.35, iron);
        ring(g, 0, 2.7, -0.1, 3.23, 0.08, sunmat);
        glow(g, 0, 2, -0.6, 10, gold, 0.68);
      }
      const r = ring(
        g,
        0,
        0.055,
        0,
        gate ? 2.45 : 1.8,
        0.045,
        gate ? sunmat : signal,
      );
      r.rotation.x = Math.PI / 2;
    }
    if (b.echo >= 0) {
      const e = group(g, b.offset, 1.3, 0);
      mesh(e, new T.OctahedronGeometry(0.48), sunmat).scale.y = 1.5;
      ring(e, 0, 0, 0, 0.85, 0.028, mat(gold, false), 4);
      glow(e, 0, 0, 0, 3.6, orange);
      g.userData.echo = e;
    }
    return g;
  }
  const lands = run.blocks.map(platform);
  solid.finish();
  lit.finish();
  pillar.finish();
  const particles = new T.BufferGeometry(),
    pos = [];
  for (let i = 0; i < 1200; i++)
    pos.push(random() * 78 - 39, random() * 58 - 20, 20 - random() * 225);
  particles.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  const dust = new T.Points(
    particles,
    new T.PointsMaterial({
      color: theme.sun,
      size: 0.062,
      transparent: true,
      opacity: 0.7,
      depthWrite: false,
    }),
  );
  scene.add(dust);
  // Rain in the lower pressure band. Keep all drops in one dynamic line buffer.
  let rain;
  if (index === 1) {
    const vertices = new Float32Array(900 * 6);
    for (let i = 0; i < vertices.length; i += 6) {
      vertices[i] = random() * 46 - 23;
      vertices[i + 1] = random() * 42 - 11;
      vertices[i + 2] = random() * 56 - 48;
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute(
      "position",
      new T.BufferAttribute(vertices, 3).setUsage(T.DynamicDrawUsage),
    );
    rain = new T.LineSegments(
      geo,
      new T.LineBasicMaterial({
        color: 0xb3cdff,
        transparent: true,
        opacity: 0.29,
        depthWrite: false,
      }),
    );
    rain.frustumCulled = false;
    scene.add(rain);
  }
  const mirrors = [];
  if (index === 2) {
    // The high district is flanked by pivoting heliostat arrays.
    const panelMat = mat(0x567792),
      brass = mat(0xdb9847);
    for (let i = 0; i < 5; i++)
      for (const sign of [-1, 1]) {
        const mount = group(scene, sign * 23, 18 + (i % 2) * 9, -19 - i * 36);
        const pivot = group(mount);
        const front = mesh(
          pivot,
          new T.CylinderGeometry(8, 8, 0.55, 12),
          panelMat,
        );
        front.rotation.x = Math.PI / 2;
        ring(pivot, 0, 0, 0.33, 7.97, 0.21, brass, 12);
        ring(pivot, 0, 0, 0.35, 6.88, 0.055, sunmat, 12);
        for (let j = 0; j < 6; j++)
          box(pivot, iron, 0, 0, 0.31, 15.9, 0.15, 0.12).rotation.z =
            (j * Math.PI) / 6;
        mesh(pivot, new T.SphereGeometry(1.1, 12, 8), sunmat, 0, 0, 0.6);
        box(mount, iron, 0, -29, 0, 1.1, 57, 1.5);
        pivot.rotation.y = -sign * 0.79;
        mirrors.push(pivot);
      }
  }
  const dawn = glow(scene, 0, 16, gateZ + 5, 90, 0xffca7c, 0);
  return (time, cam, finalLight = 0) => {
    if (rain) {
      const v = rain.geometry.attributes.position;
      for (let i = 0; i < v.count; i += 2) {
        const j = i * 3;
        const y = (i * 7.14 + time * 26) % 42;
        v.array[j + 1] = 29 - y;
        v.setXYZ(i + 1, v.array[j] + 0.076, 28.37 - y, v.array[j + 2]);
      }
      v.needsUpdate = true;
      rain.position.z = cam.position.z;
    }
    mirrors.forEach(
      (m, i) =>
        (m.rotation.x =
          -0.42 + 0.19 * Math.cos(i + time * 0.25) + finalLight * 0.66),
    );
    dawn.material.opacity = finalLight;
    key.intensity = 3.2 + finalLight * 4;
    dome.position.copy(cam.position);
    wheel.rotation.z = time * 0.015;
    dust.position.y = Math.sin(time * 0.23) * 2;
    dust.position.x = Math.sin(time * 0.17) * 3;
    shuttles.forEach(
      (s, i) =>
        (s.position.x =
          (((time * (6 + (i % 4)) + i * 35) % 180) - 90) * (i % 2 ? -1 : 1)),
    );
    lands.forEach((g, i) => {
      const b = run.blocks[i];
      if (b.type === "move") g.position.x = b.x;
      if (b.type === "fragile") {
        g.position.y =
          b.y -
          (b.collapse > 1.35
            ? Math.min(42, (b.collapse - 1.35) ** 2 * 40)
            : b.collapse * Math.sin(time * 45) * 0.035);
        g.visible = b.collapse < 2.4;
      }
      const e = g.userData.echo;
      if (e) {
        e.visible = !run.data.echoes.includes(b.echo);
        e.position.y = 1.36 + Math.sin(time * 2) * 0.17;
        e.rotation.y = time * 1.3;
      }
    });
  };
}
