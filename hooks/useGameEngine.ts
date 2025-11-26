
import { useReducer, useEffect, useCallback } from 'react';
import { GameState, GameAction, ResourceType, Building, Cost, BeltTier, HeroClass, Hero, Enemy, ItemQuality } from '../types';
import { INITIAL_GAME_STATE, SAVE_KEY, TICK_RATE_MS, RECRUIT_COST } from '../constants';

// --- Helpers ---
const canAfford = (resources: Record<ResourceType, number>, cost: Cost[]) => {
  return cost.every(c => (resources[c.resource] || 0) >= c.amount);
};

const payCost = (resources: Record<ResourceType, number>, cost: Cost[]) => {
  const newResources = { ...resources };
  cost.forEach(c => {
    newResources[c.resource] -= c.amount;
  });
  return newResources;
};

// D10 Dice Roll
const d10 = () => Math.floor(Math.random() * 10) + 1;

// Combat Calculator
const calculateDamage = (attacker: { attack: number }, defender: { defense: number }) => {
  const atkRoll = d10();
  const defRoll = d10();
  const rawDmg = (attacker.attack * atkRoll) - (defender.defense * defRoll);
  return {
    damage: Math.max(1, rawDmg), // Minimum 1 damage
    atkRoll,
    defRoll
  };
};

const createHero = (classType: HeroClass): Hero => {
  const baseStats = {
    [HeroClass.Fighter]: { attack: 8, defense: 6, hp: 100, speed: 5, psi: 1 },
    [HeroClass.WeaponMaster]: { attack: 10, defense: 3, hp: 80, speed: 7, psi: 1 },
    [HeroClass.Psionic]: { attack: 4, defense: 2, hp: 60, speed: 6, psi: 10 },
    [HeroClass.BlackMage]: { attack: 2, defense: 2, hp: 50, speed: 4, psi: 12 },
    [HeroClass.Medic]: { attack: 2, defense: 4, hp: 70, speed: 5, psi: 5 },
  };

  return {
    id: `hero_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
    name: `${classType} ${Math.floor(Math.random() * 100)}号`,
    class: classType,
    level: 1,
    stats: { ...baseStats[classType], maxHp: baseStats[classType].hp },
    equipment: [],
    isDead: false
  };
};

const generateEnemies = (tier: number): Enemy[] => {
  const count = Math.floor(Math.random() * 2) + 1; // 1-2 enemies
  const enemies: Enemy[] = [];
  for (let i = 0; i < count; i++) {
    enemies.push({
      id: `enemy_${Date.now()}_${i}`,
      name: `异星侦察兵 T${tier}`,
      stats: {
        attack: 4 * tier,
        defense: 2 * tier,
        hp: 30 * tier,
        maxHp: 30 * tier,
        speed: 3 + tier,
        psi: 0
      }
    });
  }
  return enemies;
};

// --- Reducer ---
const gameReducer = (state: GameState, action: GameAction): GameState => {
  switch (action.type) {
    case 'TICK': {
      const { delta } = action.payload;
      const newResources = { ...state.resources };
      let logs = [...state.combat.log];
      let newSquad = [...state.squad];
      let newEnemies = [...state.combat.enemies];
      let combatState = { ...state.combat };

      // --- 1. Production (Buildings) ---
      let energyProduction = 0;
      let energyConsumption = 0;

      // Calculate Energy Balance First
      Object.values(state.buildings).forEach(b => {
        if (b.count > 0) {
          b.production?.forEach(p => { if (p.resource === ResourceType.Energy) energyProduction += p.rate * b.count * delta; });
          b.consumption?.forEach(c => { if (c.resource === ResourceType.Energy) energyConsumption += c.rate * b.count * delta; });
        }
      });

      const netEnergy = energyProduction - energyConsumption;
      newResources[ResourceType.Energy] = Math.max(0, newResources[ResourceType.Energy] + netEnergy);
      const hasPower = newResources[ResourceType.Energy] > 0;

      // Building Output
      if (hasPower) {
        Object.values(state.buildings).forEach(b => {
          if (b.count > 0 && !b.isRefinery) { // Refineries handled separately
            // Consume inputs
            let canProduce = true;
            if (b.consumption) {
                b.consumption.forEach(c => {
                    if (c.resource !== ResourceType.Energy) {
                        const needed = c.rate * b.count * delta;
                        if (newResources[c.resource] >= needed) {
                            newResources[c.resource] -= needed;
                        } else {
                            canProduce = false;
                        }
                    }
                });
            }

            // Produce outputs
            if (canProduce && b.production) {
                b.production.forEach(p => {
                    if (p.resource !== ResourceType.Energy) {
                        newResources[p.resource] = (newResources[p.resource] || 0) + (p.rate * b.count * delta);
                    }
                });
            }
          }
        });
      }

      // --- 2. Mining (Drones) ---
      const newBelts = state.belts.map(belt => {
        if (belt.currentAmount <= 0) return belt; // Depleted
        
        let minedAmount = 0;
        const t1Drones = state.drones['drone_t1'];
        // Note: Simplified logic. In real game, track specific drone types per belt.
        const droneRatePerSec = t1Drones.miningRate / t1Drones.cycleTime;
        const totalExtraction = belt.activeDrones * droneRatePerSec * delta;

        const actualMined = Math.min(belt.currentAmount, totalExtraction);
        
        if (actualMined > 0) {
            minedAmount = actualMined;
            newResources[belt.resourceType] = (newResources[belt.resourceType] || 0) + actualMined;
        }

        return {
            ...belt,
            currentAmount: belt.currentAmount - actualMined
        };
      });

      // --- 3. Refining (Industry) ---
      if (hasPower) {
        // Iron Refinery: Iron Ore -> Iron Ingot (50% eff)
        const ironRefinery = state.buildings['refinery_iron'];
        if (ironRefinery && ironRefinery.count > 0) {
            const processCapacity = ironRefinery.count * 1 * delta;
            const availableOre = newResources[ResourceType.IronOre];
            const toProcess = Math.min(processCapacity, availableOre);
            
            if (toProcess > 0) {
                newResources[ResourceType.IronOre] -= toProcess;
                newResources[ResourceType.IronIngot] += (toProcess * (ironRefinery.refineryEfficiency || 0.5));
            }
        }
        
        // Copper Refinery
        const copperRefinery = state.buildings['refinery_copper'];
        if (copperRefinery && copperRefinery.count > 0) {
             const processCapacity = copperRefinery.count * 1 * delta;
             const availableOre = newResources[ResourceType.CopperOre];
             const toProcess = Math.min(processCapacity, availableOre);
             
             if (toProcess > 0) {
                 newResources[ResourceType.CopperOre] -= toProcess;
                 newResources[ResourceType.CopperIngot] += (toProcess * (copperRefinery.refineryEfficiency || 0.5));
             }
        }
      }

      // --- 4. Combat Simulation (Turn Based Tick) ---
      if (combatState.inCombat && newSquad.length > 0 && newEnemies.length > 0) {
         const attacker = combatState.turnOrder === 0 
            ? newSquad.find(h => !h.isDead) 
            : newEnemies[0];
            
         const target = combatState.turnOrder === 0
            ? newEnemies[0]
            : newSquad.find(h => !h.isDead);

         if (attacker && target) {
             const result = calculateDamage(attacker.stats, target.stats);
             target.stats.hp -= result.damage;
             
             logs.unshift(`[${combatState.turnOrder === 0 ? '我方' : '敌方'}] ${attacker.name} 攻击掷骰 ${result.atkRoll} vs 防御掷骰 ${result.defRoll}. 对 ${target.name} 造成 ${result.damage} 点伤害.`);

             if (target.stats.hp <= 0) {
                 logs.unshift(`💀 ${target.name} 被摧毁了。`);
                 if (combatState.turnOrder === 0) {
                     // Enemy died
                     newEnemies.shift();
                 } else {
                     // Hero died (Permadeath check)
                     (target as Hero).isDead = true;
                     logs.unshift(`⛔ 警告: ${target.name} 信号丢失. 需要克隆体重建。`);
                 }
             }
         }

         // Switch Turn
         combatState.turnOrder = combatState.turnOrder === 0 ? 1 : 0;

         // Check End Condition
         if (newEnemies.length === 0) {
             combatState.inCombat = false;
             logs.unshift(`🏆 胜利! 区域已肃清。`);
             newResources[ResourceType.Credits] += 50; // Loot
             newResources[ResourceType.ResearchPoints] += 10;
         } else if (newSquad.every(h => h.isDead)) {
             combatState.inCombat = false;
             logs.unshift(`☠️ 失败! 小队全灭。`);
         }

         if (logs.length > 50) logs = logs.slice(0, 50);
      }

      return {
        ...state,
        resources: newResources,
        belts: newBelts,
        squad: newSquad,
        combat: {
            ...combatState,
            log: logs,
            enemies: newEnemies
        },
        lastTick: Date.now(),
        totalPlayTime: state.totalPlayTime + delta
      };
    }

    case 'MANUAL_MINE': {
      const { resource, amount } = action.payload;
      return {
        ...state,
        resources: {
          ...state.resources,
          [resource]: (state.resources[resource] || 0) + amount
        }
      };
    }

    case 'MANUAL_REFINE': {
      const { inputResource, outputResource } = action.payload;
      if ((state.resources[inputResource] || 0) < 2) return state; // Cost 2 Ore
      return {
        ...state,
        resources: {
            ...state.resources,
            [inputResource]: state.resources[inputResource] - 2,
            [outputResource]: (state.resources[outputResource] || 0) + 1
        }
      };
    }

    case 'SELL_RESOURCE': {
        const { resource } = action.payload;
        if ((state.resources[resource] || 0) < 1) return state;
        
        let price = 1;
        if (resource === ResourceType.CopperIngot) price = 2;
        if (resource === ResourceType.TitaniumAlloy) price = 5;

        return {
            ...state,
            resources: {
                ...state.resources,
                [resource]: state.resources[resource] - 1,
                [ResourceType.Credits]: (state.resources[ResourceType.Credits] || 0) + price
            }
        };
    }

    case 'BUY_BUILDING': {
      const buildingId = action.payload.id;
      const building = state.buildings[buildingId];
      if (!building) return state;

      const multiplier = Math.pow(building.costMultiplier, building.count);
      const currentCost = building.baseCost.map(c => ({
        ...c,
        amount: Math.floor(c.amount * multiplier)
      }));

      if (!canAfford(state.resources, currentCost)) return state;

      return {
        ...state,
        resources: payCost(state.resources, currentCost),
        buildings: {
          ...state.buildings,
          [buildingId]: {
            ...building,
            count: building.count + 1
          }
        }
      };
    }

    case 'BUILD_DRONE': {
        const droneId = action.payload.id;
        const drone = state.drones[droneId];
        if(!drone) return state;

        if(!canAfford(state.resources, drone.cost)) return state;

        return {
            ...state,
            resources: payCost(state.resources, drone.cost),
            drones: {
                ...state.drones,
                [droneId]: {
                    ...drone,
                    count: drone.count + 1
                }
            }
        };
    }

    case 'ASSIGN_DRONE': {
        const { beltId, delta } = action.payload;
        const beltIndex = state.belts.findIndex(b => b.id === beltId);
        if (beltIndex === -1) return state;

        const belt = state.belts[beltIndex];
        const totalDrones = Object.values(state.drones).reduce((acc, d) => acc + d.count, 0);
        const assignedTotal = state.belts.reduce((acc, b) => acc + b.activeDrones, 0);
        const idleDrones = totalDrones - assignedTotal;

        if (delta > 0 && idleDrones <= 0) return state;
        if (delta < 0 && belt.activeDrones <= 0) return state;

        const newBelts = [...state.belts];
        newBelts[beltIndex] = {
            ...belt,
            activeDrones: belt.activeDrones + delta
        };

        return { ...state, belts: newBelts };
    }

    case 'RECRUIT_HERO': {
        const { classType } = action.payload;
        if (state.squad.length >= 3) return state; // Max 3
        if (!canAfford(state.resources, RECRUIT_COST)) return state;

        const newHero = createHero(classType);
        return {
            ...state,
            resources: payCost(state.resources, RECRUIT_COST),
            squad: [...state.squad, newHero]
        };
    }

    case 'START_EXPEDITION': {
        if (state.combat.inCombat) return state;
        const validSquad = state.squad.filter(h => !h.isDead);
        if (validSquad.length === 0) return state;

        return {
            ...state,
            combat: {
                inCombat: true,
                turnOrder: 0,
                round: 1,
                enemies: generateEnemies(action.payload.tier),
                log: [`🚀 小队部署至行星扇区 ${action.payload.tier}. 遭遇敌对信号...`, ...state.combat.log]
            }
        };
    }

    case 'RESEARCH_TECH': {
      const techId = action.payload.id;
      const tech = state.techs[techId];
      if (!tech || tech.researched) return state;

      if (!canAfford(state.resources, tech.cost)) return state;

      const newBuildings = { ...state.buildings };
      Object.keys(newBuildings).forEach(key => {
        if (newBuildings[key].reqTech === techId) {
          newBuildings[key] = { ...newBuildings[key], unlocked: true };
        }
      });

      return {
        ...state,
        resources: payCost(state.resources, tech.cost),
        techs: {
          ...state.techs,
          [techId]: { ...tech, researched: true }
        },
        buildings: newBuildings
      };
    }

    case 'LOAD_GAME':
      return action.payload;

    case 'RESET_GAME':
      return INITIAL_GAME_STATE;

    default:
      return state;
  }
};

export const useGameEngine = () => {
  const loadState = (): GameState => {
    try {
      const saved = localStorage.getItem(SAVE_KEY);
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error("Failed to load save", e);
    }
    return INITIAL_GAME_STATE;
  };

  const [state, dispatch] = useReducer(gameReducer, INITIAL_GAME_STATE, loadState);

  useEffect(() => {
    const interval = setInterval(() => {
      const now = Date.now();
      const deltaS = (now - state.lastTick) / 1000;
      const clampedDelta = Math.min(deltaS, 86400); 

      if (clampedDelta >= 0.1) {
        dispatch({ type: 'TICK', payload: { delta: clampedDelta } });
      }
    }, TICK_RATE_MS);

    return () => clearInterval(interval);
  }, [state.lastTick]);

  useEffect(() => {
    const saveInterval = setInterval(() => {
      localStorage.setItem(SAVE_KEY, JSON.stringify(state));
    }, 5000);
    return () => clearInterval(saveInterval);
  }, [state]);

  const manualMine = useCallback((resource: ResourceType) => {
    dispatch({ type: 'MANUAL_MINE', payload: { resource, amount: 5 } }); // Increased to 5
  }, []);

  const manualRefine = useCallback((inputResource: ResourceType, outputResource: ResourceType) => {
    dispatch({ type: 'MANUAL_REFINE', payload: { inputResource, outputResource } });
  }, []);

  const sellResource = useCallback((resource: ResourceType) => {
    dispatch({ type: 'SELL_RESOURCE', payload: { resource } });
  }, []);

  const buyBuilding = useCallback((id: string) => {
    dispatch({ type: 'BUY_BUILDING', payload: { id } });
  }, []);

  const researchTech = useCallback((id: string) => {
    dispatch({ type: 'RESEARCH_TECH', payload: { id } });
  }, []);
  
  const buildDrone = useCallback((id: string) => {
      dispatch({ type: 'BUILD_DRONE', payload: { id } });
  }, []);

  const assignDrone = useCallback((beltId: string, delta: number) => {
      dispatch({ type: 'ASSIGN_DRONE', payload: { beltId, delta } });
  }, []);
  
  const recruitHero = useCallback((classType: HeroClass) => {
      dispatch({ type: 'RECRUIT_HERO', payload: { classType } });
  }, []);
  
  const startExpedition = useCallback((tier: number) => {
      dispatch({ type: 'START_EXPEDITION', payload: { tier } });
  }, []);

  const resetSave = useCallback(() => {
    localStorage.removeItem(SAVE_KEY);
    dispatch({ type: 'RESET_GAME' });
  }, []);

  return { state, manualMine, manualRefine, sellResource, buyBuilding, researchTech, buildDrone, assignDrone, recruitHero, startExpedition, resetSave };
};
