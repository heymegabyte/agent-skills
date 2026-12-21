#!/usr/bin/env bash
#
# opencode-deepseek.sh — launch OpenCode with DeepSeek + Ollama (throughput tier) wired up via LiteLLM Gateway & DeepSeek API.
#
# Per rules/agent-provider-policy.md (ADR-0057): routine/high-volume internal
# implementation runs on OpenCode + DeepSeek / Ollama (hybrid-coder, ollama-coder,
# deepseek-v4-pro, deepseek-flash, deepseek-chat, deepseek-reasoner).
# Prefer private native DeepSeek auth. Otherwise scope an environment or
# broker credential to the selected route at final execution.
#
# Usage:
#   opencode-deepseek.sh run -m litellm/deepseek-v4-pro "reply OK"
#   opencode-deepseek.sh run -m litellm/hybrid-coder "reply OK"
#   opencode-deepseek.sh run -m deepseek/deepseek-chat "reply OK"
#   opencode-deepseek.sh models

set +ax
set -euo pipefail

# Keep credentials out of child environments until the final exec.
unset direct_key gateway_key credential
direct_key="${DEEPSEEK_API_KEY:-}"
gateway_key="${LITELLM_API_KEY:-}"
unset ANTHROPIC_API_KEY ANTHROPIC_AUTH_TOKEN OPENAI_API_KEY CODEX_API_KEY
unset DEEPSEEK_API_KEY LITELLM_API_KEY

invalidRoute() {
  printf 'opencode-deepseek.sh: error: select one LiteLLM or direct DeepSeek model\n' >&2
  exit 2
}

# OpenCode owns config discovery. Keep the account's files intact.

# Resolve the opencode binary so we can exec it directly.
if [[ -n "${FLEET_PINNED_OPENCODE_BIN:-}" ]]; then
  OPENCODE_BIN="$FLEET_PINNED_OPENCODE_BIN"
  unset FLEET_PINNED_OPENCODE_BIN
  if [[ "$OPENCODE_BIN" != /* || ! -f "$OPENCODE_BIN" || ! -x "$OPENCODE_BIN" ]]; then
    printf 'opencode-deepseek.sh: error: invalid pinned executable\n' >&2
    exit 127
  fi
elif ! OPENCODE_BIN="$(type -P opencode 2>/dev/null)"; then
  printf 'opencode-deepseek.sh: error: opencode not found on PATH\n' >&2
  exit 127
fi

model=""
catalog_provider=""
pure_mode=0
config_directory="."
args=("$@")
for ((index = 0; index < $#; index++)); do
  arg="${args[index]}"
  case "${arg}" in
    --)
      if [[ "${1:-}" == models && $((index + 1)) -lt $# ]]; then invalidRoute; fi
      break
      ;;
    --pure | --pure=true) pure_mode=1 ;;
    --pure=false) pure_mode=0 ;;
    -h | --help | -v | --version) exec "${OPENCODE_BIN}" "$@" ;;
    -m | --model)
      [[ -z "$model" ]] || invalidRoute
      index=$((index + 1))
      model="${args[index]:-}"
      [[ -n "$model" ]] || invalidRoute
      ;;
    --model=*)
      [[ -z "$model" ]] || invalidRoute
      model="${arg#--model=}"
      [[ -n "$model" ]] || invalidRoute
      ;;
    -m*) invalidRoute ;;
    --dir)
      index=$((index + 1))
      config_directory="${args[index]:-.}"
      ;;
    --dir=*) config_directory="${arg#--dir=}" ;;
    --log-level) index=$((index + 1)) ;;
    -*) ;;
    *)
      if [[ "${1:-}" == models && "$index" -gt 0 ]]; then
        [[ -z "$catalog_provider" ]] || invalidRoute
        catalog_provider="$arg"
      fi
      ;;
  esac
done

if [[ "${1:-}" == models ]]; then
  [[ -z "$model" ]] || invalidRoute
  case "$catalog_provider" in
    deepseek) model="deepseek/catalog" ;;
    "" | litellm) model="litellm/catalog" ;;
    *) invalidRoute ;;
  esac
elif [[ -z "$model" ]]; then
  # Inspect only the effective model. Suppress resolved config and parser diagnostics.
  if ! model="$(
    python3 -I - "$OPENCODE_BIN" "$config_directory" 2>/dev/null <<'PYTHON'
import json
import subprocess
import sys

result = subprocess.run([sys.argv[1], "debug", "config"], cwd=sys.argv[2], check=True,
                        stdout=subprocess.PIPE, stderr=subprocess.DEVNULL, timeout=5)
model = json.loads(result.stdout)["model"]
if not isinstance(model, str) or not model.isprintable():
    sys.exit(1)
print(model)
PYTHON
  )"; then
    invalidRoute
  fi
fi

[[ "$model" =~ ^(litellm|deepseek)/[^/[:space:][:cntrl:]][^[:space:][:cntrl:]]*$ ]] || invalidRoute

# Only return presence. OpenCode remains responsible for reading its own credential.
nativeDirect() {
  python3 -I - 2>/dev/null <<'PYTHON'
import json
import os
from pathlib import Path
import stat
import sys

root = Path(os.environ.get("XDG_DATA_HOME") or Path.home() / ".local/share")
if not root.is_absolute():
    sys.exit(1)
path = root / "opencode/auth.json"
with os.fdopen(os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), encoding="utf-8") as stream:
    info = os.fstat(stream.fileno())
    if (not stat.S_ISREG(info.st_mode) or info.st_uid != os.geteuid()
            or stat.S_IMODE(info.st_mode) != 0o600 or info.st_size > 1048576):
        sys.exit(1)
    entry = json.load(stream)["deepseek"]
    key = entry.get("key")
    sys.exit(0 if entry.get("type") == "api" and isinstance(key, str)
             and key and not any(c.isspace() for c in key) else 1)
PYTHON
}

if [[ "$model" == litellm/* ]]; then
  credential_name=LITELLM_API_KEY
  credential="$gateway_key"
elif nativeDirect; then
  credential_name=""
else
  credential_name=DEEPSEEK_API_KEY
  credential="$direct_key"
fi
unset direct_key gateway_key

if [[ -n "$credential_name" ]]; then
  if [[ -z "$credential" ]]; then
    if ! command -v get-secret >/dev/null 2>&1; then
      printf 'opencode-deepseek.sh: error: get-secret unavailable for %s\n' "$credential_name" >&2
      exit 3
    fi
    if ! credential="$(
      python3 -I - "$credential_name" 2>/dev/null <<'PYTHON'
import subprocess
import sys

result = subprocess.run(["get-secret", sys.argv[1]], stdin=subprocess.DEVNULL, stdout=subprocess.PIPE,
                        stderr=subprocess.DEVNULL, check=True, timeout=2.5)
key = result.stdout.removesuffix(b"\n").removesuffix(b"\r")
if not key or len(key) > 16384 or any(byte < 33 or byte > 126 for byte in key):
    sys.exit(1)
sys.stdout.buffer.write(key)
PYTHON
    )"; then
      credential=""
    fi
  fi
  if [[ -z "$credential" || "$credential" == *[[:space:][:cntrl:]]* ]]; then
    printf 'opencode-deepseek.sh: error: %s unavailable or invalid\n' "$credential_name" >&2
    exit 4
  fi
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
    EMDASH_RTK_STORE="$("$rtk_python" -I -c '
import sys
sys.path.insert(0, sys.argv[3])
from rtk_artifacts import create_run

print(create_run(sys.argv[1], int(sys.argv[2])))
' "$EMDASH_RTK_STORE_ROOT" "$$" "$rtk_root" 2>/dev/null || true)"
    if [[ -n "$EMDASH_RTK_STORE" ]]; then
      export EMDASH_RTK_STORE
      printf 'opencode-deepseek.sh: RTK recovery store %s\n' "$EMDASH_RTK_STORE" >&2
    fi
  fi
  if [[ -z "${OPENCODE_CONFIG_CONTENT:-}" && -n "$rtk_root" && -r "$rtk_root/rtk-opencode.mjs" && "$rtk_python" == /* && "$rtk_binary" == /* && "${EMDASH_RTK_STORE:-}" == /* ]] \
    && rtk_config="$("$rtk_python" -I -c '
import json, os, sys
from pathlib import Path
sys.path.insert(0, sys.argv[1])
from rtk_artifacts import Artifacts

root = Path(sys.argv[1])
Artifacts(sys.argv[2])
overlay = json.loads(os.environ.get("EMDASH_OPENCODE_GRAPH_CONFIG") or "{}")
plugins = overlay.setdefault("plugin", [])
adapter = (root / "rtk-opencode.mjs").as_uri()
if adapter not in plugins:
    plugins.append(adapter)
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
    python3 -I - "$context_adapter" 2>/dev/null <<'PYTHON'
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

if [[ -n "$credential_name" ]]; then
  export "${credential_name}=${credential}"
fi
exec "${OPENCODE_BIN}" "$@"
