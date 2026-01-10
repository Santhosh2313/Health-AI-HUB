import React, { useState, useEffect } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import { Trophy, Moon, Footprints, Plus, Save, Target, Utensils } from 'lucide-react';
import { DailyStat, UserProfile } from '../types';
import { supabase } from '../lib/supabaseClient';

interface Props {
  user: UserProfile;
}

const WellnessTracker: React.FC<Props> = ({ user }) => {
  const [history, setHistory] = useState<DailyStat[]>([]);
  
  // Input form state
  const [todaySleep, setTodaySleep] = useState<string>('');
  const [todayStress, setTodayStress] = useState<string>('');
  const [todaySteps, setTodaySteps] = useState<string>('');
  const [showInput, setShowInput] = useState(false);

  useEffect(() => {
    fetchHistory();
  }, [user.id]);

  const fetchHistory = async () => {
    if (!user.id) return;
    const { data, error } = await supabase
      .from('wellness_logs')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: true })
      .limit(14); // Last 14 days
    
    if (data) {
      // Map DB snake_case to CamelCase types if needed, or adjust types. 
      // Current table uses camelCase compatible names or simple mapping.
      const mapped = data.map((d: any) => ({
        id: d.id,
        day: d.day,
        sleep: d.sleep,
        stress: d.stress,
        activity: d.activity,
        caloriesBurned: d.calories_burned,
        caloriesConsumed: d.calories_consumed,
        workoutsCompleted: d.workouts_completed
      }));
      setHistory(mapped);
    }
  };

  const handleSave = async () => {
    if (!todaySleep || !todayStress || !todaySteps || !user.id) return;

    const todayStr = new Date().toLocaleDateString('en-US', { weekday: 'short' });
    
    // Check if entry exists for today
    const existingEntry = history.find(h => h.day === todayStr && new Date().getDate() === new Date().getDate()); // Simple check, ideally check date match properly
    // For simplicity, just inserting new or updating if logic allowed. Here strict append for MVP.
    
    const { error } = await supabase
      .from('wellness_logs')
      .insert([
        {
          user_id: user.id,
          day: todayStr,
          sleep: parseFloat(todaySleep),
          stress: parseInt(todayStress),
          activity: parseInt(todaySteps),
          calories_burned: existingEntry ? existingEntry.caloriesBurned : 0,
          calories_consumed: existingEntry ? existingEntry.caloriesConsumed : 0,
          workouts_completed: existingEntry ? existingEntry.workoutsCompleted : 0
        }
      ]);

    if (!error) {
       fetchHistory();
       setTodaySleep('');
       setTodayStress('');
       setTodaySteps('');
       setShowInput(false);
    } else {
       console.error(error);
    }
  };

  // Calculations
  const avgSleep = history.length > 0 
    ? (history.reduce((acc, curr) => acc + curr.sleep, 0) / history.length).toFixed(1) 
    : user.avgSleep || '0';

  const totalSteps = history.reduce((acc, curr) => acc + curr.activity, 0);
  const totalBurned = history.reduce((acc, curr) => acc + (curr.caloriesBurned || 0), 0);
  const totalConsumed = history.reduce((acc, curr) => acc + (curr.caloriesConsumed || 0), 0);
  const netCalories = totalConsumed - totalBurned;
  
  const avgSteps = history.length > 0 
    ? Math.round(totalSteps / history.length) 
    : 0;
  
  let streak = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    if (history[i].activity > 5000 || (history[i].workoutsCompleted || 0) > 0) streak++;
    else break;
  }

  const StatCard: React.FC<{ icon: any; title: string; value: string; color: string; sub: string }> = ({ icon: Icon, title, value, color, sub }) => (
    <div className={`glass-panel p-5 rounded-2xl border border-white/5 relative overflow-hidden group hover:border-${color}-500/50 transition-colors`}>
      <div className={`absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity text-${color}-400`}>
        <Icon size={64} />
      </div>
      <div className="flex items-center gap-3 mb-2">
        <div className={`p-2 rounded-lg bg-${color}-500/20 text-${color}-400`}>
          <Icon size={20} />
        </div>
        <h3 className="text-slate-400 text-sm font-medium">{title}</h3>
      </div>
      <div className="text-3xl font-bold text-white mb-1">{value}</div>
      <div className={`text-xs text-${color}-400`}>{sub}</div>
    </div>
  );

  return (
    <div className="h-full w-full max-w-6xl mx-auto pt-8 pb-24 px-4 overflow-y-auto custom-scrollbar">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 neon-text">
            Wellness Matrix
          </h2>
          <div className="flex items-center gap-2 text-sm text-slate-400 mt-1">
            <Target size={14} className="text-cyan-400" />
            <span>Target: <span className="text-white">{user.wellnessGoal}</span></span>
          </div>
        </div>
        <button 
          onClick={() => setShowInput(!showInput)}
          className="bg-cyan-600 hover:bg-cyan-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 transition-colors shadow-lg shadow-cyan-500/20"
        >
          <Plus size={18} /> Log Today
        </button>
      </div>

      {showInput && (
        <div className="glass-panel p-6 rounded-2xl border-cyan-500/30 mb-8 animate-fade-in">
          <h3 className="text-white font-bold mb-4">New Entry for {user.name}</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="block text-xs text-slate-400 mb-1">Sleep (Hours)</label>
              <input 
                type="number" 
                value={todaySleep} 
                onChange={e => setTodaySleep(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:border-cyan-500 outline-none"
                placeholder="e.g. 7.5"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Stress (0-100)</label>
              <input 
                type="number" 
                value={todayStress} 
                onChange={e => setTodayStress(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:border-cyan-500 outline-none"
                placeholder="e.g. 30"
              />
            </div>
            <div>
              <label className="block text-xs text-slate-400 mb-1">Activity (Steps)</label>
              <input 
                type="number" 
                value={todaySteps} 
                onChange={e => setTodaySteps(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700 rounded-lg p-3 text-white focus:border-cyan-500 outline-none"
                placeholder="e.g. 8000"
              />
            </div>
          </div>
          <button 
            onClick={handleSave}
            disabled={!todaySleep || !todayStress || !todaySteps}
            className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white py-3 rounded-lg font-bold transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <Save size={18} /> Save Data
          </button>
        </div>
      )}

      {/* Stats Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <StatCard icon={Utensils} title="Net Calories" value={`${netCalories > 0 ? '+' : ''}${netCalories.toLocaleString()}`} color={netCalories > 2000 ? "red" : "green"} sub="In - Out" />
        <StatCard icon={Moon} title="Avg Sleep" value={avgSleep} color="indigo" sub="Hours / Night" />
        <StatCard icon={Footprints} title="Avg Steps" value={avgSteps.toLocaleString()} color="cyan" sub="Daily Average" />
        <StatCard icon={Trophy} title="Current Streak" value={`${streak} Days`} color="yellow" sub="Active Lifestyle" />
      </div>

      {history.length === 0 ? (
        <div className="text-center py-20 opacity-50">
          <Footprints size={48} className="mx-auto mb-4 text-slate-600" />
          <p className="text-xl text-slate-400">Welcome, {user.name}!</p>
          <p className="text-sm text-slate-500">
             Your baseline sleep is set to {user.avgSleep}h.
             <br/>Log your first real entry to start building your streak.
          </p>
        </div>
      ) : (
        <>
          {/* Charts Row */}
          <div className="grid lg:grid-cols-2 gap-8 mb-8">
            <div className="glass-panel p-6 rounded-2xl border-white/5">
              <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                <span className="w-2 h-6 bg-gradient-to-b from-green-400 to-orange-400 rounded-full"></span>
                Calorie Balance (In vs Out)
              </h3>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={history}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                    <XAxis dataKey="day" stroke="#94a3b8" tick={{fontSize: 12}} />
                    <YAxis stroke="#94a3b8" tick={{fontSize: 12}} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                      cursor={{fill: 'rgba(255,255,255,0.05)'}}
                    />
                    <Legend />
                    <Bar dataKey="caloriesConsumed" name="Intake" fill="#10b981" radius={[4, 4, 0, 0]} stackId="a" />
                    <Bar dataKey="caloriesBurned" name="Burned" fill="#f97316" radius={[4, 4, 0, 0]} stackId="b" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="glass-panel p-6 rounded-2xl border-white/5">
              <h3 className="text-lg font-semibold text-white mb-6 flex items-center gap-2">
                 <span className="w-2 h-6 bg-purple-500 rounded-full"></span>
                Stress vs Activity
              </h3>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={history}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" vertical={false} />
                    <XAxis dataKey="day" stroke="#94a3b8" tick={{fontSize: 12}} />
                    <YAxis yAxisId="left" stroke="#c084fc" tick={{fontSize: 12}} />
                    <YAxis yAxisId="right" orientation="right" stroke="#06b6d4" tick={{fontSize: 12}} />
                    <Tooltip contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }} />
                    <Line yAxisId="left" type="monotone" dataKey="stress" stroke="#c084fc" strokeWidth={2} dot={{r:4}} />
                    <Line yAxisId="right" type="monotone" dataKey="activity" stroke="#06b6d4" strokeWidth={2} dot={{r:4}} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default WellnessTracker;