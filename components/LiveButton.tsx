import React, { useState, useRef } from 'react';
import { LiveSession } from '../services/geminiService';

export const LiveButton: React.FC = () => {
  const [isActive, setIsActive] = useState(false);
  const sessionRef = useRef<LiveSession | null>(null);

  const toggleLive = async () => {
    if (isActive) {
      sessionRef.current?.disconnect();
      sessionRef.current = null;
      setIsActive(false);
    } else {
      try {
        sessionRef.current = new LiveSession();
        await sessionRef.current.connect(() => {});
        setIsActive(true);
      } catch (e) {
        console.error("Failed to connect live session", e);
        alert("Microphone access is required for the Muse.");
      }
    }
  };

  return (
    <button
      onClick={toggleLive}
      className={`fixed bottom-6 right-6 p-4 rounded-full shadow-2xl transition-all duration-300 z-50 flex items-center justify-center transform hover:scale-110 active:scale-95 border-2 ${
        isActive 
          ? 'bg-red-500 hover:bg-red-600 border-red-400 animate-pulse shadow-red-500/50' 
          : 'bg-indigo-600 hover:bg-indigo-500 border-indigo-400 shadow-indigo-600/40'
      }`}
      title={isActive ? "Stop Muse" : "Talk to the Muse"}
    >
      {isActive ? (
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
        </svg>
      ) : (
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11a7 7 0 01-7 7m0 0a7 7 0 01-7-7m7 7v4m0 0H8m4 0h4m-4-8a3 3 0 01-3-3V5a3 3 0 116 0v6a3 3 0 01-3 3z" />
        </svg>
      )}
    </button>
  );
};