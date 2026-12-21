## Planning defaults

- Remove MeloTTS following the [Cloudflare retirement notice](https://developers.cloudflare.com/changelog/post/2026-11-05-planned-model-deprecations/).
- Keep VoiceKit primary. Treat local Piper as conditional on installation, readiness and the applicable [voice license](https://github.com/OHF-Voice/piper1-gpl/blob/main/docs/VOICES.md).
- Preserve explicit custom provider settings and an empty opt-out. The [manifest](https://docs.openclaw.ai/plugins/manifest) supplies planning metadata only.
- Validate defaults with the repository schema checker. Exercise discovery and registration without account access or audio generation.
