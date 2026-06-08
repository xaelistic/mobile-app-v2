/**
 * @license
 * Copyright 2025 EverDream
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * FacialEmotionDetector — Real-time facial emotion detection UI component
 *
 * Drop-in React component that shows webcam feed with emotion overlay.
 * Uses the useFacialEmotionDetection hook internally.
 *
 * Ported from EverDream ed.app.new (React/Vite) to mobile-app-v2.
 */

import { useFacialEmotionDetection, getEmotionEmoji } from '../../hooks/useFacialEmotionDetection.js';
import type { FacialEmotionDetectorProps, EmotionCapture } from '../../hooks/useFacialEmotionDetection.js';

export type { FacialEmotionDetectorProps, EmotionCapture };

export function FacialEmotionDetector({
  onEmotionsCaptured,
  isActive,
  width = 320,
  height = 240,
  modelUrl,
  detectionInterval = 500,
}: FacialEmotionDetectorProps) {
  const {
    videoRef,
    canvasRef,
    loading,
    error,
    currentEmotions,
    faceDetected,
  } = useFacialEmotionDetection({
    onEmotionsCaptured,
    isActive,
    width,
    height,
    modelUrl,
    detectionInterval,
  });

  if (!isActive) return null;

  return (
    <div className="space-y-3">
      {/* Video preview */}
      <div className="relative rounded-2xl overflow-hidden border border-line bg-black">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          width={width}
          height={height}
          className="w-full object-cover"
        />
        <canvas ref={canvasRef} className="hidden" />

        {/* Face detection indicator */}
        <div className="absolute top-2 left-2 flex items-center gap-1.5">
          <div
            className={`w-2.5 h-2.5 rounded-full ${faceDetected ? 'bg-green-500 animate-pulse' : 'bg-red-400'}`}
          />
          <span className="text-[10px] text-white/80 font-medium">
            {faceDetected ? 'Face detected' : 'No face'}
          </span>
        </div>

        {/* Loading overlay */}
        {loading && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <div className="text-center text-white">
              <p className="text-sm">Loading face detection...</p>
            </div>
          </div>
        )}

        {/* Error overlay */}
        {error && (
          <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
            <div className="text-center text-white p-4">
              <p className="text-sm">{error}</p>
            </div>
          </div>
        )}
      </div>

      {/* Emotion display */}
      {currentEmotions && faceDetected && (
        <div className="rounded-2xl border border-line bg-cream p-3 space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-2xl">
                {getEmotionEmoji(currentEmotions.dominantEmotion)}
              </span>
              <div>
                <p className="text-sm font-semibold capitalize">
                  {currentEmotions.dominantEmotion}
                </p>
                <p className="text-[10px] text-muted">
                  Confidence: {Math.round((currentEmotions.confidence || 0) * 100)}%
                </p>
              </div>
            </div>
          </div>

          {/* Emotion bars */}
          <div className="space-y-1">
            {Object.entries(currentEmotions.emotions)
              .sort(([, a], [, b]) => b - a)
              .slice(0, 4)
              .map(([emotion, score]) => (
                <div key={emotion} className="flex items-center gap-2">
                  <span className="text-[10px] text-muted w-16 capitalize">
                    {emotion}
                  </span>
                  <div className="flex-1 bg-line rounded-full h-1.5">
                    <div
                      className="bg-sage h-1.5 rounded-full transition-all"
                      style={{ width: `${Math.round(score * 100)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-muted w-8 text-right">
                    {Math.round(score * 100)}%
                  </span>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default FacialEmotionDetector;
