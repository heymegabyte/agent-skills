#!/usr/bin/env python3
"""Write or recall a deliberately selected durable Cognee dataset."""

import argparse
import asyncio
import fcntl
import json
import os
import re
import stat
import subprocess
import sys
import tempfile
from contextlib import redirect_stdout
from hashlib import sha256
from pathlib import Path
from uuid import UUID

DURABLE_KINDS = ("design_decision", "convention", "domain_rule")
TRANSIENT_LINE = re.compile(
    r"^\s*(?:"
    r"Traceback \(most recent call last\):|"
    r"\$ |"
    r"\[(?:trace|debug|info|warn(?:ing)?|error|fatal)\]\s|"
    r"\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}.*\b(?:trace|debug|info|warn(?:ing)?|error|fatal)\b|"
    r"(?:#{1,6}\s+)?(?:scratchpad|debug log|raw logs?|terminal transcript)\s*:?(?:\s*$)"
    r")",
    re.IGNORECASE | re.MULTILINE,
)


def fallback(workspace, reason):
    publisher = Path(__file__).with_name("workflow-fallback.py")
    result = subprocess.run(
        [sys.executable, str(publisher), "cognee", "xerj_or_local_docs", reason, "--workspace", str(workspace)],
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
    os.environ.update(
        {
            "AUTO_FEEDBACK": "false",
            "TELEMETRY_DISABLED": "1",
            "PYTHON_DOTENV_DISABLED": "1",
            "GRAPH_EXTRACTOR": "gliner_demo",
            "ENABLE_BACKEND_ACCESS_CONTROL": "false",
            "CACHING": "false",
            "HF_HUB_OFFLINE": "1",
            "EMBEDDING_PROVIDER": "fastembed",
            "EMBEDDING_MODEL": "BAAI/bge-small-en-v1.5",
            "EMBEDDING_DIMENSIONS": "384",
        }
    )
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


def native_id(value):
    if not isinstance(value, (str, UUID)) or not UUID(str(value)).int:
        raise ValueError("missing native identity")
    return str(UUID(str(value)))


async def operate(cognee, operation, dataset, text):
    if operation == "remember":
        stored = await cognee.remember(text, dataset_name=dataset, self_improvement=False)
        items = getattr(stored, "items", None)
        if (
            stored.status != "completed"
            or stored.dataset_name != dataset
            or getattr(stored, "error", None)
            or getattr(stored, "after_run_error", None)
            or not isinstance(items, list)
            or len(items) != 1
            or not isinstance(items[0], dict)
            or items[0].get("status") not in (None, "completed")
            or items[0].get("error")
        ):
            raise ValueError("Cognee did not confirm a single document write")
        return {
            "dataset": dataset,
            "stored": True,
            "cognee_dataset_id": native_id(stored.dataset_id),
            "cognee_data_id": native_id(items[0].get("id")),
        }
    results = await cognee.recall(text, datasets=[dataset], top_k=3)
    return {
        "dataset": dataset,
        "results": [item.text for item in results if isinstance(item.text, str) and item.text.strip()],
    }


def strict_json(payload):
    def unique(pairs):
        obj = dict(pairs)
        if len(obj) != len(pairs):
            raise ValueError("duplicate JSON field")
        return obj

    def invalid(_):
        raise ValueError("invalid JSON number")

    return json.loads(payload, object_pairs_hook=unique, parse_constant=invalid)


def check_private_file(stream):
    info = os.fstat(stream.fileno())
    if not stat.S_ISREG(info.st_mode) or info.st_uid != os.getuid() or info.st_mode & 0o077 or info.st_nlink != 1:
        raise ValueError("expected a private regular file with one link")


def read_receipt(path):
    try:
        fd = os.open(path, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK)
    except FileNotFoundError:
        return None
    with os.fdopen(fd, encoding="utf-8") as stream:
        check_private_file(stream)
        return stream.read()


def write_receipt(path, status):
    with tempfile.NamedTemporaryFile(dir=path.parent, mode="w", delete=False) as stream:
        temporary = Path(stream.name)
        try:
            stream.write(status + "\n")
            stream.flush()
            os.fsync(stream.fileno())
            os.replace(temporary, path)
            directory = os.open(path.parent, os.O_RDONLY | os.O_DIRECTORY)
            try:
                os.fsync(directory)
            finally:
                os.close(directory)
        finally:
            temporary.unlink(missing_ok=True)


class ClaimConflict(ValueError):
    """A keyed memory already has a different accepted value."""


def accepted_claim(payload, claim_id):
    record = strict_json(payload)
    if not isinstance(record, dict) or record.get("status") != "stored":
        raise ValueError("earlier claim write needs reconciliation")
    if record.get("claim_id", claim_id) != claim_id:
        raise ValueError("claim receipt belongs to another key")
    history = record.get("history", [])
    if not isinstance(history, list):
        raise ValueError("invalid claim history")
    for entry in [record, *history]:
        if not isinstance(entry, dict) or not all(
            isinstance(entry.get(field), str) and re.fullmatch(r"[a-f0-9]{64}", entry[field])
            for field in ("id", "value_id")
        ):
            raise ValueError("invalid claim identity")
        source = entry.get("source")
        if not isinstance(source, str) or not source.strip() or len(source) > 240 or not source.isprintable():
            raise ValueError("invalid claim provenance")
    for field in ("dataset_id", "data_id"):
        native_id(record.get(field))
    return record


async def replace_claim(cognee, previous, text):
    dataset_id, data_id = UUID(previous["dataset_id"]), UUID(previous["data_id"])
    updated = await cognee.update(data_id, text, dataset_id, chunk_level_diff=False, extractor="gliner_demo")
    if (
        updated.get("status") != "full_rebuild"
        or updated.get("after_run_error")
        or updated.get("error")
        or str(updated.get("data_id")) != str(data_id)
        or str(updated.get("dataset_id")) != str(dataset_id)
    ):
        raise ValueError("Cognee did not confirm the keyed claim replacement")
    return {"stored": True, "cognee_dataset_id": str(dataset_id), "cognee_data_id": str(data_id)}


def remember_once(
    cognee,
    store,
    dataset,
    text,
    scope,
    source,
    confidence,
    kind=None,
    claim=None,
    keep_existing=None,
    replace_existing=None,
):
    """Reserve a content identity before dispatch and retain uncertain outcomes."""
    ledger = private_store(store / ".workflow-writes", True)
    fingerprint = sha256(json.dumps([dataset, text], ensure_ascii=False).encode()).hexdigest()
    receipt = ledger / fingerprint
    flags = os.O_WRONLY | os.O_CREAT | os.O_NOFOLLOW | os.O_NONBLOCK
    with os.fdopen(os.open(ledger / ".lock", flags, 0o600), "w") as lock:
        check_private_file(lock)
        fcntl.flock(lock, fcntl.LOCK_EX | fcntl.LOCK_NB)
        claim_data, claim_tag, replacement = None, "", None
        if claim:
            key, value = claim
            claim_id = sha256(json.dumps([dataset, key]).encode()).hexdigest()
            value_id = sha256(value.encode()).hexdigest()
            claim_receipt = ledger / f"claim-{claim_id}"
            payload = read_receipt(claim_receipt)
            if payload is not None:
                previous = accepted_claim(payload, claim_id)
                if any(arg is not None and arg != previous["id"] for arg in (keep_existing, replace_existing)):
                    raise ClaimConflict(f"Stale approval. Current accepted record {previous['id']}")
                if previous["value_id"] == value_id:
                    return {"dataset": dataset, "stored": True, "duplicate": True, "id": previous["id"]}
                if keep_existing == previous["id"]:
                    return {"dataset": dataset, "stored": False, "resolution": "retained", "id": previous["id"]}
                if replace_existing != previous["id"]:
                    raise ClaimConflict(f"Cognee claim conflicts with accepted record {previous['id']}")
                replacement = previous
            elif keep_existing or replace_existing:
                raise ClaimConflict("Cognee has no accepted record for this claim")
            identity = [dataset, key, value, text]
            if replacement:
                identity.append(replacement["id"])
            fingerprint = sha256(json.dumps(identity, ensure_ascii=False).encode()).hexdigest()
            receipt = claim_receipt
            claim_data = {
                "status": "pending",
                "claim_id": claim_id,
                "id": fingerprint,
                "value_id": value_id,
                "source": source,
            }
            claim_tag = f"Claim: {key}\nValue: {value}\n"
            if replacement:
                claim_data["dataset_id"] = replacement["dataset_id"]
                claim_data["data_id"] = replacement["data_id"]
                claim_data["history"] = [
                    *replacement.get("history", []),
                    {field: replacement[field] for field in ("id", "value_id", "source")},
                ]
        else:
            status = read_receipt(receipt)
            if status is not None:
                if status == "stored\n":
                    return {"dataset": dataset, "stored": True, "duplicate": True, "id": fingerprint}
                raise ValueError("earlier write needs reconciliation")
        write_receipt(receipt, json.dumps(claim_data) if claim else "pending")
        kind_tag = f"Kind: {kind}\n" if kind else ""
        tagged = f"Scope: {scope}\nSource: {source}\nConfidence: {confidence:.6g}\n{kind_tag}{claim_tag}\n{text}"
        with redirect_stdout(sys.stderr):
            if replacement:
                result = asyncio.run(replace_claim(cognee, replacement, tagged))
                result.update({"dataset": dataset, "resolution": "replaced"})
            else:
                result = asyncio.run(operate(cognee, "remember", dataset, tagged))
        if claim:
            claim_data.update(
                {
                    "status": "stored",
                    "dataset_id": result["cognee_dataset_id"],
                    "data_id": result["cognee_data_id"],
                }
            )
            write_receipt(receipt, json.dumps(claim_data))
        else:
            write_receipt(receipt, "stored")
        return {**result, "duplicate": False, "id": fingerprint}


def kickoff_query(brief):
    return (
        "Retrieve relevant domain rules, naming conventions, and prior architectural decisions "
        "for this task. Preserve source and confidence when available. Task: " + brief.strip()
    )


def kickoff_context(result):
    limit = 1800
    return {
        "dataset": result["dataset"],
        "purpose": "task_kickoff",
        "evidence": [{"text": text[:limit], "truncated": len(text) > limit} for text in result["results"][:2]],
    }


def check_durable_text(text):
    if TRANSIENT_LINE.search(text):
        raise ValueError("keep scratch notes and raw diagnostics in task evidence; submit a durable summary")


def completed_finding(payload):
    record = strict_json(payload)
    if not isinstance(record, dict) or record.get("completed") is not True or record.get("reviewed") is not True:
        raise ValueError("completion write-back requires a completed, reviewed finding")
    if record.keys() != {"completed", "reviewed", "kind", "finding", "verification"}:
        raise ValueError("unexpected or missing completion fields")
    kind = record.get("kind")
    if kind not in ("post_mortem", "root_cause", "design_decision"):
        raise ValueError("choose post_mortem, root_cause, or design_decision")
    finding, verification = record.get("finding"), record.get("verification")
    if (
        not isinstance(finding, str)
        or not 1 <= len(finding.strip()) <= 3500
        or not isinstance(verification, str)
        or not 1 <= len(verification.strip()) <= 600
    ):
        raise ValueError("provide a concise finding and the verification that supports it")
    try:
        (finding + verification).encode("utf-8")
    except UnicodeError:
        raise ValueError("invalid Unicode in finding") from None
    check_durable_text(finding)
    check_durable_text(verification)
    return f"Kind: {kind}\nFinding: {finding.strip()}\nVerification: {verification.strip()}"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("operation", choices=("remember", "recall", "kickoff", "complete"))
    parser.add_argument("--store", type=Path, required=True)
    parser.add_argument("--dataset", required=True)
    parser.add_argument("--claim-key", help="Stable entity/relation identity of a single-valued fact")
    parser.add_argument("--claim-value", help="Canonical value for the declared fact")
    resolution = parser.add_mutually_exclusive_group()
    resolution.add_argument("--keep-existing", help="Resolve a conflict by retaining the given accepted record ID")
    resolution.add_argument(
        "--replace-existing", help="Resolve a reviewed conflict by replacing the given accepted record ID"
    )
    parser.add_argument("--scope", choices=("repo", "agent", "company"))
    parser.add_argument("--source", help="Provenance reference for a durable write")
    parser.add_argument("--kind", choices=DURABLE_KINDS, help="Durable content class for remember")
    parser.add_argument("--confidence", type=float, help="Confidence for a durable write, from 0 to 1")
    parser.add_argument("--workspace", type=Path, default=Path.cwd())
    args = parser.parse_args()
    if not re.fullmatch(r"[a-z][a-z0-9_]{0,59}", args.dataset):
        parser.error("provide one named dataset using lowercase letters, digits, and underscores")
    if args.scope and "__" in args.dataset:
        parser.error("scoped dataset names cannot contain the namespace separator __")
    writing = args.operation in ("remember", "complete")
    if writing and (
        not args.scope
        or not args.source
        or not args.source.strip()
        or len(args.source) > 240
        or not args.source.isprintable()
        or args.confidence is None
        or not 0 <= args.confidence <= 1
    ):
        parser.error("writes require --scope, a printable --source, and --confidence from 0 to 1")
    claim = None
    if args.claim_key is not None or args.claim_value is not None:
        if (
            not writing
            or not args.claim_key
            or not re.fullmatch(r"[a-z0-9][a-z0-9_.-]{0,119}/[a-z][a-z0-9_.-]{0,59}", args.claim_key)
            or not args.claim_value
            or not args.claim_value.strip()
            or not args.claim_value.isprintable()
            or len(args.claim_value) > 160
        ):
            parser.error("claims require a write, a stable entity/relation key, and a printable value")
        claim = (args.claim_key, args.claim_value.strip())
    accepted_id = args.keep_existing if args.keep_existing is not None else args.replace_existing
    if accepted_id is not None and (not claim or not re.fullmatch(r"[a-f0-9]{64}", accepted_id)):
        parser.error("claim resolution requires a claim and the full accepted record ID")
    if (args.operation == "remember") != bool(args.kind):
        parser.error("--kind is required for remember and only applies to that operation")
    if args.operation == "kickoff" and not args.scope:
        parser.error("kickoff requires one explicit store, dataset and scope")
    dataset = f"{args.scope}__{args.dataset}" if args.scope else args.dataset
    try:
        text = sys.stdin.buffer.read(8193).decode("utf-8")
    except UnicodeError:
        parser.error("provide UTF-8 input")
    maximum = 2048 if args.operation == "kickoff" else 8192
    if not text.strip() or len(text.encode()) > maximum:
        parser.error(f"provide nonempty input up to {maximum} bytes")
    try:
        if args.operation == "complete":
            text = completed_finding(text)
        elif args.operation == "remember":
            check_durable_text(text)
    except RecursionError:
        parser.error("input is nested too deeply")
    except ValueError as error:
        parser.error(str(error))
    try:
        store = private_store(args.store, writing)
        with redirect_stdout(sys.stderr):
            cognee = configure(store)
    except Exception:
        return fallback(args.workspace, "The private Cognee store or local runtime is unavailable")
    try:
        if writing:
            result = remember_once(
                cognee,
                store,
                dataset,
                text.strip(),
                args.scope,
                args.source,
                args.confidence,
                args.kind,
                claim,
                args.keep_existing,
                args.replace_existing,
            )
        else:
            query = kickoff_query(text) if args.operation == "kickoff" else text
            with redirect_stdout(sys.stderr):
                result = asyncio.run(operate(cognee, "recall", dataset, query))
    except ClaimConflict as error:
        print(str(error), file=sys.stderr)
        return 3
    except Exception:
        if writing:
            print(
                "Cognee write could not be verified. Check the dataset before retrying or writing elsewhere.",
                file=sys.stderr,
            )
            return 1
        return fallback(args.workspace, "Cognee recall failed for the selected dataset")
    if not writing and not result["results"]:
        return fallback(args.workspace, "Cognee returned no evidence in the selected dataset")
    if args.operation == "kickoff":
        result = kickoff_context(result)
    print(json.dumps(result))
    return 0


if __name__ == "__main__":
    sys.exit(main())
