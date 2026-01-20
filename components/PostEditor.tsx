import React, { useRef, useState, useEffect } from 'react';
import { PostConfig, AspectRatio, FontStyle, HorizontalAlign, VerticalAlign } from '../types';
import { generateBackgroundImage } from '../services/geminiService';

// Curated "Instagram Worthy" Dark/Moody/Aesthetic Backgrounds (Stable URLs)
const BACKGROUND_COLLECTION = [
  "https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?q=80&w=1080&auto=format&fit=crop", // Moody Clouds
  "https://images.unsplash.com/photo-1531306728370-e2ebd9d7bb99?q=80&w=1080&auto=format&fit=crop", // Space
  "https://images.unsplash.com/photo-1518173946687-a4c8892bbd9f?q=80&w=1080&auto=format&fit=crop", // Ripples
  "https://images.unsplash.com/photo-1505322022379-7c3353ee6291?q=80&w=1080&auto=format&fit=crop", // Grey Texture
  "https://images.unsplash.com/photo-1494438639946-1ebd1d20bf85?q=80&w=1080&auto=format&fit=crop", // Minimalist Grey
  "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=1080&auto=format&fit=crop", // Dark Bottle
  "https://images.unsplash.com/photo-1470252649378-9c29740c9fa8?q=80&w=1080&auto=format&fit=crop", // Misty Mountains
  "https://images.unsplash.com/photo-1518066000714-58c45f1a2c0a?q=80&w=1080&auto=format&fit=crop", // Dark Forest
  "https://images.unsplash.com/photo-1514565131-fce0801e5785?q=80&w=1080&auto=format&fit=crop", // City Bokeh
  "https://images.unsplash.com/photo-1555685812-4b943f3e9942?q=80&w=1080&auto=format&fit=crop", // Dark Street
  "https://images.unsplash.com/photo-1533227297702-038f8b687b77?q=80&w=1080&auto=format&fit=crop", // Dried Flowers
  "https://images.unsplash.com/photo-1620641788421-7f1c338e61a9?q=80&w=1080&auto=format&fit=crop", // Black Abstract
  "https://images.unsplash.com/photo-1579546929518-9e396f3cc809?q=80&w=1080&auto=format&fit=crop", // Gradient
  "https://images.unsplash.com/photo-1437651025703-2858c944e3eb?q=80&w=1080&auto=format&fit=crop", // Dark Ocean
  "https://images.unsplash.com/photo-1496450681664-3df85efbd29f?q=80&w=1080&auto=format&fit=crop", // Rainy Window
  "https://images.unsplash.com/photo-1464616212359-7f6176378e90?q=80&w=1080&auto=format&fit=crop", // Foggy Road
  "https://images.unsplash.com/photo-1550684848-86a5d8727436?q=80&w=1080&auto=format&fit=crop", // Abstract Smoke
  "https://images.unsplash.com/photo-1485201575481-524827cdb20f?q=80&w=1080&auto=format&fit=crop", // Dark Leaves
  "https://images.unsplash.com/photo-1534971706699-2d1bf2b8109d?q=80&w=1080&auto=format&fit=crop", // Dark Texture/Book
  "https://images.unsplash.com/photo-1531685250784-7569952593d2?q=80&w=1080&auto=format&fit=crop", // Midnight Blue
  "https://images.unsplash.com/photo-1487088678257-3a541e6e3922?q=80&w=1080&auto=format&fit=crop", // Concrete Shadow
  "https://images.unsplash.com/photo-1502425333249-14a013470656?q=80&w=1080&auto=format&fit=crop", // Dark Red
];

const TEXT_COLORS = [
    { name: 'White', value: '#FFFFFF' },
    { name: 'Black', value: '#000000' },
    { name: 'Gold', value: '#D4AF37' },
    { name: 'Silver', value: '#C0C0C0' },
    { name: 'Rose', value: '#E0BFB8' },
    { name: 'Cyan', value: '#A5F3FC' },
    { name: 'Crimson', value: '#991B1B' },
];

const FONTS = [
    { name: 'Cinzel', value: FontStyle.CINZEL },
    { name: 'Montserrat', value: FontStyle.MONTSERRAT },
    { name: 'Playfair', value: FontStyle.PLAYFAIR },
    { name: 'Dancing Script', value: FontStyle.DANCING },
    { name: 'Great Vibes', value: FontStyle.VIBES },
];

const createPlaceholderImage = () => {
    const img = new Image();
    // 1x1 black pixel
    img.src = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=';
    return img;
};

interface PostEditorProps {
  initialConfig: PostConfig;
  onBack: () => void;
  onAnimate: (imageData: string, ratio: AspectRatio) => void;
}

export const PostEditor: React.FC<PostEditorProps> = ({ initialConfig, onBack, onAnimate }) => {
  const [config, setConfig] = useState<PostConfig>({
    ...initialConfig,
    backgroundImage: initialConfig.backgroundImage || BACKGROUND_COLLECTION[0],
    fontStyle: initialConfig.fontStyle || FontStyle.CINZEL,
    fontSize: initialConfig.fontSize || 28,
    overlayOpacity: initialConfig.overlayOpacity ?? 0.5,
    textColor: initialConfig.textColor || '#ffffff',
    aspectRatio: initialConfig.aspectRatio || AspectRatio.PORTRAIT,
    watermarkText: initialConfig.watermarkText !== undefined ? initialConfig.watermarkText : '@VisheshWrites',
    watermarkOpacity: initialConfig.watermarkOpacity ?? 0.4,
    watermarkFontSize: initialConfig.watermarkFontSize ?? 24,
    watermarkFont: initialConfig.watermarkFont || 'Cinzel',
    watermarkHorizontalAlign: initialConfig.watermarkHorizontalAlign || 'center',
    watermarkVerticalAlign: initialConfig.watermarkVerticalAlign || 'bottom',
    watermarkShadow: initialConfig.watermarkShadow ?? true,
  });

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isRendering, setIsRendering] = useState(false);
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [bgImageObj, setBgImageObj] = useState<HTMLImageElement | null>(null);

  // Load Background Image
  useEffect(() => {
    let isMounted = true;
    const loadBg = async () => {
        if (!config.backgroundImage) return;
        setIsRendering(true);
        
        try {
            let src = config.backgroundImage;
            const isDataUrl = src.startsWith('data:');
            let img = new Image();
            img.crossOrigin = "Anonymous";

            if (!isDataUrl) {
                // Try fetching as blob to handle CORS cleanly for canvas export
                const response = await fetch(src, { mode: 'cors' });
                if (!response.ok) throw new Error(`Fetch failed: ${response.status}`);
                const blob = await response.blob();
                src = URL.createObjectURL(blob);
            }

            img.onload = () => {
                if (isMounted) {
                    setBgImageObj(img);
                    setIsRendering(false);
                }
            };
            
            img.onerror = () => {
                console.warn("Blob load failed, falling back to direct URL");
                // If fetch/blob method failed (e.g. strict CORS), try direct load as fallback
                if (!isDataUrl && src.startsWith('blob:')) {
                     // Retry with direct URL
                     const directImg = new Image();
                     directImg.crossOrigin = "Anonymous";
                     directImg.onload = () => {
                         if (isMounted) {
                             setBgImageObj(directImg);
                             setIsRendering(false);
                         }
                     };
                     directImg.onerror = () => {
                        console.error("Direct load fallback also failed.");
                        if (isMounted) {
                             // Last resort: placeholder
                             setBgImageObj(createPlaceholderImage());
                             setIsRendering(false);
                        }
                     };
                     directImg.src = config.backgroundImage!;
                } else {
                     if (isMounted) {
                         setBgImageObj(createPlaceholderImage());
                         setIsRendering(false);
                     }
                }
            };

            img.src = src;
        } catch (e) {
            console.error("BG Load Error", e);
            // Fallback: try loading directly without fetch
            const img = new Image();
            img.crossOrigin = "Anonymous";
            img.onload = () => { if (isMounted) { setBgImageObj(img); setIsRendering(false); }};
            img.onerror = () => { 
                console.error("Final fallback failed");
                if (isMounted) { 
                    setBgImageObj(createPlaceholderImage()); 
                    setIsRendering(false); 
                } 
            };
            img.src = config.backgroundImage;
        }
    };
    loadBg();
    return () => { isMounted = false; };
  }, [config.backgroundImage]);

  // Real-time Redraw whenever Config or Background changes
  // Using requestAnimationFrame to ensure smooth updates without lag
  useEffect(() => {
    if (bgImageObj) {
        const rAF = requestAnimationFrame(() => drawCanvas(bgImageObj));
        return () => cancelAnimationFrame(rAF);
    }
  }, [config, bgImageObj]);

  const drawCanvas = (img: HTMLImageElement) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    try {
        let width = 1080;
        let height = 1080;
        if (config.aspectRatio === AspectRatio.PORTRAIT) height = 1350;
        if (config.aspectRatio === AspectRatio.STORY) { width = 1080; height = 1920; }
        
        // 1. Setup Canvas
        canvas.width = width;
        canvas.height = height;
        ctx.fillStyle = '#121212';
        ctx.fillRect(0, 0, width, height);

        // 2. Draw Image (Cover)
        const scale = Math.max(width / img.width, height / img.height);
        const x = (width / 2) - (img.width / 2) * scale;
        const y = (height / 2) - (img.height / 2) * scale;
        ctx.drawImage(img, x, y, img.width * scale, img.height * scale);

        // 3. Draw Overlay
        ctx.fillStyle = `rgba(0,0,0,${config.overlayOpacity})`;
        ctx.fillRect(0, 0, width, height);

        // 4. Draw Main Quote
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        const fontSize = config.fontSize * 2; // Scale up for high-res canvas
        ctx.fillStyle = config.textColor;
        ctx.font = `400 ${fontSize}px "${config.fontStyle}"`;
        
        const words = config.quote.text.split(' ');
        let line = '';
        const lines = [];
        const maxWidth = width * 0.85; // Padding

        for (let n = 0; n < words.length; n++) {
            const testLine = line + words[n] + ' ';
            const metrics = ctx.measureText(testLine);
            if (metrics.width > maxWidth && n > 0) {
                lines.push(line);
                line = words[n] + ' ';
            } else {
                line = testLine;
            }
        }
        lines.push(line);

        const lineHeight = fontSize * 1.5;
        const totalTextHeight = lines.length * lineHeight;
        
        // Vertically center based on total height of text + author
        const startY = (height - totalTextHeight) / 2 - (fontSize);

        lines.forEach((l, i) => {
            ctx.shadowColor = "rgba(0,0,0,0.8)";
            ctx.shadowBlur = 20;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 0;
            ctx.textAlign = 'center';
            ctx.fillText(l.trim(), width / 2, startY + (i * lineHeight));
        });
        
        // 5. Draw Author
        ctx.shadowBlur = 0;
        ctx.font = `400 ${fontSize * 0.6}px "Montserrat"`;
        ctx.fillStyle = config.textColor; 
        ctx.globalAlpha = 0.9;
        ctx.fillText(`— ${config.quote.author}`, width / 2, startY + totalTextHeight + 60);
        ctx.globalAlpha = 1.0;

        // 6. Draw Watermark
        const wmText = config.watermarkText || ""; 
        const wmFont = config.watermarkFont ?? "Cinzel";
        const wmSize = (config.watermarkFontSize ?? 24) * 1.5; // Scale slightly for high res
        const wmOpacity = config.watermarkOpacity ?? 0.4;
        const wmHAlign = config.watermarkHorizontalAlign || 'center';
        const wmVAlign = config.watermarkVerticalAlign || 'bottom';
        const wmShadow = config.watermarkShadow ?? true;
        
        if (wmText) {
            ctx.font = `400 ${wmSize}px "${wmFont}"`;
            ctx.fillStyle = config.textColor;
            ctx.globalAlpha = wmOpacity;

            if (wmShadow) {
                ctx.shadowColor = "rgba(0,0,0,0.8)";
                ctx.shadowBlur = 8;
                ctx.shadowOffsetX = 2;
                ctx.shadowOffsetY = 2;
            } else {
                ctx.shadowBlur = 0;
                ctx.shadowOffsetX = 0;
                ctx.shadowOffsetY = 0;
            }

            // Coordinates
            let wx = width / 2;
            let wy = height - 80;
            const paddingX = width * 0.08;
            const paddingY = height * 0.06;

            // Horizontal Align
            if (wmHAlign === 'left') {
                wx = paddingX;
                ctx.textAlign = 'left';
            } else if (wmHAlign === 'right') {
                wx = width - paddingX;
                ctx.textAlign = 'right';
            } else {
                wx = width / 2;
                ctx.textAlign = 'center';
            }

            // Vertical Align
            if (wmVAlign === 'top') {
                wy = paddingY + (wmSize / 2);
                ctx.textBaseline = 'top';
            } else if (wmVAlign === 'middle') {
                wy = height / 2;
                ctx.textBaseline = 'middle';
            } else {
                wy = height - paddingY;
                ctx.textBaseline = 'bottom';
            }

            ctx.fillText(wmText, wx, wy);
            
            // Reset context
            ctx.globalAlpha = 1.0;
            ctx.shadowBlur = 0;
            ctx.shadowOffsetX = 0;
            ctx.shadowOffsetY = 0;
            ctx.textAlign = 'center'; 
            ctx.textBaseline = 'middle';
        }
    } catch (e) { console.error("Render error", e); }
  };

  const handleShuffleBackground = () => {
    // Pick a random background different from current
    let randomBg = BACKGROUND_COLLECTION[Math.floor(Math.random() * BACKGROUND_COLLECTION.length)];
    // Simple logic to try finding a new one
    let attempts = 0;
    while(randomBg === config.backgroundImage && attempts < 5) {
         randomBg = BACKGROUND_COLLECTION[Math.floor(Math.random() * BACKGROUND_COLLECTION.length)];
         attempts++;
    }
    setConfig({ ...config, backgroundImage: randomBg });
  };

  const handleGenerateAIBg = async () => {
      setIsGeneratingAI(true);
      try {
          // Context-aware prompt based on the quote
          const prompt = `A highly aesthetic, cinematic, dark and moody background image representing the concept of: "${config.quote.text}". Minimalist style, high resolution 4k, suitable for text overlay, no text in image.`;
          const base64Img = await generateBackgroundImage(prompt, config.aspectRatio);
          setConfig({ ...config, backgroundImage: base64Img });
      } catch (e) {
          console.error(e);
          alert("AI generation failed or limit reached. Swapping to a curated image instead.");
          handleShuffleBackground();
      } finally {
          setIsGeneratingAI(false);
      }
  };

  const handleDownload = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      // High quality export
      const dataUrl = canvas.toDataURL('image/png', 1.0);
      const link = document.createElement('a');
      link.download = `vishesh-writes-${Date.now()}.png`;
      link.href = dataUrl;
      link.click();
  };

  const handleShare = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !navigator.share) return;
    canvas.toBlob(async (blob) => {
        if (!blob) return;
        const file = new File([blob], 'vishesh-writes.png', { type: 'image/png' });
        try {
            await navigator.share({
                title: 'Vishesh Writes',
                text: `"${config.quote.text}" — ${config.quote.author}`,
                files: [file]
            });
        } catch (e) { console.log("Share cancelled or failed", e); }
    }, 'image/png', 1.0);
  };

  const handleAnimateClick = () => {
     const canvas = canvasRef.current;
     if (!canvas) return;
     const dataUrl = canvas.toDataURL('image/png');
     onAnimate(dataUrl, config.aspectRatio);
  };

  // --- LAYOUT ---
  // Mobile: h-[45vh] for preview, rest for controls.
  // Desktop: Standard side-by-side.
  return (
    <div className="flex flex-col lg:flex-row h-[100dvh] overflow-hidden bg-gray-50 dark:bg-black transition-colors duration-500">
        
        {/* Preview Panel: Fixed height on mobile, Flex-1 on desktop */}
        <div className="h-[45vh] lg:h-auto lg:flex-1 flex-shrink-0 flex flex-col items-center justify-center p-4 lg:p-8 bg-gray-200 dark:bg-[#121212] relative transition-colors duration-500 z-10 shadow-lg lg:shadow-none">
            <div className="absolute top-4 left-4 lg:top-6 lg:left-6 flex justify-between z-10">
                <button onClick={onBack} className="bg-white/80 dark:bg-black/70 backdrop-blur text-gray-800 dark:text-gray-200 px-4 py-2 lg:px-5 lg:py-2.5 text-sm lg:text-base rounded-full hover:bg-white dark:hover:bg-gray-800 flex items-center gap-2 transition-all shadow-md active:scale-95">
                    <span>&larr;</span> Back
                </button>
            </div>
            
            {/* Canvas Container: Ensures image fits entirely without cropping */}
            <div className="relative shadow-2xl border border-gray-300 dark:border-gray-800 bg-[#0a0a0a] flex items-center justify-center h-full w-full max-h-full max-w-full rounded-lg overflow-hidden">
                 {(isRendering || isGeneratingAI) && (
                    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-white/70 dark:bg-black/60 backdrop-blur-sm">
                        <div className="w-8 h-8 lg:w-10 lg:h-10 border-4 border-gray-200 dark:border-indigo-900 rounded-full mb-3 lg:mb-4 relative">
                             <div className="absolute inset-0 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin"></div>
                        </div>
                        <div className="text-[10px] lg:text-xs font-bold tracking-widest text-indigo-600 dark:text-indigo-300 animate-pulse">
                            {isGeneratingAI ? 'DREAMING...' : 'RENDERING...'}
                        </div>
                    </div>
                 )}
                 {/* The canvas scales down to fit the container using object-contain-like behavior via CSS max sizing */}
                 <canvas 
                    ref={canvasRef} 
                    className="w-auto h-auto max-h-full max-w-full object-contain"
                    style={{ aspectRatio: config.aspectRatio === AspectRatio.STORY ? '9/16' : config.aspectRatio === AspectRatio.PORTRAIT ? '4/5' : '1/1' }}
                 />
            </div>
        </div>

        {/* Controls Panel: Takes remaining height, Scrollable */}
        <div className="flex-1 lg:flex-none lg:w-[420px] bg-white dark:bg-[#1a1a1d] flex flex-col border-t lg:border-t-0 lg:border-l border-gray-200 dark:border-gray-800 z-20 shadow-[0_-10px_40px_rgba(0,0,0,0.1)] transition-colors duration-500 min-h-0">
            <div className="flex-none p-4 lg:p-5 border-b border-gray-200 dark:border-gray-800 flex justify-between items-center bg-white/50 dark:bg-[#1a1a1d]/50 backdrop-blur-sm">
                <h2 className="text-base lg:text-lg font-cinzel tracking-[0.2em] text-indigo-600 dark:text-indigo-400 uppercase">Studio</h2>
                <div className="text-[10px] uppercase text-gray-400 font-bold tracking-wider">Editor</div>
            </div>
            
            {/* Scrollable Configuration Area */}
            <div className="flex-1 overflow-y-auto p-5 lg:p-6 space-y-7 scrollbar-thin scrollbar-thumb-gray-300 dark:scrollbar-thumb-gray-600">
                {/* 1. Format */}
                <section>
                    <label className="text-xs uppercase text-gray-500 font-bold tracking-wider block mb-3">Canvas Ratio</label>
                    <div className="grid grid-cols-3 gap-3">
                        {[
                            { id: AspectRatio.SQUARE, label: '1:1' },
                            { id: AspectRatio.PORTRAIT, label: '4:5' },
                            { id: AspectRatio.STORY, label: '9:16' }
                        ].map(r => (
                            <button 
                                key={r.id}
                                onClick={() => setConfig({...config, aspectRatio: r.id})} 
                                className={`py-3 text-sm rounded-xl transition-all border font-semibold ${config.aspectRatio === r.id ? 'bg-indigo-600 text-white border-indigo-600 shadow-md transform scale-[1.02]' : 'bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 border-transparent hover:bg-gray-200 dark:hover:bg-gray-700'}`}
                            >
                                {r.label}
                            </button>
                        ))}
                    </div>
                </section>

                {/* 2. Visuals */}
                <section>
                    <label className="text-xs uppercase text-gray-500 font-bold tracking-wider block mb-3">Background</label>
                    <div className="grid grid-cols-2 gap-3 mb-5">
                        <button 
                            onClick={handleShuffleBackground}
                            className="flex items-center justify-center gap-2 py-3 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 rounded-xl text-sm font-bold text-gray-700 dark:text-gray-300 transition-colors active:scale-[0.98]"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" /></svg>
                            Shuffle Art
                        </button>
                        <button 
                            onClick={handleGenerateAIBg}
                            disabled={isGeneratingAI}
                            className="flex items-center justify-center gap-2 py-3 bg-gradient-to-r from-indigo-500 to-purple-600 hover:from-indigo-600 hover:to-purple-700 rounded-xl text-sm font-bold text-white transition-all shadow-md active:scale-[0.98] disabled:opacity-50"
                        >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                            {isGeneratingAI ? 'Thinking...' : 'AI Generate'}
                        </button>
                    </div>
                    
                    <div className="space-y-4 bg-gray-50 dark:bg-gray-900/50 p-4 rounded-2xl border border-gray-100 dark:border-gray-800">
                        <div>
                            <span className="text-xs text-gray-500 font-semibold block mb-3 flex justify-between">
                                <span>Overlay Darkness</span>
                                <span>{Math.round(config.overlayOpacity * 100)}%</span>
                            </span>
                            <input 
                                type="range" min="0" max="0.9" step="0.05"
                                value={config.overlayOpacity} 
                                onChange={(e) => setConfig({...config, overlayOpacity: Number(e.target.value)})}
                                className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                            />
                        </div>
                    </div>
                </section>

                {/* 3. Typography */}
                <section>
                    <label className="text-xs uppercase text-gray-500 font-bold tracking-wider block mb-3">Typography</label>
                    <div className="space-y-5 bg-gray-50 dark:bg-gray-900/50 p-4 rounded-2xl border border-gray-100 dark:border-gray-800">
                        <div className="grid grid-cols-2 gap-4">
                             <div>
                                <span className="text-xs text-gray-500 font-semibold block mb-2">Quote Font</span>
                                <select 
                                    value={config.fontStyle}
                                    onChange={(e) => setConfig({...config, fontStyle: e.target.value as FontStyle})}
                                    className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                                >
                                    {FONTS.map(f => (
                                        <option key={f.name} value={f.value}>{f.name}</option>
                                    ))}
                                </select>
                            </div>
                            <div>
                                <span className="text-xs text-gray-500 font-semibold block mb-2">Size</span>
                                <input 
                                    type="range" min="15" max="60" 
                                    value={config.fontSize} 
                                    onChange={(e) => setConfig({...config, fontSize: Number(e.target.value)})}
                                    className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-600 mt-3"
                                />
                            </div>
                        </div>
                        <div>
                            <span className="text-xs text-gray-500 font-semibold block mb-3">Text Color</span>
                            <div className="flex gap-3 flex-wrap">
                                {TEXT_COLORS.map(c => (
                                    <button
                                        key={c.name}
                                        onClick={() => setConfig({...config, textColor: c.value})}
                                        className={`w-8 h-8 sm:w-9 sm:h-9 rounded-full border border-gray-300 dark:border-gray-600 transition-all hover:scale-110 shadow-sm ${config.textColor === c.value ? 'ring-2 ring-offset-2 ring-indigo-500 scale-110' : ''}`}
                                        style={{ backgroundColor: c.value }}
                                        title={c.name}
                                        aria-label={c.name}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                </section>

                 {/* 4. Watermark / Branding */}
                 <section>
                    <label className="text-xs uppercase text-gray-500 font-bold tracking-wider block mb-3">Watermark</label>
                    <div className="space-y-5 bg-gray-50 dark:bg-gray-900/50 p-4 rounded-2xl border border-gray-100 dark:border-gray-800">
                        <div>
                            <input 
                                type="text" 
                                value={config.watermarkText || ''} 
                                onChange={(e) => setConfig({...config, watermarkText: e.target.value})}
                                placeholder="Your Handle (e.g. @VisheshWrites)"
                                className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-4 py-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm placeholder-gray-400"
                            />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                             <div>
                                <span className="text-xs text-gray-500 font-semibold block mb-2">Font</span>
                                <select 
                                    value={config.watermarkFont || 'Cinzel'}
                                    onChange={(e) => setConfig({...config, watermarkFont: e.target.value})}
                                    className="w-full bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl px-3 py-3 text-sm text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-indigo-500 shadow-sm"
                                >
                                    {FONTS.map(f => (
                                        <option key={f.name} value={f.value}>{f.name}</option>
                                    ))}
                                </select>
                             </div>
                             <div>
                                <span className="text-xs text-gray-500 font-semibold block mb-2">Opacity</span>
                                <input 
                                    type="range" min="0" max="1" step="0.1"
                                    value={config.watermarkOpacity ?? 0.4} 
                                    onChange={(e) => setConfig({...config, watermarkOpacity: Number(e.target.value)})}
                                    className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-600 mt-3"
                                />
                             </div>
                        </div>

                        {/* Alignment Controls */}
                        <div>
                           <span className="text-xs text-gray-500 font-semibold block mb-2">Position</span>
                           <div className="flex gap-2">
                               {/* Horizontal Group */}
                               <div className="flex-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-1 flex">
                                   {(['left', 'center', 'right'] as HorizontalAlign[]).map((align) => (
                                       <button 
                                           key={align}
                                           onClick={() => setConfig({...config, watermarkHorizontalAlign: align})}
                                           className={`flex-1 py-2 rounded-lg flex items-center justify-center transition-all ${config.watermarkHorizontalAlign === align ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}
                                           title={`Align ${align}`}
                                       >
                                            {align === 'left' && <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M4 12h10M4 18h14" /></svg>}
                                            {align === 'center' && <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M7 12h10M5 18h14" /></svg>}
                                            {align === 'right' && <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 6h16M10 12h10M6 18h14" /></svg>}
                                       </button>
                                   ))}
                               </div>
                               
                               {/* Vertical Group */}
                                <div className="flex-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl p-1 flex">
                                   {(['top', 'middle', 'bottom'] as VerticalAlign[]).map((align) => (
                                       <button 
                                           key={align}
                                           onClick={() => setConfig({...config, watermarkVerticalAlign: align})}
                                            className={`flex-1 py-2 rounded-lg flex items-center justify-center transition-all ${config.watermarkVerticalAlign === align ? 'bg-indigo-600 text-white shadow-md' : 'text-gray-400 hover:text-gray-600 dark:hover:text-gray-300'}`}
                                            title={`Align ${align}`}
                                       >
                                           {align === 'top' && <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 5h14M12 9v10M9 16l3 3 3-3" /></svg>}
                                           {align === 'middle' && <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M4 12h16M12 4v8M12 20v-4" /></svg>}
                                           {align === 'bottom' && <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M5 19h14M12 15V5M9 8l3-3 3 3" /></svg>}
                                       </button>
                                   ))}
                               </div>
                           </div>
                        </div>

                        {/* Shadow Toggle */}
                        <div className="flex items-center justify-between bg-white dark:bg-gray-800 p-3 rounded-xl border border-gray-200 dark:border-gray-700">
                            <span className="text-xs font-semibold text-gray-600 dark:text-gray-300">Enhance Readability (Shadow)</span>
                            <button 
                                onClick={() => setConfig({...config, watermarkShadow: !config.watermarkShadow})}
                                className={`w-12 h-6 rounded-full p-1 transition-colors duration-300 flex items-center ${config.watermarkShadow ? 'bg-indigo-600 justify-end' : 'bg-gray-300 dark:bg-gray-600 justify-start'}`}
                            >
                                <div className="w-4 h-4 rounded-full bg-white shadow-md" />
                            </button>
                        </div>

                        <div>
                             <span className="text-xs text-gray-500 font-semibold block mb-2">Size</span>
                             <input 
                                type="range" min="10" max="60" 
                                value={config.watermarkFontSize || 24} 
                                onChange={(e) => setConfig({...config, watermarkFontSize: Number(e.target.value)})}
                                className="w-full h-2 bg-gray-200 dark:bg-gray-700 rounded-lg appearance-none cursor-pointer accent-indigo-600"
                             />
                        </div>
                    </div>
                </section>
                
                {/* Spacer to ensure last item is visible above footer */}
                <div className="h-6"></div>
            </div>

            {/* Footer Actions */}
            <div className="flex-none p-4 lg:p-6 border-t border-gray-200 dark:border-gray-800 bg-white dark:bg-[#151518]">
                <button 
                    onClick={handleAnimateClick}
                    className="w-full mb-3 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm uppercase rounded-xl transition-all shadow-lg shadow-indigo-500/30 flex items-center justify-center gap-2 active:scale-[0.98]"
                >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                    Animate (Video)
                </button>

                <div className="grid grid-cols-2 gap-3">
                    {typeof navigator !== 'undefined' && navigator.share && (
                        <button 
                            onClick={handleShare}
                            className="py-3.5 bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-white font-bold text-xs sm:text-sm uppercase rounded-xl transition-colors active:scale-[0.98]"
                        >
                            Share
                        </button>
                    )}
                    
                    <button 
                        onClick={handleDownload}
                        className={`py-3.5 bg-gray-900 dark:bg-white hover:bg-black dark:hover:bg-gray-200 text-white dark:text-black font-bold text-xs sm:text-sm uppercase rounded-xl shadow-lg transition-transform active:scale-95 ${(!navigator.share) ? 'col-span-2' : ''}`}
                    >
                        Download
                    </button>
                </div>
            </div>
        </div>
    </div>
  );
};