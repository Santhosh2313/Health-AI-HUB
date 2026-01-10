import React, { useState, useEffect, useRef } from 'react';
import { Utensils, Upload, Camera, Plus, CheckCircle, Leaf, Zap, Loader2 } from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, BarChart, Bar, XAxis, YAxis } from 'recharts';
import { analyzeFoodImage } from '../services/geminiService';
import { UserProfile, FoodEntry, NutritionAnalysis } from '../types';
import { supabase } from '../lib/supabaseClient';

interface Props {
  user: UserProfile;
}

const FoodModule: React.FC<Props> = ({ user }) => {
  const [foodName, setFoodName] = useState('');
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [currentAnalysis, setCurrentAnalysis] = useState<NutritionAnalysis | null>(null);
  const [dailyLog, setDailyLog] = useState<FoodEntry[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchDailyLog();
  }, [user.id]);

  const fetchDailyLog = async () => {
    if (!user.id) return;
    // Get logs for today
    const startOfDay = new Date().setHours(0,0,0,0);
    const { data } = await supabase
      .from('food_logs')
      .select('*')
      .eq('user_id', user.id)
      .gte('timestamp', startOfDay);
    
    if (data) {
      const mapped: FoodEntry[] = data.map((d: any) => ({
        id: d.id,
        timestamp: d.timestamp,
        image: d.image_base64 || '', // Use stored base64 (or ideally URL)
        analysis: {
          foodName: d.food_name,
          calories: d.calories,
          macros: { protein: d.protein, carbs: d.carbs, fats: d.fats },
          micros: { fiber: d.fiber, sugar: d.sugar, vitamins: [] }, // Vits not stored individually in flat schema for brevity
          healthScore: d.health_score,
          aiFeedback: d.ai_feedback,
          nextMealSuggestion: "Water" // Not stored for now
        }
      }));
      setDailyLog(mapped);
    }
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setImagePreview(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleAnalyze = async () => {
    if ((!imagePreview && !foodName) || isAnalyzing) return;
    setIsAnalyzing(true);
    setCurrentAnalysis(null);

    const base64Image = imagePreview ? imagePreview.split(',')[1] : ''; 
    const result = await analyzeFoodImage(base64Image, foodName, user);
    setCurrentAnalysis(result);
    setIsAnalyzing(false);
  };

  const handleLogFood = async () => {
    if (!currentAnalysis || !imagePreview || !user.id) return;

    // 1. Insert to Food Logs
    await supabase.from('food_logs').insert({
      user_id: user.id,
      food_name: currentAnalysis.foodName,
      calories: currentAnalysis.calories,
      protein: currentAnalysis.macros.protein,
      carbs: currentAnalysis.macros.carbs,
      fats: currentAnalysis.macros.fats,
      fiber: currentAnalysis.micros.fiber,
      sugar: currentAnalysis.micros.sugar,
      health_score: currentAnalysis.healthScore,
      ai_feedback: currentAnalysis.aiFeedback,
      image_base64: imagePreview, // Not optimal but fits requests
      timestamp: Date.now()
    });

    // 2. Update Wellness Logs (Calories)
    const todayStr = new Date().toLocaleDateString('en-US', { weekday: 'short' });
    const { data: logs } = await supabase.from('wellness_logs').select('*').eq('user_id', user.id).eq('day', todayStr);

    if (logs && logs.length > 0) {
      await supabase.from('wellness_logs').update({
        calories_consumed: (logs[0].calories_consumed || 0) + currentAnalysis.calories
      }).eq('id', logs[0].id);
    } else {
       await supabase.from('wellness_logs').insert({
         user_id: user.id,
         day: todayStr,
         sleep: 0, stress: 50, activity: 0,
         calories_consumed: currentAnalysis.calories
       });
    }

    fetchDailyLog();
    setFoodName('');
    setImagePreview(null);
    setCurrentAnalysis(null);
  };

  // Macro Data for Chart
  const macroData = currentAnalysis ? [
    { name: 'Protein', value: currentAnalysis.macros.protein, color: '#3b82f6' },
    { name: 'Carbs', value: currentAnalysis.macros.carbs, color: '#10b981' },
    { name: 'Fats', value: currentAnalysis.macros.fats, color: '#f59e0b' },
  ] : [];

  const microData = currentAnalysis ? [
    { name: 'Fiber', value: currentAnalysis.micros.fiber },
    { name: 'Sugar', value: currentAnalysis.micros.sugar },
  ] : [];

  return (
    <div className="h-full w-full max-w-6xl mx-auto pt-10 pb-24 px-4 overflow-y-auto custom-scrollbar">
      <div className="text-center mb-10">
        <div className="inline-block p-4 rounded-full bg-green-500/10 border border-green-500/30 mb-3 shadow-[0_0_30px_rgba(34,197,94,0.3)] animate-float">
          <Utensils size={40} className="text-green-400" />
        </div>
        <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-green-400 to-emerald-500 neon-text">
          Nutri-Vision Intelligence
        </h2>
        <p className="text-slate-400 mt-2">AI-Powered Macro & Micro Analysis</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-6">
          <div className="glass-panel p-6 rounded-2xl border-green-500/20">
             <h3 className="text-white font-bold mb-4 flex items-center gap-2">
               <Camera size={18} className="text-green-400" /> Input Stream
             </h3>
             <div 
               className={`relative h-48 rounded-xl border-2 border-dashed transition-all overflow-hidden cursor-pointer group ${imagePreview ? 'border-green-500/50' : 'border-slate-700 hover:border-green-400'}`}
               onClick={() => fileInputRef.current?.click()}
             >
               {imagePreview ? (
                 <img src={imagePreview} alt="Preview" className="w-full h-full object-cover" />
               ) : (
                 <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-500 group-hover:text-green-400">
                   <Upload size={32} className="mb-2" />
                   <p className="text-sm">Click to upload food image</p>
                 </div>
               )}
               <input type="file" ref={fileInputRef} onChange={handleImageUpload} className="hidden" accept="image/*" />
             </div>
             <div className="mt-4 flex gap-2">
               <input type="text" placeholder="Food Name (Optional)" value={foodName} onChange={(e) => setFoodName(e.target.value)} className="flex-1 bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:border-green-500 outline-none" />
               <button onClick={handleAnalyze} disabled={isAnalyzing || !imagePreview} className="bg-green-600 hover:bg-green-500 text-white px-6 rounded-lg font-bold disabled:opacity-50 flex items-center gap-2">
                 {isAnalyzing ? <Loader2 className="animate-spin" /> : <Zap size={18} fill="currentColor" />} Analyze
               </button>
             </div>
          </div>

          {currentAnalysis && (
            <div className="glass-panel p-6 rounded-2xl border-green-500/20 animate-slide-up">
              <div className="flex justify-between items-start mb-6">
                <div>
                   <h3 className="text-xl font-bold text-white">{currentAnalysis.foodName}</h3>
                   <div className="flex items-center gap-2 mt-1">
                     <span className="text-orange-400 font-bold text-lg">{currentAnalysis.calories} kcal</span>
                   </div>
                </div>
                <button onClick={handleLogFood} className="bg-slate-800 hover:bg-green-900/50 text-green-400 border border-green-500/30 px-4 py-2 rounded-lg flex items-center gap-2">
                   <Plus size={16} /> Log Meal
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                 <div className="h-40 relative">
                    <p className="absolute top-0 left-0 text-xs text-slate-400">Macros</p>
                    <ResponsiveContainer width="100%" height="100%">
                       <PieChart>
                          <Pie data={macroData} innerRadius={40} outerRadius={60} paddingAngle={5} dataKey="value">
                            {macroData.map((entry, index) => <Cell key={`cell-${index}`} fill={entry.color} />)}
                          </Pie>
                          <RechartsTooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }} />
                       </PieChart>
                    </ResponsiveContainer>
                 </div>
                 <div className="h-40 relative">
                    <p className="absolute top-0 left-0 text-xs text-slate-400">Micros</p>
                    <ResponsiveContainer width="100%" height="100%">
                       <BarChart data={microData}>
                          <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
                          <YAxis stroke="#64748b" fontSize={10} />
                          <RechartsTooltip cursor={{fill: 'rgba(255,255,255,0.05)'}} contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }} />
                          <Bar dataKey="value" fill="#818cf8" radius={[4, 4, 0, 0]} barSize={20} />
                       </BarChart>
                    </ResponsiveContainer>
                 </div>
              </div>
              <div className="bg-slate-900/50 p-3 rounded-lg border-l-2 border-green-500 mb-2">
                 <p className="text-xs text-green-400 font-bold uppercase mb-1">AI Insight</p>
                 <p className="text-sm text-slate-300 italic">"{currentAnalysis.aiFeedback}"</p>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
           <div className="glass-panel p-6 rounded-2xl border-white/5 h-full flex flex-col">
              <h3 className="text-white font-bold mb-4 flex items-center gap-2">
                <Leaf size={18} className="text-green-400" /> Daily Intake Log
              </h3>
              {dailyLog.length === 0 ? (
                <div className="flex-1 flex flex-col items-center justify-center text-slate-500 border-2 border-dashed border-slate-800 rounded-xl p-8">
                   <Utensils size={32} className="mb-2 opacity-50" />
                   <p>No meals logged today.</p>
                </div>
              ) : (
                <div className="space-y-3 flex-1 overflow-y-auto custom-scrollbar pr-2 max-h-[500px]">
                   {dailyLog.map((entry) => (
                     <div key={entry.id} className="bg-slate-800/50 p-3 rounded-xl flex gap-3 items-center group hover:bg-slate-800 transition-colors">
                        <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 border border-slate-700">
                           {entry.image && <img src={entry.image} className="w-full h-full object-cover" alt="food" />}
                        </div>
                        <div className="flex-1">
                           <h4 className="text-white font-bold text-sm">{entry.analysis.foodName}</h4>
                           <div className="flex gap-2 text-xs text-slate-400">
                              <span>{entry.analysis.calories} kcal</span>
                              <span className="text-blue-400">P: {entry.analysis.macros.protein}g</span>
                           </div>
                        </div>
                     </div>
                   ))}
                </div>
              )}
           </div>
        </div>
      </div>
    </div>
  );
};

export default FoodModule;