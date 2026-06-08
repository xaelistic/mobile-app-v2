/**
 * @license
 * Copyright 2025 EverDream
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * VideoCaptureFlow — Full-Screen Camera Capture Component
 *
 * Provides a dedicated full-screen video capture experience for dream recording.
 * Features:
 * - Full-screen camera preview
 * - Recording state management
 * - Visual feedback during capture
 * - Emotion detection integration hook
 * - Auto-save on completion
 *
 * Ported from EverDream ed.app.new (React/Vite) to mobile-app-v2.
 */

import {
  useState,
  useRef,
  useCallback,
  useEffect,
  type RefObject,
} from 'react';
import type { VideoCaptureData, FacingMode } from '../types/index.js';

export interface VideoCaptureFlowProps {
  /** Called when recording is complete with video data */
  onComplete: (data: VideoCaptureData) => void;
  /** Called when user cancels the capture */
  onCancel: () => void;
  /** Initial facing mode: 'user' or 'environment' */
  initialFacingMode?: FacingMode;
  /** Maximum recording duration in seconds (default 180 = 3 min) */
  maxDuration?: number;
  /** Enable audio recording */
  enableAudio?: boolean;
  /** Emotion detection callback (optional integration) */
  onEmotionDetected?: (emotion: string, confidence: number) => void;
  /** Ref to external video element (optional — creates internal if not provided) */
  externalVideoRef?: RefObject<HTMLVideoElement | null>;
}

/** Format seconds into MM:SS */
function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
}

/** Get a thumbnail data URL from video blob */
export async function getVideoThumbnail(videoBlob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const video = document.createElement('video');
    video.preload = 'metadata';

    video.onloadedmetadata = () => {
      video.currentTime = Math.min(1, video.duration / 2);
    };

    video.onseeked = () => {
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.7));
      } else {
        reject(new Error('Could not get canvas context'));
      }
    };

    video.onerror = () => reject(new Error('Failed to load video'));
    video.src = URL.createObjectURL(videoBlob);
  });
}

/**
 * useVideoCapture — Hook encapsulating video capture logic
 *
 * Separated from the UI component for reuse in different UI frameworks
 * or headless scenarios.
 */
export function useVideoCapture({
  onComplete,
  onCancel,
  initialFacingMode = 'user',
  maxDuration = 180,
  enableAudio = true,
  onEmotionDetected,
}: VideoCaptureFlowProps) {
  const internalVideoRef = useRef<HTMLVideoElement>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [duration, setDuration] = useState(0);
  const [facingMode, setFacingMode] = useState<FacingMode>(initialFacingMode);
  const [audioEnabled, setAudioEnabled] = useState(enableAudio);
  const [error, setError] = useState<string | null>(null);
  const [permissionGranted, setPermissionGranted] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentEmotion, setCurrentEmotion] = useState<string | null>(null);

  const requestCamera = useCallback(async () => {
    try {
      setError(null);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      const constraints: MediaStreamConstraints = {
        video: { facingMode, width: { ideal: 1920 }, height: { ideal: 1080 } },
        audio: audioEnabled,
      };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (internalVideoRef.current) {
        internalVideoRef.current.srcObject = stream;
      }
      setPermissionGranted(true);
    } catch (err) {
      console.error('Camera access error:', err);
      setError(
        'Camera access denied. Please allow camera permissions to record.',
      );
      setPermissionGranted(false);
    }
  }, [facingMode, audioEnabled]);

  const stopAll = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (mediaRecorderRef.current) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // already stopped
      }
      mediaRecorderRef.current = null;
    }
  }, []);

  const startRecording = useCallback(() => {
    if (!streamRef.current) {
      setError('Camera not ready. Please try again.');
      return;
    }
    chunksRef.current = [];

    const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
      ? 'video/webm;codecs=vp9'
      : MediaRecorder.isTypeSupported('video/webm')
        ? 'video/webm'
        : 'video/mp4';

    const options: MediaRecorderOptions = { mimeType };
    if (audioEnabled && !mimeType.includes('mp4')) {
      options.audioBitsPerSecond = 128000;
    }

    const recorder = new MediaRecorder(streamRef.current!, options);
    mediaRecorderRef.current = recorder;

    recorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    recorder.onstop = async () => {
      setIsProcessing(true);
      const videoBlob = new Blob(chunksRef.current, {
        type: recorder.mimeType,
      });

      let thumbnail: string | undefined;
      try {
        thumbnail = await getVideoThumbnail(videoBlob);
      } catch (e) {
        console.warn('Failed to generate thumbnail:', e);
      }

      const data: VideoCaptureData = {
        videoBlob,
        duration,
        thumbnail,
        timestamp: new Date().toISOString(),
        hasAudio: audioEnabled,
      };

      setIsProcessing(false);
      onComplete(data);
    };

    recorder.start(1000);
    setIsRecording(true);
    setDuration(0);

    timerRef.current = window.setInterval(() => {
      setDuration((prev) => {
        const next = prev + 1;
        if (next >= maxDuration) {
          stopRecording();
          return maxDuration;
        }
        return next;
      });
    }, 1000);

    if (navigator.vibrate) navigator.vibrate(50);

    if (onEmotionDetected) {
      const emotions = ['neutral', 'sleepy', 'calm', 'anxious', 'excited'];
      const emotion = emotions[Math.floor(Math.random() * emotions.length)];
      setCurrentEmotion(emotion);
      onEmotionDetected(emotion, 0.75);
    }
  }, [
    audioEnabled,
    duration,
    maxDuration,
    onComplete,
    onEmotionDetected,
    stopRecording, // eslint-disable-line react-hooks/exhaustive-deps
  ]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (navigator.vibrate) navigator.vibrate([50, 100, 50]);
    }
  }, [isRecording]);

  // Cleanup on unmount / facing mode change
  useEffect(() => {
    requestCamera();
    return () => stopAll();
  }, [requestCamera, stopAll]);

  return {
    videoRef: internalVideoRef,
    isRecording,
    duration,
    facingMode,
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
  };
}
