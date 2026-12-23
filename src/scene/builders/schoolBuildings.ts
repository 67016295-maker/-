import * as THREE from 'three';
import type { CampusMaterials } from '../materials';
import { createBuildingSignTexture, createDomeCourtTexture } from '../textures';

export interface BuiltSchoolBuildings {
  group: THREE.Group;
  interactables: THREE.Object3D[];
  nightLights: THREE.PointLight[];
  signMaterials: THREE.MeshStandardMaterial[];
  domeGlowMaterial: THREE.MeshBasicMaterial;
  dispose: () => void;
}

function tagBuilding(obj: THREE.Object3D, locationId: string, interactables: THREE.Object3D[]) {
  obj.traverse((child) => {
    child.userData.locationId = locationId;
  });
  // Add an invisible click-proxy box computed from bounds later or tag main meshes
  interactables.push(obj);
}

function enableShadows(obj: THREE.Object3D, cast = true, receive = true) {
  obj.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      child.castShadow = cast;
      child.receiveShadow = receive;
    }
  });
}

function createHipRoof(
  width: number,
  depth: number,
  height: number,
  overhang: number,
  material: THREE.Material
): THREE.Mesh {
  const hw = width / 2 + overhang;
  const hd = depth / 2 + overhang;
  const ridgeHalf = Math.max(0.2, Math.abs(hw - hd));
  const isWide = hw >= hd;

  const r1: [number, number, number] = isWide ? [-ridgeHalf, height, 0] : [0, height, -ridgeHalf];
  const r2: [number, number, number] = isWide ? [ridgeHalf, height, 0] : [0, height, ridgeHalf];

  const c0: [number, number, number] = [-hw, 0, -hd];
  const c1: [number, number, number] = [hw, 0, -hd];
  const c2: [number, number, number] = [hw, 0, hd];
  const c3: [number, number, number] = [-hw, 0, hd];

  const verts = isWide
    ? [
        // Front slope (+Z)
        ...c3, ...c2, ...r2, ...c3, ...r2, ...r1,
        // Back slope (-Z)
        ...c1, ...c0, ...r1, ...c1, ...r1, ...r2,
        // Right hip (+X)
        ...c2, ...c1, ...r2,
        // Left hip (-X)
        ...c0, ...c3, ...r1,
        // Underside soffit
        ...c0, ...c1, ...c2, ...c0, ...c2, ...c3,
      ]
    : [
        // Right slope (+X)
        ...c2, ...c1, ...r1, ...c2, ...r1, ...r2,
        // Left slope (-X)
        ...c0, ...c3, ...r2, ...c0, ...r2, ...r1,
        // South hip (+Z)
        ...c3, ...c2, ...r2,
        // North hip (-Z)
        ...c1, ...c0, ...r1,
        // Underside soffit
        ...c0, ...c1, ...c2, ...c0, ...c2, ...c3,
      ];

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createGableRoof(
  width: number,
  depth: number,
  height: number,
  overhang: number,
  axis: 'x' | 'z',
  roofMat: THREE.Material,
  gableMat: THREE.Material
): THREE.Group {
  const group = new THREE.Group();
  const hw = width / 2 + overhang;
  const hd = depth / 2 + overhang;

  if (axis === 'x') {
    const shape = new THREE.Shape();
    shape.moveTo(-hd, 0);
    shape.lineTo(0, height);
    shape.lineTo(hd, 0);
    shape.closePath();

    const roofGeo = new THREE.ExtrudeGeometry(shape, {
      depth: hw * 2,
      bevelEnabled: false,
    });
    roofGeo.rotateY(Math.PI / 2);
    roofGeo.translate(-hw, 0, 0);
    const roofMesh = new THREE.Mesh(roofGeo, roofMat);
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;
    group.add(roofMesh);

    // Slight ridge cap beam
    const ridge = new THREE.Mesh(
      new THREE.BoxGeometry(hw * 2 + 0.15, 0.28, 0.42),
      gableMat
    );
    ridge.position.y = height + 0.04;
    group.add(ridge);
  } else {
    const shape = new THREE.Shape();
    shape.moveTo(-hw, 0);
    shape.lineTo(0, height);
    shape.lineTo(hw, 0);
    shape.closePath();

    const roofGeo = new THREE.ExtrudeGeometry(shape, {
      depth: hd * 2,
      bevelEnabled: false,
    });
    roofGeo.translate(0, 0, -hd);
    const roofMesh = new THREE.Mesh(roofGeo, roofMat);
    roofMesh.castShadow = true;
    roofMesh.receiveShadow = true;
    group.add(roofMesh);

    const ridge = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.28, hd * 2 + 0.15),
      gableMat
    );
    ridge.position.y = height + 0.04;
    group.add(ridge);
  }

  return group;
}

/**
 * อาคารเฉลิมพระเกียรติ (เดิมอาคาร 1): Light Pink 4-story Thai school building (North side facing South)
 */
function buildBuilding1(
  mats: CampusMaterials,
  anisotropy: number
): { group: THREE.Group; signTex: THREE.CanvasTexture; signMat: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();
  const w = 32;
  const d = 8.8;
  const floors = 4;
  const floorH = 3.15;
  const totalH = floors * floorH;

  // Concrete raised plinth
  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 0.7, d + 1.4), mats.concrete);
  base.position.y = 0.35;
  g.add(base);

  // Main pink building core
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, d), mats.pinkWall);
  body.position.y = 0.7 + totalH / 2;
  g.add(body);

  // Floor slabs, south balcony railings, columns & windows
  const colCount = 8;
  for (let f = 0; f < floors; f++) {
    const yFloor = 0.7 + f * floorH;

    // Horizontal trim band
    const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.28, d + 0.8), mats.whiteWall);
    slab.position.set(0, yFloor + floorH - 0.1, 0.2);
    g.add(slab);

    // Front (south) corridor parapet wall
    const parapet = new THREE.Mesh(
      new THREE.BoxGeometry(w + 0.2, 1.05, 0.3),
      f % 2 === 0 ? mats.pinkTrim : mats.whiteWall
    );
    parapet.position.set(0, yFloor + 0.52, d / 2 + 0.4);
    g.add(parapet);

    // Windows along front (south) and back (north)
    const winCount = 7;
    for (let i = 0; i < winCount; i++) {
      const wx = -w / 2 + 2.6 + i * ((w - 5.2) / (winCount - 1));
      const winFront = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.45, 0.16), mats.windowSchool);
      winFront.position.set(wx, yFloor + 1.85, d / 2 + 0.04);
      g.add(winFront);

      const winBack = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.35, 0.16), mats.windowSchool);
      winBack.position.set(wx, yFloor + 1.8, -d / 2 - 0.04);
      g.add(winBack);
    }
  }

  // Vertical columns framing the facade
  for (let i = 0; i < colCount; i++) {
    const cx = -w / 2 + 0.8 + i * ((w - 1.6) / (colCount - 1));
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.5, totalH, 0.55), mats.whiteWall);
    col.position.set(cx, 0.7 + totalH / 2, d / 2 + 0.32);
    g.add(col);
  }

  // Central entrance portico & stairs facing football field
  const portico = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.0, 2.5), mats.pinkTrim);
  portico.position.set(0, 4.1, d / 2 + 1.25);
  g.add(portico);
  for (const sx of [-2.6, 2.6]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.6, 3.8, 0.6), mats.whiteWall);
    p.position.set(sx, 2.1, d / 2 + 2.05);
    g.add(p);
  }
  const steps = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.4, 2.0), mats.concreteDark);
  steps.position.set(0, 0.2, d / 2 + 1.4);
  g.add(steps);

  // Thai facade name plaque: อาคารเฉลิมพระเกียรติ
  const signTex = createBuildingSignTexture(
    anisotropy,
    'อาคารเฉลิมพระเกียรติ',
    '#be185d',
    '#fde68a',
    '#ffffff'
  );
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.4,
    metalness: 0.08,
    emissive: 0xffe4d6,
    emissiveMap: signTex,
    emissiveIntensity: 0,
  });
  const signBoard = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 1.35), signMat);
  signBoard.position.set(0, 4.15, d / 2 + 2.52);
  g.add(signBoard);

  // Cute hip roof + eaves
  const roof = createHipRoof(w, d, 3.4, 1.1, mats.roofPinkBrown);
  roof.position.y = 0.7 + totalH;
  g.add(roof);

  // Small blue rooftop water tanks on west end
  for (const tx of [-12.8, -11.0]) {
    const tank = new THREE.Mesh(
      new THREE.CylinderGeometry(0.6, 0.6, 1.4, 12),
      mats.tealWall
    );
    tank.position.set(tx, 0.7 + totalH + 0.85, -2.2);
    g.add(tank);
  }

  enableShadows(g);
  g.position.set(-6, 0, -46.8);
  return { group: g, signTex, signMat };
}

/**
 * อาคาร 2: White 3-story building with terracotta roof (South edge running E-W)
 */
function buildBuilding2(mats: CampusMaterials): THREE.Group {
  const g = new THREE.Group();
  const w = 54;
  const d = 8.4;
  const floors = 3;
  const floorH = 3.05;
  const totalH = floors * floorH;

  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 1.0, 0.6, d + 1.2), mats.concrete);
  base.position.y = 0.3;
  g.add(base);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, d), mats.whiteWall);
  body.position.y = 0.6 + totalH / 2;
  g.add(body);

  for (let f = 0; f < floors; f++) {
    const yFloor = 0.6 + f * floorH;

    // Terracotta brick spandrel accent bands visible on both sides
    const spandrelS = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.95, 0.35), mats.terracottaPanel);
    spandrelS.position.set(0, yFloor + 0.55, d / 2 + 0.16);
    g.add(spandrelS);

    const spandrelN = new THREE.Mesh(new THREE.BoxGeometry(w + 0.25, 0.95, 0.35), mats.terracottaPanel);
    spandrelN.position.set(0, yFloor + 0.55, -d / 2 - 0.16);
    g.add(spandrelN);

    const ledge = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.24, d + 0.7), mats.whiteWall);
    ledge.position.set(0, yFloor + floorH - 0.08, 0);
    g.add(ledge);

    const winCount = 14;
    for (let i = 0; i < winCount; i++) {
      const wx = -w / 2 + 2.4 + i * ((w - 4.8) / (winCount - 1));
      const winS = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.35, 0.16), mats.windowSchool);
      winS.position.set(wx, yFloor + 1.85, d / 2 + 0.05);
      g.add(winS);

      const winN = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.35, 0.16), mats.windowSchool);
      winN.position.set(wx, yFloor + 1.85, -d / 2 - 0.05);
      g.add(winN);
    }
  }

  // Structural vertical white ribs
  for (let i = 0; i <= 12; i++) {
    const cx = -w / 2 + 0.8 + i * ((w - 1.6) / 12);
    for (const sz of [-d / 2 - 0.24, d / 2 + 0.24]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.45, totalH, 0.45), mats.whiteWall);
      col.position.set(cx, 0.6 + totalH / 2, sz);
      g.add(col);
    }
  }

  // Long terracotta hip roof
  const roof = createHipRoof(w, d, 3.25, 1.25, mats.roofTerracotta);
  roof.position.y = 0.6 + totalH;
  g.add(roof);

  enableShadows(g);
  g.position.set(-6, 0, 40.2);
  return g;
}

/**
 * อาคาร 3: Light Orange 3-story building running N-S with iconic bright red gable/hip roof
 */
function buildBuilding3(mats: CampusMaterials): THREE.Group {
  const g = new THREE.Group();
  const w = 9.0;
  const len = 46;
  const floors = 3;
  const floorH = 3.1;
  const totalH = floors * floorH;

  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.6, len + 1.0), mats.concrete);
  base.position.y = 0.3;
  g.add(base);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, totalH, len), mats.orangeWall);
  body.position.y = 0.6 + totalH / 2;
  g.add(body);

  for (let f = 0; f < floors; f++) {
    const yFloor = 0.6 + f * floorH;

    const slab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.75, 0.26, len + 0.5), mats.whiteWall);
    slab.position.set(0.15, yFloor + floorH - 0.08, 0);
    g.add(slab);

    // East balcony facing football field
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.0, len + 0.2), mats.orangeTrim);
    rail.position.set(w / 2 + 0.32, yFloor + 0.52, 0);
    g.add(rail);

    const winCount = 11;
    for (let i = 0; i < winCount; i++) {
      const wz = -len / 2 + 2.8 + i * ((len - 5.6) / (winCount - 1));
      const winE = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.4, 2.5), mats.windowSchool);
      winE.position.set(w / 2 + 0.04, yFloor + 1.85, wz);
      g.add(winE);

      const winW = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.4, 2.5), mats.windowSchool);
      winW.position.set(-w / 2 - 0.04, yFloor + 1.85, wz);
      g.add(winW);
    }
  }

  for (let i = 0; i <= 10; i++) {
    const cz = -len / 2 + 1.0 + i * ((len - 2.0) / 10);
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.5, totalH, 0.5), mats.whiteWall);
    col.position.set(w / 2 + 0.26, 0.6 + totalH / 2, cz);
    g.add(col);
  }

  // Iconic long red hip roof
  const roof = createHipRoof(w, len, 3.6, 1.35, mats.roofRed);
  roof.position.y = 0.6 + totalH;
  g.add(roof);

  enableShadows(g);
  g.position.set(-29, 0, 3);
  return g;
}

/**
 * โดมวชิรานุวัตร (Wachiranuwat Multipurpose Curved Red Dome)
 */
function buildDome(
  mats: CampusMaterials,
  anisotropy: number
): { group: THREE.Group; domeGlowMat: THREE.MeshBasicMaterial; courtTex: THREE.CanvasTexture } {
  const g = new THREE.Group();
  const w = 34;
  const d = 16.4;
  const wallH = 6.2;
  const archRise = 5.4;

  // Raised concrete pad
  const pad = new THREE.Mesh(new THREE.BoxGeometry(w + 1.6, 0.45, d + 1.6), mats.concrete);
  pad.position.y = 0.225;
  g.add(pad);

  // Multipurpose court floor inside the open dome
  const courtTex = createDomeCourtTexture(anisotropy);
  const courtMat = new THREE.MeshStandardMaterial({
    map: courtTex,
    roughness: 0.72,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const court = new THREE.Mesh(new THREE.PlaneGeometry(w - 1.5, d - 1.8), courtMat);
  court.rotation.x = -Math.PI / 2;
  court.position.y = 0.47;
  court.receiveShadow = true;
  g.add(court);

  // Perimeter steel columns
  const colPositionsX = [-w / 2 + 0.9, -w / 4, 0, w / 4, w / 2 - 0.9];
  for (const cx of colPositionsX) {
    for (const sz of [-d / 2 + 0.6, d / 2 - 0.6]) {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.65, wallH, 0.65), mats.steelWhite);
      col.position.set(cx, 0.45 + wallH / 2, sz);
      g.add(col);
      const foot = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 1.1), mats.concreteDark);
      foot.position.set(cx, 0.9, sz);
      g.add(foot);
    }
  }

  // Side tie beams along N & S
  for (const sz of [-d / 2 + 0.6, d / 2 - 0.6]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(w - 1.2, 0.5, 0.45), mats.steelWhite);
    beam.position.set(0, 0.45 + wallH - 0.2, sz);
    g.add(beam);
  }

  // Curved barrel-vault roof shell using ExtrudeGeometry along X
  const halfD = d / 2 + 0.8;
  const thickness = 0.55;
  const archShape = new THREE.Shape();
  const segs = 24;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const z = -halfD + t * (halfD * 2);
    const y = Math.sin(t * Math.PI) * archRise;
    if (i === 0) archShape.moveTo(z, y);
    else archShape.lineTo(z, y);
  }
  for (let i = segs; i >= 0; i--) {
    const t = i / segs;
    const z = -halfD + t * (halfD * 2);
    const y = Math.sin(t * Math.PI) * archRise - thickness;
    archShape.lineTo(z, y);
  }
  archShape.closePath();

  const roofGeo = new THREE.ExtrudeGeometry(archShape, {
    depth: w + 1.4,
    bevelEnabled: false,
  });
  roofGeo.rotateY(Math.PI / 2);
  roofGeo.translate(-(w + 1.4) / 2, 0.45 + wallH, 0);
  const roofMesh = new THREE.Mesh(roofGeo, mats.roofDomeRed);
  roofMesh.castShadow = true;
  roofMesh.receiveShadow = true;
  g.add(roofMesh);

  // Subtle decorative steel arch ribs under/across the dome ends
  for (const rx of colPositionsX) {
    const ribPoints: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const t = i / 14;
      ribPoints.push(
        new THREE.Vector3(
          rx,
          0.45 + wallH + Math.sin(t * Math.PI) * archRise - 0.65,
          -d / 2 + 0.5 + t * (d - 1.0)
        )
      );
    }
    const curve = new THREE.CatmullRomCurve3(ribPoints);
    const rib = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 18, 0.2, 6, false),
      mats.steelWhite
    );
    g.add(rib);
  }

  // Basketball hoops at east & west ends inside the dome
  for (const side of [-1, 1]) {
    const hoopX = side * (w / 2 - 2.6);
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.3, 0.32), mats.steelDark);
    pole.position.set(hoopX + side * 0.8, 0.45 + 1.65, 0);
    g.add(pole);
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.3, 1.9), mats.whiteWall);
    board.position.set(hoopX, 0.45 + 3.4, 0);
    g.add(board);
    const rim = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.04, 8, 14),
      mats.roofRed
    );
    rim.rotation.x = Math.PI / 2;
    rim.position.set(hoopX - side * 0.35, 0.45 + 3.05, 0);
    g.add(rim);
  }

  // Overhead dome floodlight fixtures (glow brightly at night!)
  const fixtureXs = [-10, 0, 10];
  const fixtureZs = [-3.6, 3.6];
  for (const fx of fixtureXs) {
    for (const fz of fixtureZs) {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.28, 0.85), mats.windowDomeLight);
      lamp.position.set(fx, 0.45 + wallH + 3.0, fz);
      g.add(lamp);
    }
  }

  // Soft interior glow plane visible under dome at night
  const domeGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffde91,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(w - 2.2, d - 2.2), domeGlowMat);
  glowPlane.rotation.x = -Math.PI / 2;
  glowPlane.position.y = 0.5;
  g.add(glowPlane);

  // Cute front nameplate banner facing north (toward football field)
  const banner = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.25, 0.26), mats.whiteWall);
  banner.position.set(0, 0.45 + wallH + 0.15, -d / 2 - 0.1);
  g.add(banner);
  const bannerTrim = new THREE.Mesh(new THREE.BoxGeometry(10.9, 1.5, 0.16), mats.gold);
  bannerTrim.position.set(0, 0.45 + wallH + 0.15, -d / 2 - 0.02);
  g.add(bannerTrim);

  enableShadows(g, true, true);
  glowPlane.castShadow = false;
  g.position.set(-2, 0, 19.8);
  return { group: g, domeGlowMat, courtTex };
}

/**
 * โรงอาหาร (Canteen / Cafeteria) — Wide teal/slate roof at NW corner
 */
function buildCanteen(mats: CampusMaterials): THREE.Group {
  const g = new THREE.Group();
  const w = 22;
  const d = 13.2;
  const h = 4.6;

  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 1.2, 0.5, d + 1.2), mats.concrete);
  base.position.y = 0.25;
  g.add(base);

  const lowerWall = new THREE.Mesh(new THREE.BoxGeometry(w, 2.5, d), mats.tealWall);
  lowerWall.position.y = 0.5 + 1.25;
  g.add(lowerWall);

  const upperBand = new THREE.Mesh(new THREE.BoxGeometry(w - 0.4, 2.1, d - 0.4), mats.creamWall);
  upperBand.position.y = 0.5 + 2.5 + 1.05;
  g.add(upperBand);

  // Long glowing window strip on east & south sides
  for (const sx of [-7.5, -2.5, 2.5, 7.5]) {
    const winS = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.35, 0.18), mats.windowSchool);
    winS.position.set(sx, 3.6, d / 2 - 0.14);
    g.add(winS);
    const winN = new THREE.Mesh(new THREE.BoxGeometry(3.6, 1.35, 0.18), mats.windowSchool);
    winN.position.set(sx, 3.6, -d / 2 + 0.14);
    g.add(winN);
  }
  const winE = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.45, 9.5), mats.windowSchool);
  winE.position.set(w / 2 - 0.12, 3.6, 0);
  g.add(winE);

  // Cute outdoor lunch tables along the south patio
  for (let i = 0; i < 4; i++) {
    const tx = -7 + i * 4.6;
    const tbl = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.65, 1.1), mats.wood);
    tbl.position.set(tx, 0.35, d / 2 + 1.8);
    g.add(tbl);
  }

  // Wide slate-teal gable roof
  const roof = createGableRoof(w, d, 3.1, 1.3, 'x', mats.roofTealSlate, mats.steelDark);
  roof.position.y = 0.5 + h;
  g.add(roof);

  // Raised roof ventilation monitor
  const vent = new THREE.Mesh(new THREE.BoxGeometry(w - 4, 0.85, 2.2), mats.steelWhite);
  vent.position.y = 0.5 + h + 2.8;
  g.add(vent);
  const ventCap = new THREE.Mesh(new THREE.BoxGeometry(w - 3.2, 0.28, 3.1), mats.roofTealSlate);
  ventCap.position.y = 0.5 + h + 3.32;
  g.add(ventCap);

  enableShadows(g);
  g.position.set(-41, 0, -30.5);
  return g;
}

/**
 * อาคารดนตรีและการงาน (Music & Career Arts Building) — Elongated wing between Canteen and อาคารเฉลิมพระเกียรติ
 */
function buildMusicBuilding(mats: CampusMaterials): THREE.Group {
  const g = new THREE.Group();
  const w = 22.8;
  const d = 7.6;
  const h = 6.2;

  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.5, d + 0.8), mats.concrete);
  base.position.y = 0.25;
  g.add(base);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.mintWall);
  body.position.y = 0.5 + h / 2;
  g.add(body);

  // Decorative white mid-band & vertical pilasters
  const midSlab = new THREE.Mesh(new THREE.BoxGeometry(w + 0.6, 0.28, d + 0.6), mats.whiteWall);
  midSlab.position.y = 3.65;
  g.add(midSlab);

  for (let i = 0; i <= 6; i++) {
    const px = -w / 2 + 0.6 + i * ((w - 1.2) / 6);
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.4, h, 0.42), mats.whiteWall);
    col.position.set(px, 0.5 + h / 2, d / 2 + 0.16);
    g.add(col);
  }

  for (let f = 0; f < 2; f++) {
    const wy = 2.0 + f * 3.1;
    for (let i = 0; i < 6; i++) {
      const wx = -w / 2 + 2.3 + i * ((w - 4.6) / 5);
      const winS = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 0.16), mats.windowSchool);
      winS.position.set(wx, wy, d / 2 + 0.04);
      g.add(winS);
      const winN = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.4, 0.16), mats.windowSchool);
      winN.position.set(wx, wy, -d / 2 - 0.04);
      g.add(winN);
    }
  }

  // Cute golden treble emblem accents on front facade
  for (const ex of [-5.2, 5.2]) {
    const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.22, 16), mats.gold);
    emblem.rotation.x = Math.PI / 2;
    emblem.position.set(ex, 6.0, d / 2 + 0.18);
    g.add(emblem);
  }

  const roof = createHipRoof(w, d, 2.75, 0.95, mats.roofBlueGray);
  roof.position.y = 0.5 + h;
  g.add(roof);

  enableShadows(g);
  g.position.set(-37.0, 0, -45.4);
  return g;
}

/**
 * อัฒจันทร์อาคารรวมใจ (Ruamjai Grandstand / Bleachers) — In front of Building 3 facing the Football Field
 */
function buildRuamjaiGrandstand(
  mats: CampusMaterials,
  anisotropy: number
): { group: THREE.Group; signTex: THREE.CanvasTexture; signMat: THREE.MeshStandardMaterial } {
  const g = new THREE.Group();
  const depth = 5.4; // X extent (back at -depth/2, front facing +X field)
  const length = 24.0; // Z extent along football sideline

  // Foundation slab
  const slab = new THREE.Mesh(new THREE.BoxGeometry(depth + 0.4, 0.35, length + 0.4), mats.concrete);
  slab.position.y = 0.175;
  g.add(slab);

  // 5 stepped bleacher seating tiers facing East (+X toward football field)
  const tierCount = 5;
  const tierDepth = (depth - 0.4) / tierCount;
  const tierStepH = 0.62;
  const seatPinkMat = mats.pinkTrim;
  const seatBlueMat = mats.roofBlueGray;

  for (let i = 0; i < tierCount; i++) {
    const tierH = (tierCount - i) * tierStepH;
    const tx = -depth / 2 + 0.2 + tierDepth * (i + 0.5);
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(tierDepth + 0.04, tierH, length),
      mats.whiteWall
    );
    block.position.set(tx, 0.35 + tierH / 2, 0);
    g.add(block);

    // Colorful school seat bench cap strip
    const bench = new THREE.Mesh(
      new THREE.BoxGeometry(tierDepth * 0.72, 0.16, length - 0.4),
      i % 2 === 0 ? seatBlueMat : seatPinkMat
    );
    bench.position.set(tx, 0.35 + tierH + 0.08, 0);
    g.add(bench);
  }

  // Side end concrete wing walls & handrails
  for (const sz of [-length / 2, length / 2]) {
    const endWall = new THREE.Mesh(
      new THREE.BoxGeometry(depth, 1.4, 0.34),
      mats.concrete
    );
    endWall.position.set(0, 1.05, sz);
    g.add(endWall);
  }

  // Back wall enclosing the rear behind top row
  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 5.2, length + 0.2),
    mats.creamWall
  );
  backWall.position.set(-depth / 2 + 0.16, 0.35 + 2.6, 0);
  g.add(backWall);

  // White steel roof support columns along back & side edges
  const colZs = [-length / 2 + 0.6, -length / 4, 0, length / 4, length / 2 - 0.6];
  for (const cz of colZs) {
    const colBack = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.16, 6.2, 8),
      mats.steelWhite
    );
    colBack.position.set(-depth / 2 + 0.35, 0.35 + 3.1, cz);
    g.add(colBack);

    const colFront = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.15, 5.3, 8),
      mats.steelWhite
    );
    colFront.position.set(depth / 2 - 0.55, 0.35 + 2.65, cz);
    g.add(colFront);
  }

  // Slanted canopy roof sheltering the bleachers (slight upward pitch toward field)
  const roofPanel = new THREE.Mesh(
    new THREE.BoxGeometry(depth + 1.2, 0.32, length + 1.0),
    mats.roofBlueGray
  );
  roofPanel.position.set(0.15, 6.25, 0);
  roofPanel.rotation.z = -0.14;
  g.add(roofPanel);

  // Subtle glowing under-canopy light bars at night
  for (const lz of [-7.5, 0, 7.5]) {
    const tube = new THREE.Mesh(
      new THREE.BoxGeometry(0.35, 0.14, 3.2),
      mats.windowDomeLight
    );
    tube.position.set(0.4, 5.95, lz);
    g.add(tube);
  }

  // Crisp fascia signboard along the front (+X) roof edge reading "อาคารรวมใจ"
  const signTex = createBuildingSignTexture(
    anisotropy,
    'อาคารรวมใจ',
    '#1d4ed8',
    '#f472b6',
    '#ffffff'
  );
  const signMat = new THREE.MeshStandardMaterial({
    map: signTex,
    roughness: 0.38,
    metalness: 0.08,
    emissive: 0xffe4d6,
    emissiveMap: signTex,
    emissiveIntensity: 0,
  });
  const fascia = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.35, 9.2), [
    signMat, // +X facing Football Field
    mats.steelWhite,
    mats.steelWhite,
    mats.steelWhite,
    mats.steelWhite,
    mats.steelWhite,
  ]);
  fascia.position.set(depth / 2 + 0.65, 6.18, 0);
  g.add(fascia);

  enableShadows(g);
  g.position.set(-19.4, 0, -8.5);
  return { group: g, signTex, signMat };
}

/**
 * ห้องปกครอง (Discipline Office) — Red roof pavilion separated cleanly from อาคารเฉลิมพระเกียรติ
 */
function buildDisciplineOffice(mats: CampusMaterials): THREE.Group {
  const g = new THREE.Group();
  const w = 8.2;
  const d = 5.8;
  const h = 3.4;

  const base = new THREE.Mesh(new THREE.BoxGeometry(w + 0.8, 0.5, d + 1.1), mats.concrete);
  base.position.y = 0.25;
  g.add(base);

  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.creamWall);
  body.position.y = 0.5 + h / 2;
  g.add(body);

  // Cute veranda columns on south side facing football field
  for (const cx of [-3.2, -1.05, 1.05, 3.2]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.34, h, 0.34), mats.whiteWall);
    col.position.set(cx, 0.5 + h / 2, d / 2 + 0.45);
    g.add(col);
  }

  for (const wx of [-2.4, 0, 2.4]) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.3, 0.16), mats.windowWarmHome);
    win.position.set(wx, 2.3, d / 2 + 0.04);
    g.add(win);
  }
  const winE = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.3, 2.4), mats.windowWarmHome);
  winE.position.set(w / 2 + 0.04, 2.3, 0);
  g.add(winE);

  const roof = createHipRoof(w, d + 0.7, 2.45, 0.85, mats.roofRed);
  roof.position.set(0, 0.5 + h, 0.2);
  g.add(roof);

  enableShadows(g);
  g.position.set(18.2, 0, -37.2);
  return g;
}

/**
 * ทางเดินหลังอาคาร 3 (Covered Yellow Walkway behind Building 3 — matches the aerial map's yellow roofs!)
 */
function buildWalkwayB3(mats: CampusMaterials): THREE.Group {
  const g = new THREE.Group();

  const makeCanopy = (x: number, z: number, cw: number, cl: number, ch = 3.2) => {
    const sub = new THREE.Group();
    // Raised concrete path
    const path = new THREE.Mesh(new THREE.BoxGeometry(cw, 0.18, cl), mats.concrete);
    path.position.y = 0.09;
    sub.add(path);

    // Steel posts along edges
    const zCount = Math.max(2, Math.floor(cl / 5) + 1);
    for (let i = 0; i < zCount; i++) {
      const pz = -cl / 2 + 0.6 + i * ((cl - 1.2) / Math.max(1, zCount - 1));
      for (const px of [-cw / 2 + 0.45, cw / 2 - 0.45]) {
        const post = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.12, ch, 8),
          mats.steelWhite
        );
        post.position.set(px, ch / 2, pz);
        sub.add(post);
      }
    }

    // Bright sunny-yellow pitched roof canopy
    const roof = createGableRoof(cw, cl, 0.95, 0.45, 'z', mats.roofYellow, mats.steelWhite);
    roof.position.y = ch;
    sub.add(roof);

    sub.position.set(x, 0, z);
    return sub;
  };

  // North segment behind upper half of Building 3
  g.add(makeCanopy(-37.8, -11.5, 4.4, 17));
  // Connecting horizontal wing stretching West (exact match to yellow L-roof in photo!)
  g.add(makeCanopy(-43.6, -4.5, 9.2, 5.2, 3.3));
  // South segment behind lower half of Building 3
  g.add(makeCanopy(-37.8, 12.0, 4.4, 19));

  enableShadows(g);
  return g;
}

/**
 * บ้านพักครู (Teacher Residences along the far western boundary behind Building 3)
 */
function buildTeacherHouses(mats: CampusMaterials): THREE.Group {
  const g = new THREE.Group();

  const houseSpecs = [
    { x: -47.5, z: -16.5, w: 6.4, d: 6.0, h: 3.1, wall: mats.creamWall, roof: mats.roofDarkBrown },
    { x: -47.5, z: -8.8, w: 6.2, d: 5.8, h: 3.0, wall: mats.whiteWall, roof: mats.roofTealSlate },
    { x: -47.8, z: 3.5, w: 6.6, d: 6.4, h: 3.2, wall: mats.creamWall, roof: mats.roofDarkBrown },
    { x: -47.6, z: 12.2, w: 6.4, d: 6.0, h: 3.0, wall: mats.mintWall, roof: mats.roofPinkBrown },
    { x: -47.5, z: 20.5, w: 6.0, d: 5.6, h: 2.9, wall: mats.whiteWall, roof: mats.roofDarkBrown },
  ];

  for (const s of houseSpecs) {
    const h = new THREE.Group();
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(s.w + 0.6, 0.35, s.d + 0.6), mats.concrete);
    plinth.position.y = 0.175;
    h.add(plinth);

    const body = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, s.d), s.wall);
    body.position.y = 0.35 + s.h / 2;
    h.add(body);

    const winE = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.15, 2.2), mats.windowWarmHome);
    winE.position.set(s.w / 2 + 0.04, 1.9, 0);
    h.add(winE);

    const winS = new THREE.Mesh(new THREE.BoxGeometry(2.0, 1.15, 0.14), mats.windowWarmHome);
    winS.position.set(0, 1.9, s.d / 2 + 0.04);
    h.add(winS);

    const roof = createHipRoof(s.w, s.d, 2.1, 0.85, s.roof);
    roof.position.y = 0.35 + s.h;
    h.add(roof);

    h.position.set(s.x, 0, s.z);
    g.add(h);
  }

  enableShadows(g);
  return g;
}

export function buildSchoolBuildings(
  mats: CampusMaterials,
  anisotropy: number
): BuiltSchoolBuildings {
  const group = new THREE.Group();
  const interactables: THREE.Object3D[] = [];
  const nightLights: THREE.PointLight[] = [];
  const signMaterials: THREE.MeshStandardMaterial[] = [];
  const signTextures: THREE.CanvasTexture[] = [];

  const { group: b1, signTex: b1Tex, signMat: b1Mat } = buildBuilding1(mats, anisotropy);
  signTextures.push(b1Tex);
  signMaterials.push(b1Mat);
  tagBuilding(b1, 'building-1', interactables);
  group.add(b1);

  const b2 = buildBuilding2(mats);
  tagBuilding(b2, 'building-2', interactables);
  group.add(b2);

  const b3 = buildBuilding3(mats);
  tagBuilding(b3, 'building-3', interactables);
  group.add(b3);

  const { group: ruamjai, signTex: rjTex, signMat: rjMat } = buildRuamjaiGrandstand(mats, anisotropy);
  signTextures.push(rjTex);
  signMaterials.push(rjMat);
  tagBuilding(ruamjai, 'ruamjai-stand', interactables);
  group.add(ruamjai);

  const { group: dome, domeGlowMat, courtTex } = buildDome(mats, anisotropy);
  tagBuilding(dome, 'dome', interactables);
  group.add(dome);

  const canteen = buildCanteen(mats);
  tagBuilding(canteen, 'canteen', interactables);
  group.add(canteen);

  const music = buildMusicBuilding(mats);
  tagBuilding(music, 'music-building', interactables);
  group.add(music);

  const discipline = buildDisciplineOffice(mats);
  tagBuilding(discipline, 'discipline-office', interactables);
  group.add(discipline);

  const walkway = buildWalkwayB3(mats);
  tagBuilding(walkway, 'walkway-b3', interactables);
  group.add(walkway);

  const teacherHouses = buildTeacherHouses(mats);
  tagBuilding(teacherHouses, 'teacher-houses', interactables);
  group.add(teacherHouses);

  // Subtle practical warm point lights for night drama (kept minimal: 4 lights total!)
  const addNightLight = (x: number, y: number, z: number, color: number, distance: number) => {
    const pl = new THREE.PointLight(color, 0, distance, 1.5);
    pl.position.set(x, y, z);
    pl.castShadow = false;
    group.add(pl);
    nightLights.push(pl);
  };

  addNightLight(-2, 8, 19.8, 0xffe29a, 34); // Inside Dome Wachiranuwat
  addNightLight(-6, 9, -38, 0xffd18c, 26); // อาคารเฉลิมพระเกียรติ courtyard
  addNightLight(-18, 6.5, -8.5, 0xffd18c, 22); // อัฒจันทร์อาคารรวมใจ
  addNightLight(-41, 6, -22, 0xffd394, 20); // Canteen patio

  return {
    group,
    interactables,
    nightLights,
    signMaterials,
    domeGlowMaterial: domeGlowMat,
    dispose: () => {
      courtTex.dispose();
      domeGlowMat.dispose();
      signTextures.forEach((t) => t.dispose());
      signMaterials.forEach((m) => m.dispose());
      group.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          (child as THREE.Mesh).geometry.dispose();
        }
      });
    },
  };
}
