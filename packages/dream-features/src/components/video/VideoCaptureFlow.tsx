/**
 * @license
 * Copyright 2025 EverDream
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * VideoCaptureFlow — Full-Screen Camera Capture UI Component
 *
 * Drop-in React component providing a full-screen video capture experience.
 * Uses the useVideoCapture hook internally.
 *
 * Ported from EverDream ed.app.new (React/Vite) to mobile-app-v2.
 */

import { useCallback } from 'react';
import {
  useVideoCapture,
  getVideoThumbnail,
} from '../hooks/useVideoCapture.js';
import type { VideoCaptureFlowProps, VideoCaptureData } from '../types/index.js';

export type { VideoCaptureFlowProps, VideoCaptureData };

/** Format seconds into MM:SS */
function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/**
 * VideoCaptureFlow Component
 *
 * Full-screen, immersive video capture experience.
 * Features:
 * - Tap to start/stop recording
 * - Visual timer with color-coded duration warnings
 * - Front/back camera toggle
 * - Audio mute/unmute
 * - Haptic feedback on mobile
 * - Auto-stop at max duration
 */
export function VideoCaptureFlow({
  onComplete,
  onCancel,
  initialFacingMode = 'user',
  maxDuration = 180,
  enableAudio = true,
  onEmotionDetected,
}: VideoCaptureFlowProps) {
  const {
    videoRef,
    isRecording,
    duration,
    audioEnabled,
    error,
    permissionGranted,
    isProcessing,
    currentEmotion,
    setFacingMode,
    setAudioEnabled,
    startRecording,
    stopRecording,
    stopAll,
  } = useVideoCapture({
    onComplete,
    onCancel,
    initialFacingMode,
    maxDuration,
    enableAudio,
    onEmotionDetected,
  });

  const handleToggleCamera = useCallback(() => {
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  }, [setFacingMode]);

  const handleToggleAudio = useCallback(() => {
    setAudioEnabled((prev) => !prev);
  }, [setAudioEnabled]);

  const handleCancel = useCallback(() => {
    stopAll();
    onCancel();
  }, [stopAll, onCancel]);

  const getRecordButtonColor = () => {
    if (!isRecording) return 'bg-rose-500 hover:bg-rose-600';
    const warningThreshold = maxDuration * 0.8;
    const criticalThreshold = maxDuration * 0.95;
    if (duration >= criticalThreshold) return 'bg-red-600 animate-pulse';
    if (duration >= warningThreshold) return 'bg-orange-500 animate-pulse';
    return 'bg-rose-500';
  };

  if (isProcessing) {
    return (
      <div className="fixed inset-0 bg-black/90 flex items-center justify-center z-50">
        <div className="text-center text-white">
          <p className="text-lg font-medium">Processing your dream...</p>
          <p className="text-sm text-white/60 mt-2">This won't take long</p>
        </div>
      </div>
    );
  }

  if (error && !permissionGranted) {
    return (
      <div className="fixed inset-0 bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 flex items-center justify-center z-50 p-6">
        <div className="max-w-md w-full bg-white/10 backdrop-blur-xl rounded-3xl p-8 border border-white/20">
          <h3 className="text-xl font-bold text-white text-center mb-2">
            Camera Access Required
          </h3>
          <p className="text-white/70 text-center mb-6">{error}</p>
          <div className="flex gap-3">
            <button
              onClick={handleCancel}
              className="flex-1 py-3 px-4 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium transition"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black z-50 flex flex-col">
      {/* Video Preview */}
      <div className="flex-1 relative overflow-hidden">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          className="absolute inset-0 w-full h-full object-cover"
        />

        {/* Overlay gradient */}
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-black/60" />

        {/* Top bar */}
        <div className="absolute top-0 left-0 right-0 p-4 flex items-center justify-between">
          <button
            onClick={handleCancel}
            className="w-10 h-10 rounded-full bg-black/40 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/60 transition"
          >
            ✕
          </button>

          {isRecording && (
            <div className="flex items-center gap-2 bg-black/40 backdrop-blur-sm px-4 py-2 rounded-full">
              <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse" />
              <span className="text-white font-mono text-lg">
                {formatDuration(duration)}
              </span>
              <span className="text-white/60 text-sm">
                / {formatDuration(maxDuration)}
              </span>
            </div>
          )}

          <div className="w-10 h-10" />
        </div>

        {/* Emotion indicator */}
        {currentEmotion && isRecording && (
          <div className="absolute top-20 left-1/2 -translate-x-1/2 bg-white/20 backdrop-blur-sm px-4 py-2 rounded-full">
            <span className="text-white text-sm font-medium">
              Feeling: <span className="capitalize">{currentEmotion}</span>
            </span>
          </div>
        )}

        {/* Bottom controls */}
        <div className="absolute bottom-0 left-0 right-0 p-6 pb-12">
          <div className="flex items-center justify-center gap-6">
            {/* Audio toggle */}
            <button
              onClick={handleToggleAudio}
              className={`w-12 h-12 rounded-full flex items-center justify-center transition ${
                audioEnabled
                  ? 'bg-white/20 backdrop-blur-sm text-white hover:bg-white/30'
                  : 'bg-black/40 text-white/50 hover:bg-black/60'
              }`}
            >
              {audioEnabled ? '🎤' : '🔇'}
            </button>

            {/* Record button */}
            <button
              onClick={isRecording ? stopRecording : startRecording}
              className={`w-20 h-20 rounded-full flex items-center justify-center transition-all transform active:scale-95 ${getRecordButtonColor()}`}
            >
              {isRecording ? (
                <div className="w-8 h-8 bg-white rounded" />
              ) : (
                <div className="w-8 h-8 bg-white rounded-full" />
              )}
            </button>

            {/* Camera flip */}
            <button
              onClick={handleToggleCamera}
              className="w-12 h-12 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white hover:bg-white/30 transition"
            >
              🔄
            </button>
          </div>

          {!isRecording && (
            <p className="text-center text-white/70 text-sm mt-6">
              Tap the circle to start recording your dream
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export { getVideoThumbnail };
export default VideoCaptureFlow;
