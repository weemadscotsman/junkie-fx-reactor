
import React, { useState, useCallback } from 'react';
import { JunkieFXEngine } from './components/JunkieFXEngine';
import { FXEngineTrigger } from './types';
import { GoogleGenAI, GenerateContentResponse } from "@google/genai";

// IMPORTANT: API_KEY should be set in the environment variables.
// For example, in a .env file: API_KEY=YOUR_GEMINI_API_KEY
// And your build process/environment should make `process.env.API_KEY` available.
const API_KEY = process.env.API_KEY;

const App: React.FC = () => {
  const [addictionLevel, setAddictionLevel] = useState<number>(30);
  const [sanityLevel, setSanityLevel] = useState<number>(70);
  const [voiceInputEnabled, setVoiceInputEnabled] = useState<boolean>(true);
  
  const [enableGlow, setEnableGlow] = useState<boolean>(true);
  const [glowIntensity, setGlowIntensity] = useState<number>(0.5);
  const [enableRgbBleed, setEnableRgbBleed] = useState<boolean>(true);
  const [enableStaticNoise, setEnableStaticNoise] = useState<boolean>(true);
  const [enableFlicker, setEnableFlicker] = useState<boolean>(true);
  const [enableScanlines, setEnableScanlines] = useState<boolean>(true);

  const [triggeredEffect, setTriggeredEffect] = useState<FXEngineTrigger | null>(null);

  const [geminiApiKey, setGeminiApiKey] = useState<string>(API_KEY || '');
  const [geminiPrompt, setGeminiPrompt] = useState<string>("Describe a gritty, futuristic cityscape in a cyberpunk setting.");
  const [geminiResponse, setGeminiResponse] = useState<string>('');
  const [isGeminiLoading, setIsGeminiLoading] = useState<boolean>(false);
  const [geminiError, setGeminiError] = useState<string>('');

  const handleTriggerEffect = (effect: FXEngineTrigger) => {
    setTriggeredEffect(effect);
    // Reset effect after a short duration so it can be re-triggered
    setTimeout(() => setTriggeredEffect(null), 1000); 
  };

  const callGeminiApi = useCallback(async () => {
    if (!geminiApiKey) {
      setGeminiError("API Key is missing. Please set API_KEY environment variable.");
      return;
    }
    if (!geminiPrompt.trim()) {
      setGeminiError("Prompt cannot be empty.");
      return;
    }

    setIsGeminiLoading(true);
    setGeminiResponse('');
    setGeminiError('');

    try {
      const ai = new GoogleGenAI({ apiKey: geminiApiKey });
      const response: GenerateContentResponse = await ai.models.generateContent({
        model: 'gemini-2.5-flash-preview-04-17', // Use the recommended model
        contents: geminiPrompt,
      });
      setGeminiResponse(response.text);
    } catch (error: any) {
      console.error("Gemini API error:", error);
      setGeminiError(error.message || "Failed to fetch response from Gemini API.");
    } finally {
      setIsGeminiLoading(false);
    }
  }, [geminiApiKey, geminiPrompt]);

  const ControlSlider: React.FC<{label: string, value: number, onChange: (value: number) => void, min?: number, max?: number, step?: number}> = ({ label, value, onChange, min = 0, max = 100, step = 1 }) => (
    <div className="mb-3">
      <label className="block text-sm font-medium text-green-300 mb-1">{label}: {value}</label>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-2 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-green-500"
      />
    </div>
  );

  const ControlToggle: React.FC<{label: string, checked: boolean, onChange: (checked: boolean) => void}> = ({ label, checked, onChange }) => (
    <div className="flex items-center mb-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="w-4 h-4 text-green-600 bg-gray-700 border-gray-600 rounded focus:ring-green-500"
      />
      <label className="ml-2 text-sm font-medium text-green-300">{label}</label>
    </div>
  );

  const ActionButton: React.FC<{label: string, onClick: () => void, disabled?: boolean}> = ({ label, onClick, disabled }) => (
     <button
        onClick={onClick}
        disabled={disabled}
        className="px-4 py-2 bg-green-700 hover:bg-green-600 disabled:bg-gray-600 text-white font-semibold rounded-md shadow-md transition-colors duration-150 ease-in-out border border-green-500 focus:outline-none focus:ring-2 focus:ring-green-400 focus:ring-opacity-75"
      >
        {label}
      </button>
  );

  return (
    <div className="min-h-screen bg-gray-900 text-green-400 p-4 md:p-8 flex flex-col items-center">
      <header className="mb-8 text-center">
        <h1 className="text-4xl md:text-5xl font-bold tracking-wider" style={{ fontFamily: `'Major Mono Display', monospace, 'Courier New'`}}>JUNKIE FX REACTOR</h1>
        <p className="text-sm text-green-500">Real-time CRT & Glitch FX Engine</p>
      </header>

      <div className="w-full max-w-6xl grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* FX Engine Display */}
        <div className="md:col-span-2 bg-black p-1 rounded-lg shadow-2xl border-2 border-green-800 relative canvas-container">
          <JunkieFXEngine
            addictionLevel={addictionLevel}
            sanityLevel={sanityLevel}
            voiceInputEnabled={voiceInputEnabled}
            enableGlow={enableGlow}
            glowIntensity={glowIntensity}
            enableRgbBleed={enableRgbBleed}
            enableStaticNoise={enableStaticNoise}
            enableFlicker={enableFlicker}
            enableScanlines={enableScanlines}
            triggeredEffect={triggeredEffect}
            width={800}
            height={450}
          />
        </div>

        {/* Controls Panel */}
        <div className="bg-gray-800 p-4 rounded-lg shadow-xl border border-green-700 space-y-4">
          <div>
            <h2 className="text-xl font-semibold mb-3 border-b-2 border-green-600 pb-1">Core Levels</h2>
            <ControlSlider label="Addiction Level" value={addictionLevel} onChange={setAddictionLevel} />
            <ControlSlider label="Sanity Level" value={sanityLevel} onChange={setSanityLevel} />
          </div>
          
          <div>
            <h2 className="text-xl font-semibold mb-3 border-b-2 border-green-600 pb-1">FX Toggles</h2>
            <ControlToggle label="Voice Input" checked={voiceInputEnabled} onChange={setVoiceInputEnabled} />
            <ControlToggle label="Scanlines" checked={enableScanlines} onChange={setEnableScanlines} />
            <ControlToggle label="Flicker" checked={enableFlicker} onChange={setEnableFlicker} />
            <ControlToggle label="RGB Bleed" checked={enableRgbBleed} onChange={setEnableRgbBleed} />
            <ControlToggle label="Static Noise" checked={enableStaticNoise} onChange={setEnableStaticNoise} />
            <ControlToggle label="Glow Effect" checked={enableGlow} onChange={setEnableGlow} />
            {enableGlow && <ControlSlider label="Glow Intensity" value={glowIntensity} onChange={setGlowIntensity} min={0} max={1} step={0.05} />}
          </div>

          <div>
            <h2 className="text-xl font-semibold mb-3 border-b-2 border-green-600 pb-1">Simulated Triggers</h2>
            <div className="grid grid-cols-2 gap-2">
              <ActionButton label="Dose Up (Glow)" onClick={() => handleTriggerEffect(FXEngineTrigger.GLOW_EXPANSION)} />
              <ActionButton label="Whisper (Distort)" onClick={() => handleTriggerEffect(FXEngineTrigger.SCANLINE_DISTORT)} />
              <ActionButton label="Walls Closing (Shrink)" onClick={() => handleTriggerEffect(FXEngineTrigger.SCREEN_SHRINK)} />
              <ActionButton label="Need More (Pulse)" onClick={() => handleTriggerEffect(FXEngineTrigger.RED_PULSE)} />
            </div>
          </div>
        </div>
      </div>

      {/* Gemini API Interaction Section */}
      <div className="w-full max-w-4xl mt-12 p-6 bg-gray-800 rounded-lg shadow-xl border border-green-700">
        <h2 className="text-2xl font-semibold mb-4 text-center border-b-2 border-green-600 pb-2">Gemini Text Analysis</h2>
        {!API_KEY && (
           <div className="mb-4 p-3 bg-yellow-900 border border-yellow-700 text-yellow-300 rounded-md">
            <strong>Warning:</strong> API_KEY environment variable not detected. Gemini API features will not work.
            Please set it up in your environment.
          </div>
        )}
        <div className="mb-4">
          <label htmlFor="geminiPrompt" className="block text-sm font-medium text-green-300 mb-1">Enter Text for Gemini:</label>
          <textarea
            id="geminiPrompt"
            rows={3}
            value={geminiPrompt}
            onChange={(e) => setGeminiPrompt(e.target.value)}
            className="w-full p-2 bg-gray-700 border border-gray-600 rounded-md focus:ring-green-500 focus:border-green-500 text-green-200 placeholder-gray-400"
            placeholder="e.g., Describe a scene from Minted Junkies..."
          />
        </div>
        <ActionButton label={isGeminiLoading ? "Analyzing..." : "Analyze with Gemini"} onClick={callGeminiApi} disabled={isGeminiLoading || !geminiApiKey} />
        
        {geminiError && <p className="mt-4 text-red-400 bg-red-900 p-3 rounded-md border border-red-700">Error: {geminiError}</p>}
        {geminiResponse && (
          <div className="mt-6 p-4 bg-gray-900 border border-gray-700 rounded-md">
            <h3 className="text-lg font-semibold text-green-300 mb-2">Gemini's Response:</h3>
            <p className="text-green-200 whitespace-pre-wrap">{geminiResponse}</p>
          </div>
        )}
      </div>
      <footer className="mt-12 text-center text-sm text-gray-500">
        Minted Junkies FX Reactor Demo - Not for production use without API key setup.
      </footer>
    </div>
  );
};

export default App;
