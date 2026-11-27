import * as THREE from 'three';
import { FacialExpression, Gender, OutfitTheme } from './types';

export interface OutfitPalette {
  tunic: number;
  trim: number;
  waistcoat: number;
  dupatta: number;
}

export const OUTFIT_PALETTES: Record<OutfitTheme, OutfitPalette> = {
  emerald: {
    tunic: 0x0f766e,
    trim: 0xf59e0b,
    waistcoat: 0x134e4a,
    dupatta: 0xd97706,
  },
  sandstone: {
    tunic: 0xb45309,
    trim: 0xfef3c7,
    waistcoat: 0x451a03,
    dupatta: 0x991b1b,
  },
  royal_indigo: {
    tunic: 0x1e3a8a,
    trim: 0xfbbf24,
    waistcoat: 0x172554,
    dupatta: 0xbe123c,
  },
  saffron: {
    tunic: 0xd97706,
    trim: 0xffffff,
    waistcoat: 0x065f46,
    dupatta: 0x047857,
  },
};

export interface CharacterBuildOptions {
  gender: Gender;
  outfitColor: number;
  accentColor: number;
  waistcoatColor?: number;
  skinTone?: number;
  shadowTex?: THREE.Texture;
}

export interface ArticulatedCharacter {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headGroup: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  tunicMesh: THREE.Mesh;
  waistcoatOrDupatta: THREE.Mesh;
  // Facial rig parts
  eyeL: THREE.Group;
  eyeR: THREE.Group;
  eyelidUpperL: THREE.Mesh;
  eyelidUpperR: THREE.Mesh;
  eyelidLowerL: THREE.Mesh;
  eyelidLowerR: THREE.Mesh;
  browL: THREE.Mesh;
  browR: THREE.Mesh;
  foreheadRidge: THREE.Mesh;
  nostrilL: THREE.Mesh;
  nostrilR: THREE.Mesh;
  upperLip: THREE.Mesh;
  lowerLip: THREE.Mesh;
  jawGroup: THREE.Group;
  // Runtime animation state
  state: {
    expression: FacialExpression;
    walkPhase: number;
    blinkTimer: number;
    blinkAmount: number;
    gazeX: number;
    gazeY: number;
    waveTimer: number;
    inVehicle: boolean;
    jawOpen: number;
    smile: number;
    browLift: number;
    browTilt: number;
    foreheadTense: number;
    nostrilFlare: number;
  };
  applyPalette: (palette: OutfitPalette) => void;
}

export function createArticulatedCharacter(
  opts: CharacterBuildOptions,
): ArticulatedCharacter {
  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const skinColor = opts.skinTone ?? 0xd19f7c;
  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.62,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: 0x1b1817,
    roughness: 0.78,
    metalness: 0.05,
  });
  const tunicMat = new THREE.MeshStandardMaterial({
    color: opts.outfitColor,
    roughness: 0.72,
    metalness: 0.04,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: opts.accentColor,
    roughness: 0.48,
    metalness: 0.18,
  });
  const waistcoatMat = new THREE.MeshStandardMaterial({
    color: opts.waistcoatColor ?? 0x1e293b,
    roughness: 0.68,
    metalness: 0.08,
  });
  const shalwarMat = new THREE.MeshStandardMaterial({
    color: 0xf3efe6,
    roughness: 0.8,
    metalness: 0.02,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x3b2618,
    roughness: 0.55,
    metalness: 0.1,
  });

  // Contact shadow disc grounded at y = 0.02
  if (opts.shadowTex) {
    const shadowGeo = new THREE.PlaneGeometry(1.1, 1.1);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: opts.shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.5,
    });
    const shadow = new THREE.Mesh(shadowGeo, shadowMat);
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.02;
    root.add(shadow);
  }

  // Legs (Shalwar trousers + Peshawari sandals)
  const makeLeg = (xOffset: number): THREE.Group => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOffset, 0.78, 0);

    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.115, 0.095, 0.44, 12),
      shalwarMat,
    );
    thigh.position.y = -0.2;
    thigh.castShadow = true;
    legGroup.add(thigh);

    const shin = new THREE.Mesh(
      new THREE.CylinderGeometry(0.085, 0.068, 0.36, 12),
      shalwarMat,
    );
    shin.position.y = -0.56;
    shin.castShadow = true;
    legGroup.add(shin);

    const shoe = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.08, 0.24),
      shoeMat,
    );
    shoe.position.set(0, -0.74, 0.04);
    shoe.castShadow = true;
    legGroup.add(shoe);

    return legGroup;
  };

  const legL = makeLeg(-0.13);
  const legR = makeLeg(0.13);
  bodyPivot.add(legL, legR);

  // Torso (Kameez tunic)
  const torsoWidthTop = opts.gender === 'male' ? 0.24 : 0.2;
  const torsoWidthBot = opts.gender === 'male' ? 0.21 : 0.23;
  const tunicGeo = new THREE.CylinderGeometry(torsoWidthTop, torsoWidthBot, 0.62, 16);
  const tunicMesh = new THREE.Mesh(tunicGeo, tunicMat);
  tunicMesh.position.y = 1.08;
  tunicMesh.scale.set(1, 1, 0.68);
  tunicMesh.castShadow = true;
  bodyPivot.add(tunicMesh);

  // Lower kameez skirt hem
  const hemMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(torsoWidthBot, torsoWidthBot + 0.04, 0.24, 16),
    tunicMat,
  );
  hemMesh.position.y = 0.72;
  hemMesh.scale.set(1, 1, 0.68);
  hemMesh.castShadow = true;
  bodyPivot.add(hemMesh);

  // Waistcoat (Male) or Embroidered Dupatta Shawl (Female)
  let waistcoatOrDupatta: THREE.Mesh;
  if (opts.gender === 'male') {
    const vestGeo = new THREE.CylinderGeometry(0.252, 0.225, 0.46, 16, 1, true, -Math.PI * 0.85, Math.PI * 1.7);
    waistcoatOrDupatta = new THREE.Mesh(vestGeo, waistcoatMat);
    waistcoatOrDupatta.position.y = 1.13;
    waistcoatOrDupatta.scale.set(1, 1, 0.72);
    waistcoatOrDupatta.castShadow = true;
    bodyPivot.add(waistcoatOrDupatta);
  } else {
    // Flowing draped dupatta across left shoulder & chest
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.22, 1.37, 0.06),
      new THREE.Vector3(-0.08, 1.18, 0.16),
      new THREE.Vector3(0.18, 0.96, 0.12),
      new THREE.Vector3(0.22, 0.78, -0.05),
      new THREE.Vector3(0.12, 0.96, -0.17),
      new THREE.Vector3(-0.18, 1.36, -0.08),
    ]);
    const dupattaGeo = new THREE.TubeGeometry(curve, 24, 0.052, 8, false);
    waistcoatOrDupatta = new THREE.Mesh(dupattaGeo, accentMat);
    waistcoatOrDupatta.castShadow = true;
    bodyPivot.add(waistcoatOrDupatta);
  }

  // Collar / Gold embroidered placket
  const placket = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.22, 0.02),
    accentMat,
  );
  placket.position.set(0, 1.24, 0.155);
  bodyPivot.add(placket);

  // Arms
  const makeArm = (xOffset: number): THREE.Group => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xOffset, 1.33, 0);

    const sleeve = new THREE.Mesh(
      new THREE.CylinderGeometry(0.075, 0.062, 0.46, 10),
      tunicMat,
    );
    sleeve.position.y = -0.2;
    sleeve.castShadow = true;
    armGroup.add(sleeve);

    const hand = new THREE.Mesh(
      new THREE.SphereGeometry(0.058, 10, 10),
      skinMat,
    );
    hand.position.y = -0.46;
    hand.castShadow = true;
    armGroup.add(hand);

    return armGroup;
  };

  const armL = makeArm(opts.gender === 'male' ? -0.29 : -0.25);
  const armR = makeArm(opts.gender === 'male' ? 0.29 : 0.25);
  bodyPivot.add(armL, armR);

  // Neck
  const neck = new THREE.Mesh(
    new THREE.CylinderGeometry(0.065, 0.075, 0.13, 12),
    skinMat,
  );
  neck.position.y = 1.44;
  bodyPivot.add(neck);

  // =========================================================================
  // HEAD & REALISTIC FACIAL ANIMATION RIG
  // (Eyes, Eyebrows, Forehead, Nose, Lips, Chin)
  // =========================================================================
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.61, 0);
  bodyPivot.add(headGroup);

  // Upper cranium & cheeks (slightly oval anatomical head)
  const cranium = new THREE.Mesh(
    new THREE.SphereGeometry(0.158, 24, 20),
    skinMat,
  );
  cranium.scale.set(0.88, 1.03, 0.94);
  cranium.castShadow = true;
  headGroup.add(cranium);

  // Cheekbone subtle contours
  const cheekGeo = new THREE.SphereGeometry(0.052, 12, 12);
  const cheekL = new THREE.Mesh(cheekGeo, skinMat);
  cheekL.position.set(-0.072, -0.028, 0.105);
  cheekL.scale.set(1.0, 0.75, 0.7);
  const cheekR = cheekL.clone();
  cheekR.position.x = 0.072;
  headGroup.add(cheekL, cheekR);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.032, 10, 10);
  const earL = new THREE.Mesh(earGeo, skinMat);
  earL.position.set(-0.142, 0.0, -0.01);
  earL.scale.set(0.45, 1.0, 0.7);
  const earR = earL.clone();
  earR.position.x = 0.142;
  headGroup.add(earL, earR);

  // Hair / Cultural Headgear
  if (opts.gender === 'male') {
    // Neat dark hair + optional Chitrali Pakol cap
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
      hairMat,
    );
    hair.scale.set(0.9, 1.02, 0.96);
    hair.position.set(0, 0.015, -0.01);
    headGroup.add(hair);

    // Traditional Chitrali Pakol wool cap
    const pakolBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.15, 0.08, 20),
      new THREE.MeshStandardMaterial({ color: 0x6b4f3a, roughness: 0.9 }),
    );
    pakolBase.position.set(0, 0.135, -0.01);
    pakolBase.rotation.x = -0.14;
    const pakolRim = new THREE.Mesh(
      new THREE.TorusGeometry(0.142, 0.025, 10, 24),
      new THREE.MeshStandardMaterial({ color: 0x563e2d, roughness: 0.92 }),
    );
    pakolRim.rotation.x = Math.PI / 2 - 0.14;
    pakolRim.position.set(0, 0.105, -0.005);
    headGroup.add(pakolBase, pakolRim);
  } else {
    // Soft parted dark hair + cultural headscarf/dupatta drape
    const hair = new THREE.Mesh(
      new THREE.SphereGeometry(0.162, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.65),
      hairMat,
    );
    hair.scale.set(0.91, 1.02, 0.97);
    hair.position.set(0, 0.01, -0.012);
    headGroup.add(hair);

    const headscarf = new THREE.Mesh(
      new THREE.SphereGeometry(0.168, 20, 16, Math.PI * 0.15, Math.PI * 1.7, 0, Math.PI * 0.72),
      accentMat,
    );
    headscarf.scale.set(0.92, 1.03, 0.99);
    headscarf.position.set(0, 0.012, -0.024);
    headscarf.rotation.y = Math.PI;
    headGroup.add(headscarf);
  }

  // 1. FOREHEAD (Articulated Frontalis Ridge)
  const foreheadRidge = new THREE.Mesh(
    new THREE.BoxGeometry(0.145, 0.036, 0.025),
    skinMat,
  );
  foreheadRidge.position.set(0, 0.072, 0.125);
  headGroup.add(foreheadRidge);

  // 2. EYEBROWS (Left & Right articulated brow arches)
  const browMat = new THREE.MeshStandardMaterial({
    color: 0x171412,
    roughness: 0.75,
  });
  const browGeo = new THREE.CapsuleGeometry(0.007, 0.036, 4, 8);
  const browL = new THREE.Mesh(browGeo, browMat);
  browL.rotation.z = Math.PI / 2 - 0.08;
  browL.position.set(-0.048, 0.048, 0.139);

  const browR = new THREE.Mesh(browGeo, browMat);
  browR.rotation.z = Math.PI / 2 + 0.08;
  browR.position.set(0.048, 0.048, 0.139);
  headGroup.add(browL, browR);

  // 3. EYES (Sclera, Iris, Pupil, Cornea Specular + Upper & Lower Eyelids)
  const scleraMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.25,
    metalness: 0.05,
  });
  const irisMat = new THREE.MeshStandardMaterial({
    color: 0x452b17,
    roughness: 0.2,
    metalness: 0.1,
  });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050505 });

  const makeEye = (xOffset: number) => {
    const eyePivot = new THREE.Group();
    eyePivot.position.set(xOffset, 0.02, 0.124);

    const eyeball = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 14, 14),
      scleraMat,
    );
    eyePivot.add(eyeball);

    const iris = new THREE.Mesh(
      new THREE.CircleGeometry(0.0115, 16),
      irisMat,
    );
    iris.position.z = 0.0215;
    eyePivot.add(iris);

    const pupil = new THREE.Mesh(
      new THREE.CircleGeometry(0.0058, 14),
      pupilMat,
    );
    pupil.position.z = 0.0222;
    eyePivot.add(pupil);

    // Specular cornea catchlight
    const catchlight = new THREE.Mesh(
      new THREE.CircleGeometry(0.0025, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff }),
    );
    catchlight.position.set(0.0035, 0.004, 0.0226);
    eyePivot.add(catchlight);

    // Upper & Lower Eyelid Shells
    const lidGeo = new THREE.SphereGeometry(0.0238, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.5);
    const eyelidUpper = new THREE.Mesh(lidGeo, skinMat);
    eyelidUpper.rotation.x = -0.35;
    const eyelidLower = new THREE.Mesh(lidGeo, skinMat);
    eyelidLower.rotation.x = Math.PI + 0.35;

    const lidHolder = new THREE.Group();
    lidHolder.position.copy(eyePivot.position);
    lidHolder.add(eyelidUpper, eyelidLower);
    headGroup.add(lidHolder);

    headGroup.add(eyePivot);
    return { eyePivot, eyelidUpper, eyelidLower };
  };

  const leftEye = makeEye(-0.048);
  const rightEye = makeEye(0.048);

  // 4. NOSE (Sculpted Nasal Bridge, Tip & Nostrils)
  const noseBridge = new THREE.Mesh(
    new THREE.BoxGeometry(0.022, 0.052, 0.032),
    skinMat,
  );
  noseBridge.position.set(0, 0.004, 0.145);
  noseBridge.rotation.x = -0.22;

  const noseTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.016, 12, 10),
    skinMat,
  );
  noseTip.position.set(0, -0.018, 0.16);
  noseTip.scale.set(0.95, 0.85, 1.0);

  const nostrilGeo = new THREE.SphereGeometry(0.009, 8, 8);
  const nostrilL = new THREE.Mesh(nostrilGeo, skinMat);
  nostrilL.position.set(-0.012, -0.022, 0.152);
  const nostrilR = nostrilL.clone();
  nostrilR.position.x = 0.012;
  headGroup.add(noseBridge, noseTip, nostrilL, nostrilR);

  // 5. LIPS & 6. ARTICULATED JAW / CHIN
  const lipMat = new THREE.MeshStandardMaterial({
    color: opts.gender === 'female' ? 0xa34f4c : 0x9b5a52,
    roughness: 0.45,
    metalness: 0.05,
  });

  const mouthInterior = new THREE.Mesh(
    new THREE.BoxGeometry(0.048, 0.016, 0.016),
    new THREE.MeshBasicMaterial({ color: 0x3b1214 }),
  );
  mouthInterior.position.set(0, -0.056, 0.132);
  headGroup.add(mouthInterior);

  const upperLip = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0068, 0.038, 4, 8),
    lipMat,
  );
  upperLip.rotation.z = Math.PI / 2;
  upperLip.position.set(0, -0.049, 0.144);
  headGroup.add(upperLip);

  // Lower jaw & chin group (hinges from jaw condyle near ears)
  const jawGroup = new THREE.Group();
  jawGroup.position.set(0, -0.035, 0.02);
  headGroup.add(jawGroup);

  const chinMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.088, 16, 14),
    skinMat,
  );
  chinMesh.position.set(0, -0.056, 0.072);
  chinMesh.scale.set(0.86, 0.68, 0.88);
  jawGroup.add(chinMesh);

  const lowerLip = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.0072, 0.034, 4, 8),
    lipMat,
  );
  lowerLip.rotation.z = Math.PI / 2;
  lowerLip.position.set(0, -0.027, 0.123);
  jawGroup.add(lowerLip);

  const state = {
    expression: 'neutral' as FacialExpression,
    walkPhase: 0,
    blinkTimer: 1.5 + Math.random() * 2.5,
    blinkAmount: 0,
    gazeX: 0,
    gazeY: 0,
    waveTimer: 0,
    inVehicle: false,
    jawOpen: 0,
    smile: 0.15,
    browLift: 0,
    browTilt: 0,
    foreheadTense: 0,
    nostrilFlare: 0,
  };

  const applyPalette = (palette: OutfitPalette) => {
    tunicMat.color.setHex(palette.tunic);
    accentMat.color.setHex(palette.trim);
    waistcoatMat.color.setHex(palette.waistcoat);
    if (opts.gender === 'female') {
      accentMat.color.setHex(palette.dupatta);
    }
  };

  return {
    root,
    bodyPivot,
    headGroup,
    armL,
    armR,
    legL,
    legR,
    tunicMesh,
    waistcoatOrDupatta,
    eyeL: leftEye.eyePivot,
    eyeR: rightEye.eyePivot,
    eyelidUpperL: leftEye.eyelidUpper,
    eyelidUpperR: rightEye.eyelidUpper,
    eyelidLowerL: leftEye.eyelidLower,
    eyelidLowerR: rightEye.eyelidLower,
    browL,
    browR,
    foreheadRidge,
    nostrilL,
    nostrilR,
    upperLip,
    lowerLip,
    jawGroup,
    state,
    applyPalette,
  };
}

export function updateCharacterAnimation(
  char: ArticulatedCharacter,
  dt: number,
  elapsed: number,
  moveSpeed: number,
  isRunning: boolean,
) {
  const s = char.state;

  // 1. Natural blinking + micro saccade gaze
  s.blinkTimer -= dt;
  if (s.blinkTimer <= 0) {
    s.blinkAmount = 1;
    s.blinkTimer = 2.4 + Math.random() * 3.2;
  }
  s.blinkAmount = THREE.MathUtils.damp(s.blinkAmount, 0, 14, dt);

  const targetGazeX = Math.sin(elapsed * 0.7) * 0.08;
  const targetGazeY = Math.cos(elapsed * 0.5) * 0.04;
  s.gazeX = THREE.MathUtils.damp(s.gazeX, targetGazeX, 6, dt);
  s.gazeY = THREE.MathUtils.damp(s.gazeY, targetGazeY, 6, dt);

  char.eyeL.rotation.y = s.gazeX;
  char.eyeR.rotation.y = s.gazeX;
  char.eyeL.rotation.x = s.gazeY;
  char.eyeR.rotation.x = s.gazeY;

  // 2. Facial Expression Targets (Eyes, Eyebrows, Forehead, Nose, Lips, Chin)
  let targetJaw = 0;
  let targetSmile = 0.12;
  let targetBrowLift = 0;
  let targetBrowTilt = 0;
  let targetForehead = 0;

  switch (s.expression) {
    case 'happy':
      targetSmile = 0.9;
      targetBrowLift = 0.004;
      targetJaw = 0.04;
      break;
    case 'curious':
      targetSmile = 0.25;
      targetBrowLift = 0.008;
      targetBrowTilt = 0.18;
      targetForehead = 0.6;
      break;
    case 'speaking':
      // Syllabic speech cadence
      targetJaw = 0.06 + Math.abs(Math.sin(elapsed * 10.5)) * 0.14 + Math.abs(Math.cos(elapsed * 6.2)) * 0.06;
      targetSmile = 0.35 + Math.sin(elapsed * 3.2) * 0.15;
      targetBrowLift = 0.003 + Math.sin(elapsed * 4.5) * 0.002;
      targetForehead = 0.25;
      break;
    case 'focused':
      targetSmile = 0.0;
      targetBrowLift = -0.005;
      targetBrowTilt = -0.15;
      targetForehead = 0.8;
      break;
    case 'surprised':
      targetJaw = 0.2;
      targetSmile = -0.15;
      targetBrowLift = 0.011;
      targetForehead = 1.0;
      break;
    case 'neutral':
    default:
      targetSmile = 0.15;
      targetJaw = 0;
      break;
  }

  const targetNostril = isRunning ? 1.0 : 0.15 + Math.sin(elapsed * 2.2) * 0.1;

  s.jawOpen = THREE.MathUtils.damp(s.jawOpen, targetJaw, 14, dt);
  s.smile = THREE.MathUtils.damp(s.smile, targetSmile, 10, dt);
  s.browLift = THREE.MathUtils.damp(s.browLift, targetBrowLift, 10, dt);
  s.browTilt = THREE.MathUtils.damp(s.browTilt, targetBrowTilt, 10, dt);
  s.foreheadTense = THREE.MathUtils.damp(s.foreheadTense, targetForehead, 8, dt);
  s.nostrilFlare = THREE.MathUtils.damp(s.nostrilFlare, targetNostril, 8, dt);

  // Eyelid positions (blink + smile cheek-squint)
  const upperClose = THREE.MathUtils.clamp(s.blinkAmount * 1.15, 0, 1.1);
  const smileSquint = Math.max(0, s.smile) * 0.22;
  char.eyelidUpperL.rotation.x = -0.45 + upperClose * 0.95;
  char.eyelidUpperR.rotation.x = -0.45 + upperClose * 0.95;
  char.eyelidLowerL.rotation.x = Math.PI + 0.48 - smileSquint - upperClose * 0.45;
  char.eyelidLowerR.rotation.x = Math.PI + 0.48 - smileSquint - upperClose * 0.45;

  // Eyebrows
  char.browL.position.y = 0.048 + s.browLift;
  char.browR.position.y = 0.048 + s.browLift + (s.expression === 'curious' ? 0.004 : 0);
  char.browL.rotation.z = Math.PI / 2 - 0.08 + s.browTilt;
  char.browR.rotation.z = Math.PI / 2 + 0.08 - (s.expression === 'curious' ? -0.1 : s.browTilt);

  // Forehead tension & subtle ridge lift
  char.foreheadRidge.position.y = 0.072 + s.browLift * 0.55;
  char.foreheadRidge.scale.y = 1 + s.foreheadTense * 0.14;

  // Nose nostrils subtle flare
  const nScale = 1 + s.nostrilFlare * 0.24;
  char.nostrilL.scale.set(nScale, 1, nScale);
  char.nostrilR.scale.set(nScale, 1, nScale);

  // Lips & Chin / Jaw
  char.jawGroup.rotation.x = s.jawOpen;
  char.upperLip.position.y = -0.049 + s.smile * 0.004;
  char.upperLip.scale.set(1, 1 + s.smile * 0.22, 1);
  char.lowerLip.position.y = -0.027 - s.jawOpen * 0.02 + s.smile * 0.003;
  char.lowerLip.scale.set(1, 1 + s.smile * 0.2, 1);

  // 3. Body & Limb Kinematics (Idle, Walk, Run, Seated in Vehicle, Wave)
  if (s.inVehicle) {
    char.bodyPivot.position.y = -0.28;
    char.legL.rotation.x = -1.25;
    char.legR.rotation.x = -1.25;
    char.armL.rotation.x = -0.78;
    char.armR.rotation.x = -0.78;
    char.headGroup.rotation.y = Math.sin(elapsed * 0.6) * 0.08;
    return;
  }

  char.bodyPivot.position.y = THREE.MathUtils.damp(char.bodyPivot.position.y, 0, 10, dt);

  if (moveSpeed > 0.2) {
    const freq = isRunning ? 10.5 : 6.8;
    s.walkPhase += dt * freq;
    const swing = isRunning ? 0.82 : 0.48;
    char.legL.rotation.x = Math.sin(s.walkPhase) * swing;
    char.legR.rotation.x = -Math.sin(s.walkPhase) * swing;
    char.armL.rotation.x = -Math.sin(s.walkPhase) * swing * 0.85;
    char.armR.rotation.x = Math.sin(s.walkPhase) * swing * 0.85;
    char.bodyPivot.position.y = Math.abs(Math.sin(s.walkPhase)) * (isRunning ? 0.075 : 0.035);
    char.headGroup.rotation.x = isRunning ? 0.09 : 0.02;
  } else {
    // Gentle idle breathing
    const breath = Math.sin(elapsed * 2.1);
    char.legL.rotation.x = THREE.MathUtils.damp(char.legL.rotation.x, 0, 10, dt);
    char.legR.rotation.x = THREE.MathUtils.damp(char.legR.rotation.x, 0, 10, dt);
    char.armL.rotation.x = THREE.MathUtils.damp(char.armL.rotation.x, breath * 0.03, 8, dt);

    if (s.waveTimer > 0) {
      s.waveTimer -= dt;
      char.armR.rotation.x = -2.3;
      char.armR.rotation.z = -0.35 + Math.sin(elapsed * 12) * 0.25;
    } else {
      char.armR.rotation.x = THREE.MathUtils.damp(char.armR.rotation.x, -breath * 0.03, 8, dt);
      char.armR.rotation.z = THREE.MathUtils.damp(char.armR.rotation.z, 0, 8, dt);
    }
    char.headGroup.rotation.x = THREE.MathUtils.damp(
      char.headGroup.rotation.x,
      breath * 0.025,
      6,
      dt,
    );
  }
}
