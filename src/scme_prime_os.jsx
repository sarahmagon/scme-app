import React, { useState, useEffect, useCallback, useReducer, createContext, useContext, useRef } from 'react';
import { 
  Lightbulb, Users, Globe, Swords, BookOpen, Folder, Settings, 
  ChevronDown, Plus, Sparkles, PenTool, Zap, Download, Share2, 
  Menu, X, Moon, Sun, Terminal, CheckCircle, Image as ImageIcon, 
  Film, Trash2, Loader, Activity, Server, Lock, ArrowRight, Wifi,
  RefreshCw 
} from 'lucide-react';

// ==========================================
// PART 1: DATA & CONSTANTS
// ==========================================

const STAGES = {
  A: { id: 'A', label: 'CONCEPT' },
  B: { id: 'B', label: 'CONTEXT' },
  C: { id: 'C', label: 'DRAFTING' },
  D: { id: 'D', label: 'PRODUCTION' }
};

// --- DATA GENERATORS (AUTO-FILL LOGIC) ---
const MOCK_NAMES = ["Kael", "Lyra", "Unit-734", "Zara", "Orion", "Elara", "Jax", "Vesper", "Sari", "Budi", "Rina", "Dian"];
const MOCK_ROLES = ["Detektif Cyber", "Pedagang Pasar Gelap", "Ilmuwan Pemberontak", "Mantan Tentara", "Hacker Jalanan"];
const MOCK_GOALS = ["Menemukan obat penawar", "Membalas dendam masa lalu", "Pulang ke rumah", "Mengungkap konspirasi korporat", "Menyelamatkan adik"];
const MOCK_LOCATIONS = ["Reruntuhan Jakarta Lama", "Stasiun Luar Angkasa Alpha", "Hutan Bioluminescent", "Bunker Bawah Tanah", "Istana Awan", "Kota Terapung"];
const MOCK_POWERS = ["Mengendalikan bayangan", "Kekayaan tak terbatas", "Tentara bayaran", "Sihir kuno", "Teknologi nano", "Koneksi Politik"];

const getRandom = (arr) => arr[Math.floor(Math.random() * arr.length)];

// ==========================================
// PART 2: STATE MACHINE CORE
// ==========================================

const createInitialState = () => ({
  stage: 'A',
  substate: 'idle',
  version: 1,
  meta: { seed: 12345, updatedAt: Date.now() },
  payload: {
    idea: { text: "", genres: [] },
    characters: { 
      protagonist: { name: '', role: '', goal: '' }, 
      antagonist: { name: '', power: '' } 
    },
    world: { timeline: 'Modern Day', atmosphere: 'Noir / Misterius', detail: '' },
    plot: { act1: '', act2: '' }
  },
  jobs: [],
  assets: [],
  history: []
});

function scmeReducer(state, action) {
  switch (action.type) {
    case 'INIT':
      return { ...createInitialState(), ...action.payload };
    case 'UPDATE_PAYLOAD':
      return { 
        ...state, 
        payload: { ...state.payload, ...action.payload },
        meta: { ...state.meta, updatedAt: Date.now() }
      };
    case 'TRANSITION':
      // Logic Guard: Cannot enter Stage B without idea
      if (action.toStage === 'B' && state.payload.idea.text.length < 3) return state;
      return {
        ...state,
        stage: action.toStage,
        history: [...state.history, { from: state.stage, to: action.toStage, at: Date.now() }]
      };
    case 'ADD_JOB':
      return { ...state, jobs: [action.job, ...state.jobs] };
    case 'UPDATE_JOB':
      return {
        ...state,
        jobs: state.jobs.map(j => j.id === action.jobId ? { ...j, ...action.updates } : j)
      };
    case 'ADD_ASSET':
      return { ...state, assets: [action.asset, ...state.assets] };
    case 'RESET':
      return createInitialState();
    default: return state;
  }
}

// ==========================================
// PART 3: SERVICE PROVIDER (MOCK)
// ==========================================

// Internal Mock for Preview Environment
class InternalMockService {
  static async enqueue(type, payload, dispatch) {
    const id = `job_${Date.now()}`;
    const job = { id, type, status: 'pending', payload, progress: 0, createdAt: new Date().toISOString() };
    
    dispatch({ type: 'ADD_JOB', job });

    // Simulate Processing
    setTimeout(() => {
      dispatch({ type: 'UPDATE_JOB', jobId: id, updates: { status: 'processing', progress: 20 } });
      setTimeout(() => {
        const result = { status: 'done', progress: 100 };
        if (type === 'STORY_GEN') {
          result.resultText = `[INTERNAL MOCK] Cerita berdasarkan "${payload.idea.text}"...\n\nDi sebuah ${payload.world.atmosphere || 'dunia'}, ${payload.characters.protagonist.name} berdiri menatap ${payload.world.detail || 'kejauhan'}.`;
        } else {
          result.resultUrl = `https://via.placeholder.com/512?text=${type}`;
        }
        dispatch({ type: 'UPDATE_JOB', jobId: id, updates: result });
        
        // Auto-create asset
        if (result.resultUrl || result.resultText) {
          dispatch({ type: 'ADD_ASSET', asset: { 
            id: `asset_${Date.now()}`, 
            type: type === 'STORY_GEN' ? 'text' : 'image', 
            url: result.resultUrl || 'text-content', 
            createdAt: new Date().toISOString() 
          }});
        }
      }, 1500);
    }, 500);
  }
}

// Context Setup
const SCMEContext = createContext(null);

const SCMEProvider = ({ children }) => {
  const [state, dispatch] = useReducer(scmeReducer, createInitialState());
  // Mock connected status always true for JS preview
  const isConnected = true; 

  // Persistence
  useEffect(() => {
    try {
      const saved = localStorage.getItem('scme_v81_jsx');
      if (saved) dispatch({ type: 'INIT', payload: JSON.parse(saved) });
    } catch (e) { console.error(e); }
  }, []);

  useEffect(() => {
    if (state.payload.idea.text) {
      localStorage.setItem('scme_v81_jsx', JSON.stringify(state));
    }
  }, [state]);

  // Job Enqueuer Facade
  const enqueueJob = useCallback(async (type, payload) => {
    // Always use Internal Mock for this preview
    InternalMockService.enqueue(type, payload, dispatch);
  }, []);

  return (
    <SCMEContext.Provider value={{ state, dispatch, enqueueJob, isConnected }}>
      {children}
    </SCMEContext.Provider>
  );
};

const useSCME = () => {
  const context = useContext(SCMEContext);
  if (!context) throw new Error("useSCME must be used within SCMEProvider");
  return context;
};

// ==========================================
// PART 4: UI COMPONENTS (MODULES)
// ==========================================

const FoldablePanel = ({ title, icon: Icon, isOpen, onToggle, children, accentColor = "cyan", disabled = false }) => {
  let borderClass = isOpen ? (accentColor === 'purple' ? "border-purple-200 dark:border-purple-900 ring-1 ring-purple-500/20" : accentColor === 'emerald' ? "border-emerald-200 dark:border-emerald-900 ring-1 ring-emerald-500/20" : accentColor === 'pink' ? "border-pink-200 dark:border-pink-900 ring-1 ring-pink-500/20" : "border-cyan-200 dark:border-cyan-900 ring-1 ring-cyan-500/20") : "border-slate-200 dark:border-slate-800";
  
  let activeTextClass = isOpen ? (accentColor === 'purple' ? "text-purple-600 dark:text-purple-400" : accentColor === 'emerald' ? "text-emerald-600 dark:text-emerald-400" : accentColor === 'pink' ? "text-pink-600 dark:text-pink-400" : "text-cyan-600 dark:text-cyan-400") : "text-slate-600 dark:text-slate-400";

  let activeBgClass = isOpen ? (accentColor === 'purple' ? "bg-purple-50 dark:bg-purple-900/20" : accentColor === 'emerald' ? "bg-emerald-50 dark:bg-emerald-900/20" : accentColor === 'pink' ? "bg-pink-50 dark:bg-pink-900/20" : "bg-cyan-50 dark:bg-cyan-900/20") : "bg-slate-100 dark:bg-slate-800";

  if (disabled) return (
    <div className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl p-4 flex items-center justify-between opacity-50 cursor-not-allowed mb-4">
      <div className="flex items-center gap-4 text-slate-400">
        <div className="w-10 h-10 rounded-lg bg-slate-200 dark:bg-slate-800 flex items-center justify-center">
          <Icon size={20} />
        </div>
        <span className="font-semibold text-sm tracking-wide">{title}</span>
      </div>
      <Lock size={16} className="text-slate-400"/>
    </div>
  );

  return (
    <section className={`bg-white dark:bg-slate-900 rounded-xl border ${borderClass} shadow-sm mb-4 overflow-hidden transition-all duration-300`}>
      <button onClick={onToggle} className="w-full px-6 py-4 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
        <div className="flex items-center gap-4">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center transition-colors ${activeBgClass} ${isOpen ? activeTextClass : 'text-slate-400 dark:text-slate-500'}`}>
            <Icon size={20} />
          </div>
          <span className={`font-semibold text-sm tracking-wide ${isOpen ? 'text-slate-800 dark:text-slate-200' : 'text-slate-500 dark:text-slate-400'}`}>{title}</span>
        </div>
        <ChevronDown size={18} className={`text-slate-400 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
      </button>
      {isOpen && <div className="px-6 pb-6 pt-2 border-t border-slate-50 dark:border-slate-800 animate-fade-in">{children}</div>}
    </section>
  );
};

const IdeaLabModule = () => {
  const { state, dispatch } = useSCME();
  const { idea } = state.payload;

  return (
    <div className="space-y-4">
      <div className="mb-4">
        <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-2">Benih Ide</label>
        <textarea 
          value={idea.text} 
          onChange={e => dispatch({ type: 'UPDATE_PAYLOAD', payload: { idea: { ...idea, text: e.target.value } } })} 
          className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg p-3 text-sm dark:text-slate-300 focus:outline-none focus:border-cyan-500 min-h-[80px]" 
          placeholder="Ketik konsep inti cerita..." 
        />
      </div>
      {state.stage === 'A' && (
        <div className="pt-2 flex justify-end">
          <button onClick={() => dispatch({ type: 'TRANSITION', toStage: 'B' })} disabled={!idea.text || idea.text.length < 3} className="flex items-center gap-2 px-4 py-2 bg-slate-900 dark:bg-cyan-600 text-white rounded-lg text-xs font-bold hover:opacity-90 disabled:opacity-50">
            Proceed <ArrowRight size={12}/>
          </button>
        </div>
      )}
    </div>
  );
};

const ContextModule = () => {
  const { state, dispatch } = useSCME();
  const { characters, world } = state.payload;

  const updateChar = (role, field, val) => {
    dispatch({ type: 'UPDATE_PAYLOAD', payload: { characters: { ...characters, [role]: { ...characters[role], [field]: val } } } });
  };

  const updateWorld = (field, val) => {
    dispatch({ type: 'UPDATE_PAYLOAD', payload: { world: { ...world, [field]: val } } });
  };

  return (
    <div className="space-y-6">
      {/* SECTION: KARAKTER */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-900/50">
        
        {/* PROTAGONIS */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider flex items-center gap-1">
              <Users size={12}/> Protagonis
            </label>
          </div>
          
          <div className="relative flex-1 group">
            <input 
              value={characters.protagonist.name} 
              onChange={e => updateChar('protagonist', 'name', e.target.value)} 
              className="w-full p-2 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs dark:text-white focus:border-cyan-500 outline-none transition-all" 
              placeholder="Nama Tokoh" 
            />
            <button 
              title="Isi nama secara acak (Auto-fill)" 
              onClick={() => updateChar('protagonist', 'name', getRandom(MOCK_NAMES))}
              className="absolute right-2 top-2 text-slate-400 hover:text-cyan-500 transition-colors"
            >
              <Sparkles size={12}/>
            </button>
          </div>

          <div className="relative flex-1 group">
            <input 
              value={characters.protagonist.role} 
              onChange={e => updateChar('protagonist', 'role', e.target.value)} 
              className="w-full p-2 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs dark:text-white focus:border-cyan-500 outline-none transition-all" 
              placeholder="Peran / Pekerjaan" 
            />
            <button 
              title="Isi peran secara acak" 
              onClick={() => updateChar('protagonist', 'role', getRandom(MOCK_ROLES))}
              className="absolute right-2 top-2 text-slate-400 hover:text-cyan-500 transition-colors"
            >
              <Sparkles size={12}/>
            </button>
          </div>

          <div className="relative flex-1">
            <input 
              value={characters.protagonist.goal} 
              onChange={e => updateChar('protagonist', 'goal', e.target.value)} 
              className="w-full p-2 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs dark:text-white focus:border-cyan-500 outline-none transition-all" 
              placeholder="Tujuan Utama (Goal)" 
            />
            <button 
              title="Berikan tujuan acak untuk karakter" 
              onClick={() => updateChar('protagonist', 'goal', getRandom(MOCK_GOALS))}
              className="absolute right-2 top-2 text-slate-400 hover:text-cyan-500 transition-colors"
            >
              <RefreshCw size={12}/>
            </button>
          </div>
        </div>

        {/* ANTAGONIS */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <label className="text-[10px] font-bold text-red-500 uppercase tracking-wider flex items-center gap-1">
              <Swords size={12}/> Antagonis
            </label>
          </div>
          
          <div className="relative">
            <input 
              value={characters.antagonist.name} 
              onChange={e => updateChar('antagonist', 'name', e.target.value)} 
              className="w-full p-2 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs dark:text-white focus:border-red-500 outline-none transition-all" 
              placeholder="Nama Lawan / Villain" 
            />
            <button 
              title="Generate nama musuh" 
              onClick={() => updateChar('antagonist', 'name', getRandom(MOCK_NAMES))}
              className="absolute right-2 top-2 text-slate-400 hover:text-red-500 transition-colors"
            >
              <Sparkles size={12}/>
            </button>
          </div>

          <div className="relative">
            <input 
              value={characters.antagonist.power} 
              onChange={e => updateChar('antagonist', 'power', e.target.value)} 
              className="w-full p-2 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs dark:text-white focus:border-red-500 outline-none transition-all" 
              placeholder="Kekuatan / Ancaman" 
            />
            <button 
              title="Generate kekuatan musuh" 
              onClick={() => updateChar('antagonist', 'power', getRandom(MOCK_POWERS))}
              className="absolute right-2 top-2 text-slate-400 hover:text-red-500 transition-colors"
            >
              <RefreshCw size={12}/>
            </button>
          </div>
        </div>
      </div>

      {/* SECTION: WORLDBUILDING (DIPERLUAS) */}
      <div className="p-4 border border-slate-200 dark:border-slate-800 rounded-xl bg-slate-50/50 dark:bg-slate-900/50">
        <label className="text-[10px] font-bold text-purple-500 uppercase tracking-wider flex items-center gap-1 mb-3">
          <Globe size={12}/> World & Setting
        </label>

        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="space-y-1">
            <span className="text-[10px] text-slate-500">Atmosfer</span>
            <select 
              value={world.atmosphere} 
              onChange={e => updateWorld('atmosphere', e.target.value)} 
              className="w-full p-2 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs dark:text-white focus:border-purple-500 outline-none"
              title="Pilih nuansa dunia cerita"
            >
               <option value="Noir / Misterius">Noir / Misterius</option>
               <option value="Cyberpunk / High-Tech">Cyberpunk / High-Tech</option>
               <option value="High Fantasy / Magic">High Fantasy / Magic</option>
               <option value="Post-Apocalyptic">Post-Apocalyptic (Kiamat)</option>
               <option value="Solarpunk / Utopia">Solarpunk / Utopia</option>
               <option value="Space Opera / Sci-Fi">Space Opera / Sci-Fi</option>
               <option value="Historical / Klasik">Historical / Klasik</option>
               <option value="Urban Fantasy">Urban Fantasy (Modern+Sihir)</option>
               <option value="Horror / Thriller">Horror / Thriller</option>
            </select>
          </div>
          <div className="space-y-1">
            <span className="text-[10px] text-slate-500">Timeline</span>
            <select 
              value={world.timeline} 
              onChange={e => updateWorld('timeline', e.target.value)} 
              className="w-full p-2 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs dark:text-white focus:border-purple-500 outline-none"
            >
               <option value="Modern Day">Modern Day (Sekarang)</option>
               <option value="Near Future">Near Future (20-50 tahun lagi)</option>
               <option value="Far Future">Far Future (3000+)</option>
               <option value="Medieval">Medieval / Abad Pertengahan</option>
               <option value="Prehistoric">Prehistoric / Purba</option>
            </select>
          </div>
        </div>

        <div className="relative">
          <textarea 
            value={world.detail} 
            onChange={e => updateWorld('detail', e.target.value)} 
            className="w-full p-3 rounded bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 text-xs dark:text-white h-20 focus:border-purple-500 outline-none resize-none" 
            placeholder="Detail spesifik lokasi utama..." 
          />
          <button 
            title="Buat deskripsi lokasi secara otomatis" 
            onClick={() => updateWorld('detail', getRandom(MOCK_LOCATIONS) + " yang memiliki atmosfer " + world.atmosphere)}
            className="absolute right-3 bottom-3 text-slate-400 hover:text-purple-500 transition-colors bg-white dark:bg-slate-950 p-1 rounded shadow-sm border border-slate-100 dark:border-slate-800"
          >
            <span className="flex items-center gap-1 text-[10px] font-bold"><Sparkles size={10}/> Auto-Describe</span>
          </button>
        </div>
      </div>

      {/* TRANSITION BUTTON */}
      {state.stage === 'B' && (
        <div className="flex justify-end pt-2">
           <button 
             title="Simpan konteks dan lanjut ke Drafting (Stage C)"
             onClick={() => dispatch({ type: 'TRANSITION', toStage: 'C' })} 
             className="flex items-center gap-2 px-4 py-2 bg-slate-900 dark:bg-purple-600 text-white rounded-lg text-xs font-bold hover:opacity-90 transition-transform active:scale-95"
           >
             Confirm Context <ArrowRight size={12}/>
           </button>
        </div>
      )}
    </div>
  );
};

const JobCard = ({ job }) => (
  <div className="p-3 mb-2 border border-slate-200 dark:border-slate-800 rounded bg-white dark:bg-slate-950 flex items-center justify-between animate-fade-in">
    <div>
      <div className="text-xs font-bold text-slate-700 dark:text-slate-300">{job.type} <span className="text-[10px] font-normal text-slate-400">#{job.id.slice(-4)}</span></div>
      <div className="text-[10px] text-slate-400">Seed: {job.payload.seed}</div>
    </div>
    <div className="flex items-center gap-2">
      {job.status === 'processing' && (
        <div className="flex items-center gap-2">
          <div className="w-16 h-1.5 bg-slate-200 rounded-full overflow-hidden"><div className="h-full bg-cyan-500 transition-all duration-300" style={{width: `${job.progress}%`}}></div></div>
          <Loader size={12} className="animate-spin text-cyan-500"/>
        </div>
      )}
      {job.status === 'done' && <span className="text-emerald-500 flex items-center gap-1 text-xs"><CheckCircle size={12}/> Done</span>}
    </div>
  </div>
);

const StoryEngineModule = () => {
  const { state, dispatch, enqueueJob } = useSCME();
  const latestJob = state.jobs.find(j => j.type === 'STORY_GEN');

  return (
    <div className="space-y-4">
      <div className="w-full min-h-[200px] bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-xl p-4 font-serif text-sm text-slate-800 dark:text-slate-300 whitespace-pre-wrap">
        {latestJob?.resultText ? latestJob.resultText : latestJob ? "Generating story..." : "Siap untuk menulis. Tekan Generate."}
      </div>
      <div className="flex gap-2 pt-2">
        <button onClick={() => enqueueJob('STORY_GEN', { ...state.payload, seed: state.meta.seed })} disabled={latestJob && latestJob.status === 'processing'} className="flex-1 py-2 bg-slate-900 dark:bg-emerald-600 text-white rounded-lg text-xs font-bold hover:opacity-90 flex justify-center items-center gap-2 disabled:opacity-50">
          {latestJob?.status === 'processing' ? <Loader className="animate-spin" size={14}/> : <PenTool size={14}/>} GENERATE
        </button>
        {latestJob?.status === 'done' && state.stage === 'C' && (
           <button onClick={() => dispatch({type: 'TRANSITION', toStage: 'D'})} className="px-4 py-2 border border-emerald-500 text-emerald-600 dark:text-emerald-400 rounded-lg text-xs font-bold hover:bg-emerald-50 dark:hover:bg-emerald-900/20">Finalize</button>
        )}
      </div>
    </div>
  );
};

const VisualStudioModule = () => {
  const { state, dispatch, enqueueJob } = useSCME();
  const visualJobs = state.jobs.filter(j => j.type === 'T2I');

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-2">
         {visualJobs.map(j => (
           <div key={j.id} className="aspect-square bg-slate-100 dark:bg-slate-800 rounded-lg flex items-center justify-center overflow-hidden relative border border-slate-200 dark:border-slate-700">
              {j.status === 'done' ? <img src={j.resultUrl} className="w-full h-full object-cover" /> : <Loader className="animate-spin text-slate-400"/>}
           </div>
         ))}
         <button onClick={() => enqueueJob('T2I', { prompt: state.payload.idea.text, seed: state.meta.seed })} className="aspect-square border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg flex flex-col items-center justify-center text-slate-400 hover:border-cyan-500 hover:text-cyan-500 transition-colors">
            <Plus size={24}/><span className="text-[10px] mt-1">New Visual</span>
         </button>
      </div>
    </div>
  );
};

// ==========================================
// PART 5: MAIN APP
// ==========================================

const StageIndicator = ({ currentStage }) => (
  <div className="flex items-center justify-between w-full px-4 py-2 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 mb-6 sticky top-0 z-10 shadow-sm">
    {Object.values(STAGES).map((s, idx, arr) => {
      const isActive = s.id === currentStage;
      const isDone = s.id < currentStage;
      return (
        <div key={s.id} className="flex items-center gap-2 flex-1">
          <div className={`flex items-center gap-2 ${isActive ? 'opacity-100' : 'opacity-40'}`}>
            <div className={`w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${isActive ? 'bg-cyan-500 text-white' : isDone ? 'bg-emerald-500 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'}`}>{isDone ? <CheckCircle size={12}/> : s.id}</div>
            <div className="hidden md:block"><div className={`text-[10px] font-bold tracking-wider ${isActive ? 'text-cyan-600 dark:text-cyan-400' : 'text-slate-500'}`}>{s.label}</div></div>
          </div>
          {idx < arr.length - 1 && <div className="h-[1px] bg-slate-200 dark:bg-slate-800 flex-1 mx-2"></div>}
        </div>
      )
    })}
  </div>
);

const SidebarItem = ({ icon: Icon, label, active, onClick }) => (
  <div className="w-full flex justify-center mb-4">
    <button onClick={onClick} title={label} className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all ${active ? 'bg-cyan-50 dark:bg-cyan-900/30 text-cyan-600' : 'text-slate-400 hover:text-cyan-500'}`}>
      <Icon size={22} strokeWidth={active ? 2.5 : 2}/>
    </button>
  </div>
);

const SCMEApp = () => {
  const { state, dispatch, isConnected } = useSCME();
  const [activePanel, setActivePanel] = useState('idea');
  const [darkMode, setDarkMode] = useState(true);

  useEffect(() => {
    if (state.stage === 'A') setActivePanel('idea');
    if (state.stage === 'B') setActivePanel('char');
    if (state.stage === 'C') setActivePanel('story');
    if (state.stage === 'D') setActivePanel('story');
  }, [state.stage]);

  const togglePanel = (p) => setActivePanel(activePanel === p ? '' : p);

  return (
    <div className={`${darkMode ? 'dark' : ''} font-sans h-screen flex flex-col transition-colors duration-300 bg-[#F8F8FA] dark:bg-[#0F1115] text-slate-800 dark:text-slate-200`}>
      <div className="h-14 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between px-4 bg-white dark:bg-slate-900 z-20">
        <div className="font-bold flex items-center gap-2">
          <div className="w-8 h-8 bg-gradient-to-br from-cyan-500 to-purple-600 rounded-lg flex items-center justify-center text-white">S</div>
          <span>SCME PRIME <span className="text-xs px-2 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-slate-500">v8.1 PRO</span></span>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setDarkMode(!darkMode)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full"><Sun size={18}/></button>
          <button onClick={() => dispatch({ type: 'RESET' })} className="p-2 text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-full"><Trash2 size={18}/></button>
        </div>
      </div>

      <StageIndicator currentStage={state.stage} />

      <div className="flex-1 flex overflow-hidden">
        <div className="hidden md:flex w-[70px] flex-col items-center py-4 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
           <div className="flex flex-col gap-4">
             <SidebarItem icon={Lightbulb} label="Idea Lab" active={activePanel==='idea'} onClick={() => togglePanel('idea')} />
             <SidebarItem icon={Users} label="Context Forge" active={activePanel==='char'} onClick={() => togglePanel('char')} />
             <SidebarItem icon={BookOpen} label="Story Engine" active={activePanel==='story'} onClick={() => togglePanel('story')} />
             <SidebarItem icon={ImageIcon} label="Visual Studio" active={activePanel==='visual'} onClick={() => togglePanel('visual')} />
           </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 md:p-8 max-w-4xl mx-auto w-full">
          <div className="flex items-center gap-2 mb-4 text-xs text-slate-500">
             <Server size={12} className={isConnected ? "text-emerald-500" : "text-amber-500"}/>
             {isConnected ? "Running on Browser Mock (Safe Mode)" : "Running on Browser Mock"}
          </div>

          <FoldablePanel title="IDEA LAB" icon={Lightbulb} isOpen={activePanel === 'idea'} onToggle={() => togglePanel('idea')}>
            <IdeaLabModule />
          </FoldablePanel>

          <FoldablePanel 
            title="CONTEXT FORGE" 
            icon={Users} 
            isOpen={activePanel === 'char'} 
            onToggle={() => togglePanel('char')} 
            accentColor="purple" 
            disabled={state.stage === 'A'}
          >
            <ContextModule />
          </FoldablePanel>

          <FoldablePanel title="STORY ENGINE" icon={BookOpen} isOpen={activePanel === 'story'} onToggle={() => togglePanel('story')} accentColor="emerald" disabled={state.stage < 'C'}>
            <StoryEngineModule />
          </FoldablePanel>

          <FoldablePanel title="VISUAL STUDIO" icon={ImageIcon} isOpen={activePanel === 'visual'} onToggle={() => togglePanel('visual')} accentColor="pink" disabled={state.stage < 'C'}>
            <VisualStudioModule />
          </FoldablePanel>
        </div>
      </div>
      <style>{`@keyframes fade-in { from { opacity: 0; transform: translateY(5px); } to { opacity: 1; transform: translateY(0); } } .animate-fade-in { animation: fade-in 0.4s ease-out; }`}</style>
    </div>
  );
};

export default function SCMEPrimeOS() {
  return (
    <SCMEProvider>
      <SCMEApp />
    </SCMEProvider>
  );
}