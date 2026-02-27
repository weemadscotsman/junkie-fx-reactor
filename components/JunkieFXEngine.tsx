
import React, { useRef, useEffect, useCallback } from 'react';
import { useAudioAnalysis } from '../hooks/useAudioAnalysis';
import { FXEngineProps, FXEngineTrigger } from '../types';

const BASE_CANVAS_FONT = "bold 32px 'Courier New', Courier, monospace";

export const JunkieFXEngine: React.FC<FXEngineProps> = ({
  addictionLevel,
  sanityLevel,
  voiceInputEnabled,
  enableGlow,
  glowIntensity,
  enableRgbBleed,
  enableStaticNoise,
  enableFlicker,
  enableScanlines,
  triggeredEffect,
  width = 640,
  height = 360,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { intensity: audioIntensity, startListening, stopListening, error: audioError } = useAudioAnalysis(voiceInputEnabled);

  // Effect-specific states
  const flickerOpacityRef = useRef(1);
  const shakeOffsetRef = useRef({ x: 0, y: 0 });
  const shrinkScaleRef = useRef(1);
  const redPulseAlphaRef = useRef(0);
  const glowExpansionRef = useRef(0); // 0 to 1
  const scanlineDistortionRef = useRef(0); // 0 to 1

  useEffect(() => {
    if (voiceInputEnabled) {
      startListening();
    } else {
      stopListening();
    }
    return () => stopListening();
  }, [voiceInputEnabled, startListening, stopListening]);

  const drawBaseContent = useCallback((ctx: CanvasRenderingContext2D, w: number, h: number, currentGlowIntensity: number) => {
    ctx.font = BASE_CANVAS_FONT;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const mainText = "MINTED JUNKIES";
    const x = w / 2;
    const y = h / 2;

    // Optional: Simple reticle or shape
    ctx.strokeStyle = `rgba(0, 255, 128, ${0.3 + audioIntensity * 0.7})`;
    ctx.lineWidth = 2 + audioIntensity * 3;
    ctx.beginPath();
    ctx.arc(x, y + 60, 10 + audioIntensity * 10, 0, Math.PI * 2);
    ctx.stroke();


    if (enableGlow) {
      const actualGlowIntensity = glowIntensity + glowExpansionRef.current * 0.5; // Base glow + triggered expansion
      const glowBlur = Math.max(5, actualGlowIntensity * 30 + addictionLevel * 0.2);
      const glowColor = `rgba(0, 255, 128, ${Math.min(1, actualGlowIntensity * 0.7 + addictionLevel * 0.005)})`;
      
      ctx.shadowColor = glowColor;
      ctx.shadowBlur = glowBlur;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
    }

    if (enableRgbBleed) {
      const offset = Math.max(1, addictionLevel / 20 + audioIntensity * 5);
      ctx.fillStyle = `rgba(255, 0, 0, 0.7)`;
      ctx.fillText(mainText, x - offset, y - offset);
      ctx.fillStyle = `rgba(0, 255, 0, 0.7)`;
      ctx.fillText(mainText, x + offset, y);
      ctx.fillStyle = `rgba(0, 0, 255, 0.7)`;
      ctx.fillText(mainText, x, y + offset);
      // Composite to make it brighter where they overlap
      ctx.globalCompositeOperation = 'lighter';
      ctx.fillStyle = `rgba(255, 0, 0, 0.3)`;
      ctx.fillText(mainText, x - offset, y - offset);
      ctx.fillStyle = `rgba(0, 255, 0, 0.3)`;
      ctx.fillText(mainText, x + offset, y);
      ctx.fillStyle = `rgba(0, 0, 255, 0.3)`;
      ctx.fillText(mainText, x, y + offset);
      ctx.globalCompositeOperation = 'source-over';
       // Main text on top after RGB, less transparent
      ctx.fillStyle = `rgba(200, 255, 220, 0.9)`;
      ctx.fillText(mainText, x, y);

    } else {
      ctx.fillStyle = `rgba(200, 255, 220, 1)`;
      ctx.fillText(mainText, x, y);
    }
    
    // Clear shadow for subsequent draws
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;

  }, [enableGlow, glowIntensity, enableRgbBleed, addictionLevel, audioIntensity]);


  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const render = () => {
      // Clear canvas
      ctx.fillStyle = 'rgba(0,10,0,0.8)'; // Dark green, slightly transparent for trails if desired
      ctx.fillRect(0, 0, width, height);
      
      // Update persistent effect states
      if (enableFlicker) {
        flickerOpacityRef.current = 0.85 + Math.random() * 0.15 * (sanityLevel / 100);
      } else {
        flickerOpacityRef.current = 1;
      }

      if (sanityLevel < 50) {
          const shakeMagnitude = (50 - sanityLevel) / 20 + audioIntensity * 3;
          shakeOffsetRef.current = {
            x: (Math.random() - 0.5) * shakeMagnitude,
            y: (Math.random() - 0.5) * shakeMagnitude,
          };
      } else {
          shakeOffsetRef.current = { x: 0, y: 0 };
      }
      
      // Handle triggered effects decay/logic
      if (glowExpansionRef.current > 0) glowExpansionRef.current -= 0.02;
      if (scanlineDistortionRef.current > 0) scanlineDistortionRef.current -= 0.03;
      if (shrinkScaleRef.current < 1 && triggeredEffect !== FXEngineTrigger.SCREEN_SHRINK) shrinkScaleRef.current += 0.01; // recover
      if (redPulseAlphaRef.current > 0) redPulseAlphaRef.current -= 0.02;


      // Process current trigger
      if (triggeredEffect) {
        switch (triggeredEffect) {
          case FXEngineTrigger.GLOW_EXPANSION:
            glowExpansionRef.current = 1; // Max expansion
            break;
          case FXEngineTrigger.SCANLINE_DISTORT:
            // More distortion if audio intensity is low (whisper)
            scanlineDistortionRef.current = 0.5 + (1 - audioIntensity) * 0.5;
            break;
          case FXEngineTrigger.SCREEN_SHRINK:
            shrinkScaleRef.current = 0.8 - sanityLevel / 500; // Shrink more with lower sanity
            break;
          case FXEngineTrigger.RED_PULSE:
            redPulseAlphaRef.current = 0.6 + addictionLevel / 200;
            break;
        }
      }


      // Apply global canvas transformations
      ctx.save();
      ctx.globalAlpha = flickerOpacityRef.current;
      ctx.translate(width / 2, height / 2); // Translate to center for scaling/shaking
      ctx.scale(shrinkScaleRef.current, shrinkScaleRef.current);
      ctx.translate(shakeOffsetRef.current.x, shakeOffsetRef.current.y);
      ctx.translate(-width / 2, -height / 2); // Translate back


      // --- Draw main content ---
      drawBaseContent(ctx, width, height, glowIntensity);


      // --- Post-processing effects ---
      if (enableScanlines) {
        ctx.fillStyle = `rgba(0, 0, 0, ${0.1 + addictionLevel / 500 + scanlineDistortionRef.current * 0.2})`;
        const lineHeight = 2 + scanlineDistortionRef.current * 2 + Math.random() * (addictionLevel / 100);
        for (let y = 0; y < height; y += (4 + scanlineDistortionRef.current * 2)) {
          ctx.fillRect(0, y, width, lineHeight);
        }
      }

      if (enableStaticNoise) {
        const imageData = ctx.getImageData(0, 0, width, height);
        const data = imageData.data;
        const noiseStrength = addictionLevel / 50 + audioIntensity * 0.3;
        for (let i = 0; i < data.length; i += 4) {
          if (Math.random() < 0.1 * noiseStrength) {
            const noise = (Math.random() - 0.5) * 100 * (addictionLevel / 100);
            data[i] = Math.max(0, Math.min(255, data[i] + noise));
            data[i + 1] = Math.max(0, Math.min(255, data[i + 1] + noise));
            data[i + 2] = Math.max(0, Math.min(255, data[i + 2] + noise));
          }
        }
        ctx.putImageData(imageData, 0, 0);
      }
      
      if (redPulseAlphaRef.current > 0) {
        ctx.fillStyle = `rgba(255, 0, 0, ${redPulseAlphaRef.current * 0.5})`;
        ctx.fillRect(0, 0, width, height);
      }

      ctx.restore(); // Restore global transforms
      
      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
    };
  }, [
    addictionLevel, sanityLevel, voiceInputEnabled, enableGlow, glowIntensity,
    enableRgbBleed, enableStaticNoise, enableFlicker, enableScanlines,
    triggeredEffect, width, height, audioIntensity, drawBaseContent
  ]);
  
  // Display audio error if any
  if (audioError) {
    console.error("Audio Error:", audioError);
    // Optionally display this in the UI, though the canvas itself won't show it.
    // A small text overlay on the canvas or beside it could be added if critical.
  }

  return (
    <canvas 
      ref={canvasRef} 
      width={width} 
      height={height} 
      className="rounded-md border-2 border-green-700 shadow-lg"
      style={{ imageRendering: 'pixelated' }} // For a sharper retro look if scaled
    />
  );
};
