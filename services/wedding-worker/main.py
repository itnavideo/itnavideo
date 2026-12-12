"""
Fast Direct-FFmpeg + Librosa Wedding Video Worker (Cloud Run).
Zero Remotion / Zero browser overhead.
"""

import os
import shutil
import subprocess
import tempfile
import uuid
from typing import List, Literal, Optional

import boto3
import httpx
from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from analyze_audio import analyze_song_beats

app = FastAPI(title="Itnavideo Wedding Audio & FFmpeg Worker")


class AnalyzeAudioRequest(BaseModel):
    audioUrl: str


class WeddingClipSpec(BaseModel):
    clipUrl: str
    trimStartSec: float = 0.0
    durationSec: float = 3.0
    speedMultiplier: float = 1.0
    transition: Literal["fade", "dissolve", "wipeleft", "smoothleft", "circleopen"] = "dissolve"
    transitionDurationSec: float = 0.35


class SfxCueSpec(BaseModel):
    sfxUrl: str
    startSec: float
    volume: float = 0.25


class RenderWeddingRequest(BaseModel):
    jobId: str
    aspectRatio: Literal["16:9", "9:16"] = "16:9"
    fps: int = 30
    clips: List[WeddingClipSpec] = Field(min_length=1)
    songUrl: str
    songVolume: float = 0.92
    colorGrade: Literal["warm-wedding", "clean-cinematic", "moody-film", "none"] = "warm-wedding"
    enableCameraMotion: bool = True
    coupleTitle: Optional[str] = None
    weddingDate: Optional[str] = None
    sfxCues: List[SfxCueSpec] = Field(default_factory=list)
    keepClipAudio: bool = False
    outputBucket: Optional[str] = None
    outputKey: Optional[str] = None


def download_to_file(url: str, dest_path: str) -> None:
    with httpx.Client(timeout=120.0, follow_redirects=True) as client:
        with client.stream("GET", url) as resp:
            resp.raise_for_status()
            with open(dest_path, "wb") as f:
                for chunk in resp.iter_bytes(chunk_size=1024 * 256):
                    f.write(chunk)


@app.get("/health")
def health():
    return {"ok": True, "engine": "librosa+ffmpeg"}


@app.post("/analyze-audio")
def analyze_audio(req: AnalyzeAudioRequest):
    tmp_dir = tempfile.mkdtemp(prefix="wedding-audio-")
    try:
        audio_path = os.path.join(tmp_dir, "song.audio")
        download_to_file(req.audioUrl, audio_path)
        result = analyze_song_beats(audio_path)
        return {"ok": True, **result}
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Audio analysis failed: {exc}") from exc
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)


@app.post("/render-wedding")
def render_wedding(req: RenderWeddingRequest):
    tmp_dir = tempfile.mkdtemp(prefix=f"wedding-{req.jobId}-")
    try:
        width = 1080 if req.aspectRatio == "9:16" else 1920
        height = 1920 if req.aspectRatio == "9:16" else 1080
        fps = max(24, min(60, req.fps))

        song_path = os.path.join(tmp_dir, "song.audio")
        download_to_file(req.songUrl, song_path)

        ffmpeg_cmd: List[str] = ["ffmpeg", "-y"]
        filter_parts: List[str] = []

        for idx, clip in enumerate(req.clips):
            clip_path = os.path.join(tmp_dir, f"clip_{idx}.mp4")
            download_to_file(clip.clipUrl, clip_path)
            if clip.trimStartSec > 0:
                ffmpeg_cmd.extend(["-ss", f"{clip.trimStartSec:.2f}"])
            raw_dur = clip.durationSec * max(0.25, clip.speedMultiplier)
            ffmpeg_cmd.extend(["-t", f"{raw_dur:.2f}", "-i", clip_path])

            pts_factor = 1.0 / max(0.25, min(3.0, clip.speedMultiplier))
            pts_expr = f"setpts={pts_factor:.3f}*PTS," if abs(pts_factor - 1.0) > 0.01 else ""
            grade_filter = (
                "colorbalance=rs=0.05:gs=0.02:bs=-0.04,eq=contrast=1.05:saturation=1.10:brightness=0.02"
                if req.colorGrade == "warm-wedding"
                else "eq=contrast=1.06:saturation=1.04,unsharp=5:5:0.4:5:5:0.0"
                if req.colorGrade == "clean-cinematic"
                else "colorbalance=rs=-0.02:gs=0.0:bs=0.04,eq=contrast=1.08:saturation=0.95"
                if req.colorGrade == "moody-film"
                else "null"
            )
            cam_motion = (
                f",crop=iw*0.94:ih*0.94:(iw-iw*0.94)*(0.5+0.35*sin(t*0.6)):(ih-ih*0.94)*0.5,scale={width}:{height}"
                if req.enableCameraMotion and idx % 2 == 1
                else ""
            )
            filter_parts.append(
                f"[{idx}:v]{pts_expr}scale={width}:{height}:force_original_aspect_ratio=increase,"
                f"crop={width}:{height}{cam_motion},fps={fps},setsar=1,{grade_filter},format=yuv420p[v{idx}]"
            )

        song_idx = len(req.clips)
        ffmpeg_cmd.extend(["-stream_loop", "-1", "-i", song_path])

        sfx_inputs: List[int] = []
        for s_idx, cue in enumerate(req.sfxCues[:20]):
            sfx_path = os.path.join(tmp_dir, f"sfx_{s_idx}.wav")
            try:
                download_to_file(cue.sfxUrl, sfx_path)
                sfx_inputs.append(len(req.clips) + 1 + len(sfx_inputs))
                ffmpeg_cmd.extend(["-i", sfx_path])
            except Exception:
                continue

        current_v = "[v0]"
        cumulative = req.clips[0].durationSec
        for i in range(1, len(req.clips)):
            c = req.clips[i]
            xdur = min(0.55, c.transitionDurationSec, c.durationSec * 0.4)
            offset = max(0.0, cumulative - xdur)
            out_v = f"[vx{i}]"
            filter_parts.append(
                f"{current_v}[v{i}]xfade=transition={c.transition}:duration={xdur:.2f}:offset={offset:.2f}{out_v}"
            )
            current_v = out_v
            cumulative = offset + c.durationSec

        if req.coupleTitle and req.coupleTitle.strip():
            safe_title = req.coupleTitle.strip().replace(":", "\\:").replace("'", "")
            safe_date = (req.weddingDate or "").strip().replace(":", "\\:").replace("'", "")
            title_y = int(height * 0.44)
            date_y = int(height * 0.53)
            drawtext_chain = (
                f"drawtext=text='{safe_title}':fontcolor=white:fontsize={int(height * 0.068)}:"
                f"x=(w-text_w)/2:y={title_y}:shadowcolor=black@0.55:shadowx=2:shadowy=3:"
                f"alpha='if(lt(t,0.4),t/0.4,if(lt(t,2.8),1,max(0,1-(t-2.8)/0.6)))'"
            )
            if safe_date:
                drawtext_chain += (
                    f",drawtext=text='{safe_date}':fontcolor=#FDE68A:fontsize={int(height * 0.032)}:"
                    f"x=(w-text_w)/2:y={date_y}:shadowcolor=black@0.5:shadowx=1:shadowy=2:"
                    f"alpha='if(lt(t,0.6),t/0.6,if(lt(t,2.8),1,max(0,1-(t-2.8)/0.6)))'"
                )
            filter_parts.append(f"{current_v}{drawtext_chain}[vtitled]")
            current_v = "[vtitled]"

        audio_streams = ["[song_bed]"]
        filter_parts.append(
            f"[{song_idx}:a]aresample=48000,volume={req.songVolume:.2f},"
            f"afade=t=in:st=0:d=1.0,afade=t=out:st={max(0, cumulative - 2.0):.2f}:d=2.0[song_bed]"
        )
        for idx_pos, s_input_idx in enumerate(sfx_inputs):
            cue = req.sfxCues[idx_pos]
            delay_ms = max(0, int(round(cue.startSec * 1000)))
            filter_parts.append(
                f"[{s_input_idx}:a]aresample=48000,adelay={delay_ms}|{delay_ms},volume={cue.volume:.2f}[wsfx{idx_pos}]"
            )
            audio_streams.append(f"[wsfx{idx_pos}]")

        filter_parts.append(
            f"{''.join(audio_streams)}amix=inputs={len(audio_streams)}:duration=first:normalize=0,"
            f"loudnorm=I=-14:TP=-1:LRA=11[aout]"
        )

        out_mp4 = os.path.join(tmp_dir, f"{req.jobId}-{uuid.uuid4().hex[:6]}.mp4")
        ffmpeg_cmd.extend([
            "-filter_complex", ";".join(filter_parts),
            "-map", current_v,
            "-map", "[aout]",
            "-t", f"{cumulative:.2f}",
            "-c:v", "libx264",
            "-preset", "veryfast",
            "-crf", "20",
            "-pix_fmt", "yuv420p",
            "-c:a", "aac",
            "-b:a", "192k",
            "-movflags", "+faststart",
            out_mp4,
        ])

        proc = subprocess.run(ffmpeg_cmd, capture_output=True, text=True, check=False)
        if proc.returncode != 0:
            raise RuntimeError(proc.stderr[-1000:] or "FFmpeg exited with non-zero status")

        bucket = req.outputBucket or os.environ.get("AWS_ASSET_BUCKET") or "remotionlambda-useast1-2zq6twaok1"
        key = req.outputKey or f"renders/wedding/{req.jobId}.mp4"
        s3 = boto3.client("s3", region_name=os.environ.get("AWS_REGION", "us-east-1"))
        s3.upload_file(out_mp4, bucket, key, ExtraArgs={"ContentType": "video/mp4"})
        presigned_url = s3.generate_presigned_url(
            "get_object",
            Params={"Bucket": bucket, "Key": key},
            ExpiresIn=48 * 3600,
        )

        return {
            "ok": True,
            "jobId": req.jobId,
            "bucket": bucket,
            "key": key,
            "outputUrl": presigned_url,
            "durationSec": round(cumulative, 2),
        }
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Wedding render failed: {exc}") from exc
    finally:
        shutil.rmtree(tmp_dir, ignore_errors=True)

