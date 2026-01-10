import React, { useState } from 'react';
import { Bot, ChevronRight, Lock, Mail, User, Calendar, Activity, Heart, Moon, Zap, Loader2 } from 'lucide-react';
import { UserProfile } from '../types';
import { supabase } from '../lib/supabaseClient';

interface AuthProps {
  onLogin: (user: UserProfile) => void;
}

const InputGroup = ({ icon: Icon, children }: { icon: any, children: React.ReactNode }) => (
  <div className="relative group">
    <Icon className="absolute left-3 top-3.5 text-slate-500 group-focus-within:text-cyan-400 transition-colors" size={18} />
    {children}
  </div>
);

const Auth: React.FC<AuthProps> = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState<UserProfile>({
    email: '',
    password: '',
    name: '',
    age: '',
    gender: 'Prefer not to say',
    baselineMood: 'Neutral',
    avgSleep: '',
    activityLevel: 'Moderate',
    dietType: 'Balanced',
    wellnessGoal: 'Improve Overall Health'
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
    setError('');
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({
        email: formData.email,
        password: formData.password || '',
      });

      if (authError) throw authError;

      if (data.user) {
        // Fetch Profile
        const { data: profile, error: profileError } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', data.user.id)
          .single();

        if (profileError) throw profileError;

        onLogin({ ...profile, email: data.user.email || '' });
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Login failed.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegisterSubmit = async () => {
    setLoading(true);
    setError('');
    
    if (!formData.name || !formData.email || !formData.password || !formData.age) {
        setError('Please fill in all identity fields.');
        setLoading(false);
        return;
    }
    if (formData.password && formData.password.length < 6) {
        setError('Password must be at least 6 characters.');
        setLoading(false);
        return;
    }

    try {
      // 1. SignUp
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: formData.email,
        password: formData.password || '',
      });

      if (authError) throw authError;

      if (authData.user) {
        // 2. Insert Profile
        const { error: profileError } = await supabase
          .from('profiles')
          .insert([
            {
              id: authData.user.id,
              email: formData.email,
              name: formData.name,
              age: formData.age,
              gender: formData.gender,
              baseline_mood: formData.baselineMood,
              avg_sleep: formData.avgSleep,
              activity_level: formData.activityLevel,
              diet_type: formData.dietType,
              wellness_goal: formData.wellnessGoal
            }
          ]);

        if (profileError) throw profileError;

        onLogin({ ...formData, id: authData.user.id });
      }
    } catch (err: any) {
      console.error(err);
      setError(err.message || "Registration failed.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-cyan-500/10 rounded-full blur-[120px] -z-10 animate-pulse" />
      
      <div className="w-full max-w-lg glass-panel p-8 rounded-3xl border-t border-cyan-500/30 shadow-[0_0_50px_rgba(0,0,0,0.5)] animate-float">
        <div className="text-center mb-6">
          <div className="inline-block p-4 rounded-full bg-cyan-900/30 border border-cyan-500/50 mb-4 shadow-[0_0_20px_rgba(6,182,212,0.3)]">
            <Bot size={48} className="text-cyan-400" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">
            HealthAI <span className="text-cyan-400 neon-text">Hub</span>
          </h1>
          <p className="text-slate-400 text-sm">
            {isLogin ? 'Access your secure health ecosystem' : 'Initialize your neural profile'}
          </p>
        </div>

        {isLogin ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <InputGroup icon={Mail}>
              <input
                type="email"
                name="email"
                placeholder="Email Address"
                value={formData.email}
                onChange={handleInputChange}
                className="w-full bg-slate-900/80 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-white focus:border-cyan-500 outline-none transition-all"
              />
            </InputGroup>
            <InputGroup icon={Lock}>
              <input
                type="password"
                name="password"
                placeholder="Password"
                value={formData.password}
                onChange={handleInputChange}
                className="w-full bg-slate-900/80 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-white focus:border-cyan-500 outline-none transition-all"
              />
            </InputGroup>

            {error && <div className="text-red-400 text-sm text-center font-medium animate-pulse break-words px-4">{error}</div>}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-bold py-3.5 rounded-xl shadow-[0_0_20px_rgba(6,182,212,0.4)] transition-all transform hover:-translate-y-1 flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? <Loader2 className="animate-spin" /> : <>Initialize Session <ChevronRight size={18} /></>}
            </button>
          </form>
        ) : (
          <div className="space-y-4">
            <div className="max-h-[55vh] overflow-y-auto custom-scrollbar pr-2 -mr-2 space-y-4">
                <InputGroup icon={User}>
                  <input type="text" name="name" placeholder="Full Name" value={formData.name} onChange={handleInputChange} className="w-full bg-slate-900/80 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-white focus:border-cyan-500 outline-none" />
                </InputGroup>
                <div className="grid grid-cols-2 gap-4">
                  <InputGroup icon={Calendar}>
                    <input type="number" name="age" placeholder="Age" value={formData.age} onChange={handleInputChange} className="w-full bg-slate-900/80 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-white focus:border-cyan-500 outline-none" />
                  </InputGroup>
                  <InputGroup icon={Activity}>
                    <select name="gender" value={formData.gender} onChange={handleInputChange} className="w-full bg-slate-900/80 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-white focus:border-cyan-500 outline-none appearance-none">
                      <option value="Prefer not to say">Gender</option>
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Non-binary">Non-binary</option>
                      <option value="Other">Other</option>
                    </select>
                  </InputGroup>
                </div>
                <InputGroup icon={Mail}>
                  <input type="email" name="email" placeholder="Email" value={formData.email} onChange={handleInputChange} className="w-full bg-slate-900/80 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-white focus:border-cyan-500 outline-none" />
                </InputGroup>
                <InputGroup icon={Lock}>
                  <input type="password" name="password" placeholder="Password" value={formData.password} onChange={handleInputChange} className="w-full bg-slate-900/80 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-white focus:border-cyan-500 outline-none" />
                </InputGroup>
                
                <div className="h-px bg-slate-800/50 my-2" />
                
                <div className="grid grid-cols-2 gap-4">
                   <div className="space-y-1">
                      <label className="text-xs text-slate-400 ml-1">Avg Mood</label>
                      <InputGroup icon={Heart}>
                        <select name="baselineMood" value={formData.baselineMood} onChange={handleInputChange} className="w-full bg-slate-900/80 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-white focus:border-cyan-500 outline-none appearance-none">
                          <option value="Neutral">Neutral</option>
                          <option value="Happy">Happy</option>
                          <option value="Stressed">Stressed</option>
                          <option value="Anxious">Anxious</option>
                          <option value="Tired">Tired</option>
                        </select>
                      </InputGroup>
                   </div>
                   <div className="space-y-1">
                      <label className="text-xs text-slate-400 ml-1">Sleep (Hrs)</label>
                      <InputGroup icon={Moon}>
                        <input type="number" name="avgSleep" placeholder="e.g. 7" value={formData.avgSleep} onChange={handleInputChange} className="w-full bg-slate-900/80 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-white focus:border-cyan-500 outline-none" />
                      </InputGroup>
                   </div>
                </div>
                
                <div className="space-y-1">
                   <label className="text-xs text-slate-400 ml-1">Activity Level</label>
                   <InputGroup icon={Zap}>
                      <select name="activityLevel" value={formData.activityLevel} onChange={handleInputChange} className="w-full bg-slate-900/80 border border-slate-700 rounded-xl py-3 pl-10 pr-4 text-white focus:border-cyan-500 outline-none appearance-none">
                        <option value="Sedentary">Sedentary (Office Job)</option>
                        <option value="Moderate">Moderate (Exercise 1-3x/week)</option>
                        <option value="High">High (Exercise 4+x/week)</option>
                      </select>
                   </InputGroup>
                </div>

                <div className="space-y-2">
                   <label className="text-xs text-slate-400 ml-1">Primary Objective</label>
                   <div className="grid gap-2">
                     {['Reduce Stress & Anxiety', 'Improve Sleep Quality', 'Increase Physical Fitness', 'Better Diet & Nutrition', 'General Health Tracking'].map(goal => (
                       <button
                          key={goal}
                          onClick={() => setFormData({...formData, wellnessGoal: goal})}
                          className={`p-2.5 text-sm rounded-xl border text-left transition-all ${formData.wellnessGoal === goal ? 'bg-cyan-500/20 border-cyan-500 text-white' : 'bg-slate-900/50 border-slate-700 text-slate-400 hover:border-slate-500'}`}
                       >
                         {goal}
                       </button>
                     ))}
                   </div>
                </div>
            </div>

            {error && <div className="text-red-400 text-sm text-center font-medium animate-pulse break-words px-4">{error}</div>}

            <button
              onClick={handleRegisterSubmit}
              disabled={loading}
              className="w-full bg-gradient-to-r from-green-600 to-emerald-600 hover:from-green-500 hover:to-emerald-500 text-white font-bold py-3.5 rounded-xl transition-all flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(16,185,129,0.4)]"
            >
              {loading ? <Loader2 className="animate-spin" /> : <>Create Neural Profile <ChevronRight size={18} /></>}
            </button>
          </div>
        )}

        <div className="mt-6 text-center">
          <button
            onClick={() => { setIsLogin(!isLogin); setError(''); }}
            className="text-slate-400 hover:text-cyan-400 text-sm transition-colors"
          >
            {isLogin ? "New user? Initialize neural profile" : "Already registered? Access hub"}
          </button>
        </div>
      </div>
    </div>
  );
};

export default Auth;