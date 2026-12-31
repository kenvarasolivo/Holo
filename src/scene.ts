import * as T from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { STLLoader } from "three/examples/jsm/loaders/STLLoader.js";

export const parts = [
  "Front cover",
  "Rotor & shaft",
  "Stator coils",
  "Motor housing",
];
export const notes = [
  "Supports the shaft and locates the front bearing.",
  "Turns inside the stator and transfers torque to the load.",
  "Copper windings create the rotating magnetic field.",
  "Cooling fins increase the area available to release heat.",
];
export type Tool = "Rotate" | "Move" | "Scale";
function motor() {
  const steel = new T.MeshStandardMaterial({
    color: 0xbacde1,
    metalness: 0.89,
    roughness: 0.27,
  });
  const graphite = new T.MeshStandardMaterial({
    color: 0x263953,
    metalness: 0.84,
    roughness: 0.34,
  });
  const copper = new T.MeshStandardMaterial({
    color: 0xff812f,
    metalness: 0.77,
    roughness: 0.25,
  });
  const blue = new T.MeshStandardMaterial({
    color: 0x146eaf,
    metalness: 0.68,
    roughness: 0.3,
  });
  const edge = new T.MeshStandardMaterial({
    color: 0x42caff,
    metalness: 0.65,
    roughness: 0.25,
  });
  const groups = parts.map(() => new T.Group());
  function mesh(
    parent: T.Group,
    g: T.BufferGeometry,
    m: T.Material,
    z: number,
  ) {
    const item = new T.Mesh(g, m);
    item.position.z = z;
    parent.add(item);
    return item;
  }
  function ring(
    p: T.Group,
    z: number,
    r: number,
    hole: number,
    length: number,
    m: T.Material,
  ) {
    const profile = [
      [hole, -length / 2],
      [r - 0.025, -length / 2],
      [r, -length / 2 + 0.018],
      [r, length / 2 - 0.018],
      [r - 0.025, length / 2],
      [hole, length / 2],
      [hole, -length / 2],
    ];
    const g = new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      96,
    );
    g.rotateX(Math.PI / 2);
    mesh(p, g, m, z);
  }
  function around(n: number, r: number, fn: (a: number) => T.Object3D) {
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n,
        o = fn(a);
      o.rotation.z = a;
      o.position.x = Math.cos(a) * r;
      o.position.y = Math.sin(a) * r;
    }
  }
  const [front, rotor, stator, body] = groups;
  ring(front, 0, 1.18, 0.25, 0.19, steel);
  ring(front, 0.108, 1.02, 0.52, 0.06, graphite);
  ring(front, 0.14, 0.53, 0.27, 0.15, steel);
  ring(front, 0.22, 0.41, 0.25, 0.06, graphite);
  ring(front, 0.25, 0.33, 0.23, 0.06, steel);
  around(12, 0.77, () =>
    mesh(front, new T.BoxGeometry(0.52, 0.066, 0.12), steel, 0.14),
  );
  around(12, 1.087, () =>
    mesh(
      front,
      new T.CylinderGeometry(0.055, 0.055, 0.05, 6).rotateX(Math.PI / 2),
      graphite,
      0.115,
    ),
  );
  ring(rotor, 0, 0.2, 0, 2.1, steel);
  ring(rotor, 0, 0.57, 0.2, 1.02, graphite);
  for (let i = 0; i < 17; i++)
    ring(rotor, -0.46 + i * 0.057, 0.615, 0.54, 0.05, steel);
  for (const dir of [-1, 1]) {
    ring(rotor, dir * 0.51, 0.64, 0.19, 0.09, copper);
    ring(rotor, dir * 0.59, 0.34, 0.2, 0.1, graphite);
  }
  around(14, 0.46, () =>
    mesh(rotor, new T.BoxGeometry(0.14, 0.048, 0.06), steel, 0.58),
  );
  ring(stator, 0, 1.13, 0.97, 1.24, steel);
  around(18, 0.87, () =>
    mesh(stator, new T.BoxGeometry(0.42, 0.125, 1.35), graphite, 0),
  );
  for (let i = 0; i < 7; i++) {
    const shape = new T.Shape();
    const r = 0.115 + i * 0.013;
    shape.moveTo(-r, -0.56);
    shape.lineTo(-r, 0.56);
    shape.absarc(0, 0.56, r, Math.PI, 0, true);
    shape.lineTo(r, -0.56);
    shape.absarc(0, -0.56, r, 0, Math.PI, true);
    const path = new T.CatmullRomCurve3(
      shape
        .getPoints(12)
        .slice(0, -1)
        .map((v) => new T.Vector3(0, v.x, v.y)),
      true,
    );
    const coil = new T.TubeGeometry(path, 72, 0.025, 7, true);
    around(18, 0.73 + i * 0.044, () => mesh(stator, coil, copper, 0));
  }
  ring(body, 0, 1.22, 1.145, 1.64, blue);
  ring(body, -0.82, 1.26, 0.23, 0.12, graphite);
  ring(body, 0.82, 1.295, 1.14, 0.11, steel);
  ring(body, 0.75, 1.3, 1.19, 0.06, edge);
  ring(body, -0.7, 1.3, 1.19, 0.095, blue);
  around(48, 1.285, () =>
    mesh(body, new T.BoxGeometry(0.15, 0.048, 1.4), blue, 0),
  );
  around(12, 1.22, () =>
    mesh(
      body,
      new T.CylinderGeometry(0.042, 0.042, 0.03, 16).rotateX(Math.PI / 2),
      graphite,
      0.877,
    ),
  );
  return groups;
}
export function scene(canvas: HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const world = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 100);
  camera.position.z = 30;
  const pmrem = new T.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  world.environment = pmrem.fromScene(room, 0.04).texture;
  room.dispose();
  pmrem.dispose();
  const key = new T.DirectionalLight(0xfff4e3, 2.2);
  key.position.set(-4, 7, 5);
  const rim = new T.DirectionalLight(0x56caff, 4);
  rim.position.set(1, 3, -4);
  const model = new T.Group(),
    groups = motor();
  const imported = new T.Mesh(
    new T.BufferGeometry(),
    new T.MeshStandardMaterial({
      color: 0x96c9ef,
      roughness: 0.44,
      metalness: 0.42,
      side: T.DoubleSide,
    }),
  );
  world.add(model, key, rim);
  model.add(...groups, imported);
  const line = new T.Line(
    new T.BufferGeometry().setFromPoints([
      new T.Vector3(0, 0, -5),
      new T.Vector3(0, 0, 5),
    ]),
    new T.LineDashedMaterial({ color: 0x64e4ff, dashSize: 0.1, gapSize: 0.07 }),
  );
  line.computeLineDistances();
  model.add(line);
  let zoom = 1,
    selected = -1,
    custom = false,
    spread = true,
    wire = false;
  function render() {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (!w || !h) return;
    const size = selected >= 0 || custom ? 3.95 : spread ? 9.35 : 5.25;
    const unit =
      Math.min(w / size, h / (spread && selected < 0 && !custom ? 6.6 : 4.6)) *
      zoom;
    camera.left = -w / (2 * unit);
    camera.right = -camera.left;
    camera.top = h / (2 * unit);
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    line.visible = !custom && selected < 0 && spread;
    imported.visible = custom;
    groups.forEach((g, i) => {
      g.visible = !custom && (selected < 0 || selected === i);
      g.position.z =
        selected >= 0
          ? 0
          : (spread ? [3.64, 1.48, -1.02, -3.36] : [0.97, 0.1, 0.1, 0])[i];
    });
    model.traverse((o) => {
      if (o instanceof T.Mesh) o.material.wireframe = wire;
    });
    renderer.render(world, camera);
    groups.forEach((g, i) => {
      const el = document.getElementById("part" + i)!;
      const v = g
        .localToWorld(new T.Vector3(0, i % 2 ? -1.32 : 1.32, 0))
        .project(camera);
      el.hidden = !line.visible || Math.abs(v.x) > 0.92 || Math.abs(v.y) > 0.92;
      el.style.transform =
        "translate(" + (v.x * w) / 2 + "px," + (-v.y * h) / 2 + "px)";
    });
  }
  function reset() {
    model.rotation.set(0.34, -0.99, 0.23, "ZXY");
    model.position.set(0, 0, 0);
    zoom = 1;
    render();
  }
  function scale(r: number) {
    zoom = T.MathUtils.clamp(zoom * r, 0.35, 4);
    render();
  }
  new ResizeObserver(() => {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    render();
  }).observe(canvas);
  reset();
  return {
    reset,
    scale,
    render,
    configure(index: number, explode: boolean, mesh: boolean, local: boolean) {
      if (selected !== index || custom !== local || spread !== explode) {
        zoom = 1;
        model.position.set(0, 0, 0);
      }
      selected = index;
      spread = explode;
      wire = mesh;
      custom = local;
      render();
    },
    load(bytes: ArrayBuffer) {
      const geometry = new STLLoader().parse(bytes);
      geometry.computeBoundingSphere();
      const radius = geometry.boundingSphere?.radius;
      if (!radius || !Number.isFinite(radius)) throw Error();
      geometry.center();
      geometry.scale(1.7 / radius, 1.7 / radius, 1.7 / radius);
      geometry.computeVertexNormals();
      imported.geometry.dispose();
      imported.geometry = geometry;
      reset();
    },
    drag(tool: Tool, dx: number, dy: number) {
      if (tool === "Rotate") {
        model.rotateOnWorldAxis(new T.Vector3(0, 1, 0), dx * 0.009);
        model.rotateOnWorldAxis(new T.Vector3(1, 0, 0), dy * 0.009);
      }
      if (tool === "Move") {
        model.position.x += (dx * camera.right * 2) / canvas.clientWidth;
        model.position.y -= (dy * camera.top * 2) / canvas.clientHeight;
      }
      if (tool === "Scale") scale(Math.exp(-dy * 0.009));
      else render();
    },
  };
}
