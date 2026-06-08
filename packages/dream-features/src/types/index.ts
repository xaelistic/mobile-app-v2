/**
 * @license
 * Copyright 2025 EverDream
 * SPDX-License-Identifier: Apache-2.0
 */

/** Video capture data returned after recording */
export interface VideoCaptureData {
  /** Blob of recorded video */
  videoBlob: Blob;
  /** Duration in seconds */
  duration: number;
  /** Thumbnail data URL */
  thumbnail?: string;
  /** Timestamp of recording */
  timestamp: string;
  /** Whether audio was included */
  hasAudio: boolean;
}

/** Emotion capture data from facial analysis */
export interface EmotionCapture {
  /** Dominant emotion detected */
  dominantEmotion: string;
  /** All emotions with confidence scores */
  emotions: Record<string, number>;
  /** Face detection confidence */
  confidence: number;
  /** Timestamp of capture */
  timestamp: string;
  /** Whether a face was detected */
  faceDetected: boolean;
}

/** Facing mode for camera */
export type FacingMode = 'user' | 'environment';
