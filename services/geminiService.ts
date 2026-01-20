import { GoogleGenAI, Type, Schema, LiveServerMessage, Modality, LiveConnectConfig } from "@google/genai";
import { Quote } from "../types";
import { base64ToUint8Array, createPcmBlob, decodeAudioData } from "./audioService";

const getApiKey = (forceEnv = false) => {
  // For Veo or specific features requiring the selected key, we might force env usage
  if (forceEnv && process.env.API_KEY) {
    return process.env.API_KEY;
  }
  
  if (typeof window !== 'undefined' && window.localStorage) {
    return localStorage.getItem('gemini_api_key') || process.env.API_KEY || '';
  }
  return process.env.API_KEY || '';
};

// Fallback images (Unsplash) for when AI quota is exhausted
const FALLBACK_IMAGES = [
  "https://images.unsplash.com/photo-1535443274868-756b0f070b6e?q=80&w=1080&auto=format&fit=crop", // Dark water
  "https://images.unsplash.com/photo-1519681393798-38e43269d877?q=80&w=1080&auto=format&fit=crop", // Starry sky
  "https://images.unsplash.com/photo-1505322022379-7c3353ee6291?q=80&w=1080&auto=format&fit=crop", // Grey wall
  "https://images.unsplash.com/photo-1478760329108-5c3ed9d495a0?q=80&w=1080&auto=format&fit=crop", // Dark clouds
  "https://images.unsplash.com/photo-1504608524841-42fe6f032b4b?q=80&w=1080&auto=format&fit=crop", // Stormy sea
];

const getRandomFallback = () => FALLBACK_IMAGES[Math.floor(Math.random() * FALLBACK_IMAGES.length)];

// Helper to handle Rate Limits (429) with exponential backoff
const callWithRetry = async <T>(fn: () => Promise<T>, retries = 3, delay = 2000): Promise<T> => {
  try {
    return await fn();
  } catch (error: any) {
    const isRateLimit = 
      error?.status === 429 || 
      error?.code === 429 || 
      error?.status === 'RESOURCE_EXHAUSTED' ||
      error?.message?.includes('429') || 
      error?.message?.includes('quota') ||
      error?.message?.includes('RESOURCE_EXHAUSTED');

    if (retries > 0 && isRateLimit) {
      console.warn(`Quota exceeded. Retrying in ${delay}ms...`);
      await new Promise(r => setTimeout(r, delay));
      return callWithRetry(fn, retries - 1, delay * 2);
    }
    throw error;
  }
};

// --- Text & Search ---

export const generateQuotes = async (topic: string, mood: string): Promise<Quote[]> => {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  
  return callWithRetry(async () => {
    // Switched to 'gemini-3-flash-preview' for better rate limits
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview', 
      contents: `Generate 5 deep, poetic, and meaningful quotes about ${topic} with a ${mood} vibe. 
      Avoid clichés like "God helps those who help themselves". 
      Focus on raw emotion, philosophy, intense love, or dark reality. 
      Some should be shayaris (transliterated to English if needed) or short novel-style lines.`,
      config: {
        thinkingConfig: { thinkingBudget: 2048 },
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              text: { type: Type.STRING, description: "The quote text" },
              author: { type: Type.STRING, description: "The author or 'Anonymous' if original" },
              category: { type: Type.STRING, description: "Tag like 'Love', 'Philosophy'" }
            }
          }
        } as Schema
      }
    });

    return JSON.parse(response.text || '[]');
  });
};

export const getTrendingTopics = async (): Promise<string[]> => {
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  
  return callWithRetry(async () => {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: "What are 5 trending, deep, or emotional topics in pop culture, literature, or social media right now? Return just the topics as a JSON list.",
      config: {
        tools: [{ googleSearch: {} }],
        responseMimeType: 'application/json',
      }
    });
    
    let text = response.text || '[]';
    text = text.replace(/```json|```/g, '');
    return JSON.parse(text);
  });
};

// --- Images ---

export const generateBackgroundImage = async (prompt: string, aspectRatio: string): Promise<string> => {
  // Ensure key for high quality image gen if possible
  if (typeof window !== 'undefined' && (window as any).aistudio) {
     const hasKey = await (window as any).aistudio.hasSelectedApiKey();
     if(!hasKey) {
        await (window as any).aistudio.openSelectKey();
     }
  }

  // Use standard key resolution logic
  const ai = new GoogleGenAI({ apiKey: getApiKey() });

  try {
    // Attempt High Quality (Pro) Model First
    return await callWithRetry(async () => {
      const response = await ai.models.generateContent({
        model: 'gemini-3-pro-image-preview',
        contents: {
          parts: [{ text: prompt }]
        },
        config: {
          imageConfig: {
            aspectRatio: aspectRatio as any, 
            imageSize: '2K'
          }
        }
      });
      const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
      if (part && part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
      throw new Error("No image generated");
    });
  } catch (e) {
    console.warn("High quality image generation failed or quota exceeded, falling back to flash model.", e);
    
    // Fallback to Flash Image if Pro fails
    try {
        return await callWithRetry(async () => {
            const response = await ai.models.generateContent({
                model: 'gemini-2.5-flash-image',
                contents: { parts: [{ text: prompt }] },
                config: {
                    imageConfig: { aspectRatio: aspectRatio as any }
                }
            });
            const part = response.candidates?.[0]?.content?.parts?.find(p => p.inlineData);
            if (part && part.inlineData) {
                return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
            }
            throw new Error("No image generated from flash model");
        });
    } catch(e2: any) {
        // Improved error logging for the final fallback to suppress scary console errors on expected 429s
        const isQuota = 
          e2?.status === 429 || 
          e2?.code === 429 || 
          e2?.status === 'RESOURCE_EXHAUSTED' ||
          e2?.message?.includes('429') || 
          e2?.message?.includes('quota') ||
          e2?.message?.includes('RESOURCE_EXHAUSTED');
          
        if (isQuota) {
             console.warn("Flash image generation quota exceeded (429/RESOURCE_EXHAUSTED). Using local fallback image.");
        } else {
             console.error("All image generation strategies failed.", e2);
        }
    }
    return getRandomFallback();
  }
};

// --- Video ---

export const generateVeoVideo = async (
  imageBase64: string, 
  aspectRatio: string, 
  onProgress?: (status: string) => void
): Promise<string> => {
  // Check key (Veo requires paid key usually, checking via window.aistudio helper if available)
  if (typeof window !== 'undefined' && (window as any).aistudio) {
     const hasKey = await (window as any).aistudio.hasSelectedApiKey();
     if(!hasKey) await (window as any).aistudio.openSelectKey();
  }

  const ai = new GoogleGenAI({ apiKey: getApiKey(true) });
  
  onProgress?.("Initializing creative model...");

  // Veo doesn't support data URLs directly in some SDK versions, needs stripped base64
  const cleanBase64 = imageBase64.replace(/^data:image\/(png|jpeg|webp);base64,/, '');
  const mimeType = imageBase64.match(/^data:(image\/\w+);base64,/)?.[1] || 'image/png';

  try {
    onProgress?.("Dreaming up motion...");
    
    // Map internal aspect ratio to Veo supported values (16:9 or 9:16)
    // Veo supports: '16:9' or '9:16'.
    const targetRatio = '9:16'; // Default to vertical video for social feel

    let operation = await ai.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      image: {
        imageBytes: cleanBase64,
        mimeType: mimeType,
      },
      prompt: "Cinematic, slow motion, subtle movement, atmospheric, 4k, trending on artstation",
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: targetRatio as any
      }
    });

    onProgress?.("Rendering frames...");

    // Polling
    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 3000)); // Poll every 3s
      onProgress?.("Polishing pixels...");
      operation = await ai.operations.getVideosOperation({operation: operation});
    }

    onProgress?.("Finalizing masterpiece...");
    
    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("No video generated");

    // Fetch the actual video bytes using the key
    const response = await fetch(`${videoUri}&key=${getApiKey(true)}`);
    const blob = await response.blob();
    return URL.createObjectURL(blob);

  } catch (error: any) {
    console.error("Veo Error:", error);
    
    // Robust check for Quota/Billing/Resource Exhausted errors
    const isQuotaError = 
        error.status === 429 || 
        error.code === 429 ||
        error.status === 'RESOURCE_EXHAUSTED' ||
        error?.error?.code === 429 ||
        error?.error?.status === 'RESOURCE_EXHAUSTED' ||
        (error.message && (
            error.message.includes("429") || 
            error.message.includes("quota") ||
            error.message.includes("billing") ||
            error.message.includes("RESOURCE_EXHAUSTED")
        ));

    if (isQuotaError) {
        throw new Error("Quota exceeded. This feature requires a paid billing account. Please check your plan or try a different API key.");
    }
    throw error;
  }
};

// --- Live Session ---

export class LiveSession {
  private session: any;
  private inputAudioContext: AudioContext | null = null;
  private outputAudioContext: AudioContext | null = null;
  private nextStartTime = 0;

  constructor() {}

  async connect(onClose: () => void) {
    const ai = new GoogleGenAI({ apiKey: getApiKey() });
    
    this.inputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
    this.outputAudioContext = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });
    const outputNode = this.outputAudioContext.createGain();
    outputNode.connect(this.outputAudioContext.destination);

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    
    const sessionPromise = ai.live.connect({
      model: 'gemini-2.5-flash-native-audio-preview-12-2025',
      callbacks: {
        onopen: () => {
          console.log("Live session connected");
          const source = this.inputAudioContext!.createMediaStreamSource(stream);
          const scriptProcessor = this.inputAudioContext!.createScriptProcessor(4096, 1, 1);
          
          scriptProcessor.onaudioprocess = (e) => {
            const inputData = e.inputBuffer.getChannelData(0);
            const pcmBlob = createPcmBlob(inputData);
            sessionPromise.then(session => session.sendRealtimeInput({ media: pcmBlob }));
          };
          
          source.connect(scriptProcessor);
          scriptProcessor.connect(this.inputAudioContext!.destination);
        },
        onmessage: async (msg: LiveServerMessage) => {
          const base64Audio = msg.serverContent?.modelTurn?.parts?.[0]?.inlineData?.data;
          if (base64Audio && this.outputAudioContext) {
            this.nextStartTime = Math.max(this.nextStartTime, this.outputAudioContext.currentTime);
            const audioBuffer = await decodeAudioData(
              base64ToUint8Array(base64Audio), 
              this.outputAudioContext, 
              24000
            );
            const source = this.outputAudioContext.createBufferSource();
            source.buffer = audioBuffer;
            source.connect(outputNode);
            source.start(this.nextStartTime);
            this.nextStartTime += audioBuffer.duration;
          }
        },
        onclose: () => onClose(),
        onerror: (e) => console.error("Live session error", e)
      },
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
          voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } }
        },
        systemInstruction: "You are a poetic muse named Vishesh. Speak in metaphors, rhymes, and deep philosophical insights. Keep responses short and mystical."
      }
    });

    this.session = await sessionPromise;
  }

  disconnect() {
    // Note: session.close() not explicitly available on the type sometimes depending on version, 
    // but usually handled by cutting the stream or just letting object be GC'd. 
    // Best effort cleanup:
    this.inputAudioContext?.close();
    this.outputAudioContext?.close();
  }
}