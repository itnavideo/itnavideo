"use client";

import React, { useEffect, useRef, useState } from "react";
import { Mic, Square, Trash2 } from "lucide-react";
import {
  STUDIO_CARD_COMPACT,
  STUDIO_SECONDARY_BUTTON,
  STUDIO_SECTION_TITLE,
  STUDIO_SECTION_SUBTITLE,
} from "@/components/dashboard/shared/studioDesignSystem";

export interface VoiceRecorderCardProps {
  onRecorded: (file: File, durationSeconds: number) => void;
  className?: string;
}

/**
 * Reusable in-browser microphone voiceover recorder for any audio-driven studio.
 */
export function VoiceRecorderCard({ onRecorded, className = "" }: VoiceRecorderCardProps) {
  const [isRecording, setIsRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const recorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const secondsRef = useRef(0);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const startRecording = async () => {
    try {
      setError(null);
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      secondsRef.current = 0;
      setSeconds(0);

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const file = new File([blob], `voiceover-${Date.now()}.webm`, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        setPreviewUrl(url);
        onRecorded(file, Math.max(1, secondsRef.current));
      };

      recorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      timerRef.current = setInterval(() => {
        secondsRef.current += 1;
        setSeconds(secondsRef.current);
      }, 1000);
    } catch {
      setError("Microphone access was denied or unavailable.");
    }
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    recorderRef.current?.stop();
    setIsRecording(false);
  };

  const clearRecording = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setPreviewUrl(null);
    setSeconds(0);
  };

  return (
    <div className={`${STUDIO_CARD_COMPACT} space-y-2.5 ${className}`}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h4 className={STUDIO_SECTION_TITLE}>
            <Mic size={14} className="text-orange-500" />
            <span>Record Voice Directly</span>
          </h4>
          <p className={STUDIO_SECTION_SUBTITLE}>Record narration using your microphone</p>
        </div>

        {!isRecording ? (
          <button
            type="button"
            onClick={startRecording}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-500 hover:bg-orange-600 px-3.5 py-2 text-xs font-bold text-white cursor-pointer transition-all"
          >
            <Mic size={13} />
            <span>Start Recording</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={stopRecording}
            className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 px-3.5 py-2 text-xs font-bold text-white cursor-pointer transition-all"
          >
            <Square size={12} />
            <span>Stop ({seconds}s)</span>
          </button>
        )}
      </div>

      {previewUrl && (
        <div className="flex items-center gap-2">
          <audio controls src={previewUrl} className="h-8 flex-1" />
          <button type="button" onClick={clearRecording} className={STUDIO_SECONDARY_BUTTON} aria-label="Clear recording">
            <Trash2 size={13} />
          </button>
        </div>
      )}

      {error && <p className="text-xs font-semibold text-rose-600">{error}</p>}
    </div>
  );
}

export default VoiceRecorderCard;

