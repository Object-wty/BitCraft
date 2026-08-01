from __future__ import annotations

import html
import json
import re
from pathlib import Path


ROOT = Path(__file__).resolve().parent / "bitcraft"
SOURCE = ROOT / "funasr.json"

# FunASR occasionally hears technical terms phonetically. These corrections are
# limited to unambiguous terms that are visible in the BitCraft project itself.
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
    # Keep readable spacing around Latin product/technical names.
    text = re.sub(r"(?<=[\u4e00-\u9fff])(AI|CPU|ALU|WebUI|GitHub)(?=[\u4e00-\u9fff])", r" \1 ", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def stamp(value: int) -> str:
    value = max(0, int(value))
    hours, rest = divmod(value, 3_600_000)
    minutes, rest = divmod(rest, 60_000)
    seconds, millis = divmod(rest, 1_000)
    return f"{hours:02d}:{minutes:02d}:{seconds:02d},{millis:03d}"


def timed_chunks(item: dict) -> list[dict]:
    text = clean_text(item.get("text", ""))
    raw = clean_text(item.get("raw_text", ""))
    timestamps = item.get("timestamp") or []
    if not text:
        return []

    # Build a timestamp per spoken character. Punctuation is inserted by the
    # recognizer, so it inherits the end time of the previous spoken character.
    if len(timestamps) != len(raw):
        start = int(item.get("start", 0))
        end = int(item.get("end", start + 800))
        timestamps = [
            [start + (end - start) * i // max(1, len(raw)), start + (end - start) * (i + 1) // max(1, len(raw))]
            for i in range(len(raw))
        ]

    chars = []
    raw_index = 0
    previous_end = int(item.get("start", 0))
    for char in text:
        if char in "，。！？；：、,.!?;:":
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

    chunks: list[dict] = []
    current: list[tuple[str, int, int, bool]] = []

    def flush() -> None:
        nonlocal current
        if not current:
            return
        begin = current[0][1]
        end = max(current[-1][2], begin + 450)
        chunks.append({"start": begin, "end": end, "text": "".join(part[0] for part in current)})
        current = []

    for char in chars:
        current.append(char)
        visible_length = sum(1 for part in current if not part[3])
        punctuation_break = char[0] in "。！？；.!?;" or (char[0] in "，," and visible_length >= 12)
        duration = char[2] - current[0][1]
        if punctuation_break or visible_length >= 22 or duration >= 6_000:
            flush()
    flush()
    return chunks


def merge_tiny(entries: list[dict]) -> list[dict]:
    merged: list[dict] = []
    for entry in entries:
        if not entry["text"]:
            continue
        if merged:
            previous = merged[-1]
            gap = entry["start"] - previous["end"]
            combined = previous["text"] + entry["text"]
            tiny = previous["end"] - previous["start"] < 700 or len(previous["text"]) <= 3
            if gap <= 450 and tiny and len(combined) <= 26:
                previous["text"] = combined
                previous["end"] = entry["end"]
                continue
        merged.append(entry.copy())
    return merged


def write_srt(entries: list[dict]) -> None:
    lines: list[str] = []
    for index, entry in enumerate(entries, 1):
        lines.extend([str(index), f"{stamp(entry['start'])} --> {stamp(entry['end'])}", entry["text"], ""])
    (ROOT / "BitCraft.srt").write_text("\ufeff" + "\n".join(lines), encoding="utf-8")


def write_sami(entries: list[dict], path: Path) -> None:
    lines = [
        "<SAMI>",
        "<HEAD>",
        '<STYLE TYPE="text/css">P { font-family: Microsoft YaHei, sans-serif; color: white; } .ZH { Name: Chinese; lang: zh-CN; } </STYLE>',
        "</HEAD>",
        "<BODY>",
    ]
    for entry in entries:
        lines.append(f'<SYNC Start={entry["start"]}><P Class="ZH">{html.escape(entry["text"])}')
        lines.append(f'<SYNC Start={entry["end"]}><P Class="ZH">&nbsp;')
    lines.extend(["</BODY>", "</SAMI>", ""])
    path.write_text("\ufeff" + "\n".join(lines), encoding="utf-8")


def main() -> None:
    data = json.loads(SOURCE.read_text(encoding="utf-8"))
    items = data if isinstance(data, list) else [data]
    entries: list[dict] = []
    for item in items:
        if item.get("sentence_info"):
            for sentence in item["sentence_info"]:
                entries.extend(timed_chunks(sentence))
        else:
            entries.extend(timed_chunks(item))
    entries = merge_tiny(entries)
    write_srt(entries)
    write_sami(entries, ROOT / "BitCraft.smi")
    write_sami(entries, ROOT / "BitCraft.sami")
    (ROOT / "BitCraft.cleaned.txt").write_text("\n".join(entry["text"] for entry in entries) + "\n", encoding="utf-8-sig")
    print(json.dumps({"captions": len(entries), "first": entries[:2], "last": entries[-2:]}, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
