
import { useState, useCallback, useRef, useEffect } from 'react';

interface AudioAnalysisResult {
  intensity: number; // Normalized 0-1
  startListening: () => Promise<void>;
  stopListening: () => void;
  error: string | null;
  isListening: boolean;
}

export const useAudioAnalysis = (enabled: boolean): AudioAnalysisResult => {
  const [intensity, setIntensity] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [isListening, setIsListening] = useState<boolean>(false);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserNodeRef = useRef<AnalyserNode | null>(null);
  const microphoneSourceRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const animationFrameIdRef = useRef<number | null>(null);

  const processAudio = useCallback(() => {
    if (!analyserNodeRef.current) return;
    const dataArray = new Uint8Array(analyserNodeRef.current.frequencyBinCount);
    analyserNodeRef.current.getByteFrequencyData(dataArray); // More suitable for volume/intensity

    let sum = 0;
    for (let i = 0; i < dataArray.length; i++) {
      sum += dataArray[i];
    }
    const average = sum / dataArray.length;
    setIntensity(Math.min(1, average / 128)); // Normalize (values are 0-255)

    animationFrameIdRef.current = requestAnimationFrame(processAudio);
  }, []);

  const startListening = useCallback(async () => {
    if (isListening || !enabled) return;
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true, video: false });
      mediaStreamRef.current = stream;
      
      const context = new (window.AudioContext || (window as any).webkitAudioContext)();
      audioContextRef.current = context;
      
      const source = context.createMediaStreamSource(stream);
      microphoneSourceRef.current = source;
      
      const analyser = context.createAnalyser();
      analyser.fftSize = 256; // Smaller FFT for faster response, less detail needed for volume
      analyserNodeRef.current = analyser;
      
      source.connect(analyser);
      // Do not connect analyser to destination to avoid feedback
      
      setIsListening(true);
      animationFrameIdRef.current = requestAnimationFrame(processAudio);

    } catch (err) {
      console.error("Error accessing microphone:", err);
      if (err instanceof Error) {
        setError(`Error accessing microphone: ${err.message}. Ensure permission is granted.`);
      } else {
        setError("An unknown error occurred while accessing the microphone.");
      }
      setIsListening(false);
    }
  }, [processAudio, isListening, enabled]);

  const stopListening = useCallback(() => {
    if (animationFrameIdRef.current) {
      cancelAnimationFrame(animationFrameIdRef.current);
      animationFrameIdRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach(track => track.stop());
      mediaStreamRef.current = null;
    }
    if (microphoneSourceRef.current) {
      microphoneSourceRef.current.disconnect();
      microphoneSourceRef.current = null;
    }
    if (analyserNodeRef.current) {
        // analyserNodeRef.current.disconnect(); // No explicit disconnect if not connected to destination
        analyserNodeRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(e => console.warn("Error closing audio context:", e));
      audioContextRef.current = null;
    }
    setIsListening(false);
    setIntensity(0); // Reset intensity
  }, []);

  useEffect(() => {
    if (enabled) {
      startListening();
    } else {
      stopListening();
    }
    // Cleanup on component unmount or if 'enabled' changes to false
    return () => {
      stopListening();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled]); // Deliberately not including start/stopListening to avoid re-triggering based on their identity change


  return { intensity, startListening, stopListening, error, isListening };
};
