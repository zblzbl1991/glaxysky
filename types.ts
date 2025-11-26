
export enum ResourceType {
  // --- Construction & Basic ---
  Energy = '电力',
  Credits = '信用点',
  ResearchPoints = '研究数据',
  
  // --- Mining (Ores) ---
  IronOre = '铁矿石',
  CopperOre = '铜矿石',
  TitaniumOre = '钛矿石',
  UraniumOre = '铀矿石', // For specialized power
  
  // --- Manufacturing (Refined) ---
  IronIngot = '铁锭',
  CopperIngot = '铜锭',
  TitaniumAlloy = '钛合金',
  RefinedUranium = '浓缩铀',
  
  // --- Combat & Exploration ---
  Helium3 = '氦-3', // Fuel
  Ammo = '弹药'
}

export enum Tab {
  Dashboard = '总览',
  Mining = '采矿',
  Industry = '工业',
  Research = '科技',
  Shipyard = '船坞',
  Operations = '行动'
}

export interface Cost {
  resource: ResourceType;
  amount: number;
}

// --- Buildings & Tech ---
export interface Building {
  id: string;
  name: string;
  description: string;
  baseCost: Cost[];
  costMultiplier: number;
  count: number;
  production?: { resource: ResourceType; rate: number }[];
  consumption?: { resource: ResourceType; rate: number }[];
  unlocked: boolean;
  reqTech?: string;
  // New: If true, this building acts as a refiner (Ore -> Ingot)
  isRefinery?: boolean; 
  refineryEfficiency?: number; // 0.5 default
}

export interface Tech {
  id: string;
  name: string;
  description: string;
  cost: Cost[];
  researched: boolean;
  reqTech?: string;
}

// --- Mining System ---
export enum BeltTier { T1 = 'T1', T2 = 'T2', T3 = 'T3' }

export interface AsteroidBelt {
  id: string;
  name: string;
  tier: BeltTier;
  resourceType: ResourceType; // Primary ore
  maxAmount: number;
  currentAmount: number;
  distance: number; // AU
  activeDrones: number;
  discovered: boolean;
  expiryTime?: number; // For T2/T3, timestamp when it disappears
}

export interface MiningDrone {
  id: string;
  name: string;
  cycleTime: number; // Seconds to complete one cycle
  miningRate: number; // m3 (amount) per cycle
  cost: Cost[];
  count: number;
  tier: number;
}

// --- Combat System ---
export enum HeroClass {
  Psionic = '灵能者',        // Spirit/Magic dmg
  Fighter = '格斗专家',        // Melee
  WeaponMaster = '武器大师', // Ranged/AOE
  BlackMage = '黑魔导',   // Elemental
  Medic = '医疗兵'             // Healer
}

export enum ItemQuality {
  Common = '普通',     // White
  Fine = '精良',         // Blue
  Perfect = '完美',   // Gold
  Legendary = '传说', // Purple
  Epic = '史诗'          // Orange
}

export interface Equipment {
  id: string;
  name: string;
  slot: 'Head' | 'Body' | 'Arms' | 'Legs' | 'Feet' | 'Weapon';
  quality: ItemQuality;
  stats: Partial<HeroStats>;
}

export interface HeroStats {
  attack: number;
  defense: number;
  hp: number;
  maxHp: number;
  speed: number;
  psi: number; // Spirit/Magic
}

export interface Hero {
  id: string;
  name: string;
  class: HeroClass;
  level: number;
  stats: HeroStats;
  equipment: Equipment[];
  isDead: boolean;
}

export interface Enemy {
  id: string;
  name: string;
  stats: HeroStats;
}

export interface CombatState {
  inCombat: boolean;
  log: string[];
  enemies: Enemy[];
  turnOrder: number; // 0 for player, 1 for enemy
  round: number;
}

// --- Main State ---
export interface GameState {
  resources: Record<ResourceType, number>;
  buildings: Record<string, Building>;
  techs: Record<string, Tech>;
  
  // Mining Module
  belts: AsteroidBelt[];
  drones: Record<string, MiningDrone>;
  
  // Combat Module
  squad: Hero[];
  combat: CombatState;
  
  lastTick: number;
  totalPlayTime: number;
}

export type GameAction = 
  | { type: 'TICK'; payload: { delta: number } }
  | { type: 'MANUAL_MINE'; payload: { resource: ResourceType; amount: number } }
  | { type: 'MANUAL_REFINE'; payload: { inputResource: ResourceType; outputResource: ResourceType } }
  | { type: 'SELL_RESOURCE'; payload: { resource: ResourceType } }
  | { type: 'BUY_BUILDING'; payload: { id: string } }
  | { type: 'RESEARCH_TECH'; payload: { id: string } }
  | { type: 'BUILD_DRONE'; payload: { id: string } }
  | { type: 'ASSIGN_DRONE'; payload: { beltId: string; delta: number } }
  | { type: 'RECRUIT_HERO'; payload: { classType: HeroClass } }
  | { type: 'START_EXPEDITION'; payload: { tier: number } }
  | { type: 'LOAD_GAME'; payload: GameState }
  | { type: 'RESET_GAME' };
