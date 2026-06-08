/**
 * @license
 * Copyright 2025 EverDream
 * SPDX-License-Identifier: Apache-2.0
 */

// Types
export type * from './types/index.js';

// Hooks (primary API — framework-agnostic)
export {
  useVideoCapture,
  getVideoThumbnail,
} from './hooks/useVideoCapture.js';
export type { VideoCaptureFlowProps } from './hooks/useVideoCapture.js';

export {
  useFacialEmotionDetection,
  getEmotionEmoji,
  EMOTION_LABELS,
} from './hooks/useFacialEmotionDetection.js';
export type {
  FacialEmotionDetectorProps,
  EmotionCapture,
  EmotionLabel,
} from './hooks/useFacialEmotionDetection.js';

// UI Components (React — optional, for direct use)
export {
  VideoCaptureFlow,
} from './components/video/VideoCaptureFlow.js';
export type {
  VideoCaptureFlowProps as VideoCaptureFlowUIProps,
  VideoCaptureData,
} from './components/video/VideoCaptureFlow.js';

export {
  FacialEmotionDetector,
} from './components/face/FacialEmotionDetector.js';
export type {
  FacialEmotionDetectorProps as FacialEmotionDetectorUIProps,
} from './components/face/FacialEmotionDetector.js';

export {
  VideoJournalScreen,
} from './screens/VideoJournalScreen.js';
export type {
  VideoJournalScreenProps,
} from './screens/VideoJournalScreen.js';
