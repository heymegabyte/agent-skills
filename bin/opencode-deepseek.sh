#!/usr/bin/env bash
#
# opencode-deepseek.sh — launch OpenCode with DeepSeek + Ollama (throughput tier) wired up via LiteLLM Gateway & DeepSeek API.
#
# Per rules/agent-provider-policy.md (ADR-0057): routine/high-volume internal
# implementation runs on OpenCode + DeepSeek / Ollama (hybrid-coder, ollama-coder,
# deepseek-v4-pro, deepseek-flash, deepseek-chat, deepseek-reasoner).
# Resolve the selected provider's credential from the environment or secret
# broker. Keep direct DeepSeek and LiteLLM credentials separate.
#
# Usage:
#   opencode-deepseek.sh run -m litellm/deepseek-v4-pro "reply OK"
#   opencode-deepseek.sh run -m litellm/hybrid-coder "reply OK"
#   opencode-deepseek.sh run -m deepseek/deepseek-chat "reply OK"
#   opencode-deepseek.sh models

set -euo pipefail

# OpenCode owns config discovery. Keep the account's files intact.

# Resolve the opencode binary so we can exec it directly under `env`.
if [[ -n "${FLEET_PINNED_OPENCODE_BIN:-}" ]]; then
  OPENCODE_BIN="$FLEET_PINNED_OPENCODE_BIN"
  unset FLEET_PINNED_OPENCODE_BIN
  if [[ "$OPENCODE_BIN" != /* || ! -f "$OPENCODE_BIN" || ! -x "$OPENCODE_BIN" ]]; then
    printf 'opencode-deepseek.sh: error: invalid pinned executable\n' >&2
    exit 127
  fi
elif ! OPENCODE_BIN="$(command -v opencode 2>/dev/null)"; then
  printf 'opencode-deepseek.sh: error: opencode not found on PATH\n' >&2
  exit 127
fi

model=""
pure_mode=0
config_directory="."
args=("$@")
for ((index = 0; index < $#; index++)); do
  arg="${args[index]}"
  case "${arg}" in
    --) break ;;
    --pure | --pure=true) pure_mode=1 ;;
    --pure=false) pure_mode=0 ;;
    -h | --help | -v | --version) exec "${OPENCODE_BIN}" "$@" ;;
    -m | --model)
      index=$((index + 1))
      model="${args[index]:-}"
      ;;
    --model=*) model="${arg#--model=}" ;;
    --dir)
      index=$((index + 1))
      config_directory="${args[index]:-.}"
      ;;
    --dir=*) config_directory="${arg#--dir=}" ;;
  esac
done

if [[ -z "$model" ]]; then
  if [[ "${1:-}" == models && "${2:-}" == deepseek ]]; then
    model="deepseek/catalog"
  elif command -v python3 >/dev/null 2>&1; then
    # Read the effective model only. Do not print the resolved config.
    model="$(
      python3 - "$OPENCODE_BIN" "$config_directory" <<'PYTHON' || true
import json
import subprocess
import sys

try:
    result = subprocess.run([sys.argv[1], "debug", "config"], cwd=sys.argv[2], check=True,
                            stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=5)
    model = json.loads(result.stdout).get("model")
    if isinstance(model, str) and model.startswith(("deepseek/", "litellm/")):
        print(model)
except (OSError, ValueError, AttributeError, subprocess.SubprocessError):
    pass
PYTHON
    )"
  fi
fi

case "${model}" in
  "" | litellm/*) credential_name=LITELLM_API_KEY ;;
  deepseek/*) credential_name=DEEPSEEK_API_KEY ;;
  *)
    printf 'opencode-deepseek.sh: error: model must use the LiteLLM or direct DeepSeek route\n' >&2
    exit 2
    ;;
esac

credential="${!credential_name:-}"
if [ -z "${credential}" ]; then
  if ! command -v get-secret >/dev/null 2>&1; then
    printf 'opencode-deepseek.sh: error: get-secret unavailable for %s\n' "${credential_name}" >&2
    exit 3
  fi
  credential="$(get-secret "${credential_name}" 2>/dev/null || true)"
fi
if [ -z "${credential}" ]; then
  printf 'opencode-deepseek.sh: error: %s unavailable from get-secret\n' "${credential_name}" >&2
  exit 4
fi

# Opt in per run. The caller owns the isolated profile and the artifact directory.
caller_config="${OPENCODE_CONFIG_CONTENT:-}"
if [[ "${EMDASH_RTK_ENABLE:-0}" == 1 && "${RTK_DISABLED:-0}" != 1 && "$pure_mode" == 1 ]]; then
  printf 'opencode-deepseek.sh: OpenCode pure mode disables RTK presentation; using raw output\n' >&2
elif [[ "${EMDASH_RTK_ENABLE:-0}" == 1 && "${RTK_DISABLED:-0}" != 1 ]]; then
  rtk_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/../control-plane" 2>/dev/null && pwd -P || true)"
  rtk_python="$(command -v python3 || true)"
  rtk_binary="$(command -v rtk || true)"
  if [[ -z "${OPENCODE_CONFIG_CONTENT:-}" && -z "${EMDASH_RTK_STORE:-}" && "${EMDASH_RTK_STORE_ROOT:-}" == /* && -n "$rtk_root" && "$rtk_python" == /* && "$rtk_binary" == /* ]]; then
    EMDASH_RTK_STORE="$(PYTHONPATH="$rtk_root" "$rtk_python" -c '
import sys
from rtk_artifacts import create_run

print(create_run(sys.argv[1], int(sys.argv[2])))
' "$EMDASH_RTK_STORE_ROOT" "$$" 2>/dev/null || true)"
    if [[ -n "$EMDASH_RTK_STORE" ]]; then
      export EMDASH_RTK_STORE
      printf 'opencode-deepseek.sh: RTK recovery store %s\n' "$EMDASH_RTK_STORE" >&2
    fi
  fi
  if [[ -z "${OPENCODE_CONFIG_CONTENT:-}" && -r "$rtk_root/rtk-opencode.mjs" && "$rtk_python" == /* && "$rtk_binary" == /* && "${EMDASH_RTK_STORE:-}" == /* ]] \
    && rtk_config="$(PYTHONPATH="$rtk_root" "$rtk_python" -c '
import json, os, sys
from pathlib import Path
from rtk_artifacts import Artifacts

root = Path(sys.argv[1])
Artifacts(sys.argv[2])
overlay = json.loads(os.environ.get("EMDASH_OPENCODE_GRAPH_CONFIG") or "{}")
overlay["plugin"] = [(root / "rtk-opencode.mjs").as_uri()]
print(json.dumps(overlay))
' "$rtk_root" "$EMDASH_RTK_STORE" 2>/dev/null)"; then
    export OPENCODE_CONFIG_CONTENT="$rtk_config"
    export EMDASH_RTK_PYTHON="$rtk_python"
    export EMDASH_RTK_BIN="$rtk_binary"
    export EMDASH_RTK_PRESENT="$rtk_root/rtk-present.py"
  else
    printf 'opencode-deepseek.sh: RTK presentation unavailable for this launch\n' >&2
  fi
fi

# Context Mode keeps its evidence tools even when RTK presentation is unavailable.
context_plugin="${EMDASH_CONTEXT_OPENCODE_PLUGIN:-}"
if [[ "$pure_mode" != 1 && -z "$caller_config" && "$context_plugin" == /* && -f "$context_plugin" && -r "$context_plugin" ]]; then
  context_adapter="$(dirname -- "${BASH_SOURCE[0]}")/../control-plane/context-opencode.mjs"
  if [[ -r "$context_adapter" ]] && context_config="$(
    python3 - "$context_adapter" 2>/dev/null <<'PYTHON'
import json
import os
from pathlib import Path
import sys

overlay = json.loads(os.environ.get("OPENCODE_CONFIG_CONTENT")
                     or os.environ.get("EMDASH_OPENCODE_GRAPH_CONFIG") or "{}")
plugins = overlay.setdefault("plugin", [])
adapter = Path(sys.argv[1]).resolve().as_uri()
if adapter not in plugins:
    plugins.append(adapter)
print(json.dumps(overlay))
PYTHON
  )"; then
    export OPENCODE_CONFIG_CONTENT="$context_config"
  else
    printf 'opencode-deepseek.sh: Context Mode evidence adapter unavailable for this launch\n' >&2
  fi
fi

if [[ -n "${EMDASH_OPENCODE_GRAPH_CONFIG:-}" && -z "${OPENCODE_CONFIG_CONTENT:-}" ]]; then
  export OPENCODE_CONFIG_CONTENT="$EMDASH_OPENCODE_GRAPH_CONFIG"
fi
unset EMDASH_OPENCODE_GRAPH_CONFIG

export "${credential_name}=${credential}"
exec "${OPENCODE_BIN}" "$@"
