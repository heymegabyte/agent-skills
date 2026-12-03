#!/usr/bin/env python3
"""Write or recall a deliberately selected durable Cognee dataset."""

import argparse
import asyncio
from contextlib import redirect_stdout
import json
import os
from pathlib import Path
import re
import stat
import subprocess
import sys


def fallback(workspace, reason):
    publisher = Path(__file__).with_name("workflow-fallback.py")
    result = subprocess.run(
        [sys.executable, str(publisher), "cognee", "xerj_or_local_docs", reason,
         "--workspace", str(workspace)],
        check=False,
    )
    if result.returncode:
        return result.returncode
    print("xerj_or_local_docs")
    return 75


def configure(store):
    for name in tuple(os.environ):
        if name.startswith(("LLM_", "EMBEDDING_", "COGNEE_", "HF_", "GLINER_")) or name == "OPENAI_API_KEY":
            del os.environ[name]
    os.environ.update({
        "AUTO_FEEDBACK": "false", "TELEMETRY_DISABLED": "1", "PYTHON_DOTENV_DISABLED": "1",
        "GRAPH_EXTRACTOR": "gliner_demo", "ENABLE_BACKEND_ACCESS_CONTROL": "false",
        "CACHING": "false", "HF_HUB_OFFLINE": "1", "EMBEDDING_PROVIDER": "fastembed",
        "EMBEDDING_MODEL": "BAAI/bge-small-en-v1.5", "EMBEDDING_DIMENSIONS": "384",
    })
    import cognee
    cognee.config.data_root_directory(str(store / "data"))
    cognee.config.system_root_directory(str(store / "system"))
    cognee.config.set_vector_db_provider("lancedb")
    cognee.config.set_graph_database_provider("kuzu")
    return cognee


def private_store(path, create):
    if create:
        path.mkdir(mode=0o700, exist_ok=True)
    info = path.lstat()
    if not stat.S_ISDIR(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077:
        raise ValueError("store must be a private directory owned by the caller")
    resolved = path.resolve()
    if any((resolved / name).is_symlink() for name in ("data", "system")):
        raise ValueError("store subdirectories cannot be symbolic links")
    return resolved


async def operate(cognee, operation, dataset, text):
    if operation == "remember":
        await cognee.remember(text, dataset_name=dataset, self_improvement=False)
        return {"dataset": dataset, "stored": True}
    results = await cognee.recall(text, datasets=[dataset], top_k=3)
    return {"dataset": dataset, "results": [item.text for item in results if isinstance(item.text, str)]}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("operation", choices=("remember", "recall"))
    parser.add_argument("--store", type=Path, required=True)
    parser.add_argument("--dataset", required=True)
    parser.add_argument("--workspace", type=Path, default=Path.cwd())
    args = parser.parse_args()
    if not re.fullmatch(r"[a-z][a-z0-9_]{0,59}", args.dataset):
        parser.error("provide one named dataset using lowercase letters, digits, and underscores")
    try:
        text = sys.stdin.buffer.read(8193).decode("utf-8")
    except UnicodeError:
        parser.error("provide UTF-8 input")
    if not text.strip() or len(text.encode()) > 8192:
        parser.error("provide nonempty input up to 8192 bytes")
    try:
        store = private_store(args.store, args.operation == "remember")
        with redirect_stdout(sys.stderr):
            cognee = configure(store)
    except (ImportError, OSError, ValueError):
        return fallback(args.workspace, "The private Cognee store or local runtime is unavailable")
    try:
        with redirect_stdout(sys.stderr):
            result = asyncio.run(operate(cognee, args.operation, args.dataset, text))
    except Exception:
        if args.operation == "remember":
            print("Cognee write failed after dispatch. Check the dataset before retrying or writing elsewhere.",
                  file=sys.stderr)
            return 1
        return fallback(args.workspace, "Cognee recall failed for the selected dataset")
    if args.operation == "recall" and not result["results"]:
        return fallback(args.workspace, "Cognee returned no evidence in the selected dataset")
    print(json.dumps(result))
    return 0


if __name__ == "__main__":
    sys.exit(main())
