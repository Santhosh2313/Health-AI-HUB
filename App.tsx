import React, { useState, useEffect } from 'react';
import Navigation from './components/Navigation';
import MentalHealth from './components/MentalHealth';
import SymptomChecker from './components/SymptomChecker';
import WellnessTracker from './components/WellnessTracker';
import PredictiveInsights from './components/PredictiveInsights';
import Community from './components/Community';
import ExerciseModule from './components/ExerciseModule';
import FoodModule from './components/FoodModule';
import PreventiveHealth from './components/PreventiveHealth';
import { AppTab, UserProfile } from './types';
import { Bot } from 'lucide-react';

const HomeView: React.FC<{ user: UserProfile | null, onNavigate: (tab: AppTab) => void }> = ({ user, onNavigate }) => (
  <div className="flex flex-col items-center justify-center h-full p-6 text-center animate-fade-in relative z-10 overflow-y-auto">
    <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-cyan-500/10 rounded-full blur-[100px] -z-10" />
    <div className="animate-float mb-8 relative">
      <div className="absolute inset-0 bg-cyan-400 blur-2xl opacity-20 rounded-full" />
      <Bot size={120} className="text-cyan-300 relative z-10 drop-shadow-[0_0_15px_rgba(6,182,212,0.8)]" />
    </div>
    <h1 className="text-4xl md:text-6xl font-bold text-white mb-2 tracking-tight">
      Welcome, <span className="text-cyan-400 neon-text">{user?.name}</span>
    </h1>
    <p className="text-xl text-slate-300 max-w-2xl mb-12 leading-relaxed">
      Your personal health ecosystem is active.
      <br/>
      <span className="text-sm text-slate-500">System Status: Online • Neural Sync: 100%</span>
    </p>
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 max-w-5xl w-full px-2">
      {[
        { icon: "🧠", label: "Mental Health AI", tab: AppTab.MENTAL_HEALTH },
        { icon: "🍏", label: "Nutrition AI", tab: AppTab.FOOD },
        { icon: "💪", label: "AI Workout", tab: AppTab.EXERCISE },
        { icon: "🛡️", label: "Preventive Care", tab: AppTab.PREVENTIVE_HEALTH },
        { icon: "🩺", label: "Symptom Scan", tab: AppTab.SYMPTOM_CHECKER },
        { icon: "🔮", label: "Predictive Health", tab: AppTab.PREDICTIVE },
        { icon: "📊", label: "Wellness Track", tab: AppTab.WELLNESS },
        { icon: "🌍", label: "Community", tab: AppTab.COMMUNITY },
      ].map((feat) => (
        <button
          key={feat.label}
          onClick={() => onNavigate(feat.tab)}
          className="glass-panel p-4 rounded-2xl hover:bg-slate-800/80 transition-all duration-300 group hover:-translate-y-2 hover:shadow-[0_0_20px_rgba(6,182,212,0.15)] text-left flex flex-col items-center md:items-start min-h-[140px]"
        >
          <span className="text-4xl mb-3 block group-hover:scale-110 transition-transform duration-300">{feat.icon}</span>
          <span className="text-slate-300 font-medium group-hover:text-cyan-400 transition-colors text-sm md:text-base">{feat.label}</span>
        </button>
      ))}
    </div>
  </div>
);

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<AppTab>(AppTab.HOME);
  const [loading, setLoading] = useState(true);
  
  // Default Demo User
  const [user] = useState<UserProfile>({
    id: 'demo-user-id',
    email: 'guest@healthai.hub',
    name: 'Traveler',
    age: '30',
    gender: 'Prefer not to say',
    baselineMood: 'Neutral',
    avgSleep: '7.5',
    activityLevel: 'Moderate',
    dietType: 'Balanced',
    wellnessGoal: 'Improve Overall Health'
  });

  useEffect(() => {
    // Simulating initialization sequence
    const timer = setTimeout(() => {
      setLoading(false);
    }, 2500);
    return () => clearTimeout(timer);
  }, []);

  const renderContent = () => {
    switch (activeTab) {
      case AppTab.HOME: return <HomeView user={user} onNavigate={setActiveTab} />;
      case AppTab.MENTAL_HEALTH: return <MentalHealth user={user} />;
      case AppTab.EXERCISE: return <ExerciseModule user={user} />;
      case AppTab.FOOD: return <FoodModule user={user} />;
      case AppTab.PREVENTIVE_HEALTH: return <PreventiveHealth user={user} />;
      case AppTab.SYMPTOM_CHECKER: return <SymptomChecker user={user} />;
      case AppTab.WELLNESS: return <WellnessTracker user={user} />;
      case AppTab.PREDICTIVE: return <PredictiveInsights user={user} />;
      case AppTab.COMMUNITY: return <Community user={user} />;
      default: return <HomeView user={user} onNavigate={setActiveTab} />;
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-slate-950 text-white relative overflow-hidden">
         <div className="absolute inset-0 bg-cyan-500/10 blur-[100px] animate-pulse" />
         <div className="relative z-10 animate-float flex flex-col items-center">
            <div className="p-6 rounded-full bg-cyan-900/30 border border-cyan-500/50 mb-6 shadow-[0_0_50px_rgba(6,182,212,0.4)]">
               <Bot size={80} className="text-cyan-400" />
            </div>
            <h1 className="text-4xl font-bold tracking-tight mb-2">HealthAI <span className="text-cyan-400 neon-text">Hub</span></h1>
            <div className="flex items-center gap-2">
               <div className="w-2 h-2 bg-cyan-400 rounded-full animate-ping" />
               <p className="text-cyan-500/60 font-mono text-xs tracking-widest">INITIALIZING NEURAL LINK...</p>
            </div>
         </div>
      </div>
    );
  }

  return (
    <div className="relative w-full h-screen bg-slate-950 text-white overflow-hidden font-sans selection:bg-cyan-500/30">
      <div className="absolute inset-0 z-0 pointer-events-none opacity-20" 
           style={{
             backgroundImage: 'radial-gradient(circle at 2px 2px, rgba(255,255,255,0.15) 1px, transparent 0)',
             backgroundSize: '40px 40px'
           }} 
      />
      
      <main className="relative z-10 h-full">
        {renderContent()}
      </main>

      <Navigation activeTab={activeTab} onTabChange={setActiveTab} />
    </div>
  );
};

export default App;