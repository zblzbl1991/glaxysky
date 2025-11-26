
import { Building, GameState, ResourceType, Tech, BeltTier, AsteroidBelt, MiningDrone, HeroClass, CombatState, Cost } from './types';

export const TICK_RATE_MS = 1000;
export const SAVE_KEY = 'stellar_nexus_save_v4_cn_fix';

export const INITIAL_RESOURCES: Record<ResourceType, number> = {
  [ResourceType.Energy]: 50,
  [ResourceType.Credits]: 100, // Small starting capital
  [ResourceType.ResearchPoints]: 0,
  [ResourceType.IronOre]: 0,
  [ResourceType.CopperOre]: 0,
  [ResourceType.TitaniumOre]: 0,
  [ResourceType.UraniumOre]: 0,
  [ResourceType.IronIngot]: 0,
  [ResourceType.CopperIngot]: 0,
  [ResourceType.TitaniumAlloy]: 0,
  [ResourceType.RefinedUranium]: 0,
  [ResourceType.Helium3]: 0,
  [ResourceType.Ammo]: 100,
};

export const INITIAL_BELTS: AsteroidBelt[] = [
  {
    id: 'belt_alpha',
    name: '阿尔法矿带',
    tier: BeltTier.T1,
    resourceType: ResourceType.IronOre,
    maxAmount: 10000,
    currentAmount: 10000,
    distance: 0.5,
    activeDrones: 0,
    discovered: true
  },
  {
    id: 'belt_beta',
    name: '贝塔矿区',
    tier: BeltTier.T1,
    resourceType: ResourceType.CopperOre,
    maxAmount: 5000,
    currentAmount: 5000,
    distance: 1.2,
    activeDrones: 0,
    discovered: true 
  }
];

export const INITIAL_DRONES: Record<string, MiningDrone> = {
  'drone_t1': {
    id: 'drone_t1',
    name: '黄蜂级采矿无人机',
    tier: 1,
    cycleTime: 5, // 5 seconds
    miningRate: 2, 
    // REMOVED CREDIT COST to prevent soft lock
    cost: [{ resource: ResourceType.IronIngot, amount: 10 }], 
    count: 0
  },
  'drone_t2': {
    id: 'drone_t2',
    name: '大黄蜂级采矿无人机',
    tier: 2,
    cycleTime: 4, 
    miningRate: 5, 
    cost: [{ resource: ResourceType.CopperIngot, amount: 50 }, { resource: ResourceType.Credits, amount: 200 }],
    count: 0
  }
};

export const BUILDINGS: Record<string, Building> = {
  'solar_panel': {
    id: 'solar_panel',
    name: '太阳能阵列',
    description: '生成被动电力供应。',
    baseCost: [{ resource: ResourceType.IronOre, amount: 10 }],
    costMultiplier: 1.5,
    count: 1,
    production: [{ resource: ResourceType.Energy, rate: 5 }],
    unlocked: true,
  },
  'refinery_iron': {
    id: 'refinery_iron',
    name: '铁精炼厂',
    description: '自动将铁矿石冶炼成铁锭。效率 50%。',
    // REMOVED CREDIT COST to prevent soft lock
    baseCost: [{ resource: ResourceType.IronOre, amount: 50 }], 
    costMultiplier: 1.5,
    count: 0,
    consumption: [{ resource: ResourceType.Energy, rate: 5 }],
    unlocked: true,
    isRefinery: true,
    refineryEfficiency: 0.5
  },
  'refinery_copper': {
    id: 'refinery_copper',
    name: '铜冶炼厂',
    description: '自动将铜矿石冶炼成铜锭。效率 50%。',
    baseCost: [{ resource: ResourceType.IronIngot, amount: 200 }, { resource: ResourceType.Credits, amount: 300 }],
    costMultiplier: 1.5,
    count: 0,
    consumption: [{ resource: ResourceType.Energy, rate: 8 }],
    unlocked: false,
    reqTech: 'basic_processing',
    isRefinery: true,
    refineryEfficiency: 0.5
  },
  'research_lab': {
    id: 'research_lab',
    name: '数据中心',
    description: '生成研究数据点数。',
    baseCost: [
      { resource: ResourceType.IronIngot, amount: 50 },
      { resource: ResourceType.Credits, amount: 100 }
    ],
    costMultiplier: 2.0,
    count: 0,
    production: [{ resource: ResourceType.ResearchPoints, rate: 1 }],
    consumption: [{ resource: ResourceType.Energy, rate: 10 }],
    unlocked: false,
    reqTech: 'basic_processing'
  },
  'ammo_factory': {
    id: 'ammo_factory',
    name: '军工厂',
    description: '为战斗单位生产弹药。',
    baseCost: [{ resource: ResourceType.IronIngot, amount: 100 }, { resource: ResourceType.CopperIngot, amount: 50 }],
    costMultiplier: 1.4,
    count: 0,
    production: [{ resource: ResourceType.Ammo, rate: 0.5 }],
    consumption: [{ resource: ResourceType.Energy, rate: 5 }, { resource: ResourceType.IronIngot, rate: 0.2 }],
    unlocked: false,
    reqTech: 'combat_logistics'
  }
};

export const TECHS: Record<string, Tech> = {
  'basic_processing': {
    id: 'basic_processing',
    name: '基础加工技术',
    description: '解锁数据中心和铜冶炼厂。',
    cost: [{ resource: ResourceType.IronIngot, amount: 20 }],
    researched: false,
  },
  'drone_tech_1': {
    id: 'drone_tech_1',
    name: '无人机集群AI',
    description: '解锁 T2 采矿无人机。',
    cost: [{ resource: ResourceType.ResearchPoints, amount: 100 }],
    researched: false,
    reqTech: 'basic_processing'
  },
  'combat_logistics': {
    id: 'combat_logistics',
    name: '战斗后勤',
    description: '解锁军工厂和行动中心。',
    cost: [
      { resource: ResourceType.ResearchPoints, amount: 200 },
      { resource: ResourceType.IronIngot, amount: 500 }
    ],
    researched: false,
    reqTech: 'basic_processing'
  }
};

export const INITIAL_COMBAT_STATE: CombatState = {
  inCombat: false,
  log: [],
  enemies: [],
  turnOrder: 0,
  round: 0
};

export const INITIAL_GAME_STATE: GameState = {
  resources: INITIAL_RESOURCES,
  buildings: BUILDINGS,
  techs: TECHS,
  belts: INITIAL_BELTS,
  drones: INITIAL_DRONES,
  squad: [],
  combat: INITIAL_COMBAT_STATE,
  lastTick: Date.now(),
  totalPlayTime: 0,
};

export const RECRUIT_COST: Cost[] = [
  { resource: ResourceType.Credits, amount: 500 },
  { resource: ResourceType.Energy, amount: 50 } 
];
