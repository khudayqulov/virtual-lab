import * as T from '../../lib/three.js';

// Bake the bench contact mask from the actual objects, looking up from below.
// Two blur radii keep contact edges sharp while the penumbra fades.
export function ContactShadows(renderer, objects) {
  const size = 1024,
    span = 13;
  const camera = new T.OrthographicCamera(-span / 2, span / 2, span / 2, -span / 2, 0, 2);
  camera.position.y = -0.01;
  camera.up.set(0, 0, 1);
  camera.lookAt(0, 1, 0);
  const depth = new T.ShaderMaterial({
    side: T.DoubleSide,
    vertexShader: `varying float height;
    void main(){
      vec4 p=modelMatrix*vec4(position,1.);
      height=p.y;
      gl_Position=projectionMatrix*viewMatrix*p;
    }`,
    fragmentShader: `varying float height;
    void main(){gl_FragColor=vec4(vec3(exp(-3.2*max(0.,height))),1.);}`,
  });
  const mask = new T.WebGLRenderTarget(size, size);
  const temp = new T.WebGLRenderTarget(size, size);
  const quad = new T.FullScreenQuad(null);
  const baking = new T.Scene();
  baking.overrideMaterial = depth;
  baking.add(objects);
  renderer.setRenderTarget(mask);
  renderer.render(baking, camera);
  baking.remove(objects);
  function blur(shader, key, input, output, radius) {
    const pass = new T.ShaderMaterial(shader);
    pass.uniforms.tDiffuse.value = input.texture;
    pass.uniforms[key].value = radius / size;
    quad.material = pass;
    renderer.setRenderTarget(output);
    quad.render(renderer);
    pass.dispose();
  }
  const planes = [];
  for (const radius of [1.8, 7]) {
    const result = new T.WebGLRenderTarget(size, size);
    blur(T.HorizontalBlurShader, 'h', mask, temp, radius);
    blur(T.VerticalBlurShader, 'v', temp, result, radius);
    const plane = new T.Mesh(
      new T.PlaneGeometry(span, span),
      new T.MeshBasicMaterial({
        color: 0x020711,
        alphaMap: result.texture,
        transparent: true,
        depthWrite: false,
        opacity: radius < 2 ? 0.49 : 0.38,
      }),
    );
    plane.rotation.x = -Math.PI / 2;
    plane.scale.y = -1;
    plane.material.side = T.DoubleSide;
    plane.material.forceSinglePass = true;
    plane.position.y = 0.002;
    planes.push(plane);
    if (radius < 2) {
      const copy = new T.ShaderMaterial(T.HorizontalBlurShader);
      copy.uniforms.tDiffuse.value = result.texture;
      copy.uniforms.h.value = 0;
      quad.material = copy;
      renderer.setRenderTarget(mask);
      quad.render(renderer);
      copy.dispose();
    }
    plane.userData.target = result;
  }
  renderer.setRenderTarget(null);
  quad.dispose();
  temp.dispose();
  mask.dispose();
  depth.dispose();
  return planes;
}

// The glow scene contains only the flame, incandescent particles and filament.
// Composite in linear HDR, then run ACES and the display transfer function once.
export class SelectiveBloom {
  constructor(renderer, scene, emitters, camera) {
    this.glow = new T.EffectComposer(renderer);
    this.glow.renderToScreen = false;
    this.glow.addPass(new T.RenderPass(emitters, camera));
    this.glow.addPass(new T.UnrealBloomPass(new T.Vector2(256, 128), 0.36, 0.24, 0.85));
    this.final = new T.EffectComposer(renderer);
    this.final.addPass(new T.RenderPass(scene, camera));
    const mix = new T.ShaderPass({
      uniforms: { tDiffuse: { value: null }, light: { value: null } },
      vertexShader:
        'varying vec2 tex; void main(){tex=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader:
        'varying vec2 tex; uniform sampler2D tDiffuse,light; void main(){gl_FragColor=vec4(texture2D(tDiffuse,tex).rgb+texture2D(light,tex).rgb,1.);}',
    });
    this.mix = mix;
    this.final.addPass(mix);
    this.final.addPass(new T.OutputPass());
  }
  resize(w, h) {
    this.glow.setSize(Math.ceil(w * 0.6), Math.ceil(h * 0.6));
    this.final.setSize(w, h);
  }
  render() {
    this.glow.render();
    this.mix.uniforms.light.value = this.glow.readBuffer.texture;
    this.final.render();
  }
  dispose() {
    for (const composer of [this.glow, this.final]) {
      composer.passes.forEach((pass) => pass.dispose());
      composer.dispose();
    }
  }
}

export async function materials() {
  const loader = new T.TextureLoader();
  async function pbr(name, repeat) {
    const [map, roughnessMap, normalMap] = await Promise.all(
      ['diff', 'rough', 'nor_gl'].map((key) =>
        loader.loadAsync('./assets/pbr/' + name + '_' + key + '.jpg'),
      ),
    );
    for (const tex of [map, roughnessMap, normalMap]) {
      tex.wrapS = tex.wrapT = T.RepeatWrapping;
      tex.repeat.set(repeat, repeat);
      tex.anisotropy = 4;
    }
    map.colorSpace = T.SRGBColorSpace;
    return { map, roughnessMap, normalMap };
  }
  const [environment, lab, stone, metal] = await Promise.all([
    new T.HDRLoader().loadAsync('./assets/studio_small_08_1k.hdr'),
    loader.loadAsync('./assets/lab.png'),
    pbr('stone', 2.2),
    pbr('metal', 1),
  ]);
  environment.mapping = T.EquirectangularReflectionMapping;
  lab.colorSpace = T.SRGBColorSpace;
  const steel = new T.MeshStandardMaterial({
    ...metal,
    color: new T.Color(2.3, 3.1, 4.1),
    metalness: 0.72,
    roughness: 0.44,
    normalScale: new T.Vector2(0.18, 0.18),
  });
  steel.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
    #include <map_fragment>
    diffuseColor.rgb=vec3(dot(diffuseColor.rgb,vec3(.26,.62,.12)))*vec3(1.,1.04,1.1);`,
    );
  };
  const bench = new T.MeshStandardMaterial({
    ...stone,
    color: 0x6b8899,
    roughness: 0.62,
    metalness: 0.32,
    normalScale: new T.Vector2(0.2, 0.2),
  });
  const glass = new T.MeshPhysicalMaterial({
    transmission: 1,
    depthWrite: false,
    ior: 1.5,
    thickness: 0.4,
    roughness: 0.05,
    envMapIntensity: 1.35,
  });
  const water = new T.MeshPhysicalMaterial({
    transmission: 1,
    ior: 1.33,
    thickness: 0.78,
    roughness: 0.045,
    color: 0xc1eaff,
    attenuationColor: 0x84cfea,
    attenuationDistance: 6,
  });
  return { environment, lab, steel, bench, glass, water };
}

export function addStudio(scene, mat, reflectionStrength = 0.23) {
  scene.environment = mat.environment;
  scene.environmentIntensity = 1.05;
  scene.environmentRotation.y = 1.85;
  const sky = new T.Mesh(
    new T.PlaneGeometry(25, 12.5),
    new T.MeshBasicMaterial({ map: mat.lab, color: 0xffffff, toneMapped: false }),
  );
  sky.position.set(0, 1.6, -8);
  // Keep the background behind tall glassware when the camera tilts or zooms out.
  sky.onBeforeRender = (_renderer, _scene, camera) => {
    const vertical = 1 / Math.max(0.01, camera.projectionMatrix.elements[5]);
    const horizontal = 1 / Math.max(0.01, camera.projectionMatrix.elements[0]);
    const scale = Math.max(1, (2.5 + vertical * 19) / 6.25, (3 + horizontal * 19) / 12.5);
    if (sky.scale.x !== scale) {
      sky.scale.setScalar(scale);
      sky.updateMatrixWorld();
    }
  };
  scene.add(sky);
  const table = new T.Mesh(new T.PlaneGeometry(22, 12), mat.bench);
  table.rotation.x = -Math.PI / 2;
  table.position.z = 1.6;
  scene.add(table);
  // A small mirrored capture provides local reflections between the vessels and stone.
  const reflection = new T.WebGLRenderTarget(384, 216);
  const mirror = new T.PerspectiveCamera();
  const projection = mirror.projectionMatrix.clone();
  table.userData.target = reflection;
  mat.bench.onBeforeCompile = (shader) => {
    shader.uniforms.mirrorMatrix = { value: projection };
    shader.uniforms.reflected = { value: reflection.texture };
    shader.vertexShader =
      'uniform mat4 mirrorMatrix; varying vec4 mirrorCoord;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      mirrorCoord=mirrorMatrix*modelMatrix*vec4(position,1.0);`,
      );
    shader.fragmentShader =
      'uniform sampler2D reflected; varying vec4 mirrorCoord;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 reflectedUV=mirrorCoord.xy/mirrorCoord.w*.5+.5;
      reflectedUV+=normal.xy*vec2(.007,.012);
      vec3 localReflection=vec3(0.);
      for(int i=-2;i<=2;i++){
        localReflection+=texture2D(reflected,reflectedUV+vec2(0.,float(i)*.005)).rgb*.2;
      }
      outgoingLight=mix(outgoingLight,localReflection,${reflectionStrength.toFixed(2)});
      #include <opaque_fragment>`,
      );
  };
  const key = new T.DirectionalLight(0xe3f6ff, 2.1);
  key.position.set(-5, 6, 2);
  const rim = new T.DirectionalLight(0xa9ddff, 2.6);
  rim.position.set(3, 5, -6);
  scene.add(key, rim, new T.HemisphereLight(0xc5e6ff, 0x465872, 0.52));
  return (gl, camera, focus) => {
    mirror.copy(camera);
    mirror.position.y *= -1;
    mirror.lookAt(0, -focus, 0);
    mirror.updateMatrixWorld();
    projection.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);
    table.visible = false;
    gl.setRenderTarget(reflection);
    gl.render(scene, mirror);
    gl.setRenderTarget(null);
    table.visible = true;
  };
}
