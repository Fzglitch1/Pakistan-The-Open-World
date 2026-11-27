import * as THREE from 'three';
import { VehicleType } from './types';

export interface VehicleInstance {
  id: string;
  type: VehicleType;
  group: THREE.Group;
  wheels: THREE.Mesh[];
  seatOffset: THREE.Vector3;
  speed: number;
  maxSpeed: number;
  steerAngle: number;
}

export function createPakistaniVehicle(
  id: string,
  type: VehicleType,
  truckArtTex: THREE.Texture,
  shadowTex: THREE.Texture,
  isSoftwareGl: boolean,
): VehicleInstance {
  const group = new THREE.Group();
  const wheels: THREE.Mesh[] = [];

  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.88,
    metalness: 0.05,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd4d4d8,
    roughness: 0.28,
    metalness: 0.85,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.08,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.38 : 1,
    ior: 1.5,
  });
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xfde047,
    emissiveIntensity: 0.7,
    roughness: 0.2,
  });
  const taillightMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xdc2626,
    emissiveIntensity: 0.6,
    roughness: 0.3,
  });

  const makeWheel = (radius: number, width: number, x: number, y: number, z: number) => {
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius, width, 18),
      rubberMat,
    );
    tire.rotation.z = Math.PI / 2;
    tire.position.set(x, y, z);
    tire.castShadow = true;

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.55, radius * 0.55, width + 0.02, 12),
      rimMat,
    );
    tire.add(rim);
    group.add(tire);
    wheels.push(tire);
  };

  // Ground contact shadow
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(type === 'rickshaw' ? 2.6 : 3.4, type === 'rickshaw' ? 3.5 : 4.9),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.52,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  group.add(shadow);

  if (type === 'rickshaw') {
    const greenPaint = new THREE.MeshStandardMaterial({
      color: 0x059669,
      roughness: 0.34,
      metalness: 0.35,
    });
    const canopyMat = new THREE.MeshStandardMaterial({
      map: truckArtTex,
      roughness: 0.52,
      metalness: 0.12,
    });
    const seatMat = new THREE.MeshStandardMaterial({
      color: 0x78350f,
      roughness: 0.85,
    });

    // 1. Lower floor chassis
    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.18, 2.55), greenPaint);
    floor.position.set(0, 0.36, 0);
    floor.castShadow = true;
    group.add(floor);

    // 2. Front nose cowl
    const frontCowl = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.72, 0.68), greenPaint);
    frontCowl.position.set(0, 0.76, 1.02);
    frontCowl.castShadow = true;
    group.add(frontCowl);

    // 3. Rear passenger cabin & Truck-Art side panels
    const rearCabin = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.92, 1.32), canopyMat);
    rearCabin.position.set(0, 0.88, -0.58);
    rearCabin.castShadow = true;
    group.add(rearCabin);

    // 4. Curved canopy roof
    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.16, 2.38), canopyMat);
    roof.position.set(0, 1.84, -0.05);
    roof.castShadow = true;
    group.add(roof);

    // 5. Roof support pillars
    const pillarGeo = new THREE.CylinderGeometry(0.035, 0.035, 0.96, 8);
    const pillarCoords = [
      [-0.64, 1.38, 0.72],
      [0.64, 1.38, 0.72],
      [-0.66, 1.38, -1.16],
      [0.66, 1.38, -1.16],
    ];
    pillarCoords.forEach(([px, py, pz]) => {
      const p = new THREE.Mesh(pillarGeo, rimMat);
      p.position.set(px, py, pz);
      group.add(p);
    });

    // 6. Windshield glass
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.62, 0.05), glassMat);
    windshield.position.set(0, 1.44, 0.86);
    windshield.rotation.x = -0.18;
    group.add(windshield);

    // 7. Driver seat & handlebars
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.24, 0.45), seatMat);
    seat.position.set(0, 0.62, 0.35);
    group.add(seat);

    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 8), rimMat);
    handlebar.rotation.z = Math.PI / 2;
    handlebar.position.set(0, 1.06, 0.82);
    group.add(handlebar);

    // 8. Headlight & Taillights
    const headlight = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.08, 14), headlightMat);
    headlight.rotation.x = Math.PI / 2;
    headlight.position.set(0, 0.78, 1.38);
    group.add(headlight);

    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.1, 0.06), taillightMat);
    tailL.position.set(-0.5, 0.6, -1.26);
    const tailR = tailL.clone();
    tailR.position.x = 0.5;
    group.add(tailL, tailR);

    // 9. Three wheels
    makeWheel(0.28, 0.18, 0, 0.28, 1.06);
    makeWheel(0.28, 0.2, -0.74, 0.28, -0.78);
    makeWheel(0.28, 0.2, 0.74, 0.28, -0.78);

    return {
      id,
      type,
      group,
      wheels,
      seatOffset: new THREE.Vector3(0, 0.52, 0.28),
      speed: 0,
      maxSpeed: 18,
      steerAngle: 0,
    };
  }

  // Karakoram Cultural 4x4 Jeep / Mini-Truck
  const bodyPaint = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.32,
    metalness: 0.42,
  });
  const artPanelMat = new THREE.MeshStandardMaterial({
    map: truckArtTex,
    roughness: 0.48,
    metalness: 0.18,
  });
  const bumperMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.25,
    metalness: 0.88,
  });

  // 1. Chassis & Hood
  const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.68, 3.95), bodyPaint);
  chassis.position.set(0, 0.76, 0);
  chassis.castShadow = true;
  group.add(chassis);

  // 2. Decorated Truck-Art Side Skirt Panels
  const artSideL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.48, 2.55), artPanelMat);
  artSideL.position.set(-0.98, 0.78, -0.55);
  const artSideR = artSideL.clone();
  artSideR.position.x = 0.98;
  group.add(artSideL, artSideR);

  // 3. Upper Cabin
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.74, 2.25), bodyPaint);
  cabin.position.set(0, 1.44, -0.45);
  cabin.castShadow = true;
  group.add(cabin);

  // 4. Decorative Taj Crown above windshield (authentic Pakistani cultural truck motif)
  const tajCrown = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.26, 0.16), artPanelMat);
  tajCrown.position.set(0, 1.92, 0.68);
  group.add(tajCrown);

  // 5. Roof luggage rack + rolled woven rug
  const rack = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.08, 1.75), bumperMat);
  rack.position.set(0, 1.85, -0.55);
  const wovenRoll = new THREE.Mesh(
    new THREE.CylinderGeometry(0.16, 0.16, 1.35, 12),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.85 }),
  );
  wovenRoll.rotation.z = Math.PI / 2;
  wovenRoll.position.set(0, 2.02, -0.8);
  group.add(rack, wovenRoll);

  // 6. Windshield & Side Windows
  const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.56, 0.06), glassMat);
  windshield.position.set(0, 1.44, 0.68);
  windshield.rotation.x = -0.14;
  group.add(windshield);

  // 7. Chrome Front Bumper & Grille
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.22, 0.18), bumperMat);
  bumper.position.set(0, 0.52, 2.02);
  group.add(bumper);

  // 8. Dual Headlights & Taillights
  const hlL = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 14), headlightMat);
  hlL.rotation.x = Math.PI / 2;
  hlL.position.set(-0.68, 0.84, 1.98);
  const hlR = hlL.clone();
  hlR.position.x = 0.68;
  group.add(hlL, hlR);

  const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.06), taillightMat);
  tlL.position.set(-0.7, 0.8, -1.98);
  const tlR = tlL.clone();
  tlR.position.x = 0.7;
  group.add(tlL, tlR);

  // 9. Four Off-Road Wheels
  makeWheel(0.4, 0.26, -0.96, 0.4, 1.28);
  makeWheel(0.4, 0.26, 0.96, 0.4, 1.28);
  makeWheel(0.4, 0.26, -0.96, 0.4, -1.25);
  makeWheel(0.4, 0.26, 0.96, 0.4, -1.25);

  return {
    id,
    type,
    group,
    wheels,
    seatOffset: new THREE.Vector3(-0.35, 0.92, -0.05),
    speed: 0,
    maxSpeed: 24,
    steerAngle: 0,
  };
}
