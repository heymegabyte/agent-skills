# Remove the retired speech route from voice guidance

The VoiceKit skill and website rule still invite calls to an unavailable speech model. They also treat a configured grant and local voice metadata as evidence of capacity. Keep VoiceKit primary and require independent checks before any local synthesis.
