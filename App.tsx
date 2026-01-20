import React, { useState, useEffect } from 'react';
import { generateQuotes, getTrendingTopics, generateVeoVideo } from './services/geminiService';
import { Quote, AppState, PostConfig, AspectRatio, FontStyle } from './types';
import { PostEditor } from './components/PostEditor';
import { LiveButton } from './components/LiveButton';

function App() {
  const [appState, setAppState] = useState<AppState>(AppState.WELCOME);
  const [topic, setTopic] = useState('');
  const [mood, setMood] = useState('Deep & Melancholy');
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [selectedQuote, setSelectedQuote] = useState<Quote | null>(null);
  const [loading, setLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('Processing...');
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [trending, setTrending] = useState<string[]>([]);
  const [manualKey, setManualKey] = useState('');
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [isDarkMode, setIsDarkMode] = useState(true);

  useEffect(() => {
    const storedKey = localStorage.getItem('gemini_api_key');
    if (storedKey) {
      setManualKey(storedKey);
    }

    const savedTheme = localStorage.getItem('theme');
    if (savedTheme) {
        setIsDarkMode(savedTheme === 'dark');
    } else {
        const systemPrefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
        setIsDarkMode(systemPrefersDark);
    }
  }, []);

  useEffect(() => {
    const html = document.documentElement;
    if (isDarkMode) {
      html.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      document.body.style.backgroundColor = '#0f0f11';
      document.body.style.color = '#e2e8f0';
    } else {
      html.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      document.body.style.backgroundColor = '#f8fafc';
      document.body.style.color = '#1e293b';
    }
  }, [isDarkMode]);

  useEffect(() => {
    if (appState !== AppState.WELCOME) {
      getTrendingTopics().then(setTrending).catch(() => {});
    }
  }, [appState]);

  const toggleTheme = () => setIsDarkMode(!isDarkMode);

  const handleStart = async () => {
    if ((window as any).aistudio) {
      try {
        await (window as any).aistudio.openSelectKey();
        setAppState(AppState.IDLE);
      } catch (e) {
        console.warn("API Key selection was dismissed or failed", e);
      }
    } else {
       console.warn("AI Studio bridge not found.");
    }
  };

  const handleManualSubmit = () => {
    if (!manualKey.trim()) {
      alert("Please enter a valid API Key.");
      return;
    }
    localStorage.setItem('gemini_api_key', manualKey.trim());
    setAppState(AppState.IDLE);
  };

  const handleGenerateQuotes = async () => {
    if (!topic) return;
    setLoading(true);
    setLoadingMessage('Consulting the Muse...');
    setAppState(AppState.GENERATING_QUOTES);
    try {
      const generated = await generateQuotes(topic, mood);
      setQuotes(generated);
      setAppState(AppState.SELECTING_QUOTE);
    } catch (error) {
      console.error(error);
      alert("Something went wrong generating quotes. Please check your API key.");
      setAppState(AppState.IDLE);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectQuote = (quote: Quote) => {
    setSelectedQuote(quote);
    setAppState(AppState.EDITING_POST);
  };

  const handleAnimatePost = async (imageData: string, ratio: AspectRatio) => {
      setAppState(AppState.GENERATING_VIDEO);
      setLoading(true);
      setLoadingMessage("Initializing creative model...");
      setGenerationError(null);
      setVideoUrl(null);
      
      try {
          const url = await generateVeoVideo(imageData, ratio, (status) => {
             setLoadingMessage(status);
          });
          setVideoUrl(url);
      } catch (e: any) {
          console.error(e);
          setGenerationError(e.message || "Failed to generate video.");
      } finally {
          setLoading(false);
      }
  };

  const handleChangeKey = async () => {
    localStorage.removeItem('gemini_api_key');
    setManualKey('');
    setGenerationError(null);
    if ((window as any).aistudio) {
        try {
            await (window as any).aistudio.openSelectKey();
            setAppState(AppState.EDITING_POST);
        } catch(e) { 
            console.log(e); 
            // If they cancel, just stay on error screen
        }
    } else {
        setAppState(AppState.WELCOME);
    }
  };

  const reset = () => {
    setAppState(AppState.IDLE);
    setQuotes([]);
    setSelectedQuote(null);
  };

  const defaultConfig: PostConfig | null = selectedQuote ? {
    quote: selectedQuote,
    aspectRatio: AspectRatio.PORTRAIT,
    fontStyle: FontStyle.CINZEL,
    fontSize: 28,
    overlayOpacity: 0.5,
    textColor: '#ffffff',
  } : null;

  // --- WELCOME SCREEN ---
  // Using fixed background and scrolling content container to prevent cutoff on mobile
  if (appState === AppState.WELCOME) {
    return (
      <div className="min-h-screen relative font-sans transition-colors duration-500 bg-light-bg dark:bg-dark-bg text-gray-900 dark:text-white overflow-x-hidden">
         {/* Fixed Background Layer */}
         <div className="fixed inset-0 w-full h-full bg-[url('https://images.unsplash.com/photo-1519681393798-38e43269d877?q=80&w=2940&auto=format&fit=crop')] bg-cover bg-center opacity-10 dark:opacity-20 blur-sm transition-opacity duration-500 pointer-events-none"></div>
         <div className="fixed inset-0 bg-gradient-to-t from-white/90 via-white/50 to-transparent dark:from-[#0f0f11] dark:via-[#0f0f11]/80 dark:to-transparent transition-colors duration-500 pointer-events-none"></div>

         {/* Theme Toggle - Fixed on top right */}
         <div className="absolute top-6 right-6 z-30">
            <button onClick={toggleTheme} className="p-3 rounded-full bg-white/10 dark:bg-black/20 backdrop-blur-md border border-white/20 dark:border-white/10 text-gray-700 dark:text-gray-300 hover:scale-110 transition-transform shadow-lg">
                {isDarkMode ? '☀️' : '🌙'}
            </button>
         </div>

         {/* Scrollable Content Container */}
         <div className="relative z-10 flex flex-col items-center justify-center min-h-screen p-6 w-full py-20">
            <div className="text-center space-y-8 max-w-2xl w-full animate-fade-in-up flex flex-col items-center">
                {/* Responsive Logo: Stacks vertically on mobile, horizontally on larger screens */}
                <h1 className="font-cinzel text-4xl sm:text-6xl md:text-7xl tracking-widest mb-2 drop-shadow-lg flex flex-col sm:block items-center justify-center gap-2 sm:gap-0 leading-tight">
                    <span className="block sm:inline">VISHESH</span>
                    <span className="text-indigo-600 dark:text-indigo-500 block sm:inline">WRITES</span>
                </h1>
                
                <p className="font-playfair text-lg sm:text-xl md:text-2xl text-gray-600 dark:text-gray-300 italic px-4 max-w-md sm:max-w-xl mx-auto">
                    "Where your deepest thoughts become immortal art."
                </p>
                <div className="h-px w-24 bg-indigo-500 mx-auto my-6 sm:my-8"></div>
                <p className="text-gray-500 dark:text-gray-400 font-montserrat text-xs sm:text-sm md:text-base leading-relaxed max-w-sm sm:max-w-lg mx-auto px-4">
                    To begin your poetic journey, please provide your API Key.
                </p>
                
                <div className="flex flex-col items-center gap-4 w-full max-w-md mx-auto px-2 mt-4">
                    {(window as any).aistudio && (
                        <>
                            <button 
                            onClick={handleStart}
                            className="w-full py-3.5 sm:py-4 bg-white dark:bg-gray-800 text-gray-900 dark:text-white font-bold tracking-widest uppercase rounded-xl transition-all border border-gray-200 dark:border-gray-700 shadow-sm hover:shadow-md hover:scale-[1.01] text-xs sm:text-sm"
                            >
                            Select Key (AI Studio)
                            </button>
                            <div className="flex items-center w-full my-2">
                            <div className="flex-grow h-px bg-gray-300 dark:bg-gray-700"></div>
                            <span className="px-4 text-gray-400 text-[10px] sm:text-xs uppercase">OR</span>
                            <div className="flex-grow h-px bg-gray-300 dark:bg-gray-700"></div>
                            </div>
                        </>
                    )}
                    <div className="w-full relative group">
                        <input 
                        type="password"
                        placeholder="Paste Gemini API Key"
                        value={manualKey}
                        onChange={(e) => setManualKey(e.target.value)}
                        className="w-full bg-white/80 dark:bg-gray-900/80 border border-gray-300 dark:border-gray-700 rounded-xl px-4 py-3.5 sm:py-4 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all backdrop-blur-md text-center shadow-sm text-sm"
                        />
                    </div>
                    <button 
                    onClick={handleManualSubmit}
                    disabled={!manualKey}
                    className="w-full py-3.5 sm:py-4 bg-indigo-600 hover:bg-indigo-500 text-white font-bold tracking-widest uppercase rounded-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-indigo-500/25 active:scale-95 text-xs sm:text-sm"
                    >
                    Enter The Studio
                    </button>
                    <p className="text-[10px] sm:text-xs text-gray-400 dark:text-gray-500 mt-2">
                    Don't have a key? <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="underline hover:text-indigo-500 transition-colors">Get one here</a>
                    </p>
                </div>
            </div>
         </div>
      </div>
    );
  }

  // --- VIDEO LOADING SCREEN ---
  // Using fixed background to prevent layout shift
  if (appState === AppState.GENERATING_VIDEO) {
      return (
        <div className="min-h-screen relative bg-light-bg dark:bg-dark-bg overflow-x-hidden transition-colors duration-500">
             <div className="fixed inset-0 bg-gradient-to-b from-indigo-100/50 to-white dark:from-indigo-900/20 dark:to-black pointer-events-none"></div>

             <div className="relative z-10 flex flex-col items-center justify-center min-h-screen p-6">
                {loading ? (
                    <div className="text-center space-y-8 animate-fade-in max-w-lg w-full">
                        <div className="relative w-20 h-20 sm:w-24 sm:h-24 mx-auto">
                            <div className="absolute inset-0 border-4 border-gray-200 dark:border-indigo-900 rounded-full"></div>
                            <div className="absolute inset-0 border-4 border-indigo-600 dark:border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
                        </div>
                        <div className="space-y-2">
                            <h2 className="text-2xl md:text-3xl font-cinzel text-gray-900 dark:text-white tracking-[0.2em] animate-pulse">BREATHING LIFE</h2>
                            <p className="text-indigo-600 dark:text-indigo-300 font-montserrat text-xs md:text-sm tracking-widest uppercase px-4 break-words">{loadingMessage}</p>
                        </div>
                        <p className="text-gray-500 text-xs max-w-xs mx-auto px-4">This process requires significant computing power and may take up to a minute.</p>
                    </div>
                ) : generationError ? (
                    <div className="text-center space-y-6 animate-fade-in max-w-md w-full px-4">
                        <div className="text-red-500 text-5xl sm:text-6xl mb-4">⚠️</div>
                        <h2 className="text-xl sm:text-2xl font-cinzel text-gray-900 dark:text-white tracking-widest">CREATION FAILED</h2>
                        <p className="text-gray-600 dark:text-gray-300 break-words text-sm md:text-base">{generationError}</p>
                        <div className="flex gap-4 justify-center flex-wrap">
                            <button onClick={() => setAppState(AppState.EDITING_POST)} className="px-6 py-3 bg-gray-200 dark:bg-gray-800 rounded-xl font-bold text-xs uppercase hover:bg-gray-300 dark:hover:bg-gray-700 transition-colors shadow-md">
                                Return to Editor
                            </button>
                            {(generationError.includes("Quota") || generationError.includes("billing") || generationError.includes("key")) && (
                                <button onClick={handleChangeKey} className="px-6 py-3 bg-indigo-600 rounded-xl font-bold text-xs uppercase text-white hover:bg-indigo-500 transition-colors shadow-md">
                                    Change API Key
                                </button>
                            )}
                        </div>
                    </div>
                ) : (
                    <div className="w-full max-w-lg space-y-6 animate-fade-in">
                        <div className="flex justify-between items-center mb-4">
                            <button onClick={() => setAppState(AppState.EDITING_POST)} className="text-gray-500 dark:text-gray-400 hover:text-indigo-600 dark:hover:text-white flex items-center gap-2 transition-colors group text-sm sm:text-base">
                                <span className="text-xl group-hover:-translate-x-1 transition-transform">&larr;</span> Back to Editor
                            </button>
                            <h2 className="text-lg sm:text-xl font-cinzel text-indigo-600 dark:text-indigo-400 tracking-widest">MOTION</h2>
                        </div>
                        
                        <div className="rounded-2xl overflow-hidden shadow-2xl border border-gray-200 dark:border-gray-800 bg-black relative ring-1 ring-black/5 dark:ring-white/10">
                            {videoUrl && (
                                <video 
                                    src={videoUrl} 
                                    controls 
                                    autoPlay 
                                    loop 
                                    className="w-full h-auto object-cover max-h-[60vh] md:max-h-[70vh]"
                                />
                            )}
                        </div>
                        
                        <a 
                        href={videoUrl || '#'} 
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block w-full py-4 bg-indigo-600 dark:bg-white text-white dark:text-black text-center font-bold tracking-[0.2em] uppercase rounded-xl hover:bg-indigo-500 dark:hover:bg-gray-200 transition-all shadow-xl hover:shadow-indigo-500/20 active:scale-95 text-xs sm:text-sm"
                        >
                        Download Video
                        </a>
                        <p className="text-center text-[10px] sm:text-xs text-gray-500">Note: Right click video and select "Save Video As" if download doesn't start.</p>
                    </div>
                )}
            </div>
        </div>
      );
  }

  // --- EDITOR SCREEN ---
  if (appState === AppState.EDITING_POST && defaultConfig) {
    return (
      <>
        <PostEditor initialConfig={defaultConfig} onBack={() => setAppState(AppState.SELECTING_QUOTE)} onAnimate={handleAnimatePost} />
        <LiveButton />
      </>
    );
  }

  // --- MAIN APP SCREEN ---
  // Added pb-32 to ensure content isn't hidden behind the floating button or nav bars
  return (
    <div className="min-h-screen bg-light-bg dark:bg-dark-bg text-gray-900 dark:text-gray-200 font-sans selection:bg-indigo-500 selection:text-white transition-colors duration-500">
      <LiveButton />
      
      <header className="p-4 md:p-8 flex justify-between items-center sticky top-0 z-30 bg-white/80 dark:bg-[#0f0f11]/80 backdrop-blur-lg border-b border-gray-200 dark:border-gray-800 transition-colors duration-500 shadow-sm">
        <div className="flex items-baseline gap-2">
            {/* Header Logo: Smaller on mobile, standard on Desktop */}
            <h1 className="font-cinzel text-base sm:text-xl md:text-2xl tracking-widest text-gray-900 dark:text-white truncate">
                VISHESH<span className="text-indigo-600 dark:text-indigo-500">WRITES</span>
            </h1>
        </div>
        
        <div className="flex items-center gap-2 sm:gap-4">
             <div className="hidden md:block text-[10px] font-bold text-gray-400 dark:text-gray-600 tracking-[0.2em] uppercase bg-gray-100 dark:bg-gray-900 px-2 py-1 rounded">AI Powered Poetry</div>
             <button onClick={toggleTheme} className="p-2 rounded-full bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-700 transition-colors">
                {isDarkMode ? '☀️' : '🌙'}
            </button>
        </div>
      </header>

      <main className="max-w-4xl mx-auto p-4 md:p-12 pb-32">
        {appState === AppState.IDLE && (
          <div className="space-y-12 animate-fade-in-up mt-4 md:mt-0">
            <div className="text-center space-y-4 px-2">
              {/* Dynamic Font Sizing for Main Tagline */}
              <h2 className="text-3xl sm:text-5xl md:text-6xl font-playfair font-bold text-gray-900 dark:text-white leading-tight">
                Turn your deepest thoughts <br/> into <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-600 to-purple-600 dark:from-indigo-400 dark:to-purple-400">art.</span>
              </h2>
              <p className="text-gray-600 dark:text-gray-400 text-sm sm:text-base md:text-lg max-w-2xl mx-auto">
                Create aesthetic, Instagram-ready posts with AI-curated quotes and cinematic visuals.
              </p>
            </div>

            <div className="bg-white dark:bg-dark-surface p-6 md:p-10 rounded-3xl border border-gray-200 dark:border-dark-border shadow-2xl shadow-indigo-500/5 dark:shadow-black/50 transition-colors duration-500">
              <div className="grid md:grid-cols-2 gap-6 mb-8">
                <div>
                  <label className="block text-xs uppercase text-gray-500 font-bold mb-2 tracking-wider">Topic</label>
                  <input 
                    type="text" 
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="e.g. Unrequited Love, The Moon..."
                    className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none transition-all placeholder-gray-400 text-sm sm:text-base"
                  />
                </div>
                <div>
                  <label className="block text-xs uppercase text-gray-500 font-bold mb-2 tracking-wider">Vibe</label>
                  <div className="relative">
                      <select 
                        value={mood}
                        onChange={(e) => setMood(e.target.value)}
                        className="w-full bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-gray-900 dark:text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none appearance-none cursor-pointer text-sm sm:text-base"
                      >
                        <option>Deep & Melancholy</option>
                        <option>Romantic & Soft</option>
                        <option>Dark & Gritty</option>
                        <option>Motivational & Stoic</option>
                        <option>Mystical & Abstract</option>
                      </select>
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none text-gray-500">▼</div>
                  </div>
                </div>
              </div>

              {trending.length > 0 && (
                <div className="mb-8">
                  <span className="text-[10px] font-bold text-indigo-500 mr-2 tracking-wider">TRENDING:</span>
                  <div className="inline-flex flex-wrap gap-2 mt-2">
                    {trending.map(t => (
                      <button 
                        key={t} 
                        onClick={() => setTopic(t)}
                        className="text-xs px-3 py-1.5 bg-gray-100 dark:bg-gray-800 rounded-full hover:bg-indigo-100 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 transition-colors"
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <button 
                onClick={handleGenerateQuotes}
                disabled={!topic || loading}
                className="w-full bg-indigo-600 hover:bg-indigo-500 dark:bg-white dark:hover:bg-gray-200 text-white dark:text-black font-bold text-base sm:text-lg py-3.5 sm:py-4 rounded-xl transition-all hover:scale-[1.01] active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed shadow-xl hover:shadow-indigo-500/20"
              >
                {loading ? (
                    <span className="flex items-center justify-center gap-2">
                        <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none"></circle><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
                        {loadingMessage}
                    </span>
                ) : 'Generate Poetry'}
              </button>
            </div>
          </div>
        )}

        {(appState === AppState.GENERATING_QUOTES || appState === AppState.SELECTING_QUOTE) && (
          <div className="animate-fade-in pb-12">
             <button onClick={reset} className="mb-8 flex items-center gap-2 text-gray-500 hover:text-indigo-600 dark:hover:text-white text-sm transition-colors">
                <span>&larr;</span> Start Over
             </button>
             
             <div className="text-center mb-10">
                <h3 className="text-2xl sm:text-3xl font-cinzel text-gray-900 dark:text-white mb-2">Select a Quote</h3>
                <p className="text-sm text-gray-500">Choose the one that speaks to you.</p>
             </div>
             
             {loading ? (
                <div className="grid md:grid-cols-1 gap-6">
                  {[1,2,3].map(i => (
                    <div key={i} className="h-32 bg-gray-200 dark:bg-gray-900 rounded-2xl animate-pulse"></div>
                  ))}
                </div>
             ) : (
                <div className="grid md:grid-cols-1 gap-5">
                  {quotes.map((q, idx) => (
                    <div 
                      key={idx}
                      onClick={() => handleSelectQuote(q)}
                      className="group relative p-6 sm:p-8 bg-white dark:bg-dark-surface rounded-2xl border border-gray-200 dark:border-dark-border hover:border-indigo-500 dark:hover:border-indigo-500 cursor-pointer transition-all hover:shadow-xl hover:-translate-y-1"
                    >
                      <p className="font-playfair text-lg sm:text-xl md:text-2xl text-gray-800 dark:text-gray-200 mb-6 leading-relaxed group-hover:text-indigo-900 dark:group-hover:text-white transition-colors">
                        "{q.text}"
                      </p>
                      <div className="flex justify-between items-end border-t border-gray-100 dark:border-gray-800 pt-4">
                        <span className="text-xs sm:text-sm text-indigo-600 dark:text-indigo-400 font-bold tracking-wide uppercase">
                          — {q.author}
                        </span>
                        <span className="text-[10px] uppercase font-bold text-gray-500 bg-gray-100 dark:bg-black/30 px-3 py-1 rounded-full">
                          {q.category}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
             )}
          </div>
        )}

      </main>
    </div>
  );
}

export default App;