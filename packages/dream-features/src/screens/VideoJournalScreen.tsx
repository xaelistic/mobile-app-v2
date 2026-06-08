/**
 * @license
 * Copyright 2025 EverDream
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * VideoJournalScreen — Video journal recording screen
 *
 * Standalone screen component for recording dream video journals.
 * Combines camera preview, recording controls, and save/retake flow.
 *
 * Ported from EverDream ed.app.new (React/Vite) to mobile-app-v2.
 */

import { useState, useRef, useEffect, useCallback } from 'react';

export interface VideoJournalScreenProps {
  /** Called when user saves the recording */
  onComplete: (
    videoUrl: string,
    thumbnailUrl: string,
    duration: number,
  ) => Promise<void>;
  /** Called when user cancels */
  onCancel: () => void;
}

export function VideoJournalScreen({
  onComplete,
  onCancel,
}: VideoJournalScreenProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [thumbnailUrl, setThumbnailUrl] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const requestPermission = async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: 'user',
            width: { ideal: 1280 },
            height: { ideal: 720 },
          },
          audio: true,
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        streamRef.current = stream;
        setHasPermission(true);
      } catch (err) {
        console.error('Error accessing camera/microphone:', err);
        setError(
          'Unable to access camera or microphone. Please check permissions.',
        );
        setHasPermission(false);
      }
    };
    requestPermission();

    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  const captureThumbnail = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return null;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = 320;
    canvas.height = 240;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.7);
    }
    return null;
  }, []);

  const startRecording = useCallback(() => {
    if (!streamRef.current) {
      setError('Camera stream not available');
      return;
    }
    chunksRef.current = [];
    const mediaRecorder = new MediaRecorder(streamRef.current, {
      mimeType: MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
        ? 'video/webm;codecs=vp9'
        : 'video/webm',
    });

    mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        chunksRef.current.push(event.data);
      }
    };

    mediaRecorder.onstop = () => {
      const blob = new Blob(chunksRef.current, { type: 'video/webm' });
      const url = URL.createObjectURL(blob);
      setPreviewUrl(url);
      const thumbnail = captureThumbnail();
      setThumbnailUrl(thumbnail);
    };

    mediaRecorder.start(100);
    mediaRecorderRef.current = mediaRecorder;
    setIsRecording(true);
    setIsPaused(false);
    setRecordingDuration(0);

    timerRef.current = setInterval(() => {
      setRecordingDuration((prev) => prev + 1);
    }, 1000);
  }, [captureThumbnail]);

  const stopRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      setIsPaused(false);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  }, [isRecording]);

  const pauseRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording && !isPaused) {
      mediaRecorderRef.current.pause();
      setIsPaused(true);
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    }
  }, [isRecording, isPaused]);

  const resumeRecording = useCallback(() => {
    if (mediaRecorderRef.current && isRecording && isPaused) {
      mediaRecorderRef.current.resume();
      setIsPaused(false);
      timerRef.current = setInterval(() => {
        setRecordingDuration((prev) => prev + 1);
      }, 1000);
    }
  }, [isRecording, isPaused]);

  const retake = useCallback(() => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setThumbnailUrl(null);
    setRecordingDuration(0);
    startRecording();
  }, [previewUrl, startRecording]);

  const handleSave = useCallback(async () => {
    if (previewUrl && thumbnailUrl) {
      await onComplete(previewUrl, thumbnailUrl, recordingDuration);
    }
  }, [previewUrl, thumbnailUrl, recordingDuration, onComplete]);

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (hasPermission === false) {
    return (
      <div className="space-y-6">
        <div className="text-center py-8">
          <h3 className="text-lg font-semibold mb-2">
            Camera Access Required
          </h3>
          <p className="text-sm text-muted mb-4">
            To record your dream as a video journal, we need access to your
            camera and microphone.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="py-2 px-4 rounded-lg bg-sage text-white font-medium"
          >
            Retry Permission
          </button>
        </div>
        <button
          onClick={onCancel}
          className="w-full py-2 px-4 rounded-lg text-muted font-medium"
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <canvas ref={canvasRef} className="hidden" />

      {/* Video Preview/Recording Area */}
      <div className="overflow-hidden rounded-2xl">
        <div className="relative bg-black aspect-[4/3] rounded-2xl overflow-hidden">
          {!previewUrl ? (
            <>
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-full object-cover"
              />
              {isRecording && (
                <div className="absolute top-4 left-4 flex items-center gap-2 bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-full">
                  <div
                    className={`w-2 h-2 rounded-full ${isPaused ? 'bg-yellow-500' : 'bg-red-500 animate-pulse'}`}
                  />
                  <span className="text-xs font-medium text-white">
                    {isPaused ? 'Paused' : 'Recording'}
                  </span>
                  <span className="text-xs text-white/80 ml-1">
                    {formatDuration(recordingDuration)}
                  </span>
                </div>
              )}
            </>
          ) : (
            <>
              <video
                src={previewUrl}
                controls
                className="w-full h-full object-cover"
              />
              {thumbnailUrl && (
                <img
                  src={thumbnailUrl}
                  alt="Video thumbnail"
                  className="absolute bottom-4 right-4 w-16 h-12 object-cover rounded-lg border-2 border-white shadow-lg"
                />
              )}
            </>
          )}
        </div>
      </div>

      {/* Error message */}
      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4">
          <p className="text-sm text-rose-600">{error}</p>
        </div>
      )}

      {/* Controls */}
      <div className="flex items-center justify-center gap-4">
        {!previewUrl ? (
          <>
            {!isRecording ? (
              <button
                type="button"
                onClick={startRecording}
                className="w-16 h-16 rounded-full bg-sage text-white flex items-center justify-center shadow-lg"
              >
                ⏺
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={isPaused ? resumeRecording : pauseRecording}
                  className="w-14 h-14 rounded-full border-2 border-sage text-sage flex items-center justify-center"
                >
                  {isPaused ? '▶' : '⏸'}
                </button>
                <button
                  type="button"
                  onClick={stopRecording}
                  className="w-16 h-16 rounded-full bg-rose-500 text-white flex items-center justify-center shadow-lg"
                >
                  ⏹
                </button>
              </>
            )}
          </>
        ) : (
          <>
            <button
              type="button"
              onClick={retake}
              className="w-14 h-14 rounded-full border-2 border-line text-muted flex items-center justify-center"
            >
              ✕
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="w-16 h-16 rounded-full bg-sage text-white flex items-center justify-center shadow-lg"
            >
              ✓
            </button>
          </>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex gap-3">
        <button
          onClick={onCancel}
          disabled={isRecording}
          className="flex-1 py-2 px-4 rounded-lg text-muted font-medium disabled:opacity-50"
        >
          Cancel
        </button>
        {previewUrl && (
          <button
            onClick={handleSave}
            className="flex-1 py-2 px-4 rounded-lg bg-sage text-white font-medium"
          >
            Save Video Journal
          </button>
        )}
      </div>
    </div>
  );
}

export default VideoJournalScreen;
