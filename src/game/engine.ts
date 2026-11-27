import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArticulatedCharacter,
  createArticulatedCharacter,
  OUTFIT_PALETTES,
  updateCharacterAnimation,
} from './characterRig';
import { createContactShadowTexture } from './textures';
import {
  CameraMode,
  FacialExpression,
  Gender,
  HudSnapshot,
  InteractablePoint,
  OutfitTheme,
  RemotePlayerState,
  VehicleType,
} from './types';
import { VehicleInstance } from './vehicles';
import { BuiltWorld, buildPakistanWorld } from './worldBuilder';
import {
  getRegionAt,
  getSpeedLimitAt,
  getWalkableHeightAt,
  groundHeightAt,
  NPCS,
  WORLD_HALF_SIZE,
} from './worldData';
import { gameAudio } from './audio';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onInteractNpc: (npcId: string) => void;
  onInteractPoint: (pointId: string) => void;
  onPlayerMoveBroadcast: (state: {
    x: number;
    y: number;
    z: number;
    rotY: number;
    speed: number;
    inVehicle: VehicleType | null;
    expression: FacialExpression;
  }) => void;
  onContextLost: (lost: boolean) => void;
}

// Pre-allocated math helpers (zero GC inside animation loop)
const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3CamTarget = new THREE.Vector3();
const _vec3CamDesired = new THREE.Vector3();

export class PakistanWorldEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private sunLight!: THREE.DirectionalLight;
  private world!: BuiltWorld;
  private shadowTex!: THREE.Texture;

  private playerRig!: ArticulatedCharacter;
  private playerGender: Gender = 'male';
  private playerOutfit: OutfitTheme = 'emerald';

  private remoteAvatars = new Map<
    string,
    {
      rig: ArticulatedCharacter;
      targetPos: THREE.Vector3;
      targetRotY: number;
      speed: number;
      gender: Gender;
      outfit: OutfitTheme;
    }
  >();

  private keys: Record<string, boolean> = {};
  private joystick = { x: 0, y: 0 };
  private isRunningTouch = false;
  private voiceInput = { forward: 0, turn: 0, run: false };

  private cameraYaw = 0;
  private cameraPitch = 0.28;
  private cameraMode: CameraMode = 'explore';
  private activeDialogueNpcId: string | null = null;
  private isDraggingCam = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  private playerPos = new THREE.Vector3(0, 0.2, 22);
  private playerVelY = 0;
  private playerRotY = Math.PI;
  private currentSpeed = 0;
  private currentVehicle: VehicleInstance | null = null;
  private seatbeltOn = true;
  private roadSafetyScore = 100;
  private speedPenaltyCooldown = 0;

  private isPaused = false;
  private isLobbyOrbit = true;
  private isSoftwareGl = false;
  private frameId = 0;
  private disposed = false;
  private clock = new THREE.Clock();
  private lastHudEmit = 0;
  private lastNetEmit = 0;
  private resizeObserver: ResizeObserver | null = null;

  constructor(
    container: HTMLElement,
    initialGender: Gender,
    initialOutfit: OutfitTheme,
    callbacks: EngineCallbacks,
  ) {
    this.container = container;
    this.playerGender = initialGender;
    this.playerOutfit = initialOutfit;
    this.callbacks = callbacks;
    this.init();
  }

  private detectSoftwareWebGL(): boolean {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  }

  private init() {
    this.isSoftwareGl = this.detectSoftwareWebGL();
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2),
    );
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.container.appendChild(this.renderer.domElement);

    // WebGL context loss safety
    this.renderer.domElement.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.callbacks.onContextLost(true);
    });
    this.renderer.domElement.addEventListener('webglcontextrestored', () => {
      this.callbacks.onContextLost(false);
    });

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xbfe3f7);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2(0xcbe6f5, 0.0042);

    this.camera = new THREE.PerspectiveCamera(58, width / height, 0.15, 420);

    // Studio & Outdoor Environment Reflections
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // 3-Point Warm/Cool Outdoor Rig
    const hemi = new THREE.HemisphereLight(0xcbeafe, 0x5c4d3c, 0.72);
    this.scene.add(hemi);

    this.sunLight = new THREE.DirectionalLight(0xfff1d6, 1.85);
    this.sunLight.position.set(45, 72, 38);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.width = 1024;
    this.sunLight.shadow.mapSize.height = 1024;
    const d = 38;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 5;
    this.sunLight.shadow.camera.far = 160;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight, this.sunLight.target);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    rimLight.position.set(-40, 28, -50);
    this.scene.add(rimLight);

    this.shadowTex = createContactShadowTexture();
    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
    this.world = buildPakistanWorld(
      this.scene,
      maxAniso,
      this.isSoftwareGl,
      this.shadowTex,
    );

    // Spawn player character
    this.rebuildPlayerCharacter(this.playerGender, this.playerOutfit);

    // Pre-compile shaders on GPU devices
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.bindEvents();
    this.startLoop();
  }

  public rebuildPlayerCharacter(gender: Gender, outfit: OutfitTheme) {
    if (this.playerRig) {
      this.scene.remove(this.playerRig.root);
    }
    this.playerGender = gender;
    this.playerOutfit = outfit;
    const pal = OUTFIT_PALETTES[outfit];
    this.playerRig = createArticulatedCharacter({
      gender,
      outfitColor: pal.tunic,
      accentColor: gender === 'female' ? pal.dupatta : pal.trim,
      waistcoatColor: pal.waistcoat,
      shadowTex: this.shadowTex,
    });
    this.playerPos.y = groundHeightAt(this.playerPos.x, this.playerPos.z);
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerRotY;
    this.scene.add(this.playerRig.root);
  }

  public setOutfit(outfit: OutfitTheme) {
    this.playerOutfit = outfit;
    this.playerRig.applyPalette(OUTFIT_PALETTES[outfit]);
  }

  public setLobbyOrbit(active: boolean) {
    this.isLobbyOrbit = active;
  }

  public setPaused(paused: boolean) {
    this.isPaused = paused;
  }

  public setCameraMode(mode: CameraMode, npcId: string | null = null) {
    this.cameraMode = mode;
    this.activeDialogueNpcId = npcId;
    if (npcId) {
      const npcRig = this.world.npcRigs.get(npcId);
      if (npcRig) {
        npcRig.state.expression = 'speaking';
        // Face player toward NPC
        const dx = npcRig.root.position.x - this.playerPos.x;
        const dz = npcRig.root.position.z - this.playerPos.z;
        this.playerRotY = Math.atan2(dx, dz);
        npcRig.root.rotation.y = Math.atan2(-dx, -dz);
      }
    } else {
      this.world.npcRigs.forEach((rig) => {
        rig.state.expression = 'happy';
      });
    }
  }

  public setPlayerExpression(expr: FacialExpression) {
    this.playerRig.state.expression = expr;
    if (expr === 'happy') {
      this.playerRig.state.waveTimer = 1.6;
    }
  }

  public triggerGreetingWave() {
    this.playerRig.state.waveTimer = 2.0;
    this.playerRig.state.expression = 'happy';
  }

  public teleportTo(x: number, z: number, rotY = 0) {
    if (this.currentVehicle) {
      this.exitCurrentVehicle();
    }
    this.playerPos.set(x, groundHeightAt(x, z), z);
    this.playerRotY = rotY;
    this.playerVelY = 0;
    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerRotY;
  }

  public toggleSeatbelt() {
    this.seatbeltOn = !this.seatbeltOn;
  }

  public setJoystick(x: number, y: number) {
    this.joystick.x = x;
    this.joystick.y = y;
  }

  public setTouchRun(running: boolean) {
    this.isRunningTouch = running;
  }

  public setVoiceInput(forward: number, turn: number, run: boolean) {
    this.voiceInput.forward = forward;
    this.voiceInput.turn = turn;
    this.voiceInput.run = run;
  }

  public triggerJump() {
    const floor = getWalkableHeightAt(
      this.playerPos.x,
      this.playerPos.z,
      this.playerPos.y,
    );
    if (!this.currentVehicle && this.playerPos.y <= floor + 0.16) {
      this.playerVelY = 7.2;
    }
  }

  public triggerPrimaryInteract() {
    if (this.isPaused || this.isLobbyOrbit) return;
    const prompt = this.computeNearbyPrompt();
    if (!prompt) return;
    if (prompt.type === 'npc') {
      this.callbacks.onInteractNpc(prompt.id);
    } else if (prompt.type === 'interactable') {
      this.callbacks.onInteractPoint(prompt.id);
    } else if (prompt.type === 'vehicle') {
      this.toggleVehicle();
    }
  }

  public toggleVehicle() {
    if (this.isPaused || this.isLobbyOrbit) return;
    if (this.currentVehicle) {
      this.exitCurrentVehicle();
      return;
    }
    // Find closest vehicle within 4.5m
    let closest: VehicleInstance | null = null;
    let bestDist = 4.6;
    for (const v of this.world.vehicles) {
      const d = Math.hypot(
        v.group.position.x - this.playerPos.x,
        v.group.position.z - this.playerPos.z,
      );
      if (d < bestDist) {
        bestDist = d;
        closest = v;
      }
    }
    if (closest) {
      this.currentVehicle = closest;
      this.playerRig.state.inVehicle = true;
      gameAudio.playHorn();
    }
  }

  private exitCurrentVehicle() {
    if (!this.currentVehicle) return;
    const v = this.currentVehicle;
    v.speed = 0;
    this.currentVehicle = null;
    this.playerRig.state.inVehicle = false;
    // Step out to the left side of the vehicle
    const sideX = v.group.position.x + Math.cos(v.group.rotation.y) * 2.2;
    const sideZ = v.group.position.z - Math.sin(v.group.rotation.y) * 2.2;
    this.playerPos.set(sideX, groundHeightAt(sideX, sideZ), sideZ);
  }

  public syncInteractablesVisuals(points: InteractablePoint[]) {
    points.forEach((p) => {
      const vis = this.world.interactableVisuals.get(p.id);
      if (!vis) return;
      vis.beacon.visible = !p.completed;
      if (vis.sproutGroup && p.completed) {
        vis.sproutGroup.visible = true;
        vis.sproutGroup.scale.setScalar(1);
      }
      if (vis.flameMesh && p.completed) {
        const mat = vis.flameMesh.material as THREE.MeshStandardMaterial;
        mat.emissiveIntensity = 2.0;
      }
    });
  }

  public syncCommunityTrees(count: number) {
    for (let i = 0; i < count; i++) {
      this.world.spawnCommunityTree(i);
    }
  }

  public syncRemotePlayers(players: RemotePlayerState[], selfId: string | null) {
    const activeIds = new Set<string>();
    for (const p of players) {
      if (p.id === selfId) continue;
      activeIds.add(p.id);
      let entry = this.remoteAvatars.get(p.id);
      if (!entry || entry.gender !== p.gender) {
        if (entry) this.scene.remove(entry.rig.root);
        const pal = OUTFIT_PALETTES[p.outfit] ?? OUTFIT_PALETTES.emerald;
        const rig = createArticulatedCharacter({
          gender: p.gender,
          outfitColor: pal.tunic,
          accentColor: p.gender === 'female' ? pal.dupatta : pal.trim,
          waistcoatColor: pal.waistcoat,
          shadowTex: this.shadowTex,
        });
        rig.root.position.set(p.x, p.y, p.z);
        this.scene.add(rig.root);
        entry = {
          rig,
          targetPos: new THREE.Vector3(p.x, p.y, p.z),
          targetRotY: p.rotY,
          speed: p.speed,
          gender: p.gender,
          outfit: p.outfit,
        };
        this.remoteAvatars.set(p.id, entry);
      }
      entry.targetPos.set(p.x, p.y, p.z);
      entry.targetRotY = p.rotY;
      entry.speed = p.speed;
      entry.rig.state.expression = p.expression;
      entry.rig.state.inVehicle = Boolean(p.inVehicle);
    }

    // Remove disconnected players
    for (const [id, entry] of this.remoteAvatars.entries()) {
      if (!activeIds.has(id)) {
        this.scene.remove(entry.rig.root);
        this.remoteAvatars.delete(id);
      }
    }
  }

  private computeNearbyPrompt(): HudSnapshot['nearbyPrompt'] {
    // 1. Check NPCs within 3.6m
    for (const npc of NPCS) {
      const d = Math.hypot(npc.x - this.playerPos.x, npc.z - this.playerPos.z);
      if (d < 3.6 && !this.currentVehicle) {
        return { type: 'npc', id: npc.id, label: npc.name };
      }
    }
    // 2. Check Interactable beacons within 3.6m
    for (const [id, vis] of this.world.interactableVisuals.entries()) {
      if (!vis.beacon.visible) continue;
      const d = Math.hypot(
        vis.group.position.x - this.playerPos.x,
        vis.group.position.z - this.playerPos.z,
      );
      if (d < 3.6) {
        return {
          type: 'interactable',
          id,
          label: { en: 'Explore / Assist (E)', ur: 'تعاون / مشاہدہ کریں (E)' },
        };
      }
    }
    // 3. Check Vehicles within 4.3m
    if (!this.currentVehicle) {
      for (const v of this.world.vehicles) {
        const d = Math.hypot(
          v.group.position.x - this.playerPos.x,
          v.group.position.z - this.playerPos.z,
        );
        if (d < 4.3) {
          return {
            type: 'vehicle',
            id: v.id,
            label:
              v.type === 'rickshaw'
                ? { en: 'Drive Auto-Rickshaw (F)', ur: 'رکشہ چلائیں (F)' }
                : { en: 'Drive Cultural Jeep (F)', ur: 'کلچرل جیپ چلائیں (F)' },
          };
        }
      }
    }
    return null;
  }

  private bindEvents() {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      this.keys[e.code] = true;
      if (e.code === 'KeyE') this.triggerPrimaryInteract();
      if (e.code === 'KeyF') this.toggleVehicle();
      if (e.code === 'KeyB' && this.currentVehicle) this.toggleSeatbelt();
      if (e.code === 'Space') this.triggerJump();
      if (e.code === 'KeyH' && this.currentVehicle) gameAudio.playHorn();
    };
    const onKeyUp = (e: KeyboardEvent) => {
      this.keys[e.code] = false;
    };

    const canvas = this.renderer.domElement;
    const onPointerDown = (e: PointerEvent) => {
      this.isDraggingCam = true;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!this.isDraggingCam) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
      this.cameraYaw -= dx * 0.006;
      this.cameraPitch = THREE.MathUtils.clamp(
        this.cameraPitch + dy * 0.004,
        0.04,
        0.85,
      );
    };
    const onPointerUp = () => {
      this.isDraggingCam = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    canvas.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const handleResize = () => {
      if (this.disposed) return;
      const w = this.container.clientWidth || window.innerWidth;
      const h = this.container.clientHeight || window.innerHeight;
      this.camera.aspect = w / h;
      this.camera.updateProjectionMatrix();
      this.renderer.setSize(w, h);
    };

    this.resizeObserver = new ResizeObserver(handleResize);
    this.resizeObserver.observe(this.container);
    window.addEventListener('resize', handleResize);

    // Store cleanup helper on instance
    this.cleanupListeners = () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('resize', handleResize);
      this.resizeObserver?.disconnect();
    };
  }

  private cleanupListeners: () => void = () => {};

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private startLoop() {
    const tick = () => {
      if (this.disposed) return;
      const rawDt = this.clock.getDelta();
      const dt = Math.min(rawDt, 0.08);
      const elapsed = this.clock.elapsedTime;

      this.updateSimulation(dt, elapsed);
      this.renderer.render(this.scene, this.camera);

      if (this.isSoftwareGl) {
        this.afterDraw(tick);
      } else {
        this.frameId = requestAnimationFrame(tick);
      }
    };
    if (this.isSoftwareGl) {
      this.afterDraw(tick);
    } else {
      this.frameId = requestAnimationFrame(tick);
    }
  }

  private updateSimulation(dt: number, elapsed: number) {
    // Animate water waves & rotating beacons
    this.world.seaWater.position.y = -0.55 + Math.sin(elapsed * 1.1) * 0.1;
    this.world.riverWater.position.y = 0.65 + Math.cos(elapsed * 1.6) * 0.04;
    this.world.interactableVisuals.forEach((vis) => {
      if (vis.beacon.visible) {
        vis.beacon.rotation.y += dt * 1.8;
        vis.beacon.position.y = 1.35 + Math.sin(elapsed * 2.5) * 0.14;
      }
    });

    // Update NPC idle & facial animations
    this.world.npcRigs.forEach((rig) => {
      updateCharacterAnimation(rig, dt, elapsed, 0, false);
    });

    // Update remote multiplayer players smoothly
    this.remoteAvatars.forEach((remote) => {
      remote.rig.root.position.lerp(remote.targetPos, 1 - Math.exp(-10 * dt));
      remote.rig.root.rotation.y = remote.targetRotY;
      updateCharacterAnimation(
        remote.rig,
        dt,
        elapsed,
        remote.speed,
        remote.speed > 6.5,
      );
    });

    // Lobby Scenic Camera Orbit over Minar-e-Pakistan & Lahore Plaza
    if (this.isLobbyOrbit) {
      const orbitA = elapsed * 0.16;
      _vec3CamDesired.set(
        Math.sin(orbitA) * 32,
        14 + Math.sin(elapsed * 0.3) * 2,
        Math.cos(orbitA) * 32 - 8,
      );
      this.camera.position.lerp(_vec3CamDesired, 1 - Math.exp(-4 * dt));
      _vec3CamTarget.set(0, 5.5, -14);
      this.camera.lookAt(_vec3CamTarget);
      return;
    }

    // Input vector
    let inputForward = 0;
    let inputTurn = 0;
    let manualActive = false;
    if (!this.isPaused && this.cameraMode !== 'dialogue') {
      if (this.keys['KeyW'] || this.keys['ArrowUp']) {
        inputForward += 1;
        manualActive = true;
      }
      if (this.keys['KeyS'] || this.keys['ArrowDown']) {
        inputForward -= 1;
        manualActive = true;
      }
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) {
        inputTurn += 1;
        manualActive = true;
      }
      if (this.keys['KeyD'] || this.keys['ArrowRight']) {
        inputTurn -= 1;
        manualActive = true;
      }

      if (Math.abs(this.joystick.x) > 0.08 || Math.abs(this.joystick.y) > 0.08) {
        inputTurn -= this.joystick.x;
        inputForward -= this.joystick.y;
        manualActive = true;
      }

      if (manualActive) {
        this.voiceInput.forward = 0;
        this.voiceInput.turn = 0;
        this.voiceInput.run = false;
      } else {
        inputForward += this.voiceInput.forward;
        inputTurn += this.voiceInput.turn;
      }
    }

    const isRunning =
      Boolean(this.keys['ShiftLeft'] || this.keys['ShiftRight']) ||
      this.isRunningTouch ||
      this.voiceInput.run;

    if (this.currentVehicle) {
      // VEHICLE DRIVING PHYSICS
      const v = this.currentVehicle;
      const accel = inputForward > 0 ? 15 : inputForward < 0 ? -10 : 0;
      v.speed += accel * dt;
      v.speed *= Math.exp(-1.9 * dt);
      v.speed = THREE.MathUtils.clamp(v.speed, -8, v.maxSpeed);

      if (Math.abs(v.speed) > 0.4) {
        const turnDir = v.speed >= 0 ? 1 : -1;
        v.group.rotation.y += inputTurn * 1.9 * dt * turnDir;
      }

      const nextX = v.group.position.x + Math.sin(v.group.rotation.y) * v.speed * dt;
      const nextZ = v.group.position.z + Math.cos(v.group.rotation.y) * v.speed * dt;
      const clamped = this.resolveCollisions(nextX, nextZ, 1.45);
      v.group.position.x = clamped.x;
      v.group.position.z = clamped.z;
      v.group.position.y = groundHeightAt(clamped.x, clamped.z);

      // Spin wheels
      for (const w of v.wheels) {
        w.rotation.x += v.speed * dt * 2.4;
      }

      // Seat player inside vehicle
      _vec3A.copy(v.seatOffset).applyAxisAngle(_vec3B.set(0, 1, 0), v.group.rotation.y);
      this.playerPos.copy(v.group.position).add(_vec3A);
      this.playerRotY = v.group.rotation.y;
      this.currentSpeed = Math.abs(v.speed);

      // Road Safety Monitoring
      const speedKmh = Math.round(this.currentSpeed * 3.6);
      const limit = getSpeedLimitAt(this.playerPos.x, this.playerPos.z);
      if (this.speedPenaltyCooldown > 0) this.speedPenaltyCooldown -= dt;
      if ((speedKmh > limit + 6 || (!this.seatbeltOn && speedKmh > 12)) && this.speedPenaltyCooldown <= 0) {
        this.roadSafetyScore = Math.max(50, this.roadSafetyScore - 2);
        this.speedPenaltyCooldown = 3.0;
      } else if (speedKmh > 6 && speedKmh <= limit && this.seatbeltOn && this.speedPenaltyCooldown <= 0) {
        this.roadSafetyScore = Math.min(100, this.roadSafetyScore + 1);
        this.speedPenaltyCooldown = 4.0;
      }
    } else {
      // ON-FOOT WALK / RUN KINEMATICS
      const maxWalkSpeed = isRunning ? 9.8 : 4.8;
      const moveLen = Math.hypot(inputForward, inputTurn);
      if (moveLen > 0.05 && this.cameraMode !== 'portrait') {
        const moveAngle = this.cameraYaw + Math.atan2(-inputTurn, -inputForward);
        // Smoothly rotate character toward movement direction
        let diff = moveAngle - this.playerRotY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.playerRotY += diff * (1 - Math.exp(-12 * dt));

        this.currentSpeed = THREE.MathUtils.damp(
          this.currentSpeed,
          maxWalkSpeed * Math.min(1, moveLen),
          10,
          dt,
        );
        gameAudio.playFootstep(isRunning);
      } else {
        this.currentSpeed = THREE.MathUtils.damp(this.currentSpeed, 0, 12, dt);
      }

      const nextX = this.playerPos.x + Math.sin(this.playerRotY) * this.currentSpeed * dt;
      const nextZ = this.playerPos.z + Math.cos(this.playerRotY) * this.currentSpeed * dt;
      const resolved = this.resolveCollisions(nextX, nextZ, 0.55);
      this.playerPos.x = resolved.x;
      this.playerPos.z = resolved.z;

      const floorY = getWalkableHeightAt(
        this.playerPos.x,
        this.playerPos.z,
        this.playerPos.y,
      );

      // Smooth stair-climbing & stair-descent without snapping or getting stuck
      if (this.playerVelY <= 0 && floorY >= this.playerPos.y - 0.55 && floorY <= this.playerPos.y + 0.85) {
        this.playerPos.y = THREE.MathUtils.damp(this.playerPos.y, floorY, 22, dt);
        this.playerVelY = 0;
      } else {
        this.playerVelY -= 18 * dt;
        this.playerPos.y += this.playerVelY * dt;
        if (this.playerPos.y <= floorY) {
          this.playerPos.y = floorY;
          this.playerVelY = 0;
        }
      }
    }

    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerRotY;
    updateCharacterAnimation(
      this.playerRig,
      dt,
      elapsed,
      this.currentSpeed,
      isRunning,
    );

    // Keep shadow camera centered around player for crisp shadows everywhere
    this.sunLight.position.set(
      this.playerPos.x + 36,
      this.playerPos.y + 58,
      this.playerPos.z + 30,
    );
    this.sunLight.target.position.copy(this.playerPos);

    // CAMERA MODES (Explore, Face Portrait Close-Up, Dialogue Two-Shot)
    if (this.cameraMode === 'portrait') {
      // Crisp close-up framing player's animated eyes, brows, forehead, nose, lips & chin
      const forwardX = Math.sin(this.playerRotY);
      const forwardZ = Math.cos(this.playerRotY);
      _vec3CamDesired.set(
        this.playerPos.x + forwardX * 0.92,
        this.playerPos.y + 1.62,
        this.playerPos.z + forwardZ * 0.92,
      );
      _vec3CamTarget.set(
        this.playerPos.x,
        this.playerPos.y + 1.59,
        this.playerPos.z,
      );
      this.camera.position.lerp(_vec3CamDesired, 1 - Math.exp(-8 * dt));
      this.camera.lookAt(_vec3CamTarget);
    } else if (this.cameraMode === 'dialogue' && this.activeDialogueNpcId) {
      const npcRig = this.world.npcRigs.get(this.activeDialogueNpcId);
      if (npcRig) {
        const nx = npcRig.root.position.x;
        const ny = npcRig.root.position.y;
        const nz = npcRig.root.position.z;
        const fx = Math.sin(npcRig.root.rotation.y);
        const fz = Math.cos(npcRig.root.rotation.y);
        // Close-up framing the speaking NPC's animated face
        _vec3CamDesired.set(nx + fx * 1.15 - fz * 0.25, ny + 1.64, nz + fz * 1.15 + fx * 0.25);
        _vec3CamTarget.set(nx, ny + 1.58, nz);
        this.camera.position.lerp(_vec3CamDesired, 1 - Math.exp(-8 * dt));
        this.camera.lookAt(_vec3CamTarget);
      }
    } else {
      // Third-person smooth chase camera
      const camDist = this.currentVehicle ? 7.8 : 5.4;
      const camHeight = this.currentVehicle ? 3.2 : 2.35;
      const effectiveYaw = this.cameraYaw;
      _vec3CamDesired.set(
        this.playerPos.x + Math.sin(effectiveYaw) * camDist,
        this.playerPos.y + camHeight + Math.sin(this.cameraPitch) * 2.2,
        this.playerPos.z + Math.cos(effectiveYaw) * camDist,
      );
      const minCamFloor = groundHeightAt(_vec3CamDesired.x, _vec3CamDesired.z) + 0.9;
      if (_vec3CamDesired.y < minCamFloor) _vec3CamDesired.y = minCamFloor;

      _vec3CamTarget.set(
        this.playerPos.x,
        this.playerPos.y + 1.45,
        this.playerPos.z,
      );

      this.camera.position.lerp(_vec3CamDesired, 1 - Math.exp(-8 * dt));
      this.camera.lookAt(_vec3CamTarget);

      // Subtle dynamic FOV boost when sprinting or driving fast
      const targetFov = 58 + Math.min(10, this.currentSpeed * 0.45);
      if (Math.abs(this.camera.fov - targetFov) > 0.1) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 6, dt);
        this.camera.updateProjectionMatrix();
      }
    }

    // Throttle HUD & Network emissions (10 Hz)
    if (elapsed - this.lastHudEmit > 0.12) {
      this.lastHudEmit = elapsed;
      this.callbacks.onHudUpdate({
        region: getRegionAt(this.playerPos.x, this.playerPos.z),
        speedKmh: Math.round(this.currentSpeed * 3.6),
        speedLimitKmh: getSpeedLimitAt(this.playerPos.x, this.playerPos.z),
        inVehicle: this.currentVehicle ? this.currentVehicle.type : null,
        seatbeltOn: this.seatbeltOn,
        roadSafetyScore: this.roadSafetyScore,
        nearbyPrompt: this.computeNearbyPrompt(),
        activeExpression: this.playerRig.state.expression,
        cameraMode: this.cameraMode,
        playerCoords: {
          x: Math.round(this.playerPos.x),
          z: Math.round(this.playerPos.z),
        },
      });
    }

    if (elapsed - this.lastNetEmit > 0.1) {
      this.lastNetEmit = elapsed;
      this.callbacks.onPlayerMoveBroadcast({
        x: Number(this.playerPos.x.toFixed(2)),
        y: Number(this.playerPos.y.toFixed(2)),
        z: Number(this.playerPos.z.toFixed(2)),
        rotY: Number(this.playerRotY.toFixed(2)),
        speed: Number(this.currentSpeed.toFixed(2)),
        inVehicle: this.currentVehicle ? this.currentVehicle.type : null,
        expression: this.playerRig.state.expression,
      });
    }
  }

  private resolveCollisions(nx: number, nz: number, actorRadius: number): { x: number; z: number } {
    // Keep within natural terrain bounds & shallow shoreline
    let x = THREE.MathUtils.clamp(nx, -WORLD_HALF_SIZE + 28, WORLD_HALF_SIZE - 28);
    let z = THREE.MathUtils.clamp(nz, -135, 134);

    for (const c of this.world.colliders) {
      if (c.maxBlockY !== undefined && this.playerPos.y >= c.maxBlockY) {
        continue;
      }
      const dx = x - c.x;
      const dz = z - c.z;
      const dist = Math.hypot(dx, dz);
      const minD = c.radius + actorRadius;
      if (dist < minD && dist > 0.001) {
        const push = (minD - dist) / dist;
        x += dx * push;
        z += dz * push;
      }
    }
    return { x, z };
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    this.cleanupListeners();
    this.world.textures.forEach((t) => t.dispose());
    this.shadowTex.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
