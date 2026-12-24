import * as T from '../../lib/three.js';
import { DeskScene } from './DeskScene.js';
import { addStudio, ContactShadows, materials, SelectiveBloom } from './Studio.js';
import { chemistry, mesh, mount, path } from './Glassware.js';

function emitters(scene, id) {
  if (id === 'ohms-law') {
    const coil = path(
      scene,
      new T.MeshBasicMaterial(),
      0.019,
      Array.from({ length: 70 }, (_, i) => [
        -0.39 + i * 0.011,
        1.37 + 0.26 * Math.sin((i * Math.PI) / 69) + 0.06 * Math.sin(i),
        0.06 * Math.cos(i),
      ]),
    );
    return (state) => {
      const hot = state.power / 8;
      coil.visible = hot > 0.03;
      coil.material.color.setRGB(hot * 4, hot * 1.35, hot * 0.21);
      return coil.visible;
    };
  }
  if (id !== 'sodium-water') return () => false;
  const flame = mesh(
    scene,
    new T.PlaneGeometry(1, 1.5),
    new T.ShaderMaterial({
      uniforms: { time: { value: 0 } },
      vertexShader:
        'varying vec2 tex;void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 tex;uniform float time;
    void main(){
      float y=tex.y;
      float x=tex.x-.5+y*(.09*sin(12.*y-time*13.)+.042*sin(23.*y-time*8.));
      float d=length(vec2(x*(2.8+y*4.),y*1.23-.24));
      float f=max(0.,1.-d+.05*sin(40.*x+time*11.))*smoothstep(0.,.16,y);
      gl_FragColor=vec4(6.*f,4.*f*f,1.8*f*f*f*f,1.);
    }`,
    }),
  );
  const sparks = mount(scene, new T.Group());
  const orange = new T.MeshBasicMaterial({ color: new T.Color(5, 1.8, 0.15) });
  for (let i = 0; i < 28; i++) mesh(sparks, new T.SphereGeometry(0.015, 6, 4), orange);
  let lastBurst = -10;
  return (s, point) => {
    if (s.exploded && lastBurst < 0) lastBurst = s.time;
    if (!s.exploded) lastBurst = -10;
    flame.visible = s.burning;
    flame.position.set(point[0], point[1] + 0.6, point[2]);
    flame.scale.y = 0.85 + 0.15 * Math.sin(25 * s.time);
    flame.material.uniforms.time.value = s.time;
    const burst = s.phase === 'react' && s.time - lastBurst < 0.7;
    sparks.visible = burst || flame.visible;
    sparks.children.forEach((spark, i) => {
      const t = burst ? s.time - lastBurst : (s.time + i * 0.372) % 1;
      const dx = Math.sin(i * 67) * (burst ? 3 : 0.5);
      spark.position.set(
        point[0] + dx * t,
        point[1] + t * (burst ? 5 : 1.5) * (1 + (i % 4) * 0.1) - t * t * (burst ? 7 : 0.3),
        point[2] + Math.cos(i) * t,
      );
      spark.scale.set(0.65, 1.6, 0.65).multiplyScalar(1 - t);
    });
    return sparks.visible;
  };
}

function disposeScene(scene) {
  const resources = new Set();
  scene.traverse((obj) => {
    if (obj.isInstancedMesh) obj.dispose();
    if (obj.userData.target) resources.add(obj.userData.target);
    if (obj.geometry) resources.add(obj.geometry);
    if (obj.material) {
      resources.add(obj.material);
      for (const v of Object.values(obj.material)) if (v?.isTexture) resources.add(v);
    }
  });
  for (const r of resources) r.dispose();
  scene.environment?.dispose();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    this.gl.toneMapping = T.ACESFilmicToneMapping;
    this.gl.toneMappingExposure = 1.05;
    this.gl.transmissionResolutionScale = 0.85;
    this.scene = new T.Scene();
    this.fx = new T.Scene();
    this.camera = new T.PerspectiveCamera(27, 1, 0.1, 55);
    this.zoom = 1;
    this.yaw = 0;
    this.pitch = 0;
  }
  async init(id, state, build) {
    this.titration = id === 'titration';
    const mat = await materials();
    if (this.disposed) {
      for (const v of Object.values(mat)) {
        for (const tex of Object.values(v)) if (tex?.isTexture) tex.dispose();
        v.dispose();
      }
      return;
    }
    const objects = new T.Group();
    this.reflect = addStudio(this.scene, mat);
    this.update = (build || chemistry)(objects, mat, id === 'titration');
    this.update(state);
    this.emit = emitters(this.fx, id);
    const shadows = ContactShadows(this.gl, objects);
    this.scene.add(...shadows, objects);
    this.deskScene = new DeskScene(objects, shadows, mat, id, this.scene);
    this.observer = new ResizeObserver(() => this.resize());
    this.observer.observe(this.canvas);
    this.state = state;
    this.resize();
    this.canvas.dataset.ready = 'true';
  }
  resize() {
    const w = this.canvas.clientWidth,
      h = this.canvas.clientHeight;
    if (!w || !h) return;
    if (this.width === w && this.height === h) return;
    this.width = w;
    this.height = h;
    this.camera.aspect = w / h;
    const moving = this.walk?.active && this.walk.low;
    const budget = moving ? 235000 : this.walk?.active ? 1070000 : 1650000;
    const dpr = Math.min(window.devicePixelRatio, 1.65, Math.sqrt(budget / (w * h)));
    this.gl.setSize(Math.round(w * dpr), Math.round(h * dpr), false);
    this.bloom?.resize(this.canvas.width, this.canvas.height);
    this.draw();
  }
  project(target) {
    const p = new T.Vector3(...target).project(this.camera);
    return [(1 + p.x) * 50, (1 - p.y) * 50];
  }
  draw() {
    if (!this.state || this.disposed) return;
    const d = this.state.desk;
    const hand = d?.held?.motion;
    const s = hand ? Object.assign(Object.create(this.state), { motion: hand }) : this.state;
    const point = this.update(s);
    this.deskScene.update(s);
    this.fx.position.copy(this.deskScene.body.position);
    const cam = this.camera;
    cam.position.set(9 * Math.sin(this.yaw), 3.72 + this.pitch, 9 * Math.cos(this.yaw));
    cam.lookAt(0, this.titration ? 2.41 : 1.2, 0);
    cam.zoom = this.zoom * (this.titration ? 0.68 : 1) * Math.min(1, cam.aspect / 1.52);
    if (d) {
      const angle = 0.65 + this.pitch * 0.16,
        dist = 14.7,
        flat = dist * Math.cos(angle);
      const focus = this.titration ? 1.81 : 0.7;
      cam.position.set(
        flat * Math.sin(this.yaw),
        focus + dist * Math.sin(angle),
        flat * Math.cos(this.yaw),
      );
      cam.lookAt(0, focus, 0);
      cam.zoom = this.zoom * Math.min(this.titration ? 0.777 : 1.12, cam.aspect * 0.704);
    }
    cam.updateProjectionMatrix();
    const view = [
      d?.version,
      d?.held ? Math.floor(performance.now() / 125) : '',
      cam.aspect,
      cam.zoom,
      this.yaw,
      this.pitch,
      this.state.pink,
      this.state.filled,
      this.state.step,
      this.state.params.litres,
      this.state.phase,
      this.state.params.water,
      this.state.params.indicator,
      this.state.params.lid,
      this.state.took,
      this.state.volume,
      this.state.running,
      this.state.free &&
        JSON.stringify([
          this.state.cables,
          this.state.setup,
          this.state.params,
          this.state.inhaling,
          this.state.prepared,
          this.state.measured,
          this.state.unmixed,
        ]),
    ].join('/');
    if (view !== this.lastView) {
      this.reflect(this.gl, cam, d ? (this.titration ? 1.81 : 0.7) : this.titration ? 2.41 : 1.2);
      this.lastView = view;
    }
    if (this.emit(this.state, point)) {
      if (!this.bloom) this.bloom = new SelectiveBloom(this.gl, this.scene, this.fx, cam);
      this.bloom.render();
    } else this.gl.render(this.scene, cam);
    this.afterDraw?.();
  }
  dispose() {
    this.disposed = true;
    this.observer?.disconnect();
    this.bloom?.dispose();
    disposeScene(this.scene);
    disposeScene(this.fx);
    this.gl.dispose();
    this.gl.forceContextLoss();
  }
}
