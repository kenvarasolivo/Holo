import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export const names = ["Knot", "Cube", "Orb", "Ring", "Crystal"];
export type Tool = "Rotate" | "Move" | "Scale";
export function scene(canvas: HTMLCanvasElement, thumbs: HTMLCanvasElement[]) {
  const renderer = new T.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
  });
  const world = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 10000);
  camera.position.z = 5000;
  const shapes = [
    new T.TorusKnotGeometry(1, 0.39, 320, 64),
    new RoundedBoxGeometry(2, 2, 2, 8, 0.27),
    new T.SphereGeometry(1, 96, 64),
    new T.TorusGeometry(1, 0.35, 64, 160),
    new T.IcosahedronGeometry(1),
  ];
  const meshes = shapes.map((g, i) => {
    g.center();
    g.computeBoundingSphere();
    g.scale(
      ...(Array(3).fill(1 / g.boundingSphere!.radius) as [
        number,
        number,
        number,
      ]),
    );
    // Colored studio reflections with narrow strip lights and a pearlescent rim.
    const mat = new T.ShaderMaterial({
      uniforms: {
        tint: {
          value: new T.Vector3(
            ...[
              [0, 0, 0],
              [0.85, 0.32, 0.13],
              [0.12, 0.85, 0.67],
              [1, 0.59, 0.12],
              [0.75, 0.28, 1],
            ][i],
          ),
        },
      },
      vertexShader: `varying vec3 N,P,L;
 void main(){L=position;N=normalMatrix*normal;P=mat3(modelViewMatrix)*position/length(modelViewMatrix[0].xyz);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 N,P,L;uniform vec3 tint;
 float band(float y,float m,float w){return exp(-pow(abs(y-m)/w,2.));}
 void main(){
 vec3 n=normalize(N),r=reflect(vec3(0,0,-1),n);
 float f=1.-max(0.,n.z);
 float y=r.y+.22*r.x+.12*sin(5.*r.z+P.x);
 vec3 c=mix(vec3(.13,.12,.43),vec3(.39,.55,1.),smoothstep(-.45,.64,y));
 c=mix(c,vec3(.75,.49,1.),.85*smoothstep(-.4,.65,r.x));
 c=mix(c,vec3(.21,.91,1.),band(r.x,-.72,.45)*.82);
 c=mix(c,vec3(1.,.61,.77),band(y,-.62,.31)*.92);
 c+=vec3(.47,.41,.32)*band(y,-.69,.105);
 c+=vec3(.32,.44,.55)*band(y,.77,.32);
 c+=vec3(.77,.84,.99)*band(y,.74,.065)*smoothstep(-.55,.25,r.z);
 c+=vec3(.62,.67,.91)*band(r.x,.81,.065)*band(r.z,.4,.5);
 c+=vec3(.45,.44,.7)*band(y,-.23,.024)*smoothstep(.0,.8,-r.z);
 c*=.77+.23*smoothstep(-.7,.45,P.z);
 if(length(tint)>0.) c=mix(tint*.24,tint*1.25,dot(c,vec3(.33)))+max(vec3(0),c-.72);
 if(tint.g>.8)c+=.11*sin(26.*L.y+5.*sin(4.*L.x+2.*L.z)+2.*sin(9.*L.z)); c+=pow(f,4.)*vec3(.7,.82,.99);
 gl_FragColor=vec4(c,1.);
 }`,
    });
    return new T.Mesh(g, mat);
  });
  let index = 0,
    zoom = 1,
    x = 0,
    y = 0,
    unit = 1,
    dirty = true;
  function orient(i: number) {
    meshes[i].rotation.set(
      ...([
        [0.28, -0.38, -0.24],
        [0.48, -0.64, 0.1],
        [0, 0, 0],
        [0.62, -0.54, 0],
        [0.2, 0.3, 0.2],
      ][i] as [number, number, number]),
    );
  }
  renderer.setSize(144, 144, false);
  meshes.forEach((m, i) => {
    orient(i);
    world.add(m);
    renderer.render(world, camera);
    thumbs[i].width = thumbs[i].height = 144;
    thumbs[i].getContext("2d")!.drawImage(canvas, 0, 0);
    world.remove(m);
  });
  world.add(meshes[0]);
  function resize() {
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    renderer.setSize(innerWidth, innerHeight, false);
    unit = Math.min(innerWidth * 0.33, innerHeight * 0.245);
    camera.left = -innerWidth / 2;
    camera.right = -camera.left;
    camera.top = innerHeight / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
    dirty = true;
  }
  resize();
  window.addEventListener("resize", resize);
  function frame() {
    if (dirty) {
      const m = meshes[index];
      m.position.set(x * innerWidth, (0.062 - y) * innerHeight, 0);
      m.scale.setScalar(unit * zoom * (index === 2 ? 0.8 : 1));
      renderer.render(world, camera);
      dirty = false;
    }
    requestAnimationFrame(frame);
  }
  frame();
  function scale(r: number) {
    zoom = T.MathUtils.clamp(zoom * r, 0.32, 2.4);
    dirty = true;
  }
  function reset(i = index) {
    world.remove(meshes[index]);
    index = i;
    world.add(meshes[i]);
    orient(i);
    x = y = 0;
    zoom = 1;
    dirty = true;
  }
  function drag(tool: Tool, dx: number, dy: number) {
    const m = meshes[index];
    if (tool === "Rotate") {
      m.rotateOnWorldAxis(new T.Vector3(0, 1, 0), dx * 0.012);
      m.rotateOnWorldAxis(new T.Vector3(1, 0, 0), dy * 0.012);
    }
    if (tool === "Move") {
      x = T.MathUtils.clamp(x + dx / innerWidth, -0.4, 0.4);
      y = T.MathUtils.clamp(y + dy / innerHeight, -0.31, 0.31);
    }
    if (tool === "Scale") scale(Math.exp(-dy * 0.009));
    dirty = true;
  }
  return { drag, reset, scale };
}
