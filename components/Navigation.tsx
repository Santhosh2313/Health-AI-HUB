import React from 'react';
import { AppTab } from '../types';
import { Home, Brain, Activity, LineChart, Zap, Users, Dumbbell, Utensils } from 'lucide-react';

interface NavigationProps {
  activeTab: AppTab;
  onTabChange: (tab: AppTab) => void;
}

const Navigation: React.FC<NavigationProps> = ({ activeTab, onTabChange }) => {
  const navItems = [
    { id: AppTab.HOME, icon: Home, label: 'Hub' },
    { id: AppTab.MENTAL_HEALTH, icon: Brain, label: 'Mind' },
    { id: AppTab.FOOD, icon: Utensils, label: 'Nutrition' },
    { id: AppTab.EXERCISE, icon: Dumbbell, label: 'Workout' },
    { id: AppTab.SYMPTOM_CHECKER, icon: Activity, label: 'Check' },
    { id: AppTab.WELLNESS, icon: LineChart, label: 'Track' },
    { id: AppTab.PREDICTIVE, icon: Zap, label: 'Future' },
    { id: AppTab.COMMUNITY, icon: Users, label: 'Social' },
  ];

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 flex justify-center pb-4 pt-2 bg-gradient-to-t from-slate-950 via-slate-900/90 to-transparent pointer-events-none">
      <nav className="glass-panel px-4 py-3 rounded-full flex gap-4 md:gap-6 shadow-[0_0_20px_rgba(0,0,0,0.5)] pointer-events-auto transition-all duration-300 hover:shadow-cyan-500/20 overflow-x-auto max-w-[95vw] custom-scrollbar">
        {navItems.map((item) => {
          const isActive = activeTab === item.id;
          const Icon = item.icon;
          
          return (
            <button
              key={item.id}
              onClick={() => onTabChange(item.id)}
              className={`relative group flex flex-col items-center justify-center w-10 md:w-12 h-10 md:h-12 flex-shrink-0 transition-all duration-300 ${
                isActive ? 'text-cyan-400 -translate-y-2' : 'text-slate-400 hover:text-white'
              }`}
            >
              <div className={`absolute inset-0 bg-cyan-400/20 rounded-full blur-xl transition-opacity duration-300 ${isActive ? 'opacity-100' : 'opacity-0 group-hover:opacity-50'}`} />
              
              <Icon 
                size={22} 
                className={`z-10 transition-transform duration-300 ${isActive ? 'scale-110' : 'group-hover:scale-105'}`} 
                strokeWidth={isActive ? 2.5 : 2}
              />
              
              {isActive && (
                <span className="absolute -bottom-5 text-[8px] md:text-[10px] font-bold tracking-wider text-cyan-400 uppercase animate-pulse">
                  {item.label}
                </span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export default Navigation;