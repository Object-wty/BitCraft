from __future__ import annotations

import json
import sys
from pathlib import Path

from funasr import AutoModel


def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("usage: run_funasr.py INPUT_WAV OUTPUT_JSON")

    input_wav = Path(sys.argv[1])
    output_json = Path(sys.argv[2])
    output_json.parent.mkdir(parents=True, exist_ok=True)

    model = AutoModel(
        model="iic/speech_paraformer-large-vad-punc_asr_nat-zh-cn-16k-common-vocab8404-pytorch",
        vad_model="iic/speech_fsmn_vad_zh-cn-16k-common-pytorch",
        vad_kwargs={"max_single_segment_time": 60000},
        punc_model="iic/punc_ct-transformer_zh-cn-common-vocab272727-pytorch",
        device="cpu",
        ncpu=8,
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
    with output_json.open("w", encoding="utf-8") as handle:
        json.dump(result, handle, ensure_ascii=False, indent=2)


if __name__ == "__main__":
    main()
