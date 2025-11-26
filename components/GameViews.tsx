
import React, { useMemo } from 'react';
import { GameState, ResourceType, Building, Tech, HeroClass, Hero, BeltTier } from '../types';
import { Panel, Button, ResourceCost, ProgressBar } from './UI';
import { RECRUIT_COST } from '../constants';

interface ViewProps {
  state: GameState;
  actions: {
    manualMine: (r: ResourceType) => void;
    manualRefine: (inR: ResourceType, outR: ResourceType) => void;
    sellResource: (r: ResourceType) => void;
    buyBuilding: (id: string) => void;
    researchTech: (id: string) => void;
    buildDrone: (id: string) => void;
    assignDrone: (beltId: string, delta: number) => void;
    recruitHero: (c: HeroClass) => void;
    startExpedition: (tier: number) => void;
  };
}

// --- Helpers ---
const calculateCurrentCost = (b: Building) => {
  const multiplier = Math.pow(b.costMultiplier, b.count);
  return b.baseCost.map(c => ({
    ...c,
    amount: Math.floor(c.amount * multiplier)
  }));
};

const canAfford = (resources: Record<ResourceType, number>, cost: any[]) => {
  return cost.every(c => (resources[c.resource] || 0) >= c.amount);
};

// --- Sub-Components ---
const BuildingCard = ({ building, resources, onBuy }: { building: Building, resources: Record<ResourceType, number>, onBuy: () => void }) => {
  const currentCost = calculateCurrentCost(building);
  const affordable = canAfford(resources, currentCost);

  return (
    <Panel className="h-full flex flex-col">
      <div className="flex justify-between items-start mb-2">
        <h4 className="font-bold text-lg text-slate-200">{building.name}</h4>
        <span className="bg-space-700 text-space-highlight text-xs px-2 py-1 rounded-full">Lv {building.count}</span>
      </div>
      <p className="text-sm text-slate-400 mb-4 min-h-[40px]">{building.description}</p>
      
      <div className="mb-4">
        <p className="text-xs font-bold text-slate-500 uppercase">建造成本</p>
        <ResourceCost costs={currentCost} />
      </div>

      <div className="mb-4">
        <p className="text-xs font-bold text-slate-500 uppercase">产出 / 消耗</p>
        <div className="text-xs text-slate-300">
            {building.production?.map((p, i) => <div key={`p-${i}`} className="text-emerald-400">+ {p.rate} {p.resource}/秒</div>)}
            {building.consumption?.map((c, i) => <div key={`c-${i}`} className="text-rose-400">- {c.rate} {c.resource}/秒</div>)}
            {building.isRefinery && <div className="text-yellow-400">精炼效率: {(building.refineryEfficiency || 0.5) * 100}%</div>}
        </div>
      </div>

      <Button onClick={onBuy} disabled={!affordable} className="w-full mt-auto">
        升级
      </Button>
    </Panel>
  );
};

// --- Views ---

export const DashboardView: React.FC<ViewProps> = ({ state, actions }) => {
  const energyNet = useMemo(() => {
    let prod = 0;
    let cons = 0;
    Object.values(state.buildings).forEach(b => {
      if (b.count > 0) {
        b.production?.forEach(p => { if (p.resource === ResourceType.Energy) prod += p.rate * b.count });
        b.consumption?.forEach(c => { if (c.resource === ResourceType.Energy) cons += c.rate * b.count });
      }
    });
    return prod - cons;
  }, [state.buildings]);

  const activeDrones = Object.values(state.drones).reduce((acc, d) => acc + d.count, 0);
  const squadSize = state.squad.length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Panel title="系统状态" className="border-l-4 border-l-emerald-500">
            <div className="text-3xl font-mono text-white">{Object.keys(state.buildings).filter(k => state.buildings[k].count > 0).length}</div>
            <div className="text-slate-400 text-sm">运行设施</div>
        </Panel>
        <Panel title="电力网络" className={`border-l-4 ${energyNet >= 0 ? 'border-l-yellow-500' : 'border-l-red-500'}`}>
            <div className={`text-3xl font-mono ${energyNet >= 0 ? 'text-yellow-400' : 'text-red-400'}`}>
              {energyNet > 0 ? '+' : ''}{energyNet.toFixed(1)}/秒
            </div>
            <div className="text-slate-400 text-sm">电网负载</div>
        </Panel>
        <Panel title="无人机网络" className="border-l-4 border-l-blue-500">
            <div className="text-3xl font-mono text-blue-400">{activeDrones}</div>
            <div className="text-slate-400 text-sm">采矿单位</div>
        </Panel>
        <Panel title="小队状态" className="border-l-4 border-l-purple-500">
            <div className="text-3xl font-mono text-purple-400">{squadSize}/3</div>
            <div className="text-slate-400 text-sm">就绪人员</div>
        </Panel>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Panel title="资源交易所">
            <p className="text-xs text-slate-400 mb-3">出售精炼金属换取信用点。</p>
            <div className="space-y-2">
                <div className="flex justify-between items-center bg-space-900 p-2 rounded">
                    <span className="text-slate-300">1x 铁锭 ➔ 1x 信用点</span>
                    <Button onClick={() => actions.sellResource(ResourceType.IronIngot)} disabled={(state.resources[ResourceType.IronIngot] || 0) < 1} className="px-3 py-1 text-xs">出售</Button>
                </div>
                <div className="flex justify-between items-center bg-space-900 p-2 rounded">
                    <span className="text-slate-300">1x 铜锭 ➔ 2x 信用点</span>
                    <Button onClick={() => actions.sellResource(ResourceType.CopperIngot)} disabled={(state.resources[ResourceType.CopperIngot] || 0) < 1} className="px-3 py-1 text-xs">出售</Button>
                </div>
            </div>
        </Panel>

        <div className="p-6 bg-space-800 rounded-lg border border-space-700 h-full">
            <h2 className="text-xl font-bold mb-4 text-space-highlight">任务日志</h2>
            <div className="space-y-2 text-sm font-mono text-slate-300 h-40 overflow-y-auto">
            {state.combat.log.slice(0, 5).map((l, i) => (
                <p key={i} className="border-b border-space-700/50 pb-1">{l}</p>
            ))}
            </div>
        </div>
      </div>
    </div>
  );
};

export const MiningView: React.FC<ViewProps> = ({ state, actions }) => {
  const totalDrones = Object.values(state.drones).reduce((acc, d) => acc + d.count, 0);
  const assignedDrones = state.belts.reduce((acc, b) => acc + b.activeDrones, 0);
  const availableDrones = totalDrones - assignedDrones;

  return (
    <div className="space-y-8">
      {/* Drone Fabrication */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-6">
         <div className="col-span-1">
            <Panel title="无人机组装">
                <div className="space-y-4">
                    {Object.values(state.drones).map(drone => {
                        const affordable = canAfford(state.resources, drone.cost);
                        return (
                            <div key={drone.id} className="bg-space-900 p-3 rounded border border-space-700">
                                <div className="flex justify-between items-center mb-1">
                                    <span className="font-bold text-white">{drone.name}</span>
                                    <span className="text-xs bg-space-800 px-2 py-1 rounded text-space-accent">T{drone.tier}</span>
                                </div>
                                <div className="text-xs text-slate-400 mb-2">速率: {drone.miningRate}m³ / {drone.cycleTime}秒</div>
                                <ResourceCost costs={drone.cost} />
                                <div className="mt-2 flex justify-between items-center">
                                    <span className="text-sm text-slate-500">已拥有: {drone.count}</span>
                                    <Button onClick={() => actions.buildDrone(drone.id)} disabled={!affordable} className="text-xs px-2 py-1">建造</Button>
                                </div>
                            </div>
                        )
                    })}
                </div>
            </Panel>
            <div className="mt-4 p-4 bg-space-800 border border-space-700 rounded-lg text-center">
                <div className="text-2xl font-mono text-space-highlight">{availableDrones}</div>
                <div className="text-xs text-slate-500 uppercase tracking-wider">空闲无人机</div>
            </div>
         </div>

         {/* Asteroid Belts */}
         <div className="col-span-2 space-y-4">
             {state.belts.map(belt => (
                 <div key={belt.id} className={`relative overflow-hidden bg-space-800 border ${belt.currentAmount <= 0 ? 'border-red-900 opacity-50' : 'border-space-700'} rounded-lg p-4`}>
                     <div className="flex justify-between items-start mb-2 relative z-10">
                         <div>
                             <h3 className="font-bold text-lg text-white flex items-center gap-2">
                                 {belt.name} 
                                 <span className={`text-xs px-2 py-0.5 rounded ${belt.tier === BeltTier.T1 ? 'bg-slate-700' : 'bg-yellow-900 text-yellow-200'}`}>{belt.tier}</span>
                             </h3>
                             <p className="text-sm text-slate-400">主要矿产: <span className="text-space-highlight">{belt.resourceType}</span></p>
                         </div>
                         <div className="text-right">
                             <div className="text-2xl font-mono text-slate-200">{Math.floor(belt.currentAmount).toLocaleString()} m³</div>
                             <div className="text-xs text-slate-500">剩余储量</div>
                         </div>
                     </div>
                     
                     {/* Depletion Bar */}
                     <div className="mb-4 relative z-10">
                         <ProgressBar value={belt.currentAmount} max={belt.maxAmount} color={belt.currentAmount < 1000 ? "bg-red-500" : "bg-emerald-500"} />
                     </div>

                     <div className="flex items-center justify-between bg-space-900/50 p-2 rounded relative z-10">
                         <div className="text-sm text-slate-300">
                             工作中无人机: <span className="font-mono font-bold text-white">{belt.activeDrones}</span>
                         </div>
                         <div className="flex gap-2">
                             <Button 
                                onClick={() => actions.assignDrone(belt.id, -1)} 
                                disabled={belt.activeDrones <= 0}
                                variant="secondary" 
                                className="px-2 py-1 text-xs"
                             >-</Button>
                             <Button 
                                onClick={() => actions.assignDrone(belt.id, 1)} 
                                disabled={availableDrones <= 0 || belt.currentAmount <= 0}
                                className="px-2 py-1 text-xs"
                             >+</Button>
                         </div>
                     </div>
                 </div>
             ))}
         </div>
      </section>
      
      {/* Manual Mining & Refining Fallback */}
      <section className="border-t border-space-700 pt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
            <h3 className="text-sm uppercase text-slate-500 font-bold mb-4">手动挖掘协议</h3>
            <Button onClick={() => actions.manualMine(ResourceType.IronOre)} variant="secondary" className="w-full">
                手动挖掘 (铁矿石 +5)
            </Button>
        </div>
        <div>
            <h3 className="text-sm uppercase text-slate-500 font-bold mb-4">矿石粗精炼 (效率 50%)</h3>
            <div className="flex gap-2">
                <Button onClick={() => actions.manualRefine(ResourceType.IronOre, ResourceType.IronIngot)} variant="secondary" className="flex-1" disabled={(state.resources[ResourceType.IronOre]||0) < 2}>
                    2 矿 -> 1 铁锭
                </Button>
                <Button onClick={() => actions.manualRefine(ResourceType.CopperOre, ResourceType.CopperIngot)} variant="secondary" className="flex-1" disabled={(state.resources[ResourceType.CopperOre]||0) < 2}>
                    2 矿 -> 1 铜锭
                </Button>
            </div>
        </div>
      </section>
    </div>
  );
};

export const IndustryView: React.FC<ViewProps> = ({ state, actions }) => {
  const refineries = Object.values(state.buildings).filter(b => b.isRefinery);
  const factories = Object.values(state.buildings).filter(b => !b.isRefinery && b.production?.some(p => p.resource !== ResourceType.ResearchPoints && p.resource !== ResourceType.Energy));

  return (
    <div className="space-y-8">
        {/* Refining Section */}
        <section>
            <h3 className="text-xl text-white font-bold mb-4 flex items-center gap-2">
                <span>🔥</span> 精炼作业
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {refineries.map(b => (
                    b.unlocked && <BuildingCard key={b.id} building={b} resources={state.resources} onBuy={() => actions.buyBuilding(b.id)} />
                ))}
            </div>
        </section>

        {/* Manufacturing Section */}
        <section>
            <h3 className="text-xl text-white font-bold mb-4 flex items-center gap-2">
                <span>🏭</span> 制造产线
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {factories.map(b => (
                    b.unlocked && <BuildingCard key={b.id} building={b} resources={state.resources} onBuy={() => actions.buyBuilding(b.id)} />
                ))}
            </div>
        </section>
    </div>
  );
};

export const ResearchView: React.FC<ViewProps> = ({ state, actions }) => {
  const labs = Object.values(state.buildings).filter(b => b.production?.some(p => p.resource === ResourceType.ResearchPoints));
  
  return (
    <div className="space-y-8">
      <section>
        <h3 className="text-lg font-bold text-space-highlight mb-4 flex items-center gap-2">
          <span>🔬</span> 科研设施
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {labs.map(b => (
             b.unlocked && <BuildingCard key={b.id} building={b} resources={state.resources} onBuy={() => actions.buyBuilding(b.id)} />
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-lg font-bold text-space-highlight mb-4 flex items-center gap-2">
          <span>🧬</span> 可用科技
        </h3>
        <div className="space-y-4">
          {Object.values(state.techs).map((tech) => {
            if (tech.researched) return null; 
            if (tech.reqTech && !state.techs[tech.reqTech].researched) return null;

            const affordable = canAfford(state.resources, tech.cost);

            return (
              <div key={tech.id} className="bg-space-800 border border-space-700 p-4 rounded-lg flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="flex-1">
                  <h4 className="font-bold text-white">{tech.name}</h4>
                  <p className="text-sm text-slate-400">{tech.description}</p>
                  <ResourceCost costs={tech.cost} />
                </div>
                <Button 
                  onClick={() => actions.researchTech(tech.id)} 
                  disabled={!affordable}
                  variant="secondary"
                  className="shrink-0"
                >
                  研究
                </Button>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
};

export const ShipyardView: React.FC<ViewProps> = ({ state }) => {
    return (
        <div className="text-center p-10">
            <h2 className="text-2xl font-bold text-slate-500">船坞正在重建中</h2>
            <p className="text-slate-400 mt-2">船坞模块正在更新以支持新的小队和装备系统。请使用“行动”模块。</p>
        </div>
    )
};

export const OperationsView: React.FC<ViewProps> = ({ state, actions }) => {
  const canRecruit = state.squad.length < 3 && canAfford(state.resources, RECRUIT_COST);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-[calc(100vh-12rem)]">
      
      {/* Left Column: Squad Management */}
      <div className="lg:col-span-1 flex flex-col gap-4 overflow-y-auto">
         <Panel title="小队指挥">
             <div className="space-y-4">
                 {state.squad.map((hero) => (
                     <div key={hero.id} className={`p-3 rounded border relative ${hero.isDead ? 'bg-red-900/20 border-red-800' : 'bg-space-900 border-space-700'}`}>
                         <div className="flex justify-between items-center mb-1">
                             <span className={`font-bold ${hero.isDead ? 'text-red-500 line-through' : 'text-white'}`}>{hero.name}</span>
                             <span className="text-xs text-slate-500">{hero.class}</span>
                         </div>
                         {hero.isDead ? (
                             <div className="text-red-400 text-xs font-bold text-center py-2">KIA - 需要克隆体重建</div>
                         ) : (
                             <div className="space-y-1">
                                 <div className="flex justify-between text-xs text-slate-400">
                                     <span>HP</span>
                                     <span>{hero.stats.hp} / {hero.stats.maxHp}</span>
                                 </div>
                                 <ProgressBar value={hero.stats.hp} max={hero.stats.maxHp} color={hero.stats.hp < hero.stats.maxHp * 0.3 ? 'bg-red-500' : 'bg-emerald-500'} />
                                 <div className="grid grid-cols-4 gap-1 mt-2 text-[10px] text-center text-slate-500">
                                     <div className="bg-space-800 rounded p-1"><div className="text-white font-bold">{hero.stats.attack}</div>攻</div>
                                     <div className="bg-space-800 rounded p-1"><div className="text-white font-bold">{hero.stats.defense}</div>防</div>
                                     <div className="bg-space-800 rounded p-1"><div className="text-white font-bold">{hero.stats.speed}</div>速</div>
                                     <div className="bg-space-800 rounded p-1"><div className="text-purple-400 font-bold">{hero.stats.psi}</div>灵</div>
                                 </div>
                             </div>
                         )}
                     </div>
                 ))}
                 
                 {state.squad.length < 3 && (
                     <div className="border border-dashed border-space-700 rounded p-4 text-center">
                         <p className="text-sm text-slate-400 mb-2">招募干员</p>
                         <div className="flex flex-wrap gap-2 justify-center">
                             {Object.values(HeroClass).map(c => (
                                 <button 
                                    key={c}
                                    onClick={() => actions.recruitHero(c)}
                                    disabled={!canRecruit}
                                    className="px-2 py-1 text-xs bg-space-800 hover:bg-space-700 border border-space-600 rounded text-slate-200"
                                 >
                                     {c}
                                 </button>
                             ))}
                         </div>
                         <div className="mt-2">
                             <ResourceCost costs={RECRUIT_COST} />
                         </div>
                     </div>
                 )}
             </div>
         </Panel>
      </div>

      {/* Middle/Right: Combat & Map */}
      <div className="lg:col-span-2 flex flex-col gap-4 h-full">
          {/* Expedition Controls */}
          <div className="bg-space-800 p-4 rounded border border-space-700 flex justify-between items-center">
              <div>
                  <h3 className="font-bold text-white">行星地表扫描</h3>
                  <p className="text-xs text-slate-400">部署小队至活跃区域获取资源。</p>
              </div>
              <Button 
                onClick={() => actions.startExpedition(1)} 
                disabled={state.combat.inCombat || state.squad.every(h => h.isDead) || state.squad.length === 0}
                variant={state.combat.inCombat ? 'secondary' : 'primary'}
                className={state.combat.inCombat ? 'animate-pulse' : ''}
              >
                  {state.combat.inCombat ? '信号连接中...' : '部署小队 (区域 1)'}
              </Button>
          </div>

          {/* Combat Log Console */}
          <div className="flex-1 bg-black/50 border border-space-700 rounded-lg p-4 font-mono text-sm overflow-hidden flex flex-col">
              <div className="flex-1 overflow-y-auto space-y-1 flex flex-col-reverse">
                  {state.combat.log.length === 0 && <div className="text-slate-600 italic">等待战斗遥测数据...</div>}
                  {state.combat.log.map((log, idx) => (
                      <div key={idx} className={`break-words ${log.includes('伤害') ? 'text-white' : log.includes('失败') || log.includes('警告') || log.includes('摧毁') ? 'text-red-400' : log.includes('胜利') ? 'text-emerald-400' : 'text-slate-400'}`}>
                          <span className="opacity-50 mr-2">[{new Date().toLocaleTimeString()}]</span>
                          {log}
                      </div>
                  ))}
              </div>
          </div>
      </div>
    </div>
  );
};
