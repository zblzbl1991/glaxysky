
import React from 'react';
import { Tab } from '../types';

interface SidebarProps {
  currentTab: Tab;
  setTab: (tab: Tab) => void;
  unlockedTabs: Tab[];
}

const ICONS: Record<Tab, string> = {
  [Tab.Dashboard]: "📊",
  [Tab.Mining]: "⛏️",
  [Tab.Industry]: "🏭",
  [Tab.Research]: "🔬",
  [Tab.Shipyard]: "🚀",
  [Tab.Operations]: "⚔️",
};

export const Sidebar: React.FC<SidebarProps> = ({ currentTab, setTab, unlockedTabs }) => {
  return (
    <aside className="w-20 md:w-64 bg-space-900 border-r border-space-700 flex flex-col h-full shrink-0 z-20">
      <div className="p-4 border-b border-space-700">
        <h1 className="hidden md:block text-xl font-bold text-space-highlight tracking-widest">NEXUS</h1>
        <h1 className="md:hidden text-xl font-bold text-space-highlight text-center">NX</h1>
      </div>
      <nav className="flex-1 py-4 space-y-2 overflow-y-auto">
        {Object.values(Tab).map((tab) => {
          if (!unlockedTabs.includes(tab)) return null;
          const isActive = currentTab === tab;
          return (
            <button
              key={tab}
              onClick={() => setTab(tab)}
              className={`w-full flex items-center px-4 py-3 transition-colors ${
                isActive 
                  ? 'bg-space-800 text-space-highlight border-r-2 border-space-accent' 
                  : 'text-slate-400 hover:bg-space-800/50 hover:text-slate-200'
              }`}
            >
              <span className="text-xl md:mr-3">{ICONS[tab]}</span>
              <span className="hidden md:block font-medium tracking-wide">{tab}</span>
            </button>
          );
        })}
      </nav>
      <div className="p-4 border-t border-space-700 text-xs text-slate-500 text-center">
        v0.2.0 Beta
      </div>
    </aside>
  );
};
