import React, { useState, useEffect } from 'react';
import { Zap, ArrowRight, ShieldCheck, AlertCircle, BarChart } from 'lucide-react';
import { getPredictiveInsights } from '../services/geminiService';
import { PredictionResult, DailyStat, UserProfile } from '../types';
import { supabase } from '../lib/supabaseClient';

interface Props {
  user: UserProfile;
}

const PredictiveInsights: React.FC<Props> = ({ user }) => {
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [userData, setUserData] = useState<any>(null);

  useEffect(() => {
    fetchUserData();
  }, [user.id]);

  const fetchUserData = async () => {
    if (!user.id) return;
    const { data } = await supabase.from('wellness_logs').select('*').eq('user_id', user.id);
    
    if (data && data.length > 0) {
      const history: DailyStat[] = data.map((d: any) => ({ ...d, caloriesBurned: d.calories_burned }));
      const avgSleep = (history.reduce((acc, curr) => acc + curr.sleep, 0) / history.length).toFixed(1);
      const avgSteps = Math.round(history.reduce((acc, curr) => acc + curr.activity, 0) / history.length);
      const avgStress = Math.round(history.reduce((acc, curr) => acc + curr.stress, 0) / history.length);
      
      setUserData({
        avgSleep, avgSteps, avgStress,
        dataPoints: history.length,
        source: 'Live Tracking'
      });
    } else {
      setUserData({
        avgSleep: user.avgSleep,
        avgSteps: user.activityLevel === 'High' ? 10000 : user.activityLevel === 'Moderate' ? 5000 : 2000,
        avgStress: user.baselineMood === 'Stressed' ? 80 : 40,
        dataPoints: 0,
        source: 'Profile Baseline'
      });
    }
  };

  const generatePrediction = async () => {
    if (!userData) return;
    setLoading(true);
    const dataPayload = {
      avgSleep: userData.avgSleep,
      avgSteps: userData.avgSteps,
      stressLevels: userData.avgStress > 50 ? "High" : "Low",
      dietQuality: user.dietType
    };
    const data = await getPredictiveInsights(dataPayload, user);
    setResult(data);
    setLoading(false);
  };

  return (
    <div className="h-full w-full max-w-4xl mx-auto pt-10 pb-24 px-4 overflow-y-auto custom-scrollbar">
      <div className="text-center mb-10">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-cyan-900/30 border border-cyan-500/50 shadow-[0_0_50px_rgba(6,182,212,0.2)] mb-4 animate-float">
          <Zap size={40} className="text-cyan-400" />
        </div>
        <h2 className="text-4xl font-bold text-white mb-2 tracking-tight">Future Health Cast</h2>
        <p className="text-cyan-200/60 max-w-md mx-auto">
          AI-driven probability engine forecasting your wellness trajectory based on your {userData?.source === 'Live Tracking' ? 'actual data' : 'profile baseline'}.
        </p>
      </div>

      {!userData ? (
        <div className="flex flex-col items-center justify-center p-8 glass-panel rounded-2xl border-dashed border-slate-700">
           <BarChart className="text-slate-600 mb-4" size={48} />
           <p className="text-xl text-slate-400 mb-2">Initializing...</p>
        </div>
      ) : (
        !result && !loading && (
          <div className="flex flex-col items-center">
             <div className="glass-panel p-8 rounded-2xl max-w-md w-full text-center border-cyan-500/20">
               <div className="grid grid-cols-2 gap-4 mb-6 text-sm text-slate-400 text-left bg-slate-900/50 p-4 rounded-xl">
                 <div>Sleep Avg: <span className="text-white">{userData.avgSleep}h</span></div>
                 <div>Est. Steps: <span className="text-white">{userData.avgSteps}</span></div>
                 <div>Stress Ind: <span className="text-white">{userData.avgStress}</span></div>
                 <div>Source: <span className="text-cyan-400">{userData.source}</span></div>
               </div>
               <button onClick={generatePrediction} className="w-full py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all flex justify-center items-center gap-2">
                 Run Simulation <ArrowRight size={18} />
               </button>
             </div>
          </div>
        )
      )}

      {loading && (
        <div className="flex flex-col items-center justify-center py-12">
          <div className="w-24 h-24 border-4 border-cyan-900 border-t-cyan-400 rounded-full animate-spin"></div>
          <p className="mt-6 text-cyan-400 tracking-widest font-mono text-sm">CALCULATING PROBABILITIES...</p>
        </div>
      )}

      {result && (
        <div className="animate-float space-y-6">
          <div className={`glass-panel p-6 rounded-2xl border-l-4 ${result.riskLevel === 'High' ? 'border-l-red-500' : 'border-l-green-500'} bg-gradient-to-r from-slate-900 to-transparent`}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <h3 className="text-slate-400 text-sm uppercase tracking-wider">Projected Risk Profile</h3>
                <div className={`text-3xl font-bold ${result.riskLevel === 'High' ? 'text-red-400' : 'text-green-400'}`}>{result.riskLevel}</div>
              </div>
              {result.riskLevel === 'High' ? <AlertCircle className="text-red-500" size={32} /> : <ShieldCheck className="text-green-500" size={32} />}
            </div>
            <p className="text-slate-300 leading-relaxed">{result.summary}</p>
          </div>
          <div className="glass-panel p-6 rounded-2xl border-white/5">
            <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2"><Zap size={20} className="text-yellow-400" /> Recommendations</h3>
            <ul className="space-y-3">
              {result.recommendations.map((rec, i) => (
                <li key={i} className="flex items-start gap-3 p-3 rounded-lg bg-slate-800/50">
                  <span className="flex-shrink-0 w-6 h-6 rounded-full bg-cyan-500/20 text-cyan-400 flex items-center justify-center text-xs font-bold mt-0.5">{i + 1}</span>
                  <span className="text-slate-200">{rec}</span>
                </li>
              ))}
            </ul>
          </div>
          <button onClick={() => setResult(null)} className="w-full py-3 text-slate-400 hover:text-white transition-colors">Reset Simulation</button>
        </div>
      )}
    </div>
  );
};

export default PredictiveInsights;