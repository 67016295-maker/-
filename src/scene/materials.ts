import * as THREE from 'three';

export interface CampusMaterials {
  // Architectural walls
  pinkWall: THREE.MeshStandardMaterial;
  pinkTrim: THREE.MeshStandardMaterial;
  whiteWall: THREE.MeshStandardMaterial;
  creamWall: THREE.MeshStandardMaterial;
  orangeWall: THREE.MeshStandardMaterial;
  orangeTrim: THREE.MeshStandardMaterial;
  tealWall: THREE.MeshStandardMaterial;
  mintWall: THREE.MeshStandardMaterial;
  terracottaPanel: THREE.MeshStandardMaterial;
  concrete: THREE.MeshStandardMaterial;
  concreteDark: THREE.MeshStandardMaterial;
  fenceWall: THREE.MeshStandardMaterial;

  // Roofs
  roofRed: THREE.MeshStandardMaterial;
  roofDomeRed: THREE.MeshStandardMaterial;
  roofTerracotta: THREE.MeshStandardMaterial;
  roofPinkBrown: THREE.MeshStandardMaterial;
  roofTealSlate: THREE.MeshStandardMaterial;
  roofBlueGray: THREE.MeshStandardMaterial;
  roofYellow: THREE.MeshStandardMaterial;
  roofDarkBrown: THREE.MeshStandardMaterial;

  // Metals & Wood
  steelWhite: THREE.MeshStandardMaterial;
  steelDark: THREE.MeshStandardMaterial;
  gold: THREE.MeshStandardMaterial;
  wood: THREE.MeshStandardMaterial;
  woodDark: THREE.MeshStandardMaterial;

  // Dynamic Night-Responsive Emissive Materials
  windowSchool: THREE.MeshStandardMaterial;
  windowWarmHome: THREE.MeshStandardMaterial;
  windowDomeLight: THREE.MeshStandardMaterial;
  lampBulb: THREE.MeshStandardMaterial;
  carHeadlight: THREE.MeshStandardMaterial;
  signBacklight: THREE.MeshStandardMaterial;

  dispose: () => void;
}

export function createCampusMaterials(): CampusMaterials {
  const mat = (params: THREE.MeshStandardMaterialParameters) =>
    new THREE.MeshStandardMaterial(params);

  const materials: Omit<CampusMaterials, 'dispose'> = {
    pinkWall: mat({ color: 0xf7b9cb, roughness: 0.78, metalness: 0.04 }),
    pinkTrim: mat({ color: 0xe88ca9, roughness: 0.68, metalness: 0.05 }),
    whiteWall: mat({ color: 0xf6f3ee, roughness: 0.75, metalness: 0.03 }),
    creamWall: mat({ color: 0xf3ead8, roughness: 0.8, metalness: 0.03 }),
    orangeWall: mat({ color: 0xf7be84, roughness: 0.78, metalness: 0.04 }),
    orangeTrim: mat({ color: 0xe49754, roughness: 0.68, metalness: 0.05 }),
    tealWall: mat({ color: 0x62b0c2, roughness: 0.72, metalness: 0.06 }),
    mintWall: mat({ color: 0xaad9cf, roughness: 0.76, metalness: 0.04 }),
    terracottaPanel: mat({ color: 0xc97355, roughness: 0.82, metalness: 0.04 }),
    concrete: mat({ color: 0xd9d4cb, roughness: 0.9, metalness: 0.02 }),
    concreteDark: mat({ color: 0x9fa6af, roughness: 0.88, metalness: 0.05 }),
    fenceWall: mat({ color: 0xefe9de, roughness: 0.84, metalness: 0.02 }),

    roofRed: mat({ color: 0xc84b42, roughness: 0.56, metalness: 0.14 }),
    roofDomeRed: mat({ color: 0xd04f44, roughness: 0.48, metalness: 0.22 }),
    roofTerracotta: mat({ color: 0xb55642, roughness: 0.66, metalness: 0.08 }),
    roofPinkBrown: mat({ color: 0x8f6b64, roughness: 0.68, metalness: 0.1 }),
    roofTealSlate: mat({ color: 0x4b6370, roughness: 0.52, metalness: 0.2 }),
    roofBlueGray: mat({ color: 0x5c7c99, roughness: 0.52, metalness: 0.2 }),
    roofYellow: mat({ color: 0xf2c94c, roughness: 0.46, metalness: 0.18 }),
    roofDarkBrown: mat({ color: 0x6b5246, roughness: 0.72, metalness: 0.06 }),

    steelWhite: mat({ color: 0xedf1f5, roughness: 0.36, metalness: 0.55 }),
    steelDark: mat({ color: 0x3b4654, roughness: 0.4, metalness: 0.65 }),
    gold: mat({ color: 0xe6b43d, roughness: 0.28, metalness: 0.85 }),
    wood: mat({ color: 0x9d6b43, roughness: 0.86, metalness: 0.02 }),
    woodDark: mat({ color: 0x6e472b, roughness: 0.9, metalness: 0.02 }),

    windowSchool: mat({
      color: 0x7cb8d8,
      roughness: 0.18,
      metalness: 0.35,
      emissive: 0xffd27a,
      emissiveIntensity: 0,
    }),
    windowWarmHome: mat({
      color: 0x6d99b8,
      roughness: 0.22,
      metalness: 0.25,
      emissive: 0xffba5c,
      emissiveIntensity: 0,
    }),
    windowDomeLight: mat({
      color: 0xf8fafc,
      roughness: 0.25,
      metalness: 0.2,
      emissive: 0xfff0c4,
      emissiveIntensity: 0,
    }),
    lampBulb: mat({
      color: 0xfff7e0,
      roughness: 0.2,
      metalness: 0.1,
      emissive: 0xffd470,
      emissiveIntensity: 0.08,
    }),
    carHeadlight: mat({
      color: 0xffffff,
      roughness: 0.15,
      metalness: 0.1,
      emissive: 0xfff6d1,
      emissiveIntensity: 0.15,
    }),
    signBacklight: mat({
      color: 0xffffff,
      roughness: 0.48,
      metalness: 0.05,
      emissive: 0xffeed6,
      emissiveIntensity: 0,
    }),
  };

  return {
    ...materials,
    dispose: () => {
      Object.values(materials).forEach((m) => m.dispose());
    },
  };
}
