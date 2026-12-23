import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { CAMPUS_LOCATIONS, OVERVIEW_CAMERA } from '../data/campusData';
import { createCampusMaterials } from './materials';
import { buildCampusEnvironment } from './builders/campusEnvironment';
import { buildSchoolBuildings } from './builders/schoolBuildings';

export interface ProjectedLabel {
  id: string;
  x: number;
  y: number;
  visible: boolean;
  distance: number;
}

export interface EngineCallbacks {
  onSelectLocation: (id: string | null) => void;
  onUpdateLabels: (labels: ProjectedLabel[]) => void;
  onContextLost?: () => void;
  onContextRestored?: () => void;
}

const _projVec = new THREE.Vector3();
const _raycaster = new THREE.Raycaster();
const _pointer = new THREE.Vector2();
const _colorA = new THREE.Color();
const _colorB = new THREE.Color();
const _skyZenith = new THREE.Color();
const _skyHorizon = new THREE.Color();
const _fogColor = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class SchoolMapEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private fog: THREE.FogExp2;

  private sunLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private rimLight: THREE.DirectionalLight;
  private skyMat: THREE.ShaderMaterial;
  private starMat: THREE.PointsMaterial;
  private cloudMat: THREE.MeshStandardMaterial;
  private cloudGroups: THREE.Group[] = [];

  private mats: ReturnType<typeof createCampusMaterials>;
  private buildings: ReturnType<typeof buildSchoolBuildings>;
  private env: ReturnType<typeof buildCampusEnvironment>;

  private targetTimeHour = 10.5;
  private currentTimeHour = 10.5;
  private nightFactor = 0;

  private camGoalPos: THREE.Vector3 | null = null;
  private camGoalTarget: THREE.Vector3 | null = null;
  private lastPointerDown = { x: 0, y: 0 };

  private frameId = 0;
  private disposed = false;
  private lastFrameTime = performance.now();
  private elapsed = 0;
  private projectedCache: ProjectedLabel[];

  constructor(container: HTMLElement, callbacks: EngineCallbacks, initialHour = 10.5) {
    this.container = container;
    this.callbacks = callbacks;
    this.targetTimeHour = initialHour;
    this.currentTimeHour = initialHour;
    this.isSoftwareGl = detectSoftwareGl();

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);

    this.projectedCache = CAMPUS_LOCATIONS.map((loc) => ({
      id: loc.id,
      x: 0,
      y: 0,
      visible: false,
      distance: 100,
    }));

    // Renderer
    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    container.appendChild(this.renderer.domElement);

    // Scene & Horizon Fog
    this.scene = new THREE.Scene();
    this.fog = new THREE.FogExp2(0xbfdfff, 0.0036);
    this.scene.fog = this.fog;

    // Studio environment reflection for crisp metallic/glass highlights
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const roomEnv = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(roomEnv, 0.04).texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Camera
    this.camera = new THREE.PerspectiveCamera(44, width / height, 0.5, 520);
    this.camera.position.set(...OVERVIEW_CAMERA.position);

    // OrbitControls (360°, smooth pan & zoom)
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.target.set(...OVERVIEW_CAMERA.target);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.065;
    this.controls.maxPolarAngle = Math.PI * 0.47;
    this.controls.minPolarAngle = 0.14;
    this.controls.minDistance = 16;
    this.controls.maxDistance = 168;
    this.controls.panSpeed = 0.9;
    this.controls.rotateSpeed = 0.85;
    this.controls.zoomSpeed = 0.95;
    this.controls.addEventListener('start', () => {
      // Cancel scripted flight immediately when user interacts
      this.camGoalPos = null;
      this.camGoalTarget = null;
    });
    this.controls.update();

    // Gradient Sky Dome
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        topColor: { value: new THREE.Color(0x4ea3eb) },
        horizonColor: { value: new THREE.Color(0xd7ecff) },
      },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform vec3 topColor;
        uniform vec3 horizonColor;
        varying vec3 vWorldPos;
        void main() {
          float h = normalize(vWorldPos).y;
          float t = smoothstep(-0.04, 0.62, h);
          gl_FragColor = vec4(mix(horizonColor, topColor, t), 1.0);
        }
      `,
    });
    const skySphere = new THREE.Mesh(new THREE.SphereGeometry(280, 24, 16), this.skyMat);
    this.scene.add(skySphere);

    // Twinkling Starfield (visible at dusk/night)
    const starCount = 260;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = ((i * 73.13) % 360) * (Math.PI / 180);
      const phi = Math.acos(0.18 + ((i * 0.6180339) % 1) * 0.8);
      const r = 210 + (i % 15);
      starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      starPos[i * 3 + 1] = r * Math.cos(phi);
      starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    this.starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 1.8,
      transparent: true,
      opacity: 0,
      sizeAttenuation: true,
      depthWrite: false,
    });
    this.scene.add(new THREE.Points(starGeo, this.starMat));

    // Low-poly puffy clouds drifting gently overhead
    this.cloudMat = new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.92,
      metalness: 0,
      flatShading: true,
      transparent: true,
      opacity: 0.92,
    });
    this.initClouds();

    // 3-Point Warm/Cool Lighting Rig
    this.hemiLight = new THREE.HemisphereLight(0x9bd2ff, 0x678f5c, 0.85);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 2.15);
    this.sunLight.position.set(55, 85, 45);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 230;
    this.sunLight.shadow.camera.left = -82;
    this.sunLight.shadow.camera.right = 82;
    this.sunLight.shadow.camera.top = 75;
    this.sunLight.shadow.camera.bottom = -75;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.04;
    this.scene.add(this.sunLight);

    this.rimLight = new THREE.DirectionalLight(0x99ccff, 0.55);
    this.rimLight.position.set(-60, 38, -50);
    this.scene.add(this.rimLight);

    // Materials & Procedural Campus Geometry
    const anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    this.mats = createCampusMaterials();
    this.buildings = buildSchoolBuildings(this.mats, anisotropy);
    this.env = buildCampusEnvironment(this.mats, anisotropy);
    this.scene.add(this.env.group);
    this.scene.add(this.buildings.group);

    // Apply initial lighting mood immediately
    this.applyTimeLighting(this.currentTimeHour);

    // Pre-compile shaders on hardware GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Event bindings
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
    window.addEventListener('resize', this.handleResize);

    // Start loop (paced safely via afterDraw on software WebGL)
    this.tick();
  }

  private initClouds() {
    const cloudDefs = [
      { x: -65, y: 58, z: -55, s: 1.2 },
      { x: 32, y: 64, z: -72, s: 1.0 },
      { x: 78, y: 56, z: -18, s: 1.3 },
      { x: -25, y: 68, z: 68, s: 1.1 },
      { x: -86, y: 60, z: 18, s: 0.95 },
      { x: 58, y: 62, z: 58, s: 1.15 },
    ];
    const puffGeo = new THREE.DodecahedronGeometry(4.2, 0);
    cloudDefs.forEach((cd, idx) => {
      const c = new THREE.Group();
      const offsets: Array<[number, number, number, number]> = [
        [0, 0, 0, 1.0],
        [4.2, -0.8, 0.5, 0.78],
        [-4.0, -0.9, -0.4, 0.74],
        [1.8, 1.4, -1.2, 0.65],
      ];
      offsets.forEach(([ox, oy, oz, os]) => {
        const p = new THREE.Mesh(puffGeo, this.cloudMat);
        p.position.set(ox, oy, oz);
        p.scale.set(os * 1.2, os * 0.72, os * 0.95);
        p.rotation.set(idx * 0.3, idx * 0.7, 0);
        c.add(p);
      });
      c.position.set(cd.x, cd.y, cd.z);
      c.scale.setScalar(cd.s);
      c.userData.speed = 1.0 + (idx % 3) * 0.45;
      this.scene.add(c);
      this.cloudGroups.push(c);
    });
  }

  public setTimeOfDay(hour: number) {
    this.targetTimeHour = ((hour % 24) + 24) % 24;
    if (this.isSoftwareGl) {
      this.currentTimeHour = this.targetTimeHour;
      this.applyTimeLighting(this.currentTimeHour);
    }
  }

  public flyToLocation(locationId: string | null) {
    if (!locationId) {
      this.camGoalPos = new THREE.Vector3(...OVERVIEW_CAMERA.position);
      this.camGoalTarget = new THREE.Vector3(...OVERVIEW_CAMERA.target);
      return;
    }
    const loc = CAMPUS_LOCATIONS.find((l) => l.id === locationId);
    if (!loc) return;
    this.camGoalPos = new THREE.Vector3(...loc.cameraPosition);
    this.camGoalTarget = new THREE.Vector3(...loc.cameraTarget);
  }

  public resetView() {
    this.flyToLocation(null);
  }

  private applyTimeLighting(hour: number) {
    // Solar arc: sunrise ~6:00, noon ~12:00, sunset ~18:00
    const sunAngle = ((hour - 6) / 12) * Math.PI;
    const elev = Math.sin(sunAngle); // -1 midnight .. 0 horizon .. +1 noon
    const cosAz = Math.cos(sunAngle);

    // Compute smooth nightFactor: 0 = bright day, 1 = deep night
    const nightRaw = THREE.MathUtils.clamp(1 - THREE.MathUtils.smoothstep(elev, -0.18, 0.24), 0, 1);
    this.nightFactor = nightRaw;

    // Golden-hour factor near sunrise & sunset
    const goldenFactor = Math.max(0, 1 - Math.abs(elev - 0.08) / 0.28);

    // Sun / Moon position
    if (elev > -0.15) {
      this.sunLight.position.set(cosAz * 88, Math.max(12, elev * 95), 42);
    } else {
      // Moonlight from gentle elevated angle
      this.sunLight.position.set(-48, 66, -34);
    }

    // Sky & fog color blend: Day -> Golden -> Night
    const dayTop = _colorA.setHex(0x459be6);
    const dayHorizon = _colorB.setHex(0xd6ecff);
    _skyZenith.copy(dayTop);
    _skyHorizon.copy(dayHorizon);

    if (goldenFactor > 0.01) {
      _skyZenith.lerp(new THREE.Color(0x526aa8), goldenFactor * 0.72);
      _skyHorizon.lerp(new THREE.Color(0xffb47d), goldenFactor * 0.92);
    }
    if (nightRaw > 0.01) {
      _skyZenith.lerp(new THREE.Color(0x0b132b), nightRaw * 0.96);
      _skyHorizon.lerp(new THREE.Color(0x1f2d52), nightRaw * 0.94);
    }

    this.skyMat.uniforms.topColor.value.copy(_skyZenith);
    this.skyMat.uniforms.horizonColor.value.copy(_skyHorizon);
    _fogColor.copy(_skyHorizon);
    this.fog.color.copy(_fogColor);
    this.fog.density = THREE.MathUtils.lerp(0.0032, 0.0048, nightRaw);

    // Sun/Moon light tint & intensity
    const sunColor = new THREE.Color(0xfff4df);
    if (goldenFactor > 0.01) sunColor.lerp(new THREE.Color(0xff9f5c), goldenFactor * 0.8);
    if (nightRaw > 0.01) sunColor.lerp(new THREE.Color(0x8faeff), nightRaw * 0.92);
    this.sunLight.color.copy(sunColor);
    this.sunLight.intensity = THREE.MathUtils.lerp(2.2, 0.62, nightRaw);

    // Hemisphere ambient fill
    const skyFill = new THREE.Color(0x9bd2ff).lerp(new THREE.Color(0x283a69), nightRaw);
    const gndFill = new THREE.Color(0x6e9660).lerp(new THREE.Color(0x1b2433), nightRaw);
    this.hemiLight.color.copy(skyFill);
    this.hemiLight.groundColor.copy(gndFill);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.95, 0.42, nightRaw);

    this.rimLight.intensity = THREE.MathUtils.lerp(0.5, 0.25, nightRaw);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(1.08, 1.0, nightRaw);

    // Clouds tint softly at sunset/night
    this.cloudMat.color
      .setHex(0xffffff)
      .lerp(new THREE.Color(0xffcfa6), goldenFactor * 0.6)
      .lerp(new THREE.Color(0x2d3b5c), nightRaw * 0.85);
    this.cloudMat.opacity = THREE.MathUtils.lerp(0.92, 0.34, nightRaw);

    // Stars visible only as twilight deepens
    this.starMat.opacity = THREE.MathUtils.smoothstep(nightRaw, 0.45, 0.95) * 0.9;

    // Night illumination in buildings, dome, school sign & street lamps!
    const lampStrength = THREE.MathUtils.smoothstep(nightRaw, 0.28, 0.82);

    this.mats.windowSchool.emissiveIntensity = lampStrength * 1.45;
    this.mats.windowWarmHome.emissiveIntensity = lampStrength * 1.65;
    this.mats.windowDomeLight.emissiveIntensity = lampStrength * 2.1;
    this.mats.lampBulb.emissiveIntensity = 0.08 + lampStrength * 2.3;
    this.mats.carHeadlight.emissiveIntensity = 0.12 + lampStrength * 2.2;
    this.mats.signBacklight.emissiveIntensity = lampStrength * 0.85;
    for (const sm of this.env.signMaterials) {
      sm.emissiveIntensity = lampStrength * 0.72;
    }
    for (const bm of this.buildings.signMaterials) {
      bm.emissiveIntensity = lampStrength * 0.65;
    }

    // Soft additive light pools beneath street lamps
    for (const poolMat of this.env.glowPoolMaterials) {
      poolMat.opacity = lampStrength * 0.62;
    }
    this.buildings.domeGlowMaterial.opacity = lampStrength * 0.24;

    // Point lights inside dome, courtyard & alley road
    for (const pl of this.buildings.nightLights) {
      pl.intensity = lampStrength * 34;
    }
    for (const pl of this.env.lampLights) {
      pl.intensity = lampStrength * 30;
    }
  }

  private handlePointerDown = (e: PointerEvent) => {
    this.lastPointerDown.x = e.clientX;
    this.lastPointerDown.y = e.clientY;
  };

  private handlePointerUp = (e: PointerEvent) => {
    const dx = e.clientX - this.lastPointerDown.x;
    const dy = e.clientY - this.lastPointerDown.y;
    if (Math.hypot(dx, dy) > 6) return; // Was a camera orbit drag, not a click

    const rect = this.renderer.domElement.getBoundingClientRect();
    _pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    _pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    _raycaster.setFromCamera(_pointer, this.camera);
    const hits = _raycaster.intersectObjects(
      [...this.buildings.interactables, ...this.env.interactables],
      true
    );
    if (hits.length > 0) {
      const locId = hits[0].object.userData.locationId as string | undefined;
      if (locId) {
        this.callbacks.onSelectLocation(locId);
        this.flyToLocation(locId);
      }
    }
  };

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.callbacks.onContextLost?.();
  };

  private handleContextRestored = () => {
    this.callbacks.onContextRestored?.();
    if (!this.disposed) {
      this.tick();
    }
  };

  private updateAnimations(delta: number) {
    this.elapsed += delta;

    // Smoothly interpolate time of day
    if (Math.abs(this.currentTimeHour - this.targetTimeHour) > 0.002) {
      this.currentTimeHour = THREE.MathUtils.damp(
        this.currentTimeHour,
        this.targetTimeHour,
        8,
        delta
      );
      this.applyTimeLighting(this.currentTimeHour);
    }

    // Silky smooth camera flight interpolation
    if (this.camGoalPos && this.camGoalTarget) {
      const dampLambda = this.isSoftwareGl ? 18 : 5.2;
      this.camera.position.x = THREE.MathUtils.damp(
        this.camera.position.x,
        this.camGoalPos.x,
        dampLambda,
        delta
      );
      this.camera.position.y = THREE.MathUtils.damp(
        this.camera.position.y,
        this.camGoalPos.y,
        dampLambda,
        delta
      );
      this.camera.position.z = THREE.MathUtils.damp(
        this.camera.position.z,
        this.camGoalPos.z,
        dampLambda,
        delta
      );
      this.controls.target.x = THREE.MathUtils.damp(
        this.controls.target.x,
        this.camGoalTarget.x,
        dampLambda,
        delta
      );
      this.controls.target.y = THREE.MathUtils.damp(
        this.controls.target.y,
        this.camGoalTarget.y,
        dampLambda,
        delta
      );
      this.controls.target.z = THREE.MathUtils.damp(
        this.controls.target.z,
        this.camGoalTarget.z,
        dampLambda,
        delta
      );

      if (
        this.camera.position.distanceTo(this.camGoalPos) < 0.2 &&
        this.controls.target.distanceTo(this.camGoalTarget) < 0.15
      ) {
        this.camera.position.copy(this.camGoalPos);
        this.controls.target.copy(this.camGoalTarget);
        this.camGoalPos = null;
        this.camGoalTarget = null;
      }
    }

    // Gentle waving Thai flag animation
    const flagGeo = this.env.flagMesh.geometry;
    const posAttr = flagGeo.attributes.position as THREE.BufferAttribute;
    const base = this.env.flagBasePositions;
    for (let i = 0; i < posAttr.count; i++) {
      const bx = base[i * 3];
      const by = base[i * 3 + 1];
      const waveFactor = bx / 3.8; // fixed at pole edge (x=0)
      const waveZ =
        Math.sin(this.elapsed * 3.6 - bx * 1.45) * 0.28 * waveFactor +
        Math.sin(this.elapsed * 5.2 + by * 0.8) * 0.08 * waveFactor;
      posAttr.setZ(i, waveZ);
    }
    posAttr.needsUpdate = true;
    flagGeo.computeVertexNormals();

    // Gentle cloud drift
    for (const c of this.cloudGroups) {
      c.position.x += (c.userData.speed as number) * delta;
      if (c.position.x > 130) c.position.x = -130;
    }

    // Cute vehicles cruising along roads
    for (const v of this.env.vehicles) {
      if (v.axis === 'z') {
        v.group.position.z += v.speed * v.dir * delta;
        if (v.dir === 1 && v.group.position.z > v.max) v.group.position.z = v.min;
        if (v.dir === -1 && v.group.position.z < v.min) v.group.position.z = v.max;
      } else {
        v.group.position.x += v.speed * v.dir * delta;
        if (v.dir === 1 && v.group.position.x > v.max) v.group.position.x = v.min;
        if (v.dir === -1 && v.group.position.x < v.min) v.group.position.x = v.max;
      }
    }
  }

  private updateProjectedLabels() {
    const width = this.container.clientWidth;
    const height = this.container.clientHeight;
    if (width === 0 || height === 0) return;

    for (let i = 0; i < CAMPUS_LOCATIONS.length; i++) {
      const loc = CAMPUS_LOCATIONS[i];
      const cache = this.projectedCache[i];
      _projVec.set(loc.labelPosition[0], loc.labelPosition[1], loc.labelPosition[2]);
      const dist = this.camera.position.distanceTo(_projVec);
      _projVec.project(this.camera);

      const inFront = _projVec.z >= -1 && _projVec.z <= 1;
      const sx = (_projVec.x * 0.5 + 0.5) * width;
      const sy = (-_projVec.y * 0.5 + 0.5) * height;
      const onScreen = sx > -60 && sx < width + 60 && sy > -40 && sy < height + 40;

      cache.x = sx;
      cache.y = sy;
      cache.visible = inFront && onScreen;
      cache.distance = dist;
    }

    this.callbacks.onUpdateLabels(this.projectedCache);
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    const now = performance.now();
    const delta = Math.min(0.1, Math.max(0.001, (now - this.lastFrameTime) / 1000));
    this.lastFrameTime = now;

    this.updateAnimations(delta);
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
    this.updateProjectedLabels();

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);

    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    this.renderer.domElement.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);
    window.removeEventListener('resize', this.handleResize);

    this.controls.dispose();
    this.buildings.dispose();
    this.env.dispose();
    this.mats.dispose();
    this.skyMat.dispose();
    this.starMat.dispose();
    this.cloudMat.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
