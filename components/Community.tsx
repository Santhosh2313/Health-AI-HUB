import React, { useEffect, useState } from 'react';
import { Medal, Heart, Share2 } from 'lucide-react';
import { UserProfile } from '../types';
import { supabase } from '../lib/supabaseClient';

interface Props {
  user: UserProfile;
}

const Community: React.FC<Props> = ({ user }) => {
  const [userPoints, setUserPoints] = useState(0);
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => {
    fetchPoints();
  }, [user.id]);

  const fetchPoints = async () => {
    if (!user.id) return;
    const { data } = await supabase
      .from('wellness_logs')
      .select('activity, sleep, stress')
      .eq('user_id', user.id);
    
    if (data) {
      let points = 0;
      data.forEach((d: any) => {
         points += (d.activity * 0.1) + (d.sleep * 100) - (d.stress * 5);
      });
      setUserPoints(Math.max(0, Math.round(points)));
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href).then(() => {
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 2000);
    });
  };

  return (
    <div className="h-full w-full max-w-4xl mx-auto pt-10 pb-24 px-4 overflow-y-auto custom-scrollbar">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-rose-500 neon-text">Global Wellness</h2>
          <p className="text-slate-400 text-sm mt-1">Connect, Compete, Thrive</p>
        </div>
        <div className="flex -space-x-3 opacity-50">
           <div className="w-10 h-10 rounded-full bg-slate-800 border-2 border-slate-900 flex items-center justify-center text-xs text-slate-400" title={user.name}>
             {user.name.charAt(0)}
           </div>
        </div>
      </div>

      <div className="grid md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-4">
          <div className="glass-panel p-6 rounded-2xl border-pink-500/20">
             <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
               <Medal className="text-yellow-400" /> Leaderboard
             </h3>
             <div className="space-y-2">
                 <div className="flex items-center gap-4 p-3 rounded-xl transition-all bg-pink-500/20 border border-pink-500/50">
                    <div className="font-mono font-bold w-6 text-center text-yellow-400">1</div>
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-400 to-purple-500 flex items-center justify-center text-white font-bold text-xs uppercase">
                      {user.name.substring(0, 2)}
                    </div>
                    <div className="flex-1">
                      <div className="text-white font-medium">{user.name} (You)</div>
                      <div className="text-xs text-slate-400">Health Score Level {Math.floor(userPoints / 1000)}</div>
                    </div>
                    <div className="text-pink-400 font-bold">{userPoints.toLocaleString()} pts</div>
                 </div>
                 <div className="p-4 text-center text-slate-500 text-sm italic">
                   Invite friends to see them here!
                 </div>
             </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="glass-panel p-5 rounded-2xl border-white/5">
             <h3 className="text-white font-bold mb-4">Your Feed</h3>
             <div className="space-y-4">
                {userPoints > 0 ? (
                 <div className="bg-slate-900/50 p-4 rounded-xl">
                    <div className="flex items-center gap-2 mb-2">
                       <div className="w-6 h-6 rounded-full bg-cyan-500 flex items-center justify-center text-[10px] text-white font-bold uppercase">{user.name.substring(0, 2)}</div>
                       <span className="text-xs text-slate-300 font-medium">{user.name}</span>
                    </div>
                    <p className="text-sm text-slate-400">Reached {userPoints} wellness points!</p>
                    <div className="flex gap-4 text-slate-400 text-xs mt-3">
                       <button className="flex items-center gap-1 hover:text-pink-400 transition-colors"><Heart size={14} /> 0</button>
                       <button className="flex items-center gap-1 hover:text-cyan-400 transition-colors"><Share2 size={14} /> Share</button>
                    </div>
                 </div>
                ) : (
                  <p className="text-slate-500 text-sm">Start tracking your wellness to populate your feed.</p>
                )}
             </div>
          </div>
          
          <div className="glass-panel p-5 rounded-2xl bg-gradient-to-br from-pink-600 to-purple-700 text-center">
             <h3 className="font-bold text-white text-lg">Invite Friends</h3>
             <button onClick={handleCopyLink} className="w-full py-2 bg-white text-pink-600 font-bold rounded-lg hover:bg-slate-100 transition-colors mt-2">
               {linkCopied ? "Link Copied!" : "Copy Invite Link"}
             </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Community;