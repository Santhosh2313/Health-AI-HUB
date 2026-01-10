import React, { useState } from 'react';
import { Activity, AlertTriangle, CheckCircle, ChevronRight, Loader2 } from 'lucide-react';
import { analyzeSymptoms } from '../services/geminiService';
import ReactMarkdown from 'react-markdown';
import { UserProfile } from '../types';

interface Props {
  user: UserProfile;
}

const SymptomChecker: React.FC<Props> = ({ user }) => {
  const [symptoms, setSymptoms] = useState('');
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const handleAnalyze = async () => {
    if (!symptoms.trim()) return;
    setIsAnalyzing(true);
    setAnalysis(null);
    const result = await analyzeSymptoms(symptoms, user);
    setAnalysis(result);
    setIsAnalyzing(false);
  };

  return (
    <div className="h-full w-full max-w-4xl mx-auto pt-10 pb-24 px-4 overflow-y-auto custom-scrollbar">
      <div className="text-center mb-8">
        <div className="inline-block p-4 rounded-full bg-red-500/10 border border-red-500/30 mb-3 shadow-[0_0_30px_rgba(239,68,68,0.3)]">
          <Activity size={40} className="text-red-400" />
        </div>
        <h2 className="text-3xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-red-400 to-orange-400 neon-text">
          Bio-Scan Analysis
        </h2>
        <p className="text-slate-400 mt-2">Advanced pattern recognition for symptom assessment</p>
      </div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Input Section */}
        <div className="space-y-4">
          <div className="glass-panel p-6 rounded-2xl border-red-500/20 relative overflow-hidden group">
            <div className="absolute top-0 right-0 w-32 h-32 bg-red-500/10 blur-3xl rounded-full -translate-y-1/2 translate-x-1/2" />
            
            <label className="block text-red-200 font-medium mb-3">Describe your symptoms</label>
            <textarea
              className="w-full h-40 bg-slate-900/50 border border-slate-700 rounded-xl p-4 text-white focus:outline-none focus:border-red-500 focus:shadow-[0_0_10px_rgba(239,68,68,0.2)] transition-all resize-none"
              placeholder="E.g., I have a throbbing headache on the left side, sensitivity to light, and mild nausea since this morning..."
              value={symptoms}
              onChange={(e) => setSymptoms(e.target.value)}
            />
            
            <button
              onClick={handleAnalyze}
              disabled={isAnalyzing || !symptoms.trim()}
              className="w-full mt-4 bg-gradient-to-r from-red-600 to-orange-600 text-white font-bold py-3 rounded-xl hover:shadow-[0_0_20px_rgba(239,68,68,0.4)] transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isAnalyzing ? (
                <>
                  <Loader2 className="animate-spin" /> Scanning...
                </>
              ) : (
                <>
                  Start Analysis <ChevronRight />
                </>
              )}
            </button>
          </div>

          <div className="glass-panel p-4 rounded-xl flex items-start gap-3 border-orange-500/20">
            <AlertTriangle className="text-orange-400 shrink-0 mt-1" size={20} />
            <p className="text-xs text-slate-400">
              <strong>Disclaimer:</strong> This AI tool is for informational purposes only and does not provide medical diagnosis. In case of emergency, contact local emergency services immediately.
            </p>
          </div>
        </div>

        {/* Output Section */}
        <div className="relative min-h-[300px]">
          {analysis ? (
            <div className="glass-panel p-6 rounded-2xl border-cyan-500/20 h-full animate-float">
               <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-cyan-500 to-transparent opacity-50" />
               <div className="flex items-center gap-2 mb-4">
                 <CheckCircle className="text-cyan-400" size={24} />
                 <h3 className="text-xl font-bold text-cyan-100">Analysis Complete</h3>
               </div>
               <div className="prose prose-invert prose-sm max-w-none text-slate-300">
                 <ReactMarkdown>{analysis}</ReactMarkdown>
               </div>
            </div>
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-slate-600 glass-panel rounded-2xl border-dashed border-slate-800">
              <Activity size={48} className="opacity-20 mb-4" />
              <p>Awaiting input stream...</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SymptomChecker;