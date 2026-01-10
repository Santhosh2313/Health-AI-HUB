import React, { useState, useEffect } from 'react';
import { ShieldCheck, TrendingUp, AlertTriangle, Info, RefreshCw, ChevronDown, ChevronUp } from 'lucide-react';
import { generatePreventiveInsights } from '../services/geminiService';
import { UserProfile, DailyStat, FoodEntry, PreventiveInsight } from '../types';
import { supabase } from '../lib/supabaseClient';

interface Props {
  user: UserProfile;
}

const PreventiveHealth: React.FC<Props> = ({ user }) => {
  const [insights, setInsights] = useState<PreventiveInsight[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [dataAvailable, setDataAvailable] = useState(false);

  useEffect(() => {
    checkDataAvailability();
  }, [user.id]);

  const checkDataAvailability = async () => {
    if (!user.id) return;
    const { count: wCount } = await supabase.from('wellness_logs').select('*', { count: 'exact', head: true }).eq('user_id', user.id);
    const { count: fCount } = await supabase.from('food_logs').select('*', { count: 'exact', head: true }).eq('user_id', user.id);
    setDataAvailable(!!((wCount || 0) > 0 || (fCount || 0) > 0));
  };

  const runAnalysis = async () => {
    if (!dataAvailable || !user.id) return;
    setLoading(true);

    // Fetch data from DB
    const { data: wData } = await supabase.from('wellness_logs').select('*').eq('user_id', user.id).limit(14);
    const { data: fData } = await supabase.from('food_logs').select('*').eq('user_id', user.id).limit(20);

    const wellnessHistory: DailyStat[] = wData ? wData.map((d: any) => ({ ...d, caloriesBurned: d.calories_burned, caloriesConsumed: d.calories_consumed })) : [];
    
    // Map DB food logs to FoodEntry type expected by service
    const foodHistory: FoodEntry[] = fData ? fData.map((f: any) => ({
      id: f.id,
      timestamp: f.timestamp,
      image: f.image_base64 || '',
      analysis: {
        foodName: f.food_name,
        calories: f.calories,
        macros: { protein: f.protein, carbs: f.carbs, fats: f.fats },
        micros: { fiber: f.fiber, sugar: f.sugar, vitamins: [] },
        healthScore: f.health_score,
        aiFeedback: f.ai_feedback,
        nextMealSuggestion: "Water"
      }
    })) : [];

    const newInsights = await generatePreventiveInsights(user, wellnessHistory, foodHistory);
    setInsights(newInsights);
    setLoading(false);
  };

  const toggleExplanation = (id: string) => {
    setExpandedId(expandedId === id ? null : id);
  };

  const InsightCard: React.FC<{ insight: PreventiveInsight }> = ({ insight }) => {
    const isAlert = insight.type === 'Alert';
    const isPositive = insight.type === 'Positive';
    
    const borderColor = isAlert ? 'border-red-500/50' : isPositive ? 'border-green-500/50' : 'border-blue-500/50';
    const bgColor = isAlert ? 'bg-red-500/5' : isPositive ? 'bg-green-500/5' : 'bg-blue-500/5';
    const iconColor = isAlert ? 'text-red-400' : isPositive ? 'text-green-400' : 'text-blue-400';
    const Icon = isAlert ? AlertTriangle : isPositive ? TrendingUp : Info;

    return (
      <div className={`glass-panel rounded-xl p-0 border ${borderColor} ${bgColor} transition-all duration-300 hover:shadow-lg animate-slide-up overflow-hidden`}>
        <div className="p-5">
           <div className="flex justify-between items-start mb-2">
             <div className="flex items-center gap-2">
               <Icon className={iconColor} size={20} />
               <span className={`text-xs font-bold uppercase tracking-wider ${iconColor}`}>{insight.type}</span>
             </div>
             <span className="text-2xl font-bold text-white">{insight.metricVisual}</span>
           </div>
           <h3 className="text-lg font-bold text-slate-200 mb-1">{insight.title}</h3>
           <p className="text-sm text-slate-400 leading-relaxed mb-4">{insight.description}</p>
           <button onClick={() => toggleExplanation(insight.id)} className="flex items-center gap-1 text-xs text-slate-500 hover:text-cyan-400 transition-colors">
             <Info size={12} /> Why am I seeing this? 
             {expandedId === insight.id ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
           </button>
        </div>
        <div className={`bg-slate-950/50 px-5 transition-all duration-300 ease-in-out border-t border-white/5 ${expandedId === insight.id ? 'max-h-40 py-4 opacity-100' : 'max-h-0 py-0 opacity-0'}`}>
           <p className="text-xs text-slate-400 italic">
             <span className="text-cyan-500 not-italic font-semibold">AI Reasoning: </span>
             {insight.explanation}
           </p>
        </div>
      </div>
    );
  };

  return (
    <div className="h-full w-full max-w-4xl mx-auto pt-10 pb-24 px-4 overflow-y-auto custom-scrollbar">
      <div className="text-center mb-8">
        <div className="inline-block p-4 rounded-full bg-blue-500/10 border border-blue-500/30 mb-3 shadow-[0_0_30px_rgba(59,130,246,0.3)] animate-float">
          <ShieldCheck size={40} className="text-blue-400" />
        </div>
        <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-cyan-400 neon-text">Preventive Insight Engine</h2>
        <p className="text-slate-400 mt-2">Pattern recognition for long-term wellness awareness</p>
      </div>

      <div className="mb-6 flex justify-between items-center bg-slate-900/50 p-4 rounded-xl border border-white/5">
        <div className="flex items-center gap-2">
           <div className={`w-2 h-2 rounded-full ${dataAvailable ? 'bg-green-500 animate-pulse' : 'bg-red-500'}`} />
           <span className="text-xs text-slate-400">{dataAvailable ? "User Data Stream Active" : "Insufficient Data for Analysis"}</span>
        </div>
        <button onClick={runAnalysis} disabled={!dataAvailable || loading} className="flex items-center gap-2 bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-lg text-sm font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-[0_0_15px_rgba(37,99,235,0.3)]">
          {loading ? <RefreshCw className="animate-spin" size={16} /> : <ShieldCheck size={16} />} Generate Insights
        </button>
      </div>

      <div className="space-y-4">
        {loading ? (
          <div className="text-center py-12">
             <div className="w-16 h-16 border-4 border-blue-900 border-t-blue-400 rounded-full animate-spin mx-auto mb-4" />
             <p className="text-blue-400 text-sm tracking-widest animate-pulse">ANALYZING TRENDS...</p>
          </div>
        ) : insights.length > 0 ? (
          <div className="grid md:grid-cols-2 gap-4">
            {insights.map((insight) => <InsightCard key={insight.id} insight={insight} />)}
          </div>
        ) : (
          <div className="text-center py-12 glass-panel rounded-2xl border-dashed border-slate-700">
             <Info size={48} className="text-slate-600 mx-auto mb-4" />
             <h3 className="text-xl text-slate-400 font-bold mb-2">No Insights Yet</h3>
             <p className="text-slate-500 max-w-sm mx-auto">{dataAvailable ? "Click 'Generate Insights' to analyze your recent health patterns." : "Start logging your meals, sleep, and workouts to unlock preventive insights."}</p>
          </div>
        )}
      </div>
      <div className="mt-8 text-center">
         <p className="text-[10px] text-slate-600 uppercase tracking-widest border-t border-white/5 pt-4">Disclaimer: This module provides awareness based on user-entered data only. It is not a medical device and does not offer diagnosis.</p>
      </div>
    </div>
  );
};

export default PreventiveHealth;