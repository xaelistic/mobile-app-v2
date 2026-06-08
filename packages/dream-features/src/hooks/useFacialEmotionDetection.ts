/**
 * @license
 * Copyright 2025 EverDream
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * FacialEmotionDetector — Real-time facial emotion detection via webcam
 *
 * Uses face-api.js with TinyFaceDetector + FaceExpressionNet for
 * real-time emotion recognition from camera feed.
 *
 * Ported from EverDream ed.app.new (React/Vite) to mobile-app-v2.
 */

import { useState, useRef, useEffect, useCallback } from 'react';
import type { EmotionCapture } from '../types/index.js';

export type { EmotionCapture };

export interface FacialEmotionDetectorProps {
  /** Called when emotions are captured from video */
  onEmotionsCaptured: (emotions: EmotionCapture) => void;
  /** Whether the detector is active */
  isActive: boolean;
  /** Width of the video element (default 320) */
  width?: number;
  /** Height of the video element (default 240) */
  height?: number;
  /** Face-api.js model URL (defaults to @vladmandic/face-api CDN) */
  modelUrl?: string;
  /** Detection interval in ms (default 500) */
  detectionInterval?: number;
}

const DEFAULT_MODEL_URL =
  'https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model';

/**
 * useFacialEmotionDetection — Hook encapsulating face detection logic.
 *
 * Dynamically imports face-api.js to avoid bundling it when unused.
 */
export function useFacialEmotionDetection({
  onEmotionsCaptured,
  isActive,
  width = 320,
  height = 240,
  modelUrl = DEFAULT_MODEL_URL,
  detectionInterval = 500,
}: FacialEmotionDetectorProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const faceapiRef = useRef<typeof import('face-api.js') | null>(null);

  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentEmotions, setCurrentEmotions] =
    useState<EmotionCapture | null>(null);
  const [faceDetected, setFaceDetected] = useState(false);

  // Dynamically load face-api.js models
  useEffect(() => {
    if (!isActive || modelsLoaded) return;

    let cancelled = false;
    setLoading(true);

    import('face-api.js')
      .then((faceapi) => {
        if (cancelled) return;
        faceapiRef.current = faceapi;
        return Promise.all([
          faceapi.nets.tinyFaceDetector.loadFromUri(modelUrl),
          faceapi.nets.faceExpressionNet.loadFromUri(modelUrl),
        ]);
      })
      .then(() => {
        if (cancelled) return;
        setModelsLoaded(true);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error('Failed to load face-api models:', err);
        setError('Failed to load face detection models');
        setModelsLoaded(false);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isActive, modelsLoaded, modelUrl]);

  // Start/stop camera
  useEffect(() => {
    if (isActive && modelsLoaded) {
      startCamera();
    } else {
      stopCamera();
    }
    return () => stopCamera();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isActive, modelsLoaded]);

  const startCamera = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width, height },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      startDetection();
    } catch (err) {
      console.error('Camera access error:', err);
      setError('Camera access denied. Please allow camera permissions.');
    }
  }, [width, height]); // eslint-disable-line react-hooks/exhaustive-deps

  const stopCamera = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setFaceDetected(false);
    setCurrentEmotions(null);
  }, []);

  const startDetection = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    intervalRef.current = setInterval(async () => {
      const faceapi = faceapiRef.current;
      if (!videoRef.current || videoRef.current.readyState < 2 || !faceapi) {
        return;
      }

      try {
        const detection = await faceapi
          .detectSingleFace(
            videoRef.current,
            new faceapi.TinyFaceDetectorOptions(),
          )
          .withFaceExpressions();

        if (detection) {
          setFaceDetected(true);
          const expressions = detection.expressions;

          let dominant = 'neutral';
          let maxScore = 0;
          const emotionMap: Record<string, number> = {};

          expressions.forEach((emotion, score) => {
            const rounded = Math.round(score * 100) / 100;
            emotionMap[emotion] = rounded;
            if (score > maxScore) {
              maxScore = score;
              dominant = emotion;
            }
          });

          const capture: EmotionCapture = {
            dominantEmotion: dominant,
            emotions: emotionMap,
            confidence:
              Math.round(detection.detection.score * 100) / 100,
            timestamp: new Date().toISOString(),
            faceDetected: true,
          };

          setCurrentEmotions(capture);
          onEmotionsCaptured(capture);
        } else {
          setFaceDetected(false);
        }
      } catch {
        // Silently skip frames that fail
      }
    }, detectionInterval);
  }, [onEmotionsCaptured, detectionInterval]);

  return {
    videoRef,
    canvasRef,
    modelsLoaded,
    loading,
    error,
    currentEmotions,
    faceDetected,
  };
}

/** Emotion → emoji mapping */
export function getEmotionEmoji(emotion: string): string {
  const map: Record<string, string> = {
    happy: '😊',
    sad: '😢',
    angry: '😠',
    fearful: '😰',
    disgusted: '🤢',
    surprised: '😲',
    neutral: '😐',
  };
  return map[emotion] || '😐';
}

/** Supported emotion labels */
export const EMOTION_LABELS = [
  'neutral',
  'happy',
  'sad',
  'angry',
  'fearful',
  'disgusted',
  'surprised',
] as const;

export type EmotionLabel = (typeof EMOTION_LABELS)[number];
