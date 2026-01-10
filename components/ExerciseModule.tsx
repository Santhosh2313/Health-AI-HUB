import React, { useState, useEffect, useRef } from 'react';
import { Dumbbell, Play, Square, CheckCircle, RefreshCw, Video, Camera } from 'lucide-react';
import { generateWorkoutPlan, analyzeExerciseVideo } from '../services/geminiService';
import { UserProfile, Exercise, ExerciseAnalysis } from '../types';
import { supabase } from '../lib/supabaseClient';

interface Props {
  user: UserProfile;
}

const ExerciseModule: React.FC<Props> = ({ user }) => {
  const [plan, setPlan] = useState<Exercise[]>([]);
  const [activeExercise, setActiveExercise] = useState<Exercise | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [analysis, setAnalysis] = useState<ExerciseAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loading, setLoading] = useState(true);

  const videoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);

  useEffect(() => {
    loadOrGeneratePlan();
  }, [user.id]);

  const loadOrGeneratePlan = async () => {
    if (!user.id) return;
    setLoading(true);
    
    // Check DB for today's plan
    const today = new Date().toDateString();
    const { data } = await supabase
      .from('exercise_plans')
      .select('*')
      .eq('user_id', user.id)
      .eq('date', today)
      .single();

    if (data) {
      setPlan(data.exercises_json);
      setLoading(false);
      return;
    }

    // Generate new
    const newExercises = await generateWorkoutPlan(user);
    const newPlan = newExercises.map(ex => ({ ...ex, completed: false }));
    setPlan(newPlan);
    
    // Save to DB
    await supabase.from('exercise_plans').insert({
      user_id: user.id,
      date: today,
      exercises_json: newPlan
    });

    setLoading(false);
  };

  const updatePlanInDB = async (updatedPlan: Exercise[]) => {
    if (!user.id) return;
    const today = new Date().toDateString();
    await supabase
      .from('exercise_plans')
      .update({ exercises_json: updatedPlan })
      .eq('user_id', user.id)
      .eq('date', today);
  };

  const startExercise = async (exercise: Exercise) => {
    setActiveExercise(exercise);
    setAnalysis(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) videoRef.current.srcObject = stream;
    } catch (err) {
      alert("Camera access is required for AI Analysis.");
    }
  };

  const startRecording = () => {
    if (!videoRef.current?.srcObject) return;
    chunksRef.current = [];
    const stream = videoRef.current.srcObject as MediaStream;
    const mediaRecorder = new MediaRecorder(stream);
    
    mediaRecorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunksRef.current.push(e.data);
    };

    mediaRecorder.onstop = async () => {
      const blob = new Blob(chunksRef.current, { type: 'video/mp4' });
      const reader = new FileReader();
      reader.readAsDataURL(blob);
      reader.onloadend = async () => {
        const base64 = (reader.result as string).split(',')[1];
        await analyzeVideo(base64);
      };
      stream.getTracks().forEach(track => track.stop());
    };

    mediaRecorderRef.current = mediaRecorder;
    mediaRecorder.start();
    setIsRecording(true);
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const analyzeVideo = async (base64Video: string) => {
    if (!activeExercise) return;
    setIsAnalyzing(true);
    
    const result = await analyzeExerciseVideo(base64Video, activeExercise.name, user);
    setAnalysis(result);
    
    const updatedPlan = plan.map(ex => 
      ex.id === activeExercise.id ? { ...ex, completed: true } : ex
    );
    setPlan(updatedPlan);
    updatePlanInDB(updatedPlan);

    // Update Wellness Log Calorie Burn
    const todayStr = new Date().toLocaleDateString('en-US', { weekday: 'short' });
    const { data: logs } = await supabase.from('wellness_logs').select('*').eq('user_id', user.id).eq('day', todayStr);
    
    if (logs && logs.length > 0) {
      await supabase.from('wellness_logs').update({
        calories_burned: (logs[0].calories_burned || 0) + result.caloriesBurned,
        workouts_completed: (logs[0].workouts_completed || 0) + 1
      }).eq('id', logs[0].id);
    } else {
       await supabase.from('wellness_logs').insert({
         user_id: user.id,
         day: todayStr,
         sleep: 0, stress: 50, activity: 0,
         calories_burned: result.caloriesBurned,
         workouts_completed: 1
       });
    }
    
    setIsAnalyzing(false);
  };

  const closeCamera = () => {
    setActiveExercise(null);
    setAnalysis(null);
    if (videoRef.current && videoRef.current.srcObject) {
      const stream = videoRef.current.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
    }
  };

  return (
    <div className="h-full w-full max-w-6xl mx-auto pt-10 pb-24 px-4 overflow-y-auto custom-scrollbar">
      <div className="text-center mb-10">
        <div className="inline-block p-4 rounded-full bg-cyan-500/10 border border-cyan-500/30 mb-3 shadow-[0_0_30px_rgba(6,182,212,0.3)] animate-float">
          <Dumbbell size={40} className="text-cyan-400" />
        </div>
        <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 to-blue-500 neon-text">
          AI Bio-Mechanics Coach
        </h2>
        <p className="text-slate-400 mt-2">Personalized {user.wellnessGoal} Protocol</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        <div className="space-y-4">
           <div className="flex justify-between items-center mb-2">
             <h3 className="text-white font-bold text-lg">Daily Protocol</h3>
             <button onClick={loadOrGeneratePlan} className="text-xs text-cyan-400 hover:text-white flex items-center gap-1">
               <RefreshCw size={12} /> Regenerate
             </button>
           </div>
           
           {loading ? (
             <div className="space-y-3">
               {[1,2,3].map(i => <div key={i} className="h-20 bg-slate-800/50 rounded-xl animate-pulse" />)}
             </div>
           ) : (
             plan.map((ex) => (
               <div 
                 key={ex.id}
                 onClick={() => !ex.completed && startExercise(ex)}
                 className={`relative p-4 rounded-xl border transition-all cursor-pointer group overflow-hidden ${
                   ex.completed 
                     ? 'bg-green-900/20 border-green-500/50' 
                     : activeExercise?.id === ex.id
                       ? 'bg-cyan-900/30 border-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.3)]'
                       : 'glass-panel border-slate-700 hover:border-cyan-400/50'
                 }`}
               >
                 <div className="flex justify-between items-start relative z-10">
                   <div>
                     <h4 className={`font-bold ${ex.completed ? 'text-green-400' : 'text-white'}`}>{ex.name}</h4>
                     <p className="text-xs text-slate-400 mt-1">{ex.targetReps} • {ex.difficulty}</p>
                   </div>
                   {ex.completed ? (
                     <CheckCircle className="text-green-400" />
                   ) : (
                     <div className="w-6 h-6 rounded-full border border-slate-500 group-hover:border-cyan-400" />
                   )}
                 </div>
                 {activeExercise?.id === ex.id && (
                   <div className="absolute bottom-0 left-0 h-1 bg-cyan-400 w-full animate-pulse" />
                 )}
               </div>
             ))
           )}
        </div>

        <div className="relative min-h-[400px]">
          {activeExercise ? (
            <div className="glass-panel p-1 rounded-2xl border-cyan-500/30 overflow-hidden h-full flex flex-col">
               <div className="relative bg-black flex-1 rounded-xl overflow-hidden group">
                  <video ref={videoRef} autoPlay muted playsInline className={`w-full h-full object-cover ${isRecording ? 'brightness-100' : 'brightness-75'}`} />
                  <div className="absolute inset-0 pointer-events-none p-4 flex flex-col justify-between">
                     <div className="flex justify-between items-start">
                        <span className="bg-black/50 text-white px-3 py-1 rounded-full text-xs font-mono border border-white/20">CAM: ACTIVE</span>
                        {isRecording && (
                          <div className="flex items-center gap-2">
                             <span className="w-3 h-3 bg-red-500 rounded-full animate-ping" />
                             <span className="text-red-500 font-bold tracking-widest text-xs">REC</span>
                          </div>
                        )}
                     </div>
                  </div>
               </div>

               <div className="p-4 bg-slate-900/80">
                  {!analysis ? (
                    <div className="flex justify-between items-center">
                       <div>
                          <h3 className="text-white font-bold">{activeExercise.name}</h3>
                       </div>
                       {isAnalyzing ? (
                         <button disabled className="px-6 py-3 bg-cyan-500/20 text-cyan-400 rounded-full flex items-center gap-2 font-bold cursor-wait">
                           <RefreshCw className="animate-spin" /> Analyzing...
                         </button>
                       ) : isRecording ? (
                         <button onClick={stopRecording} className="px-6 py-3 bg-red-600 hover:bg-red-500 text-white rounded-full flex items-center gap-2 font-bold shadow-[0_0_20px_rgba(220,38,38,0.5)] transition-all">
                           <Square size={18} fill="currentColor" /> Stop & Analyze
                         </button>
                       ) : (
                         <button onClick={startRecording} className="px-6 py-3 bg-cyan-600 hover:bg-cyan-500 text-white rounded-full flex items-center gap-2 font-bold shadow-[0_0_20px_rgba(6,182,212,0.5)] transition-all">
                           <Play size={18} fill="currentColor" /> Start Set
                         </button>
                       )}
                    </div>
                  ) : (
                    <div className="animate-slide-up">
                       <div className="flex items-center gap-2 mb-4">
                          <CheckCircle className="text-green-400" />
                          <h3 className="text-white font-bold text-lg">Set Complete</h3>
                       </div>
                       <div className="grid grid-cols-2 gap-3 mb-4">
                          <div className="bg-slate-800 p-3 rounded-lg border border-slate-700">
                             <p className="text-xs text-slate-400">Reps</p>
                             <p className="text-2xl font-bold text-white">{analysis.repsCounted}</p>
                          </div>
                          <div className="bg-slate-800 p-3 rounded-lg border border-slate-700">
                             <p className="text-xs text-slate-400">Calories</p>
                             <p className="text-2xl font-bold text-orange-400">{analysis.caloriesBurned}</p>
                          </div>
                       </div>
                       <div className="flex gap-2">
                          <button onClick={closeCamera} className="flex-1 py-2 bg-slate-700 hover:bg-slate-600 text-white rounded-lg transition-colors">Close</button>
                       </div>
                    </div>
                  )}
               </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center glass-panel rounded-2xl border-dashed border-slate-700 p-8 text-center opacity-60">
               <Video size={64} className="mb-4 text-slate-500" />
               <h3 className="text-xl text-slate-300 font-bold">Select an Exercise</h3>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExerciseModule;