"""Regenerate the optional offline recordings. Never processes user input.

Run from the project root. See docs/audio.md for dependencies and attribution.
"""
import argparse
from pathlib import Path
import subprocess
import json
import hashlib
import numpy as np
from kokoro_onnx import Kokoro

ROOT = Path(__file__).resolve().parents[1]
CONFIG = {'en': ('en-us', 'af_heart', .94), 'hi': ('hi', 'hf_alpha', .94)}


def render(kokoro, data, lang, out):
    locale, voice, speed = CONFIG[lang]
    phrase = data[lang][1]
    name = data['id'] + '-' + lang + '.mp3'
    wave, sr = kokoro.create(phrase, voice=voice, lang=locale, speed=speed)
    peak = np.max(np.abs(wave))
    if not np.isfinite(peak) or peak < .01 or not .18 * sr <= wave.size <= 8 * sr:
        raise ValueError(f'Unexpected waveform for {name}')
    wave = np.pad(.85 * wave / peak, (int(sr * .07), int(sr * .15)))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(sr), '-ac', '1',
                    '-i', 'pipe:0', '-map_metadata', '-1', '-codec:a', 'libmp3lame', '-b:a',
                    '64k', '-write_xing', '0', str(out / name)], check=True,
                   input=wave.astype('<f4').tobytes())
    return name, {'text': phrase, 'voice': voice,
                  'sha256': hashlib.sha256((out / name).read_bytes()).hexdigest()}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('models', type=Path)
    parser.add_argument('--only', nargs='+', help='IDs to regenerate after editing')
    args = parser.parse_args()
    synth = Kokoro(str(args.models / 'kokoro-v1.0.int8.onnx'), str(args.models / 'voices-v1.0.bin'))
    out = ROOT / 'public/voice'
    out.mkdir(parents=True, exist_ok=True)
    index = ROOT / 'src/voice-manifest.json'
    phrases = json.loads((ROOT / 'src/phrases.json').read_text(encoding='utf8'))
    wanted = set(args.only or [])
    available = {item['id'] for group in phrases.values() for item in group}
    if wanted - available:
        raise ValueError(f'Unknown IDs {wanted - available}')
    entries = json.loads(index.read_text(encoding='utf8')) if wanted else {}
    for group in phrases.values():
        for item in group:
            if wanted and item['id'] not in wanted:
                continue
            for lang in CONFIG:
                name, meta = render(synth, item, lang, out)
                entries[name] = meta
                print(name, meta['text'], flush=True)
    index.write_text(json.dumps(entries, sort_keys=True, ensure_ascii=False, indent=2) + '\n',
                     encoding='utf8', newline='\n')


if __name__ == '__main__':
    main()
