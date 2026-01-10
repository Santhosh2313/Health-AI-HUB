import React, { useState, useRef, useEffect } from 'react';
import { Send, Bot, Sparkles, Mic, Square, Volume2, Loader2, Trash2 } from 'lucide-react';
import { getMentalHealthResponse, transcribeAudio, generateSpeech } from '../services/geminiService';
import { ChatMessage, UserProfile } from '../types';
import { supabase } from '../lib/supabaseClient';

interface Props {
  user: UserProfile;
}

const MentalHealth: React.FC<Props> = ({ user }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isRecording, setIsRecording] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Safe ID generator fallback
  const generateId = () => {
    if (typeof crypto !== 'undefined' && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  };

  useEffect(() => {
    fetchMessages();
  }, [user.id]);

  const fetchMessages = async () => {
    if (!user.id) return;
    const { data } = await supabase
      .from('chat_history')
      .select('*')
      .eq('user_id', user.id)
      .order('timestamp', { ascending: true });
    
    if (data && data.length > 0) {
      setMessages(data as ChatMessage[]);
    } else {
      setMessages([{ id: 'init', role: 'model', text: `Hello ${user.name}. I am your personal wellness companion. How are you feeling today?`, timestamp: Date.now() }]);
    }
  };

  const saveMessage = async (msg: ChatMessage) => {
    if (!user.id) return;
    await supabase.from('chat_history').insert({
      id: msg.id, 
      user_id: user.id,
      role: msg.role,
      text: msg.text,
      timestamp: msg.timestamp
    });
  };

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, isTranscribing]);

  useEffect(() => {
    return () => {
      if (audioContextRef.current) {
        audioContextRef.current.close();
      }
    };
  }, []);

  const getAudioContext = () => {
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (audioContextRef.current.state === 'suspended') {
      audioContextRef.current.resume();
    }
    return audioContextRef.current;
  };

  const clearHistory = async () => {
    if (window.confirm("Are you sure you want to clear your conversation history?")) {
      await supabase.from('chat_history').delete().eq('user_id', user.id);
      setMessages([{ id: Date.now().toString(), role: 'model', text: 'History cleared. How can I help you now?', timestamp: Date.now() }]);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMsg: ChatMessage = {
      id: generateId(),
      role: 'user',
      text: input,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    saveMessage(userMsg);

    try {
      const history = messages.map(m => ({ role: m.role, text: m.text }));
      const responseText = await getMentalHealthResponse(history, userMsg.text, user);
      
      const botMsg: ChatMessage = {
        id: generateId(),
        role: 'model',
        text: responseText,
        timestamp: Date.now()
      };
      setMessages(prev => [...prev, botMsg]);
      saveMessage(botMsg);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      let mimeType = 'audio/webm';
      if (MediaRecorder.isTypeSupported('audio/webm;codecs=opus')) mimeType = 'audio/webm;codecs=opus';
      
      const mediaRecorder = new MediaRecorder(stream, { mimeType });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) audioChunksRef.current.push(event.data);
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: mimeType });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = async () => {
          const result = reader.result as string;
          const base64Audio = result.split(',')[1];
          if (!base64Audio) return;

          setIsTranscribing(true);
          try {
            const text = await transcribeAudio(base64Audio, mimeType);
            if (text) setInput((prev) => (prev ? prev + ' ' + text : text));
          } catch (e) {
            console.error(e);
          } finally {
            setIsTranscribing(false);
          }
        };
        stream.getTracks().forEach(track => track.stop());
      };

      mediaRecorder.start();
      setIsRecording(true);
    } catch (err) {
      alert("Microphone access is required.");
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const playMessage = async (msgId: string, text: string) => {
    if (speakingId) return;
    setSpeakingId(msgId);
    try {
      const audioData = await generateSpeech(text);
      if (audioData) {
        const audioContext = getAudioContext();
        const byteCharacters = atob(audioData);
        const byteArray = new Uint8Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) byteArray[i] = byteCharacters.charCodeAt(i);
        const audioBuffer = await audioContext.decodeAudioData(byteArray.buffer);
        const source = audioContext.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(audioContext.destination);
        source.onended = () => setSpeakingId(null);
        source.start(0);
      } else {
        setSpeakingId(null);
      }
    } catch (e) {
      setSpeakingId(null);
    }
  };

  return (
    <div className="h-full flex flex-col p-4 max-w-4xl mx-auto w-full pt-10 pb-24">
      <div className="text-center mb-6 animate-float relative">
        <div className="inline-block p-4 rounded-full bg-purple-500/10 border border-purple-500/30 mb-2 shadow-[0_0_30px_rgba(168,85,247,0.3)]">
          <Bot size={48} className="text-purple-400" />
        </div>
        <h2 className="text-2xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-purple-400 to-pink-400 neon-text">
          Mind Sync AI
        </h2>
        <p className="text-slate-400 text-sm">Empathetic • Confidential • Personalized for {user.name}</p>
        
        {messages.length > 1 && (
          <button 
            onClick={clearHistory}
            className="absolute right-0 top-0 p-2 text-slate-500 hover:text-red-400 transition-colors"
            title="Clear History"
          >
            <Trash2 size={16} />
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto mb-4 space-y-4 px-2 custom-scrollbar">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
            <div className={`max-w-[80%] p-4 rounded-2xl relative group ${msg.role === 'user' ? 'bg-gradient-to-br from-purple-600 to-indigo-600 text-white rounded-br-none shadow-lg' : 'glass-panel text-slate-200 rounded-bl-none border-purple-500/20 pr-10'}`}>
              {msg.role === 'model' && (
                <>
                  <Sparkles className="absolute -top-2 -left-2 text-purple-400 w-4 h-4 animate-pulse" />
                  <button onClick={() => playMessage(msg.id, msg.text)} disabled={!!speakingId} className="absolute bottom-2 right-2 p-1.5 rounded-full bg-purple-500/10 hover:bg-purple-500/30 transition-colors disabled:opacity-50">
                    <Volume2 size={16} className={speakingId === msg.id ? "text-purple-400 animate-pulse" : "text-slate-400 hover:text-purple-400"} />
                  </button>
                </>
              )}
              <p className="leading-relaxed">{msg.text}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex justify-start">
            <div className="glass-panel p-4 rounded-2xl rounded-bl-none flex gap-2 items-center">
              <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce" />
              <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce delay-100" />
              <span className="w-2 h-2 bg-purple-400 rounded-full animate-bounce delay-200" />
            </div>
          </div>
        )}
        <div ref={scrollRef} />
      </div>

      <div className="relative flex items-center gap-2">
         <div className="relative flex-1">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder={isTranscribing ? "Processing audio..." : "Type your thoughts..."}
              disabled={isTranscribing}
              className="w-full bg-slate-900/80 border border-slate-700 rounded-full py-4 pl-12 pr-14 text-white focus:outline-none focus:border-purple-500 transition-all disabled:opacity-70"
            />
            
            <div className="absolute left-2 top-1/2 -translate-y-1/2 z-10">
               <button
                 onClick={isRecording ? stopRecording : startRecording}
                 disabled={isTranscribing || loading}
                 className={`p-2 rounded-full transition-all ${isRecording ? 'bg-red-500 text-white animate-pulse' : 'text-slate-400 hover:text-white'}`}
               >
                 {isRecording ? <Square size={18} fill="currentColor" /> : isTranscribing ? <Loader2 size={18} className="animate-spin" /> : <Mic size={18} />}
               </button>
            </div>

            <button
              onClick={handleSend}
              disabled={loading || !input.trim() || isTranscribing}
              className="absolute right-2 top-2 p-2 bg-purple-600 rounded-full hover:bg-purple-500 transition-colors disabled:opacity-50"
            >
              <Send size={20} className="text-white" />
            </button>
         </div>
      </div>
    </div>
  );
};

export default MentalHealth;