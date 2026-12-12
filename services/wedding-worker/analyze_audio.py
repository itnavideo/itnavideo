"""
Librosa Song Beat, Onset & Energy Peak/Drop Analyzer for Wedding Videos.
"""

from typing import Any, Dict, List
import librosa
import numpy as np


def analyze_song_beats(audio_path: str) -> Dict[str, Any]:
    y, sr = librosa.load(audio_path, sr=22050, mono=True)
    duration_sec = float(librosa.get_duration(y=y, sr=sr))

    # 1. Tempo & Beat Grid
    tempo, beat_frames = librosa.beat.beat_track(y=y, sr=sr, trim=False)
    bpm = float(np.atleast_1d(tempo)[0]) if tempo is not None else 120.0
    beat_times = [round(float(t), 3) for t in librosa.frames_to_time(beat_frames, sr=sr)]

    # 2. Sharp Onsets (for punchy rhythmic transitions)
    onset_frames = librosa.onset.onset_detect(y=y, sr=sr, backtrack=True)
    onset_times = [round(float(t), 3) for t in librosa.frames_to_time(onset_frames, sr=sr)]

    # 3. RMS Energy Curve (detect chorus peaks & quiet/romantic drops)
    hop_length = 512
    rms = librosa.feature.rms(y=y, hop_length=hop_length)[0]
    rms_times = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=hop_length)
    max_rms = float(np.max(rms)) if len(rms) > 0 else 1.0
    norm_rms = rms / max(max_rms, 1e-6)

    energy_peaks: List[float] = []
    energy_drops: List[float] = []
    window_sec = 4.0
    last_peak = -10.0
    last_drop = -10.0

    for idx, t in enumerate(rms_times):
        t_val = float(t)
        val = float(norm_rms[idx])
        if val >= 0.72 and (t_val - last_peak) >= window_sec:
            energy_peaks.append(round(t_val, 2))
            last_peak = t_val
        elif val <= 0.25 and t_val > 1.5 and (t_val - last_drop) >= window_sec:
            energy_drops.append(round(t_val, 2))
            last_drop = t_val

    # 4. Speech / Silence Intervals via librosa.effects.split (accurate RMS pause detection)
    non_silent_intervals = librosa.effects.split(y, top_db=32)
    speech_intervals: List[Dict[str, float]] = []
    silence_intervals: List[Dict[str, float]] = []
    prev_end = 0.0
    for start_samp, end_samp in non_silent_intervals:
        s_sec = round(float(start_samp / sr), 3)
        e_sec = round(float(end_samp / sr), 3)
        if s_sec - prev_end >= 0.45:
            silence_intervals.append({"startSec": round(prev_end, 3), "endSec": s_sec})
        speech_intervals.append({"startSec": s_sec, "endSec": e_sec})
        prev_end = e_sec
    if duration_sec - prev_end >= 0.45:
        silence_intervals.append({"startSec": round(prev_end, 3), "endSec": round(duration_sec, 3)})

    # 5. Spectral Flatness (detect noisy raw voiceovers for Audio Cleaner)
    flatness = float(np.mean(librosa.feature.spectral_flatness(y=y)))
    is_noisy_audio = flatness > 0.12

    return {
        "bpm": round(bpm, 1),
        "durationSec": round(duration_sec, 2),
        "beatTimesSec": beat_times,
        "onsetTimesSec": onset_times[:400],
        "energyPeaksSec": energy_peaks,
        "energyDropsSec": energy_drops,
        "speechIntervalsSec": speech_intervals[:300],
        "silenceIntervalsSec": silence_intervals[:200],
        "spectralFlatness": round(flatness, 4),
        "isNoisyAudio": is_noisy_audio,
    }

