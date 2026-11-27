import * as THREE from 'three';
import {
  createAjrakTexture,
  createAsphaltTexture,
  createSandstoneTexture,
  createTruckArtTexture,
} from './textures';
import {
  ELEVATED_PLATFORMS,
  groundHeightAt,
  INITIAL_INTERACTABLES,
  NPCS,
  WALKABLE_STAIRS,
  WORLD_HALF_SIZE,
} from './worldData';
import {
  ArticulatedCharacter,
  createArticulatedCharacter,
} from './characterRig';
import { createPakistaniVehicle, VehicleInstance } from './vehicles';

export interface ColliderCircle {
  x: number;
  z: number;
  radius: number;
  maxBlockY?: number;
}

export interface InteractableVisual {
  id: string;
  group: THREE.Group;
  beacon: THREE.Mesh;
  sproutGroup?: THREE.Group;
  flameLight?: THREE.PointLight;
  flameMesh?: THREE.Mesh;
}

export interface BuiltWorld {
  colliders: ColliderCircle[];
  npcRigs: Map<string, ArticulatedCharacter>;
  vehicles: VehicleInstance[];
  interactableVisuals: Map<string, InteractableVisual>;
  seaWater: THREE.Mesh;
  riverWater: THREE.Mesh;
  textures: THREE.Texture[];
  plantedTreeGroup: THREE.Group;
  spawnCommunityTree: (index: number) => void;
}

export function buildPakistanWorld(
  scene: THREE.Scene,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
  shadowTex: THREE.Texture,
): BuiltWorld {
  const colliders: ColliderCircle[] = [];
  const textures: THREE.Texture[] = [];

  const truckArtTex = createTruckArtTexture(maxAnisotropy);
  const ajrakTex = createAjrakTexture(maxAnisotropy);
  const sandstoneTex = createSandstoneTexture(maxAnisotropy);
  const asphaltTex = createAsphaltTexture(maxAnisotropy);
  textures.push(truckArtTex, ajrakTex, sandstoneTex, asphaltTex);

  // 1. CONTINUOUS VERTEX-COLORED TERRAIN
  const terrainSize = WORLD_HALF_SIZE * 2;
  const segs = 136;
  const terrainGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs);
  terrainGeo.rotateX(-Math.PI / 2);

  const pos = terrainGeo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    const vy = groundHeightAt(vx, vz);
    pos.setY(i, vy);

    // Regional biome coloring
    if (vz < -50) {
      // KPK & Karakoram: snow peaks above y=12, alpine pine green below
      if (vy > 12) c.setHex(0xf1f5f9);
      else if (vy > 6.5) c.setHex(0x64748b);
      else c.setHex(0x2d5a3c);
    } else if (vz > 105) {
      // Sindh coast: warm golden beach sand
      c.setHex(0xdcc292);
    } else if (vx < -55) {
      // Balochistan: warm sandstone & desert ochre
      c.setHex(vy > 4 ? 0xb47b48 : 0xc89a64);
    } else if (vx > 55) {
      // Indus Agricultural Village: fertile emerald & mustard meadow
      const patch = Math.sin(vx * 0.14) * Math.cos(vz * 0.14);
      c.setHex(patch > 0.2 ? 0x65a30d : 0x4d7c0f);
    } else {
      // Islamabad & Punjab plains: lush parkland green
      c.setHex(0x3f7d44);
    }

    // Subtle organic variation
    const n = (Math.sin(vx * 0.31 + vz * 0.27) * 0.5 + 0.5) * 0.06;
    colors[i * 3] = Math.min(1, c.r + n);
    colors[i * 3 + 1] = Math.min(1, c.g + n);
    colors[i * 3 + 2] = Math.min(1, c.b + n);
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.92,
    metalness: 0.02,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  scene.add(terrainMesh);

  // 2. GRAND TRUNK ROAD & HERITAGE PLAZA PAVING
  const roadMat = new THREE.MeshStandardMaterial({
    map: asphaltTex,
    roughness: 0.85,
    metalness: 0.04,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  // North-South Highway
  const nsRoad = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 226), roadMat);
  nsRoad.rotation.x = -Math.PI / 2;
  nsRoad.position.set(0, 0.25, 0);
  nsRoad.receiveShadow = true;
  scene.add(nsRoad);

  // East-West Highway
  const ewAsphalt = asphaltTex.clone();
  ewAsphalt.needsUpdate = true;
  ewAsphalt.repeat.set(1, 24);
  textures.push(ewAsphalt);
  const ewRoadMat = roadMat.clone();
  ewRoadMat.map = ewAsphalt;
  const ewRoad = new THREE.Mesh(new THREE.PlaneGeometry(8.5, 224), ewRoadMat);
  ewRoad.rotation.x = -Math.PI / 2;
  ewRoad.rotation.z = Math.PI / 2;
  ewRoad.position.set(0, 0.26, 12);
  ewRoad.receiveShadow = true;
  scene.add(ewRoad);

  // Lahore Heritage Plaza Marble/Sandstone Courtyard
  const plazaMat = new THREE.MeshStandardMaterial({
    map: sandstoneTex,
    roughness: 0.72,
    metalness: 0.05,
  });
  const plazaDisc = new THREE.Mesh(new THREE.CylinderGeometry(20, 20.4, 0.14, 36), plazaMat);
  plazaDisc.position.set(0, 0.22, -4);
  plazaDisc.receiveShadow = true;
  scene.add(plazaDisc);

  // 3. ARABIAN SEA & NORTHERN GLACIAL RIVER + WOODEN BRIDGE
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x0e7490,
    roughness: 0.14,
    metalness: 0.15,
    clearcoat: 0.8,
    transparent: true,
    opacity: 0.88,
  });

  const seaWater = new THREE.Mesh(new THREE.PlaneGeometry(420, 120, 24, 12), waterMat);
  seaWater.rotation.x = -Math.PI / 2;
  seaWater.position.set(0, -0.55, 182);
  scene.add(seaWater);

  const riverWater = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 18, 18, 4),
    waterMat.clone(),
  );
  riverWater.rotation.x = -Math.PI / 2;
  riverWater.position.set(0, 0.65, -96);
  scene.add(riverWater);

  // Wooden Suspension Bridge across Northern River (x = 0, z = -96)
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.85 });
  const bridgeGroup = new THREE.Group();
  bridgeGroup.position.set(0, 2.25, -96);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(7.6, 0.25, 22), woodMat);
  deck.castShadow = true;
  deck.receiveShadow = true;
  bridgeGroup.add(deck);
  for (let i = -9; i <= 9; i += 4.5) {
    const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 1.5, 8), woodMat);
    postL.position.set(-3.6, 0.75, i);
    const postR = postL.clone();
    postR.position.x = 3.6;
    bridgeGroup.add(postL, postR);
  }
  const railL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 22), woodMat);
  railL.position.set(-3.6, 1.35, 0);
  const railR = railL.clone();
  railR.position.x = 3.6;
  bridgeGroup.add(railL, railR);
  scene.add(bridgeGroup);

  // 4. ICONIC PAKISTANI LANDMARKS (Composite 3-12 Part PBR Groups)
  const whiteMarble = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.35,
    metalness: 0.08,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.28,
    metalness: 0.82,
  });
  const redSandstone = new THREE.MeshStandardMaterial({
    map: sandstoneTex,
    roughness: 0.7,
    metalness: 0.04,
  });

  // A. MINAR-E-PAKISTAN (at 0, -24)
  {
    const minar = new THREE.Group();
    minar.position.set(0, groundHeightAt(0, -24), -24);

    // Tiered octagonal base
    const base1 = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 7.8, 0.8, 8), redSandstone);
    base1.position.y = 0.4;
    base1.receiveShadow = true;
    minar.add(base1);

    const base2 = new THREE.Mesh(new THREE.CylinderGeometry(5.2, 5.8, 0.9, 8), whiteMarble);
    base2.position.y = 1.25;
    base2.castShadow = true;
    minar.add(base2);

    // 5 Petalled flower base ribs
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      const petal = new THREE.Mesh(new THREE.BoxGeometry(1.6, 4.2, 0.8), whiteMarble);
      petal.position.set(Math.cos(a) * 2.4, 3.3, Math.sin(a) * 2.4);
      petal.rotation.y = -a + Math.PI / 2;
      petal.rotation.x = 0.32;
      petal.castShadow = true;
      minar.add(petal);
    }

    // Fluted soaring shaft
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.85, 15.5, 12), whiteMarble);
    shaft.position.y = 10.6;
    shaft.castShadow = true;
    minar.add(shaft);

    // Viewing gallery ring
    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 1.7, 0.8, 12), redSandstone);
    gallery.position.y = 15.6;
    minar.add(gallery);

    // Brass dome & spire finial
    const dome = new THREE.Mesh(new THREE.SphereGeometry(1.15, 16, 12), brassMat);
    dome.position.y = 18.7;
    const spire = new THREE.Mesh(new THREE.ConeGeometry(0.18, 2.2, 10), brassMat);
    spire.position.y = 20.4;
    minar.add(dome, spire);

    scene.add(minar);
    // Only inner spire shaft blocks walking; outer marble terrace is walkable via South Stairwell
    colliders.push({ x: 0, z: -24, radius: 2.4 });
  }

  // B. MUGHAL SANDSTONE ARCHWAY & CHAI DHABA (Lahore Quarter)
  {
    const archGroup = new THREE.Group();
    archGroup.position.set(-16, groundHeightAt(-16, -2), -2);
    archGroup.rotation.y = Math.PI / 4;

    const pillarL = new THREE.Mesh(new THREE.BoxGeometry(1.4, 6.2, 1.6), redSandstone);
    pillarL.position.set(-2.4, 3.1, 0);
    pillarL.castShadow = true;
    const pillarR = pillarL.clone();
    pillarR.position.x = 2.4;

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(6.6, 1.6, 1.8), redSandstone);
    lintel.position.set(0, 6.4, 0);
    lintel.castShadow = true;

    const chhatri = new THREE.Mesh(new THREE.SphereGeometry(1.05, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), whiteMarble);
    chhatri.position.set(0, 7.2, 0);
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.8, 8), brassMat);
    finial.position.set(0, 8.5, 0);

    archGroup.add(pillarL, pillarR, lintel, chhatri, finial);
    scene.add(archGroup);
    colliders.push({ x: -17.7, z: -3.7, radius: 1.5 });
    colliders.push({ x: -14.3, z: -0.3, radius: 1.5 });

    // Cozy Chai Dhaba Pavilion at (-16, 15)
    const dhaba = new THREE.Group();
    dhaba.position.set(-16, groundHeightAt(-16, 15), 15);
    const dhabaFloor = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.3, 5.4), redSandstone);
    dhabaFloor.position.y = 0.15;
    const dhabaRoof = new THREE.Mesh(
      new THREE.BoxGeometry(7.6, 0.35, 5.8),
      new THREE.MeshStandardMaterial({ map: truckArtTex, roughness: 0.6 }),
    );
    dhabaRoof.position.y = 3.2;
    dhabaRoof.castShadow = true;
    dhaba.add(dhabaFloor, dhabaRoof);
    [[-3.2, -2.2], [3.2, -2.2], [-3.2, 2.2], [3.2, 2.2]].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.0, 8), woodMat);
      p.position.set(px, 1.65, pz);
      dhaba.add(p);
    });
    // Traditional charpai / tea counter
    const counter = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.95, 1.0), woodMat);
    counter.position.set(0, 0.78, -1.2);
    const samovar = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 0.7, 12), brassMat);
    samovar.position.set(0.5, 1.6, -1.2);
    dhaba.add(counter, samovar);
    scene.add(dhaba);
    colliders.push({ x: -16, z: 15, radius: 3.5 });
  }

  // C. LAHORE FRIENDSHIP CRICKET PITCH (at x=28, z=17)
  {
    const cricketGroup = new THREE.Group();
    cricketGroup.position.set(28, groundHeightAt(28, 17) + 0.04, 17);
    const turf = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 18),
      new THREE.MeshStandardMaterial({ color: 0xd6b782, roughness: 0.95 }),
    );
    turf.rotation.x = -Math.PI / 2;
    cricketGroup.add(turf);

    const makeStumps = (sz: number) => {
      for (let i = -1; i <= 1; i++) {
        const stump = new THREE.Mesh(
          new THREE.CylinderGeometry(0.035, 0.035, 0.85, 8),
          new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.6 }),
        );
        stump.position.set(i * 0.12, 0.425, sz);
        cricketGroup.add(stump);
      }
    };
    makeStumps(7.2);
    makeStumps(-7.2);
    scene.add(cricketGroup);
  }

  // D. KPK GANDHARA STUPA & MOUNTAIN TIMBER HOUSES
  {
    const stupa = new THREE.Group();
    stupa.position.set(14, groundHeightAt(14, -84), -84);
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.85 });
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(6.2, 1.4, 6.2), stoneMat);
    plinth.position.y = 0.7;
    const drum = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.6, 1.8, 18), stoneMat);
    drum.position.y = 2.3;
    const dome = new THREE.Mesh(new THREE.SphereGeometry(2.3, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), stoneMat);
    dome.position.y = 3.2;
    stupa.add(plinth, drum, dome);
    scene.add(stupa);
    // Inner drum blocks walking, while outer plinth terrace (topY = 3.65) is walkable via stone stairwell
    colliders.push({ x: 14, z: -84, radius: 2.5 });

    // Timber mountain cottage
    const cottage = new THREE.Group();
    cottage.position.set(-14, groundHeightAt(-14, -76), -76);
    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(6.4, 3.2, 5.2),
      new THREE.MeshStandardMaterial({ color: 0xd6d3d1, roughness: 0.88 }),
    );
    walls.position.y = 1.6;
    walls.castShadow = true;
    const pitchedRoof = new THREE.Mesh(
      new THREE.ConeGeometry(5.2, 2.2, 4),
      new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.7 }),
    );
    pitchedRoof.rotation.y = Math.PI / 4;
    pitchedRoof.position.y = 4.2;
    cottage.add(walls, pitchedRoof);
    scene.add(cottage);
    colliders.push({ x: -14, z: -76, radius: 3.8 });
  }

  // E. INDUS AGRICULTURAL VILLAGE (x=88, z=12)
  {
    // Community Schoolhouse with Pakistan Crescent Flag & Solar Panels
    const school = new THREE.Group();
    school.position.set(98, groundHeightAt(98, 26), 26);
    const wallMat = new THREE.MeshStandardMaterial({ color: 0xfef9c3, roughness: 0.82 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(9.2, 3.6, 6.4), wallMat);
    body.position.y = 1.8;
    body.castShadow = true;
    const roofTrim = new THREE.Mesh(
      new THREE.BoxGeometry(9.6, 0.4, 6.8),
      new THREE.MeshStandardMaterial({ color: 0x047857, roughness: 0.65 }),
    );
    roofTrim.position.y = 3.8;
    // Solar panel array on roof
    const solar = new THREE.Mesh(
      new THREE.BoxGeometry(3.6, 0.1, 2.2),
      new THREE.MeshStandardMaterial({ color: 0x1e3a8a, roughness: 0.2, metalness: 0.7 }),
    );
    solar.position.set(-1.6, 4.25, 0);
    solar.rotation.x = 0.35;
    // Flagpole
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.08, 6.4, 8),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.7, roughness: 0.3 }),
    );
    pole.position.set(5.4, 3.2, 3.4);
    const flag = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 1.1, 0.05),
      new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.6 }),
    );
    flag.position.set(6.3, 5.7, 3.4);
    const flagWhite = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 1.1, 0.06),
      whiteMarble,
    );
    flagWhite.position.set(5.65, 5.7, 3.4);
    school.add(body, roofTrim, solar, pole, flag, flagWhite);
    scene.add(school);
    // School walls block at ground level, but once climbed via stairwell (y >= 4.0) rooftop is walkable!
    colliders.push({ x: 98, z: 26, radius: 3.6, maxBlockY: 4.0 });

    // Golden mustard crop rows
    const cropMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.9 });
    for (let r = 0; r < 5; r++) {
      const row = new THREE.Mesh(new THREE.BoxGeometry(14, 0.7, 1.2), cropMat);
      row.position.set(84, groundHeightAt(84, -8 + r * 3) + 0.35, -8 + r * 3);
      scene.add(row);
    }
  }

  // F. SINDH COAST: AJRAK PAVILION, LIGHTHOUSE & WOODEN DHOW BOAT
  {
    const ajrakPavilion = new THREE.Group();
    ajrakPavilion.position.set(-10, groundHeightAt(-10, 108), 108);
    const ajrakMat = new THREE.MeshStandardMaterial({ map: ajrakTex, roughness: 0.75 });
    const base = new THREE.Mesh(new THREE.CylinderGeometry(4.8, 5.2, 0.4, 8), redSandstone);
    base.position.y = 0.2;
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(5.2, 2.2, 8), ajrakMat);
    canopy.position.y = 4.4;
    canopy.castShadow = true;
    ajrakPavilion.add(base, canopy);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 3.4, 8), woodMat);
      p.position.set(Math.cos(a) * 4.1, 1.9, Math.sin(a) * 4.1);
      ajrakPavilion.add(p);
    }
    scene.add(ajrakPavilion);
    colliders.push({ x: -10, z: 108, radius: 4.6 });

    // Coastal Lighthouse (x = 24, z = 118)
    const lh = new THREE.Group();
    lh.position.set(24, groundHeightAt(24, 118), 118);
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 2.1, 12, 16), whiteMarble);
    tower.position.y = 6;
    tower.castShadow = true;
    const stripe = new THREE.Mesh(
      new THREE.CylinderGeometry(1.55, 1.75, 2.6, 16),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 }),
    );
    stripe.position.y = 7.5;
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(1.1, 1.1, 1.4, 12),
      new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 0.9,
      }),
    );
    lantern.position.y = 12.7;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(1.4, 1.4, 12), brassMat);
    cap.position.y = 14.0;
    lh.add(tower, stripe, lantern, cap);
    scene.add(lh);
    colliders.push({ x: 24, z: 118, radius: 2.5 });

    // Wooden Fishing Dhow Boat anchored gently near shore (x = -8, z = 138)
    const dhow = new THREE.Group();
    dhow.position.set(-8, -0.3, 138);
    dhow.rotation.y = 0.45;
    const hull = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 7.2), woodMat);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 6.2, 8), woodMat);
    mast.position.y = 3.2;
    const sail = new THREE.Mesh(
      new THREE.PlaneGeometry(3.8, 4.4),
      new THREE.MeshStandardMaterial({ color: 0xfef3c7, side: THREE.DoubleSide, roughness: 0.85 }),
    );
    sail.position.set(0, 3.4, -0.2);
    sail.rotation.y = 0.25;
    dhow.add(hull, mast, sail);
    scene.add(dhow);
  }

  // G. BALOCHISTAN HINGOL SANDSTONE ARCH & OASIS (x = -104, z = 16)
  {
    const sandstoneRockMat = new THREE.MeshStandardMaterial({
      color: 0xc27844,
      roughness: 0.9,
      metalness: 0.04,
    });
    const canyonArch = new THREE.Group();
    canyonArch.position.set(-116, groundHeightAt(-116, 16), 16);

    const legL = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.4, 11, 9), sandstoneRockMat);
    legL.position.set(0, 5.5, -7);
    legL.castShadow = true;
    const legR = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 3.2, 11, 9), sandstoneRockMat);
    legR.position.set(0, 5.5, 7);
    legR.castShadow = true;
    const span = new THREE.Mesh(new THREE.BoxGeometry(4.4, 3.2, 17.5), sandstoneRockMat);
    span.position.set(0, 11.4, 0);
    span.castShadow = true;
    canyonArch.add(legL, legR, span);
    scene.add(canyonArch);
    colliders.push({ x: -116, z: 9, radius: 3.4 });
    colliders.push({ x: -116, z: 23, radius: 3.4 });
  }

  // 4B. WALKABLE ELEVATED TERRACES & 3D STAIRWELLS
  {
    const stoneStepMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.85 });
    const plasterStepMat = new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 });
    const railMat = new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 });

    // Build Elevated Lookout Platforms (Lahore Watchtower, Sindh Deck, Balochistan Mesa)
    const buildElevatedBoxDeck = (
      cx: number,
      cz: number,
      halfW: number,
      halfD: number,
      topY: number,
      mat: THREE.Material,
    ) => {
      const baseG = groundHeightAt(cx, cz);
      const height = Math.max(0.5, topY - baseG);
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(halfW * 2, height, halfD * 2),
        mat,
      );
      block.position.set(cx, baseG + height / 2, cz);
      block.castShadow = true;
      block.receiveShadow = true;
      scene.add(block);
      // Block from sides when on ground, allow walking freely on top!
      colliders.push({ x: cx, z: cz, radius: Math.min(halfW, halfD) * 0.9, maxBlockY: topY - 0.55 });
    };

    const lahoreDeck = ELEVATED_PLATFORMS.find((p) => p.id === 'plat_lahore_tower');
    if (lahoreDeck) {
      buildElevatedBoxDeck(
        lahoreDeck.cx,
        lahoreDeck.cz,
        lahoreDeck.halfW,
        lahoreDeck.halfD,
        lahoreDeck.topY,
        redSandstone,
      );
    }

    const sindhDeck = ELEVATED_PLATFORMS.find((p) => p.id === 'plat_sindh_deck');
    if (sindhDeck) {
      buildElevatedBoxDeck(
        sindhDeck.cx,
        sindhDeck.cz,
        sindhDeck.halfW,
        sindhDeck.halfD,
        sindhDeck.topY,
        woodMat,
      );
    }

    const balochDeck = ELEVATED_PLATFORMS.find((p) => p.id === 'plat_baloch_ridge');
    if (balochDeck) {
      buildElevatedBoxDeck(
        balochDeck.cx,
        balochDeck.cz,
        balochDeck.halfW,
        balochDeck.halfD,
        balochDeck.topY,
        new THREE.MeshStandardMaterial({ color: 0xc27844, roughness: 0.9 }),
      );
    }

    // Build Physical 3D Staircases with Steps & Handrails
    WALKABLE_STAIRS.forEach((s) => {
      const stairGroup = new THREE.Group();
      const dx = s.x2 - s.x1;
      const dz = s.z2 - s.z1;
      const dy = s.y2 - s.y1;
      const horizLen = Math.hypot(dx, dz);
      const yaw = Math.atan2(dx, dz);

      stairGroup.position.set(s.x1, s.y1, s.z1);
      stairGroup.rotation.y = yaw;

      const mat =
        s.materialKind === 'sandstone'
          ? redSandstone
          : s.materialKind === 'wood'
            ? woodMat
            : s.materialKind === 'plaster'
              ? plasterStepMat
              : stoneStepMat;

      const stepDepth = horizLen / s.steps;
      const stepRise = dy / s.steps;

      for (let i = 0; i < s.steps; i++) {
        const stepH = stepRise * (i + 1);
        const stepMesh = new THREE.Mesh(
          new THREE.BoxGeometry(s.width, stepH, stepDepth + 0.04),
          mat,
        );
        stepMesh.position.set(0, stepH / 2, stepDepth * (i + 0.5));
        stepMesh.castShadow = true;
        stepMesh.receiveShadow = true;
        stairGroup.add(stepMesh);
      }

      // Sloped Left & Right Handrails along the stairwell
      const slopeLen = Math.hypot(horizLen, dy);
      const slopeAngle = Math.atan2(dy, horizLen);
      [-s.width / 2 + 0.08, s.width / 2 - 0.08].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, slopeLen), railMat);
        rail.position.set(rx, dy / 2 + 0.85, horizLen / 2);
        rail.rotation.x = -slopeAngle;
        stairGroup.add(rail);

        const postBot = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), railMat);
        postBot.position.set(rx, 0.45, 0.1);
        const postTop = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.9, 6), railMat);
        postTop.position.set(rx, dy + 0.45, horizLen - 0.1);
        stairGroup.add(postBot, postTop);
      });

      scene.add(stairGroup);
    });
  }

  // 5. INSTANCED FOLIAGE & BOULDERS (Zero draw-call bloat)
  const buildTrees = () => {
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.28, 2.4, 7);
    trunkGeo.translate(0, 1.2, 0);
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4033, roughness: 0.9 });

    const pineConeGeo = new THREE.ConeGeometry(1.55, 4.4, 8);
    pineConeGeo.translate(0, 4.1, 0);
    const pineMat = new THREE.MeshStandardMaterial({ color: 0x1e5631, roughness: 0.85 });

    const leafCrownGeo = new THREE.DodecahedronGeometry(1.8, 1);
    leafCrownGeo.translate(0, 3.6, 0);
    const leafMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.82 });

    const pinePositions: { x: number; z: number; s: number; tint: number }[] = [];
    const broadPositions: { x: number; z: number; s: number; tint: number }[] = [];

    // Deterministic scatter so scenes are consistent and lush
    for (let i = 0; i < 160; i++) {
      const rx = Math.sin(i * 12.9898) * 158;
      const rz = Math.cos(i * 78.233) * 145;
      // Avoid roads & central plazas
      if (Math.abs(rx) < 8 || Math.abs(rz - 12) < 8) continue;
      if (Math.hypot(rx, rz) < 30) continue;
      if (rz > 112) continue; // Keep sea clear

      const scale = 0.85 + ((i * 37) % 30) / 100;
      const tint = 0.88 + ((i * 19) % 24) / 100;
      if (rz < -42) {
        pinePositions.push({ x: rx, z: rz, s: scale, tint });
      } else {
        broadPositions.push({ x: rx, z: rz, s: scale, tint });
      }
    }

    const dummy = new THREE.Object3D();
    const color = new THREE.Color();

    const makeForestInstances = (
      items: { x: number; z: number; s: number; tint: number }[],
      crownGeo: THREE.BufferGeometry,
      crownMat: THREE.Material,
      baseHex: number,
    ) => {
      if (items.length === 0) return;
      const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, items.length);
      const crowns = new THREE.InstancedMesh(crownGeo, crownMat, items.length);
      trunks.castShadow = !isSoftwareGl;
      crowns.castShadow = !isSoftwareGl;

      items.forEach((it, idx) => {
        const y = groundHeightAt(it.x, it.z);
        dummy.position.set(it.x, y, it.z);
        dummy.rotation.y = idx * 1.1;
        dummy.scale.setScalar(it.s);
        dummy.updateMatrix();
        trunks.setMatrixAt(idx, dummy.matrix);
        crowns.setMatrixAt(idx, dummy.matrix);
        color.setHex(baseHex).multiplyScalar(it.tint);
        crowns.setColorAt(idx, color);
      });

      trunks.instanceMatrix.needsUpdate = true;
      crowns.instanceMatrix.needsUpdate = true;
      if (crowns.instanceColor) crowns.instanceColor.needsUpdate = true;
      trunks.computeBoundingSphere();
      crowns.computeBoundingSphere();
      scene.add(trunks, crowns);
    };

    makeForestInstances(pinePositions, pineConeGeo, pineMat, 0xffffff);
    makeForestInstances(broadPositions, leafCrownGeo, leafMat, 0xffffff);
  };
  buildTrees();

  // 6. INTERACTIVE NPCS (With full facial animation rigs)
  const npcRigs = new Map<string, ArticulatedCharacter>();
  NPCS.forEach((npc) => {
    const rig = createArticulatedCharacter({
      gender: npc.gender,
      outfitColor: npc.outfitColor,
      accentColor: npc.accentColor,
      skinTone: npc.skinTone,
      shadowTex,
    });
    const y = groundHeightAt(npc.x, npc.z);
    rig.root.position.set(npc.x, y, npc.z);
    rig.root.rotation.y = npc.rotY;
    scene.add(rig.root);
    npcRigs.set(npc.id, rig);
    colliders.push({ x: npc.x, z: npc.z, radius: 0.75 });
  });

  // 7. DRIVEABLE PAKISTANI VEHICLES
  const vehicles: VehicleInstance[] = [];
  const vehicleSpawns: { id: string; type: 'rickshaw' | 'truck_jeep'; x: number; z: number; rotY: number }[] = [
    { id: 'veh_rickshaw_lahore', type: 'rickshaw', x: 7.5, z: 19, rotY: -Math.PI / 2 },
    { id: 'veh_jeep_lahore', type: 'truck_jeep', x: -7.5, z: 25, rotY: Math.PI / 2 },
    { id: 'veh_jeep_kpk', type: 'truck_jeep', x: 5.5, z: -74, rotY: Math.PI },
    { id: 'veh_rickshaw_sindh', type: 'rickshaw', x: 5.5, z: 98, rotY: Math.PI },
    { id: 'veh_jeep_village', type: 'truck_jeep', x: 76, z: 16, rotY: -Math.PI / 2 },
  ];
  vehicleSpawns.forEach((vs) => {
    const v = createPakistaniVehicle(vs.id, vs.type, truckArtTex, shadowTex, isSoftwareGl);
    v.group.position.set(vs.x, groundHeightAt(vs.x, vs.z), vs.z);
    v.group.rotation.y = vs.rotY;
    scene.add(v.group);
    vehicles.push(v);
  });

  // 8. INTERACTABLES (Plaques, Saplings, Lanterns, Deliveries, Wickets)
  const interactableVisuals = new Map<string, InteractableVisual>();
  INITIAL_INTERACTABLES.forEach((item) => {
    const g = new THREE.Group();
    const y = groundHeightAt(item.x, item.z);
    g.position.set(item.x, y, item.z);

    let beaconColor = 0x10b981;
    if (item.kind === 'heritage_plaque') beaconColor = 0xf59e0b;
    if (item.kind === 'lantern_post') beaconColor = 0xf97316;
    if (item.kind === 'delivery_drop') beaconColor = 0x38bdf8;
    if (item.kind === 'cricket_target') beaconColor = 0x22c55e;

    // Pedestal / Marker Base
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.78, 0.14, 16),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 }),
    );
    base.position.y = 0.07;
    g.add(base);

    const beacon = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.32, 0),
      new THREE.MeshStandardMaterial({
        color: beaconColor,
        emissive: beaconColor,
        emissiveIntensity: 0.85,
        roughness: 0.25,
      }),
    );
    beacon.position.y = 1.35;
    g.add(beacon);

    const visual: InteractableVisual = { id: item.id, group: g, beacon };

    if (item.kind === 'heritage_plaque') {
      const stand = new THREE.Mesh(new THREE.BoxGeometry(0.14, 1.1, 0.14), brassMat);
      stand.position.y = 0.55;
      const board = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.65, 0.08), redSandstone);
      board.position.y = 1.05;
      board.rotation.x = -0.35;
      g.add(stand, board);
    } else if (item.kind === 'sapling_spot') {
      const sproutGroup = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.18, 1.8, 8),
        woodMat,
      );
      trunk.position.y = 0.9;
      const crown = new THREE.Mesh(
        new THREE.ConeGeometry(1.1, 2.4, 8),
        new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 }),
      );
      crown.position.y = 2.4;
      sproutGroup.add(trunk, crown);
      sproutGroup.scale.setScalar(0.01);
      sproutGroup.visible = false;
      g.add(sproutGroup);
      visual.sproutGroup = sproutGroup;
    } else if (item.kind === 'lantern_post') {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 2.2, 8), woodMat);
      post.position.y = 1.1;
      const flameMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.28, 10, 10),
        new THREE.MeshStandardMaterial({
          color: 0xfbbf24,
          emissive: 0xf59e0b,
          emissiveIntensity: 0.1,
        }),
      );
      flameMesh.position.y = 2.35;
      g.add(post, flameMesh);
      visual.flameMesh = flameMesh;
    }

    scene.add(g);
    interactableVisuals.set(item.id, visual);
  });

  // 9. SHARED MULTIPLAYER COMMUNITY TREES GROVE (near Margalla Park x=-26..26, z=-34)
  const plantedTreeGroup = new THREE.Group();
  scene.add(plantedTreeGroup);
  const spawnedTreeIndices = new Set<number>();

  const spawnCommunityTree = (index: number) => {
    if (spawnedTreeIndices.has(index) || index > 24) return;
    spawnedTreeIndices.add(index);
    const angle = index * 0.72;
    const radius = 14 + (index % 5) * 3.5;
    const tx = Math.cos(angle) * radius - 22;
    const tz = Math.sin(angle) * radius - 28;
    const ty = groundHeightAt(tx, tz);

    const tree = new THREE.Group();
    tree.position.set(tx, ty, tz);
    const tTrunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.22, 1.9, 7), woodMat);
    tTrunk.position.y = 0.95;
    const tCrown = new THREE.Mesh(
      new THREE.DodecahedronGeometry(1.25, 1),
      new THREE.MeshStandardMaterial({ color: 0x16a34a, roughness: 0.8 }),
    );
    tCrown.position.y = 2.35;
    tree.add(tTrunk, tCrown);
    plantedTreeGroup.add(tree);
  };

  return {
    colliders,
    npcRigs,
    vehicles,
    interactableVisuals,
    seaWater,
    riverWater,
    textures,
    plantedTreeGroup,
    spawnCommunityTree,
  };
}
