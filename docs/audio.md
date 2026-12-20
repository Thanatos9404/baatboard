# Speech assets

The 23 fixed messages have two recordings each. The build turns the 46 source MP3s under `recordings/` into one verified download. Playing a word never requests the name of a phrase from the host, even before a service worker controls the page. The app creates a short-lived local blob URL for playback and revokes it when playback stops. They are **synthetic voices**, generated offline using [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) via [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx). Voice IDs are [af_heart and hf_alpha](https://huggingface.co/hexgrad/Kokoro-82M/blob/main/VOICES.md). The model weights (Apache-2.0) and generation environment do not ship in the browser. No human voice was cloned. A pronunciation error is possible. Show both texts and verify with the person. Do not rely on audio alone.

## Regenerating clips

Regular builds use the committed MP3s. Only maintainers changing text need these steps.

1. Use a separate Python 3.12 environment with FFmpeg (including libmp3lame) on PATH. Install kokoro-onnx 0.6.1, phonemizer 3.6.0, espeakng-loader, numpy 2 and onnxruntime. Keep models outside the checkout.
2. From [model-files-v1.0](https://github.com/thewh1teagle/kokoro-onnx/releases/tag/model-files-v1.0), download `kokoro-v1.0.int8.onnx` and `voices-v1.0.bin` into that directory.
3. From the project root run `python scripts/voices.py /path/to/models --only pillow` for a change to the pillow message. Omit the last two arguments for a full regeneration. The script reads the fixed catalog and updates both clips and the manifest. Generation can differ by machine.
4. Listen to each changed pair, read the words aloud and ask a qualified speaker to check meaning and pronunciation before use in care. Re-run the build, offline and browser checks. Byte digests detect drift, not semantic accuracy.
