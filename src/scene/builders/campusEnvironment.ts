import * as THREE from 'three';
import type { CampusMaterials } from '../materials';
import {
  createFootballFieldTexture,
  createGateArchTexture,
  createGlowPoolTexture,
  createGrassGroundTexture,
  createPavedPlazaTexture,
  createRoadTexture,
  createThaiFlagTexture,
} from '../textures';

export interface MovingVehicle {
  group: THREE.Group;
  axis: 'x' | 'z';
  min: number;
  max: number;
  speed: number;
  dir: 1 | -1;
}

export interface BuiltCampusEnvironment {
  group: THREE.Group;
  interactables: THREE.Object3D[];
  flagMesh: THREE.Mesh;
  flagBasePositions: Float32Array;
  glowPoolMaterials: THREE.MeshBasicMaterial[];
  signMaterials: THREE.MeshStandardMaterial[];
  vehicles: MovingVehicle[];
  lampLights: THREE.PointLight[];
  dispose: () => void;
}

function tagGroup(obj: THREE.Object3D, locationId: string, interactables: THREE.Object3D[]) {
  obj.traverse((child) => {
    child.userData.locationId = locationId;
  });
  interactables.push(obj);
}

function buildSoccerGoal(mats: CampusMaterials): THREE.Group {
  const g = new THREE.Group();
  const gw = 7.4;
  const gh = 2.5;
  const gd = 1.9;

  const postGeo = new THREE.CylinderGeometry(0.11, 0.11, gh, 8);
  for (const sx of [-gw / 2, gw / 2]) {
    const post = new THREE.Mesh(postGeo, mats.steelWhite);
    post.position.set(sx, gh / 2, 0);
    post.castShadow = true;
    g.add(post);

    const back = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, gd), mats.steelWhite);
    back.position.set(sx, 0.08, -gd / 2);
    g.add(back);

    const brace = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, Math.hypot(gh, gd), 6),
      mats.steelWhite
    );
    brace.position.set(sx, gh / 2, -gd / 2);
    brace.rotation.x = Math.atan2(gd, gh);
    g.add(brace);
  }

  const crossbar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, gw, 8), mats.steelWhite);
  crossbar.rotation.z = Math.PI / 2;
  crossbar.position.set(0, gh, 0);
  crossbar.castShadow = true;
  g.add(crossbar);

  // Subtle translucent net
  const netMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.28,
    roughness: 0.9,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const backNet = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), netMat);
  backNet.position.set(0, gh / 2, -gd * 0.72);
  backNet.rotation.x = -0.32;
  g.add(backNet);

  return g;
}

function buildThaiGazebo(mats: CampusMaterials): THREE.Group {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.8, 0.45, 6), mats.concrete);
  base.position.y = 0.225;
  base.receiveShadow = true;
  g.add(base);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 2.7, 6), mats.woodDark);
    col.position.set(Math.cos(a) * 2.0, 1.8, Math.sin(a) * 2.0);
    col.castShadow = true;
    g.add(col);
  }

  const roof1 = new THREE.Mesh(new THREE.ConeGeometry(3.3, 1.5, 6), mats.roofTerracotta);
  roof1.position.y = 3.7;
  roof1.castShadow = true;
  g.add(roof1);

  const roof2 = new THREE.Mesh(new THREE.ConeGeometry(1.7, 1.2, 6), mats.roofTerracotta);
  roof2.position.y = 4.6;
  roof2.castShadow = true;
  g.add(roof2);

  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.9, 6), mats.gold);
  spire.position.y = 5.45;
  g.add(spire);

  return g;
}

function buildGateAssembly(
  mats: CampusMaterials,
  anisotropy: number,
  label: string
): { group: THREE.Group; tex: THREE.CanvasTexture; beamMat: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();

  // Two ornate white-and-pink pillars flanking the entrance
  for (const sz of [-4.2, 4.2]) {
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(1.15, 5.2, 1.15), mats.whiteWall);
    pillar.position.set(0, 2.6, sz);
    pillar.castShadow = true;
    pillar.receiveShadow = true;
    g.add(pillar);

    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.7, 1.26), mats.pinkTrim);
    stripe.position.set(0, 1.1, sz);
    g.add(stripe);

    const cap = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.38, 1.45), mats.pinkTrim);
    cap.position.set(0, 5.3, sz);
    g.add(cap);

    // Warm globe gate lantern
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), mats.lampBulb);
    bulb.position.set(0, 5.82, sz);
    g.add(bulb);
  }

  // Overhead beam sign spanning the gate
  const tex = createGateArchTexture(anisotropy, label);
  const beamMat = new THREE.MeshStandardMaterial({
    map: tex,
    roughness: 0.45,
    metalness: 0.1,
    emissive: 0xffe4c4,
    emissiveIntensity: 0,
  });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.35, 9.6), [
    beamMat, // +X facing alley road
    beamMat, // -X facing inside campus
    mats.steelWhite,
    mats.steelWhite,
    mats.steelWhite,
    mats.steelWhite,
  ]);
  beam.position.set(0, 4.55, 0);
  beam.castShadow = true;
  g.add(beam);

  // Sliding wrought-iron gate leaf (half open so it feels welcoming)
  const gateFrame = new THREE.Mesh(new THREE.BoxGeometry(0.18, 2.1, 3.8), mats.steelDark);
  gateFrame.position.set(0, 1.15, -2.0);
  g.add(gateFrame);

  // Guard booth beside the gate
  const booth = new THREE.Mesh(new THREE.BoxGeometry(2.1, 2.4, 2.1), mats.whiteWall);
  booth.position.set(-1.6, 1.2, 5.5);
  booth.castShadow = true;
  g.add(booth);
  const boothWin = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.9, 1.3), mats.windowWarmHome);
  boothWin.position.set(-0.52, 1.5, 5.5);
  g.add(boothWin);
  const boothRoof = new THREE.Mesh(new THREE.ConeGeometry(1.9, 1.0, 4), mats.roofBlueGray);
  boothRoof.rotation.y = Math.PI / 4;
  boothRoof.position.set(-1.6, 2.88, 5.5);
  boothRoof.castShadow = true;
  g.add(boothRoof);

  return { group: g, tex, beamMat };
}

function buildCommunityNeighborhood(mats: CampusMaterials): THREE.Group {
  const g = new THREE.Group();

  const pastelWalls = [
    new THREE.MeshStandardMaterial({ color: 0xf7e7ce, roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: 0xdfeef7, roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ color: 0xf8d9d2, roughness: 0.82 }),
    new THREE.MeshStandardMaterial({ color: 0xe3eedb, roughness: 0.8 }),
    new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.82 }),
  ];

  const roofMats = [
    mats.roofTerracotta,
    mats.roofDarkBrown,
    mats.roofBlueGray,
    mats.roofTealSlate,
    mats.roofPinkBrown,
  ];

  // Two neat rows of Thai community houses east of ซอยสระพนอม 10 matching aerial photo!
  const housePositions = [
    // Front row (west-facing toward alley lane)
    { x: 46, z: -41, w: 7.5, d: 6.8, floors: 2 },
    { x: 46.5, z: -31, w: 7.2, d: 6.2, floors: 1 },
    { x: 46, z: -21, w: 8.0, d: 7.4, floors: 2 },
    { x: 47, z: -11, w: 7.0, d: 6.4, floors: 1 },
    { x: 46.2, z: -2, w: 7.8, d: 7.2, floors: 2 },
    { x: 46.8, z: 8, w: 7.4, d: 6.6, floors: 2 },
    { x: 46, z: 18, w: 8.2, d: 6.8, floors: 1 },
    { x: 46.5, z: 28, w: 7.6, d: 6.8, floors: 2 },
    { x: 47, z: 38, w: 7.4, d: 6.4, floors: 1 },
    // Back row
    { x: 58.5, z: -38, w: 7.6, d: 7.2, floors: 1 },
    { x: 59, z: -27, w: 8.0, d: 6.6, floors: 2 },
    { x: 58.2, z: -15, w: 7.4, d: 7.0, floors: 2 },
    { x: 59, z: -4, w: 7.8, d: 6.8, floors: 1 },
    { x: 58.4, z: 7, w: 7.6, d: 7.0, floors: 2 },
    { x: 58.8, z: 18, w: 7.4, d: 6.6, floors: 1 },
    { x: 58.2, z: 29, w: 7.8, d: 6.8, floors: 2 },
    { x: 58.6, z: 39, w: 7.2, d: 6.4, floors: 1 },
  ];

  housePositions.forEach((hp, i) => {
    const h = new THREE.Group();
    const height = hp.floors === 2 ? 5.2 : 3.2;
    const wallMat = pastelWalls[i % pastelWalls.length];
    const roofMat = roofMats[(i * 3) % roofMats.length];

    const body = new THREE.Mesh(new THREE.BoxGeometry(hp.w, height, hp.d), wallMat);
    body.position.y = height / 2;
    body.castShadow = true;
    body.receiveShadow = true;
    h.add(body);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(Math.hypot(hp.w, hp.d) * 0.56, 2.3 + (i % 2) * 0.5, 4),
      roofMat
    );
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.0, 1.0, hp.d / hp.w);
    roof.position.y = height + (2.3 + (i % 2) * 0.5) / 2 - 0.1;
    roof.castShadow = true;
    h.add(roof);

    // Warm glowing home windows facing west/south
    const winW = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.25, 2.4), mats.windowWarmHome);
    winW.position.set(-hp.w / 2 - 0.04, hp.floors === 2 ? 3.5 : 1.7, 0);
    h.add(winW);

    if (hp.floors === 2) {
      const winLower = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.2, 2.0), mats.windowWarmHome);
      winLower.position.set(-hp.w / 2 - 0.04, 1.5, 0);
      h.add(winLower);
    }

    h.position.set(hp.x, 0, hp.z);
    g.add(h);
  });

  // Distant low-poly neighborhood silhouettes behind north & far west so 360 orbit looks grounded
  const distantCoords = [
    { x: -12, z: -64, w: 12, d: 8, h: 4.5 },
    { x: 6, z: -65, w: 11, d: 9, h: 3.8 },
    { x: -32, z: -64, w: 10, d: 8, h: 5.2 },
    { x: -64, z: -28, w: 11, d: 9, h: 6.2 },
    { x: -66, z: -4, w: 8, d: 8, h: 3.8 },
    { x: -66, z: 18, w: 9, d: 8, h: 4.2 },
  ];
  distantCoords.forEach((dc, idx) => {
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(dc.w, dc.h, dc.d),
      pastelWalls[(idx + 1) % pastelWalls.length]
    );
    b.position.set(dc.x, dc.h / 2, dc.z);
    b.castShadow = true;
    b.receiveShadow = true;
    g.add(b);
    const r = new THREE.Mesh(new THREE.BoxGeometry(dc.w + 0.6, 0.7, dc.d + 0.6), roofMats[idx % roofMats.length]);
    r.position.set(dc.x, dc.h + 0.35, dc.z);
    g.add(r);
  });

  return g;
}

function buildStreetLamp(
  mats: CampusMaterials,
  glowPoolTex: THREE.CanvasTexture,
  glowPoolMats: THREE.MeshBasicMaterial[]
): THREE.Group {
  const g = new THREE.Group();

  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 6.2, 8), mats.steelDark);
  pole.position.y = 3.1;
  pole.castShadow = true;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.16, 0.16), mats.steelDark);
  arm.position.set(0.65, 6.1, 0);
  g.add(arm);

  const hood = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.18, 0.38), mats.steelWhite);
  hood.position.set(1.25, 6.16, 0);
  g.add(hood);

  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), mats.lampBulb);
  bulb.position.set(1.25, 5.95, 0);
  g.add(bulb);

  // Soft radial light pool on the road/ground that fades in at night
  const poolMat = new THREE.MeshBasicMaterial({
    map: glowPoolTex,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  glowPoolMats.push(poolMat);

  const pool = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 8.5), poolMat);
  pool.rotation.x = -Math.PI / 2;
  pool.position.set(1.25, 0.12, 0);
  g.add(pool);

  return g;
}

function buildCuteCar(colorHex: number, mats: CampusMaterials): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.34,
    metalness: 0.38,
  });

  const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.85, 4.1), bodyMat);
  chassis.position.y = 0.65;
  chassis.castShadow = true;
  g.add(chassis);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.85, 0.72, 2.2), mats.whiteWall);
  cabin.position.set(0, 1.38, -0.2);
  cabin.castShadow = true;
  g.add(cabin);

  // Wheels
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.28, 10);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheelPositions: [number, number][] = [
    [-1.05, 1.2], [1.05, 1.2],
    [-1.05, -1.2], [1.05, -1.2],
  ];
  for (const [wx, wz] of wheelPositions) {
    const wheel = new THREE.Mesh(wheelGeo, mats.steelDark);
    wheel.position.set(wx, 0.36, wz);
    g.add(wheel);
  }

  // Headlights
  for (const hx of [-0.62, 0.62]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.24, 0.1), mats.carHeadlight);
    hl.position.set(hx, 0.72, 2.08);
    g.add(hl);
  }

  return g;
}

function buildLowPolyTreesInstanced(
  treePositions: Array<{ x: number; z: number; scale?: number; flower?: 'pink' | 'yellow' }>
): THREE.Group {
  const g = new THREE.Group();
  const count = treePositions.length;

  // Tapered trunks
  const trunkGeo = new THREE.CylinderGeometry(0.24, 0.42, 2.8, 7);
  trunkGeo.translate(0, 1.4, 0);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7b5236, roughness: 0.9 });
  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
  trunks.castShadow = true;
  trunks.receiveShadow = true;

  // Multi-lobe cute low-poly foliage crowns
  const crownGeo = new THREE.IcosahedronGeometry(1.75, 1);
  const crownMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.78,
    metalness: 0.02,
    flatShading: true,
  });
  const crownsMain = new THREE.InstancedMesh(crownGeo, crownMat, count);
  crownsMain.castShadow = true;
  crownsMain.receiveShadow = true;

  const crownSubGeo = new THREE.DodecahedronGeometry(1.15, 0);
  const crownsSub = new THREE.InstancedMesh(crownSubGeo, crownMat, count);
  crownsSub.castShadow = true;

  const greenPalette = [
    new THREE.Color(0x4ea84f),
    new THREE.Color(0x5eb857),
    new THREE.Color(0x429147),
    new THREE.Color(0x6ec460),
    new THREE.Color(0x4c9e54),
  ];
  const pinkBloom = new THREE.Color(0xf497b6);
  const yellowBloom = new THREE.Color(0xf5cb5c);

  const dummy = new THREE.Object3D();

  treePositions.forEach((tp, i) => {
    const s = tp.scale ?? 1.0;

    dummy.position.set(tp.x, 0, tp.z);
    dummy.rotation.set(0, (i * 1.7) % (Math.PI * 2), 0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    const color =
      tp.flower === 'pink'
        ? pinkBloom
        : tp.flower === 'yellow'
          ? yellowBloom
          : greenPalette[i % greenPalette.length];

    dummy.position.set(tp.x, 3.25 * s, tp.z);
    dummy.rotation.set(i * 0.4, i * 1.1, i * 0.25);
    dummy.scale.set(s * 1.05, s * 0.92, s * 1.05);
    dummy.updateMatrix();
    crownsMain.setMatrixAt(i, dummy.matrix);
    crownsMain.setColorAt(i, color);

    const ox = Math.cos(i * 2.1) * 0.95 * s;
    const oz = Math.sin(i * 2.1) * 0.95 * s;
    dummy.position.set(tp.x + ox, 2.75 * s, tp.z + oz);
    dummy.scale.set(s, s * 0.85, s);
    dummy.updateMatrix();
    crownsSub.setMatrixAt(i, dummy.matrix);
    crownsSub.setColorAt(i, color.clone().offsetHSL(0, 0.02, 0.05));
  });

  trunks.instanceMatrix.needsUpdate = true;
  crownsMain.instanceMatrix.needsUpdate = true;
  crownsSub.instanceMatrix.needsUpdate = true;
  if (crownsMain.instanceColor) crownsMain.instanceColor.needsUpdate = true;
  if (crownsSub.instanceColor) crownsSub.instanceColor.needsUpdate = true;

  trunks.computeBoundingSphere();
  crownsMain.computeBoundingSphere();
  crownsSub.computeBoundingSphere();

  g.add(trunks, crownsMain, crownsSub);
  return g;
}

export function buildCampusEnvironment(
  mats: CampusMaterials,
  anisotropy: number
): BuiltCampusEnvironment {
  const group = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
  const glowPoolMaterials: THREE.MeshBasicMaterial[] = [];
  const signMaterials: THREE.MeshStandardMaterial[] = [];
  const vehicles: MovingVehicle[] = [];
  const lampLights: THREE.PointLight[] = [];
  const disposableTextures: THREE.Texture[] = [];

  // 1. Vast soft lush ground terrain (no floating box void!)
  const grassTex = createGrassGroundTexture(anisotropy);
  disposableTextures.push(grassTex);
  const groundMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    roughness: 0.94,
    metalness: 0.0,
  });
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(420, 420), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  // 2. Paved campus plazas (north courtyard, dome-to-flagpole apron, western service yard)
  const plazaTex = createPavedPlazaTexture(anisotropy);
  disposableTextures.push(plazaTex);
  const plazaMat = new THREE.MeshStandardMaterial({
    map: plazaTex,
    roughness: 0.88,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  const makePlaza = (x: number, z: number, w: number, d: number, y = 0.04) => {
    const p = new THREE.Mesh(new THREE.BoxGeometry(w, 0.08, d), plazaMat);
    p.position.set(x, y, z);
    p.receiveShadow = true;
    group.add(p);
  };
  makePlaza(-2, -37.8, 46, 11.5); // Front plaza between อาคารเฉลิมพระเกียรติ & Football field
  makePlaza(8, 20, 32, 26); // East-south apron linking Dome, Exit & side court
  makePlaza(-40, -18, 22, 34); // Canteen & Building 3 rear service yard
  makePlaza(-6, 31.4, 56, 11.5); // Spacious plaza between Dome & Building 2 (holds Flagpole!)

  // 3. Central Football Field (สนามฟุตบอล) — nudged slightly east for อาคารรวมใจ grandstand
  const fieldGroup = new THREE.Group();
  const fieldTex = createFootballFieldTexture(anisotropy);
  disposableTextures.push(fieldTex);
  const fieldMat = new THREE.MeshStandardMaterial({
    map: fieldTex,
    roughness: 0.88,
    metalness: 0.0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });
  const fieldMesh = new THREE.Mesh(new THREE.PlaneGeometry(35.4, 41), fieldMat);
  fieldMesh.rotation.x = -Math.PI / 2;
  fieldMesh.position.set(2.2, 0.07, -10.5);
  fieldMesh.receiveShadow = true;
  fieldGroup.add(fieldMesh);

  const northGoal = buildSoccerGoal(mats);
  northGoal.position.set(2.2, 0.07, -28.8);
  fieldGroup.add(northGoal);

  const southGoal = buildSoccerGoal(mats);
  southGoal.rotation.y = Math.PI;
  southGoal.position.set(2.2, 0.07, 7.8);
  fieldGroup.add(southGoal);

  tagGroup(fieldGroup, 'football-field', interactables);
  group.add(fieldGroup);

  // 4. Courtyard Thai Gazebo (ศาลาพักร้อน in front of อาคารเฉลิมพระเกียรติ)
  const gazebo = buildThaiGazebo(mats);
  gazebo.position.set(-4.5, 0.08, -36.8);
  group.add(gazebo);

  // 5. Flagpole (เสาธงชาติ) placed right between อาคาร 2 and โดมวชิรานุวัตร
  const flagGroup = new THREE.Group();
  const ped1 = new THREE.Mesh(new THREE.CylinderGeometry(2.05, 2.3, 0.42, 8), mats.whiteWall);
  ped1.position.y = 0.21;
  ped1.castShadow = true;
  ped1.receiveShadow = true;
  flagGroup.add(ped1);
  const ped2 = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 0.42, 8), mats.whiteWall);
  ped2.position.y = 0.63;
  ped2.castShadow = true;
  flagGroup.add(ped2);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.2, 13.8, 12), mats.steelWhite);
  pole.position.y = 0.84 + 6.9;
  pole.castShadow = true;
  flagGroup.add(pole);
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), mats.gold);
  finial.position.y = 14.78;
  flagGroup.add(finial);

  const flagTex = createThaiFlagTexture(anisotropy);
  disposableTextures.push(flagTex);
  const flagGeo = new THREE.PlaneGeometry(3.8, 2.45, 16, 8);
  flagGeo.translate(1.9, 0, 0); // pivot at flagpole edge
  const flagBasePositions = new Float32Array(flagGeo.attributes.position.array);
  const flagMat = new THREE.MeshStandardMaterial({
    map: flagTex,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });
  const flagMesh = new THREE.Mesh(flagGeo, flagMat);
  flagMesh.position.set(0.12, 13.0, 0);
  flagMesh.castShadow = true;
  flagGroup.add(flagMesh);

  flagGroup.position.set(-2, 0, 31.4);
  tagGroup(flagGroup, 'flagpole', interactables);
  group.add(flagGroup);

  // 6. Roads: East Alley (ซอยสระพนอม 10), Main South Road, narrow community lane
  const roadTexNS = createRoadTexture(anisotropy, 'ns');
  const roadTexEW = createRoadTexture(anisotropy, 'ew');
  disposableTextures.push(roadTexNS, roadTexEW);

  const roadMatNS = new THREE.MeshStandardMaterial({
    map: roadTexNS,
    roughness: 0.88,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const roadMatEW = new THREE.MeshStandardMaterial({
    map: roadTexEW,
    roughness: 0.88,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });

  const alleyGroup = new THREE.Group();
  const alleyRoad = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 165), roadMatNS);
  alleyRoad.rotation.x = -Math.PI / 2;
  alleyRoad.position.set(31, 0.05, -24);
  alleyRoad.receiveShadow = true;
  alleyGroup.add(alleyRoad);
  tagGroup(alleyGroup, 'alley-road', interactables);
  group.add(alleyGroup);

  // Narrow secondary lane east of the alley road
  const laneMat = new THREE.MeshStandardMaterial({ color: 0xb9b6ad, roughness: 0.92 });
  const sideLane = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 120), laneMat);
  sideLane.rotation.x = -Math.PI / 2;
  sideLane.position.set(39, 0.04, -4);
  sideLane.receiveShadow = true;
  group.add(sideLane);

  // Main horizontal road running along south edge (bottom of aerial photo)
  const mainRoad = new THREE.Mesh(new THREE.PlaneGeometry(240, 10.5), roadMatEW);
  mainRoad.rotation.x = -Math.PI / 2;
  mainRoad.position.set(0, 0.06, 55.2);
  mainRoad.receiveShadow = true;
  group.add(mainRoad);

  // Subtle zebra crosswalk near Entrance Gate
  const zebraMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
  for (let i = -3; i <= 3; i++) {
    const stripe = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 3.2), zebraMat);
    stripe.rotation.x = -Math.PI / 2;
    stripe.position.set(31 + i * 1.0, 0.075, -34);
    group.add(stripe);
  }

  // 7. School Perimeter Wall & Gates
  const fenceGeo = (len: number, thick = 0.45) => new THREE.BoxGeometry(len, 1.8, thick);
  const addFence = (x: number, z: number, len: number, rotY = 0) => {
    const f = new THREE.Mesh(fenceGeo(len), mats.fenceWall);
    f.position.set(x, 0.9, z);
    f.rotation.y = rotY;
    f.castShadow = true;
    f.receiveShadow = true;
    group.add(f);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(len + 0.1, 0.22, 0.62), mats.pinkTrim);
    cap.position.set(x, 1.88, z);
    cap.rotation.y = rotY;
    group.add(cap);
  };
  // East fence along alley road (leaves openings for Entrance Gate at -40 and Exit Gate at +40.2)
  addFence(24.5, 0.25, 69.5, Math.PI / 2);
  // South fence behind the lush trees in front of Building 2
  addFence(-6, 47.6, 62, 0);

  // Entrance Gate (NE) — keeps the only main School Name sign ("โรงเรียนสามพรานวิทยา")
  const { group: entGate, tex: entTex, beamMat: entBeamMat } = buildGateAssembly(mats, anisotropy, 'โรงเรียนสามพรานวิทยา');
  disposableTextures.push(entTex);
  signMaterials.push(entBeamMat);
  entGate.position.set(24.5, 0, -40);
  tagGroup(entGate, 'entrance-gate', interactables);
  group.add(entGate);

  // Exit Gate (SE)
  const { group: exGate, tex: exTex, beamMat: exBeamMat } = buildGateAssembly(mats, anisotropy, 'ประตูทางออก · ซอยสระพนอม 10');
  disposableTextures.push(exTex);
  signMaterials.push(exBeamMat);
  exGate.position.set(24.5, 0, 40.2);
  tagGroup(exGate, 'exit-gate', interactables);
  group.add(exGate);

  // 8. East Community Neighborhood (ชุมชน)
  const community = buildCommunityNeighborhood(mats);
  tagGroup(community, 'community', interactables);
  group.add(community);

  // 9. Street Lamps lining alley road, south road, and campus walkways
  const glowPoolTex = createGlowPoolTexture();
  disposableTextures.push(glowPoolTex);

  const lampSpecs: Array<{ x: number; z: number; rotY: number }> = [
    { x: 26.2, z: -48, rotY: 0 },
    { x: 26.2, z: -20, rotY: 0 },
    { x: 26.2, z: 2, rotY: 0 },
    { x: 26.2, z: 24, rotY: 0 },
    { x: 26.2, z: 46, rotY: 0 },
    { x: -28, z: 48.2, rotY: -Math.PI / 2 },
    { x: -2, z: 48.2, rotY: -Math.PI / 2 },
    { x: 22, z: 48.2, rotY: -Math.PI / 2 },
    { x: 18, z: -32, rotY: Math.PI },
    { x: -16, z: -32, rotY: 0 },
    { x: -21, z: -8, rotY: 0 },
    { x: -21, z: 16, rotY: 0 },
  ];

  lampSpecs.forEach((ls) => {
    const lamp = buildStreetLamp(mats, glowPoolTex, glowPoolMaterials);
    lamp.position.set(ls.x, 0, ls.z);
    lamp.rotation.y = ls.rotY;
    group.add(lamp);
  });

  // Two gentle warm street point lights along the main alley road for night illumination
  const alleyPL1 = new THREE.PointLight(0xffcb78, 0, 28, 1.5);
  alleyPL1.position.set(29, 6.2, -26);
  group.add(alleyPL1);
  lampLights.push(alleyPL1);

  const alleyPL2 = new THREE.PointLight(0xffcb78, 0, 28, 1.5);
  alleyPL2.position.set(29, 6.2, 34);
  group.add(alleyPL2);
  lampLights.push(alleyPL2);

  // 10. Cute Animated Cars gliding along ซอยสระพนอม 10 and South Main Road
  const car1 = buildCuteCar(0xf46060, mats);
  car1.position.set(32.8, 0, -10);
  car1.rotation.y = 0;
  group.add(car1);
  vehicles.push({ group: car1, axis: 'z', min: -68, max: 44, speed: 6.2, dir: 1 });

  const car2 = buildCuteCar(0x38bdf8, mats);
  car2.position.set(29.2, 0, 20);
  car2.rotation.y = Math.PI;
  group.add(car2);
  vehicles.push({ group: car2, axis: 'z', min: -68, max: 44, speed: 5.5, dir: -1 });

  const car3 = buildCuteCar(0xfbbf24, mats);
  car3.position.set(-40, 0, 56.4);
  car3.rotation.y = Math.PI / 2;
  group.add(car3);
  vehicles.push({ group: car3, axis: 'x', min: -82, max: 82, speed: 9.0, dir: 1 });

  const car4 = buildCuteCar(0xf8fafc, mats);
  car4.position.set(35, 0, 51.6);
  car4.rotation.y = -Math.PI / 2;
  group.add(car4);
  vehicles.push({ group: car4, axis: 'x', min: -82, max: 82, speed: 8.2, dir: -1 });

  // 11. Lush Low-Poly Campus Trees (exact faithful placement matching the aerial photo!)
  const treePositions: Array<{ x: number; z: number; scale?: number; flower?: 'pink' | 'yellow' }> = [
    // Iconic neat row of trees along the southern exterior wall in front of Building 2
    { x: -30, z: 46.6, scale: 0.95 },
    { x: -25, z: 46.6, scale: 1.0 },
    { x: -20, z: 46.6, scale: 0.92 },
    { x: -15, z: 46.6, scale: 1.05 },
    { x: -10, z: 46.6, scale: 0.98 },
    { x: -5, z: 46.6, scale: 1.02 },
    { x: 0, z: 46.6, scale: 0.94 },
    { x: 5, z: 46.6, scale: 1.0 },
    { x: 10, z: 46.6, scale: 0.95 },
    { x: 15, z: 46.6, scale: 1.04 },
    { x: 20, z: 46.6, scale: 0.92 },

    // North courtyard trees in front of อาคารเฉลิมพระเกียรติ (clear of ห้องปกครอง!)
    { x: -14, z: -36.8, scale: 1.12 },
    { x: 2.5, z: -36.8, scale: 1.05, flower: 'pink' },
    { x: 7.8, z: -36.2, scale: 1.05 },
    { x: -21, z: -36.0, scale: 1.0 },

    // East border trees between Football Field & ซอยสระพนอม 10
    { x: 21.8, z: -22, scale: 1.12 },
    { x: 21.8, z: -13, scale: 1.0 },
    { x: 21.8, z: -4, scale: 1.15 },
    { x: 21.8, z: 4, scale: 0.98, flower: 'yellow' },
    { x: 21.8, z: 24, scale: 1.08 },
    { x: 21.8, z: 31, scale: 0.95 },

    // West trees flanking อาคารรวมใจ (clear of the grandstand footprint!)
    { x: -20.5, z: -24.5, scale: 0.95 },
    { x: -21.2, z: 9.5, scale: 1.02 },
    { x: -21.6, z: 18.5, scale: 1.0 },
    { x: -21.6, z: 26.5, scale: 1.05 },

    // Around Canteen & Teacher Residences
    { x: -53, z: -32, scale: 1.25 },
    { x: -55, z: -18, scale: 1.18 },
    { x: -54, z: 8, scale: 1.22 },
    { x: -54, z: 25, scale: 1.15 },
    { x: -42, z: 28, scale: 1.1, flower: 'pink' },
    { x: -42, z: 36, scale: 1.0 },
    { x: -34, z: -22, scale: 1.05 },

    // Trees woven around East Community Neighborhood
    { x: 40.5, z: -36, scale: 0.95 },
    { x: 40.5, z: -15, scale: 1.05 },
    { x: 40.5, z: 6, scale: 0.95, flower: 'yellow' },
    { x: 40.5, z: 26, scale: 1.0 },
    { x: 52.5, z: -24, scale: 1.05 },
    { x: 52.5, z: 3, scale: 1.12 },
    { x: 52.5, z: 24, scale: 1.0 },

    // Outer perimeter grove framing 360° horizon
    { x: -64, z: -48, scale: 1.35 },
    { x: -52, z: -56, scale: 1.28 },
    { x: -18, z: -58, scale: 1.2 },
    { x: 18, z: -56, scale: 1.22 },
    { x: 42, z: -54, scale: 1.25 },
    { x: 70, z: -24, scale: 1.3 },
    { x: 71, z: 12, scale: 1.35 },
    { x: 70, z: 34, scale: 1.2 },
    { x: -48, z: 46, scale: 1.3 },
    { x: -62, z: 42, scale: 1.4 },
    { x: -48, z: 64, scale: 1.28 },
    { x: -12, z: 66, scale: 1.22 },
    { x: 18, z: 66, scale: 1.18 },
    { x: 52, z: 66, scale: 1.25 },
  ];

  group.add(buildLowPolyTreesInstanced(treePositions));

  return {
    group,
    interactables,
    flagMesh,
    flagBasePositions,
    glowPoolMaterials,
    signMaterials,
    vehicles,
    lampLights,
    dispose: () => {
      disposableTextures.forEach((t) => t.dispose());
      glowPoolMaterials.forEach((m) => m.dispose());
      signMaterials.forEach((m) => m.dispose());
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          (child as THREE.Mesh).geometry.dispose();
        }
      });
    },
  };
}
