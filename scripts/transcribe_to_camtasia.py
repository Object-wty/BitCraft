#!/usr/bin/env python3
"""Transcribe an audio file locally with FunASR Docker and write Camtasia subtitles.

The host only needs Python, Docker and FFmpeg. No OpenAI SDK or API key is used.

Examples:
    python scripts/transcribe_to_camtasia.py recording.m4a
    python scripts/transcribe_to_camtasia.py recording.m4a -o subtitles --format all
    python scripts/transcribe_to_camtasia.py recording.m4a --keep-intermediate
"""

from __future__ import annotations

import argparse
import html
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path


DEFAULT_IMAGE = "registry.cn-hangzhou.aliyuncs.com/funasr_repo/funasr:funasr-runtime-sdk-online-cpu-0.1.12"
PUNCTUATION = "，。！？；：、,.!?;:"
MAJOR_PUNCTUATION = "。！？；.!?;"

# Corrections for unambiguous project-specific homophones produced by ASR.
REPLACEMENTS = (
    ("模式密码", "摩尔斯密码"),
    ("政府通信", "这种通信"),
    ("雨门", "与门"),
    ("后门", "或门"),
    ("异活门", "异或门"),
    ("异货门", "异或门"),
    ("半家器", "半加器"),
    ("半夹器", "半加器"),
    ("全压器", "全加器"),
    ("全家器", "全加器"),
    ("选加器", "全加器"),
    ("加码器", "加法器"),
    ("自动加法器", "自动累加器"),
    ("安利智", "ALU"),
    ("金正上升岩下降岩", "晶振、上升沿、下降沿"),
    ("布雷耶王盲文", "布莱叶盲文"),
    ("wev OE", "Web UI"),
    ("VOE", "Web UI"),
    ("gay half", "GitHub"),
)


def clean_text(value: str) -> str:
    text = value.replace(" ", "")
    for old, new in REPLACEMENTS:
        text = text.replace(old, new)
    text = re.sub(r"(?<=[\u4e00-\u9fff])(AI|CPU|ALU|WebUI|GitHub)(?=[\u4e00-\u9fff])", r" \1 ", text)
    return re.sub(r"\s+", " ", text).strip()


def find_executable(name: str, candidates: tuple[str, ...] = ()) -> str:
    found = shutil.which(name)
    if found:
        return found
    for candidate in candidates:
        if candidate and Path(candidate).exists():
            return candidate
    raise FileNotFoundError(
        f"找不到 {name}。请安装它，或通过环境变量指定路径。"
    )


def run_command(command: list[str], label: str) -> None:
    print(f"[{label}] {' '.join(command)}")
    subprocess.run(command, check=True)


def convert_to_wav(audio: Path, wav: Path, ffmpeg: str) -> None:
    run_command(
        [
            ffmpeg,
            "-y",
            "-i",
            str(audio),
            "-ac",
            "1",
            "-ar",
            "16000",
            "-c:a",
            "pcm_s16le",
            str(wav),
        ],
        "FFmpeg",
    )


def funasr_worker(input_wav: Path, output_json: Path, ncpu: int) -> None:
    """Worker executed inside the FunASR container."""
    from funasr import AutoModel

    model = AutoModel(
        model="iic/speech_paraformer-large-vad-punc_asr_nat-zh-cn-16k-common-vocab8404-pytorch",
        vad_model="iic/speech_fsmn_vad_zh-cn-16k-common-pytorch",
        vad_kwargs={"max_single_segment_time": 60000},
        punc_model="iic/punc_ct-transformer_zh-cn-common-vocab272727-pytorch",
        device="cpu",
        ncpu=ncpu,
        disable_update=True,
    )
    result = model.generate(
        input=str(input_wav),
        cache={},
        batch_size_s=300,
        batch_size_threshold_s=60,
        pred_timestamp=True,
        return_raw_text=True,
        sentence_timestamp=True,
    )
    output_json.parent.mkdir(parents=True, exist_ok=True)
    output_json.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")


def docker_volume(path: Path, container_path: str, read_only: bool = False) -> str:
    host = str(path.resolve()).replace("\\", "/")
    suffix = ":ro" if read_only else ""
    return f"{host}:{container_path}{suffix}"


def run_funasr_docker(
    input_wav: Path,
    output_json: Path,
    image: str,
    model_cache: Path,
    ncpu: int,
    docker: str,
) -> None:
    script_path = Path(__file__).resolve()
    output_json.parent.mkdir(parents=True, exist_ok=True)
    model_cache.mkdir(parents=True, exist_ok=True)
    container_name = f"bitcraft-funasr-{os.getpid()}"
    command = [
        docker,
        "run",
        "--rm",
        "--pull=never",
        "--name",
        container_name,
        "--shm-size=2g",
        "-e",
        "MODELSCOPE_CACHE=/workspace/models",
        "-v",
        docker_volume(script_path.parent, "/work/script", read_only=True),
        "-v",
        docker_volume(input_wav.parent, "/work/input", read_only=True),
        "-v",
        docker_volume(output_json.parent, "/work/output"),
        "-v",
        docker_volume(model_cache, "/workspace/models"),
        "--entrypoint",
        "python",
        image,
        "/work/script/transcribe_to_camtasia.py",
        "--funasr-worker",
        "--worker-audio",
        f"/work/input/{input_wav.name}",
        "--worker-json",
        f"/work/output/{output_json.name}",
        "--ncpu",
        str(ncpu),
    ]
    run_command(command, "FunASR Docker")


def timestamp_text(value: int) -> str:
    value = max(0, int(value))
    hours, rest = divmod(value, 3_600_000)
    minutes, rest = divmod(rest, 60_000)
    seconds, millis = divmod(rest, 1_000)
    return f"{hours:02d}:{minutes:02d}:{seconds:02d},{millis:03d}"


def timed_chunks(sentence: dict) -> list[dict]:
    original_text = sentence.get("text", "")
    raw = (sentence.get("raw_text") or "").replace(" ", "")
    timestamps = sentence.get("timestamp") or []
    text = original_text.replace(" ", "")
    if not text:
        return []

    if len(timestamps) != len(raw):
        start = int(sentence.get("start", 0))
        end = int(sentence.get("end", start + 800))
        timestamps = [
            [
                start + (end - start) * i // max(1, len(raw)),
                start + (end - start) * (i + 1) // max(1, len(raw)),
            ]
            for i in range(len(raw))
        ]

    chars: list[tuple[str, int, int, bool]] = []
    raw_index = 0
    previous_end = int(sentence.get("start", 0))
    for char in text:
        if char in PUNCTUATION:
            chars.append((char, previous_end, previous_end, True))
            continue
        if raw_index < len(timestamps):
            begin, end = timestamps[raw_index]
            previous_end = int(end)
        else:
            begin = previous_end
            end = previous_end
        chars.append((char, int(begin), int(end), False))
        raw_index += 1

    result: list[dict] = []
    current: list[tuple[str, int, int, bool]] = []

    def flush() -> None:
        nonlocal current
        if current:
            begin = current[0][1]
            end = max(current[-1][2], begin + 450)
            result.append({"start": begin, "end": end, "text": clean_text("".join(x[0] for x in current))})
            current = []

    for char in chars:
        current.append(char)
        visible_length = sum(1 for part in current if not part[3])
        duration = char[2] - current[0][1]
        if (
            char[0] in MAJOR_PUNCTUATION
            or (char[0] in "，," and visible_length >= 12)
            or visible_length >= 22
            or duration >= 6_000
        ):
            flush()
    flush()
    return result


def merge_tiny(entries: list[dict]) -> list[dict]:
    merged: list[dict] = []
    for entry in entries:
        if not entry["text"]:
            continue
        if merged:
            previous = merged[-1]
            gap = entry["start"] - previous["end"]
            combined = previous["text"] + entry["text"]
            if gap <= 450 and (previous["end"] - previous["start"] < 700 or len(previous["text"]) <= 3) and len(combined) <= 26:
                previous["text"] = combined
                previous["end"] = entry["end"]
                continue
        merged.append(entry.copy())
    return merged


def build_entries(json_path: Path) -> list[dict]:
    data = json.loads(json_path.read_text(encoding="utf-8"))
    items = data if isinstance(data, list) else [data]
    entries: list[dict] = []
    for item in items:
        sentences = item.get("sentence_info")
        if sentences:
            for sentence in sentences:
                entries.extend(timed_chunks(sentence))
        else:
            entries.extend(timed_chunks(item))
    return merge_tiny(entries)


def write_srt(entries: list[dict], path: Path) -> None:
    lines: list[str] = []
    for index, entry in enumerate(entries, 1):
        lines.extend(
            [
                str(index),
                f"{timestamp_text(entry['start'])} --> {timestamp_text(entry['end'])}",
                entry["text"],
                "",
            ]
        )
    path.write_text("\ufeff" + "\n".join(lines), encoding="utf-8")


def write_sami(entries: list[dict], path: Path) -> None:
    lines = [
        "<SAMI>",
        "<HEAD>",
        '<STYLE TYPE="text/css">P { font-family: Microsoft YaHei, sans-serif; color: white; } .ZH { Name: Chinese; lang: zh-CN; }</STYLE>',
        "</HEAD>",
        "<BODY>",
    ]
    for entry in entries:
        lines.append(f'<SYNC Start={entry["start"]}><P Class="ZH">{html.escape(entry["text"])}')
        lines.append(f'<SYNC Start={entry["end"]}><P Class="ZH">&nbsp;')
    lines.extend(["</BODY>", "</SAMI>", ""])
    path.write_text("\ufeff" + "\n".join(lines), encoding="utf-8")


def write_outputs(entries: list[dict], output_dir: Path, base_name: str, formats: set[str]) -> list[Path]:
    output_dir.mkdir(parents=True, exist_ok=True)
    paths: list[Path] = []
    if "srt" in formats or "all" in formats:
        path = output_dir / f"{base_name}.srt"
        write_srt(entries, path)
        paths.append(path)
    if "smi" in formats or "all" in formats:
        path = output_dir / f"{base_name}.smi"
        write_sami(entries, path)
        paths.append(path)
    if "sami" in formats or "all" in formats:
        path = output_dir / f"{base_name}.sami"
        write_sami(entries, path)
        paths.append(path)
    return paths


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(description="用本地 FunASR Docker 将音频转成 Camtasia 字幕。")
    parser.add_argument("audio", nargs="?", type=Path, help="输入音频，例如 recording.m4a")
    parser.add_argument("-o", "--output-dir", type=Path, default=Path("subtitles"), help="字幕输出目录，默认 ./subtitles")
    parser.add_argument("--format", choices=("srt", "smi", "sami", "all"), default="all", help="输出格式，默认 all")
    parser.add_argument("--base-name", default=None, help="输出文件名，不含扩展名")
    parser.add_argument("--image", default=DEFAULT_IMAGE, help="FunASR Docker 镜像")
    parser.add_argument("--model-cache", type=Path, default=Path.home() / ".bitcraft-funasr-models", help="模型缓存目录")
    parser.add_argument("--ncpu", type=int, default=8, help="FunASR CPU 线程数")
    parser.add_argument("--keep-intermediate", action="store_true", help="保留 FunASR JSON 和临时 WAV")
    parser.add_argument("--json-input", type=Path, help="只从已有 FunASR JSON 生成字幕，不重新识别")
    parser.add_argument("--funasr-worker", action="store_true", help=argparse.SUPPRESS)
    parser.add_argument("--worker-audio", type=Path, help=argparse.SUPPRESS)
    parser.add_argument("--worker-json", type=Path, help=argparse.SUPPRESS)
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    if args.funasr_worker:
        if not args.worker_audio or not args.worker_json:
            raise SystemExit("FunASR worker 缺少输入或输出路径")
        funasr_worker(args.worker_audio, args.worker_json, args.ncpu)
        return 0

    if not args.audio and not args.json_input:
        raise SystemExit("请提供音频路径，例如：python scripts/transcribe_to_camtasia.py recording.m4a")

    output_dir = args.output_dir.resolve()
    output_dir.mkdir(parents=True, exist_ok=True)
    base_name = args.base_name or (args.audio.stem if args.audio else args.json_input.stem.replace(".funasr", ""))
    json_path = output_dir / f".{base_name}.funasr.json"
    temp_wav: Path | None = None

    try:
        if args.json_input:
            json_path = args.json_input.resolve()
        else:
            audio = args.audio.resolve()
            if not audio.exists():
                raise FileNotFoundError(f"找不到音频文件：{audio}")
            ffmpeg = find_executable(
                "ffmpeg",
                (
                    os.environ.get("FFMPEG_PATH", ""),
                    r"C:\Users\Yu\AppData\Local\Microsoft\WinGet\Packages\Gyan.FFmpeg.Shared_Microsoft.Winget.Source_8wekyb3d8bbwe\ffmpeg-8.1.2-full_build-shared\bin\ffmpeg.exe",
                ),
            )
            docker = find_executable("docker", (r"C:\Program Files\Docker\Docker\resources\bin\docker.exe",))
            temp_dir = tempfile.TemporaryDirectory(prefix="bitcraft-transcribe-")
            temp_wav = Path(temp_dir.name) / "input.wav"
            convert_to_wav(audio, temp_wav, ffmpeg)
            run_funasr_docker(temp_wav, json_path, args.image, args.model_cache.resolve(), args.ncpu, docker)

        entries = build_entries(json_path)
        formats = {args.format}
        outputs = write_outputs(entries, output_dir, base_name, formats)
        print(f"完成：{len(entries)} 条字幕")
        for path in outputs:
            print(path)
        if args.keep_intermediate and not args.json_input:
            shutil.copy2(temp_wav, output_dir / f"{base_name}-16k.wav")
            shutil.copy2(json_path, output_dir / f"{base_name}.funasr.json")
        return 0
    finally:
        if json_path.name.startswith(".") and json_path.exists() and not args.keep_intermediate:
            json_path.unlink()
        if "temp_dir" in locals():
            temp_dir.cleanup()


if __name__ == "__main__":
    raise SystemExit(main())
