export type Language = 'en' | 'ur';

export type GameMode = 'single' | 'multi';

export type Gender = 'male' | 'female';

export type OutfitTheme = 'emerald' | 'sandstone' | 'royal_indigo' | 'saffron';

export type FacialExpression =
  | 'neutral'
  | 'happy'
  | 'curious'
  | 'speaking'
  | 'focused'
  | 'surprised';

export type RegionId =
  | 'islamabad_punjab'
  | 'kpk_valleys'
  | 'gilgit_village'
  | 'sindh_coast'
  | 'balochistan_canyon';

export type VehicleType = 'rickshaw' | 'truck_jeep';

export type CameraMode = 'explore' | 'portrait' | 'dialogue';

export interface BilingualText {
  en: string;
  ur: string;
}

export interface PlayerConfig {
  name: string;
  gender: Gender;
  outfit: OutfitTheme;
  mode: GameMode;
  roomId: string;
}

export interface MissionStep {
  id: string;
  title: BilingualText;
  description: BilingualText;
  region: RegionId;
  category:
    | 'history'
    | 'environment'
    | 'road_safety'
    | 'culture'
    | 'sports'
    | 'community';
  targetCount: number;
  currentCount: number;
  completed: boolean;
  rewardBadge: BilingualText;
  educationalFact: BilingualText;
}

export interface NPCDefinition {
  id: string;
  name: BilingualText;
  role: BilingualText;
  region: RegionId;
  x: number;
  z: number;
  rotY: number;
  gender: Gender;
  outfitColor: number;
  accentColor: number;
  skinTone: number;
  greeting: BilingualText;
  story: BilingualText;
  educationalLesson: BilingualText;
  missionId: string;
}

export interface InteractablePoint {
  id: string;
  kind: 'sapling_spot' | 'heritage_plaque' | 'lantern_post' | 'cricket_target' | 'delivery_drop';
  region: RegionId;
  x: number;
  z: number;
  label: BilingualText;
  fact?: BilingualText;
  missionId: string;
  completed: boolean;
}

export interface RemotePlayerState {
  id: string;
  name: string;
  gender: Gender;
  outfit: OutfitTheme;
  x: number;
  y: number;
  z: number;
  rotY: number;
  speed: number;
  inVehicle: VehicleType | null;
  expression: FacialExpression;
  isResting: boolean;
}

export interface GreetingMessage {
  id: string;
  senderName: string;
  phraseKey: string;
  timestamp: number;
}

export interface RoomSharedState {
  roomId: string;
  players: RemotePlayerState[];
  treesPlanted: number;
  lanternsLit: number;
  greetings: GreetingMessage[];
}

export interface WellnessState {
  sessionSeconds: number;
  dailyUsedSeconds: number;
  dailyLimitMinutes: number; // 45, 60, 90, 120
  reminderShownForCycle: boolean;
  isResting: boolean;
  restRemainingSeconds: number;
  lastUpdatedTimestamp: number;
  lastDateKey: string;
}

export interface HudSnapshot {
  region: RegionId;
  speedKmh: number;
  speedLimitKmh: number;
  inVehicle: VehicleType | null;
  seatbeltOn: boolean;
  roadSafetyScore: number;
  nearbyPrompt: {
    type: 'npc' | 'vehicle' | 'interactable';
    id: string;
    label: BilingualText;
  } | null;
  activeExpression: FacialExpression;
  cameraMode: CameraMode;
  playerCoords: { x: number; z: number };
}
