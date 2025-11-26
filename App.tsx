
import React, { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { ResourceBar } from './components/ResourceBar';
import { DashboardView, MiningView, IndustryView, ResearchView, ShipyardView, OperationsView } from './components/GameViews';
import { useGameEngine } from './hooks/useGameEngine';
import { Tab, HeroClass } from './types';

const App: React.FC = () => {
  const [currentTab, setTab] = useState<Tab>(Tab.Dashboard);
  const { state, manualMine, manualRefine, sellResource, buyBuilding, researchTech, buildDrone, assignDrone, recruitHero, startExpedition, resetSave } = useGameEngine();

  // Logic to unlock tabs based on progression
  const unlockedTabs: Tab[] = [Tab.Dashboard, Tab.Mining];
  
  if (state.techs['basic_processing'].researched || state.buildings['research_lab'].count > 0) {
    unlockedTabs.push(Tab.Industry);
    unlockedTabs.push(Tab.Research);
  }
  
  // Operations unlock with combat logistics
  if (state.techs['combat_logistics'].researched) {
    unlockedTabs.push(Tab.Operations);
  }

  const renderContent = () => {
    const props = {
      state,
      actions: { manualMine, manualRefine, sellResource, buyBuilding, researchTech, buildDrone, assignDrone, recruitHero, startExpedition }
    };

    switch (currentTab) {
      case Tab.Dashboard: return <DashboardView {...props} />;
      case Tab.Mining: return <MiningView {...props} />;
      case Tab.Industry: return <IndustryView {...props} />;
      case Tab.Research: return <ResearchView {...props} />;
      case Tab.Shipyard: return <ShipyardView {...props} />;
      case Tab.Operations: return <OperationsView {...props} />;
      default: return <div>Unknown Protocol</div>;
    }
  };

  return (
    <div className="flex h-screen bg-space-900 text-slate-200 font-sans overflow-hidden">
      <Sidebar currentTab={currentTab} setTab={setTab} unlockedTabs={unlockedTabs} />
      
      <main className="flex-1 flex flex-col relative overflow-hidden">
        <ResourceBar resources={state.resources} />
        
        <div className="flex-1 overflow-y-auto p-4 md:p-8 relative">
          {/* Background Ambient Effect */}
          <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-space-800/20 via-transparent to-transparent pointer-events-none -z-10" />
          
          <div className="max-w-7xl mx-auto pb-20 h-full flex flex-col">
            <div className="flex justify-between items-center mb-6 shrink-0">
              <h2 className="text-2xl font-bold text-white tracking-tight uppercase border-b-2 border-space-accent/50 pb-1">
                {currentTab}
              </h2>
              <button 
                onClick={() => { if(confirm('是否重置所有进度?')) resetSave(); }}
                className="text-xs text-slate-600 hover:text-rose-500 transition-colors"
              >
                系统重置
              </button>
            </div>
            
            <div className="flex-1">
               {renderContent()}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default App;
