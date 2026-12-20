"""Regenerate the share code with 'python -m pip install segno' and 'python scripts/qr.py'."""
from pathlib import Path

import segno

dest = Path(__file__).resolve().parents[1] / 'public' / 'board-qr.svg'
segno.make('https://baatboard.vercel.app/', error='m', micro=False).save(
    dest, border=4, dark='#122929', light='#ffffff', scale=8, xmldecl=False,
)
