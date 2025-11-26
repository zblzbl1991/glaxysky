import React from 'react';
import { ResourceType } from '../types';

export const ResourceBar = ({ resources }: { resources: Record<ResourceType, number> }) => {
  // Only show resources that are discovered (amount > 0 or explicitly core)
  const importantResources = [ResourceType.Energy, ResourceType.Credits];
  const displayableResources = Object.entries(resources).filter(([key, val]) => {
    return val > 0 || importantResources.includes(key as ResourceType);
  });

  return (
    <div className="bg-space-900/90 backdrop-blur-md border-b border-space-700 p-3 sticky top-0 z-10 overflow-x-auto">
      <div className="flex gap-4 md:gap-8 min-w-max px-2">
        {displayableResources.map(([key, val]) => (
          <div key={key} className="flex flex-col">
            <span className="text-[10px] uppercase text-slate-500 font-bold tracking-wider">{key}</span>
            <span className={`font-mono font-medium ${key === ResourceType.Energy ? 'text-yellow-400' : 'text-slate-200'}`}>
              {Math.floor(val).toLocaleString()}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
