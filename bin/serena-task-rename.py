#!/usr/bin/env python3
"""Produce a reviewable Serena rename patch from a pinned, isolated checkout."""

import argparse
import asyncio
import json
import os
import re
import subprocess
import sys
import tempfile
from collections import Counter
from itertools import zip_longest
from pathlib import Path, PurePosixPath
from posixpath import dirname, relpath
from urllib.parse import quote

from workflow_context import (
    DEFAULT_SERVER,
    announce_excerpt_limits,
    budget_excerpt,
    index_and_search,
    publish_context_fallback,
)

SERENA = "git+https://github.com/oraios/serena@5e4f5cd173c7ff3eed37ee3f1de6c266b937c5dc"


class SerenaUnavailable(RuntimeError):
    """An identified language-server condition that invalidates the result."""


def git(cwd, *args):
    return subprocess.check_output(["git", "-C", cwd, *args], timeout=45)


def configure_scope(state, languages, ignored_paths):
    if not languages:
        return
    project = state / "project"
    project.mkdir(parents=True)
    (state / "serena_config.yml").write_text(
        json.dumps(
            {
                "projects": [],
                "project_serena_folder_location": str(project),
            }
        )
    )
    (project / "project.yml").write_text(
        json.dumps(
            {
                "project_name": "task-checkout",
                "language_servers": languages,
                "ignored_paths": ignored_paths,
            }
        )
    )


async def call_serena(checkout, state, uvx, tool, request, mode="planning"):
    env = {**os.environ, "SERENA_HOME": str(state)}
    args = [
        uvx,
        "--offline",
        "--from",
        SERENA,
        "serena",
        "start-mcp-server",
        "--context",
        "codex",
        "--agent-interface",
        "tools",
        "--mode",
        mode,
        "--add-mode",
        "no-onboarding",
        "--project-from-cwd",
        "--enable-web-dashboard",
        "false",
        "--open-web-dashboard",
        "false",
    ]
    diagnostics = tempfile.TemporaryFile()
    try:
        worker = await asyncio.create_subprocess_exec(
            *args,
            cwd=checkout,
            env=env,
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=diagnostics,
        )
    except BaseException:
        diagnostics.close()
        raise

    async def send(method, params=None, identifier=None):
        body = {"jsonrpc": "2.0", "method": method}
        if params is not None:
            body["params"] = params
        if identifier is not None:
            body["id"] = identifier
        worker.stdin.write(json.dumps(body).encode() + b"\n")
        await worker.stdin.drain()
        if identifier is None:
            return None
        while line := await worker.stdout.readline():
            reply = json.loads(line.decode("utf-8"))
            if not isinstance(reply, dict) or reply.get("jsonrpc") != "2.0":
                raise ValueError("Invalid Serena RPC envelope")
            if "method" in reply and not {"result", "error"}.intersection(reply):
                if "id" not in reply and isinstance(reply["method"], str):
                    continue
                if reply["method"] == "ping" and type(reply.get("id")) in (str, int):
                    pong = {"jsonrpc": "2.0", "id": reply["id"], "result": {}}
                    worker.stdin.write(json.dumps(pong).encode() + b"\n")
                    await worker.stdin.drain()
                    continue
            if (
                type(reply.get("id")) is not int
                or reply["id"] != identifier
                or "method" in reply
                or "error" in reply
                or not isinstance(reply.get("result"), dict)
            ):
                raise RuntimeError("Serena rejected the MCP request")
            return reply["result"]
        raise RuntimeError("Serena closed the MCP session")

    try:
        protocol = "2025-03-26"
        initialized = await send(
            "initialize",
            {
                "protocolVersion": protocol,
                "capabilities": {},
                "clientInfo": {"name": "serena-task-rename", "version": "1"},
            },
            1,
        )
        capabilities = initialized.get("capabilities")
        if (
            initialized.get("protocolVersion") != protocol
            or not isinstance(capabilities, dict)
            or not isinstance(capabilities.get("tools"), dict)
        ):
            raise ValueError("Incompatible Serena handshake")
        await send("notifications/initialized")
        result = await send("tools/call", {"name": tool, "arguments": request}, 2)
        end = os.fstat(diagnostics.fileno()).st_size
        recent = os.pread(diagnostics.fileno(), 32768, max(0, end - 32768)).decode(errors="replace")
        if re.search(
            r"typescript_language_server:[^\n]*TypeScript (?:project|cross-file) indexing did not complete within",
            recent,
        ):
            raise SerenaUnavailable("TypeScript indexing did not complete")
        content = result.get("content")
        if (
            not isinstance(result.get("isError", False), bool)
            or not isinstance(content, list)
            or not all(
                isinstance(item, dict)
                and isinstance(item.get("type"), str)
                and (item["type"] != "text" or isinstance(item.get("text"), str))
                for item in content
            )
        ):
            raise ValueError("Invalid Serena tool result")
        if result.get("isError") is True:
            for item in content:
                if item["type"] != "text":
                    continue
                message = item.get("text", "")
                if "while the path is ignored" in message or "is ignored, not returning overview" in message:
                    raise SerenaUnavailable("language server excluded the file as ignored or unsupported")
            raise RuntimeError(f"Serena could not execute {tool}")
        return result
    finally:
        worker.stdin.close()
        try:
            await asyncio.wait_for(worker.wait(), 5)
        except TimeoutError:
            worker.kill()
            await worker.wait()
        finally:
            diagnostics.close()


def tracked_file(checkout, name):
    path = PurePosixPath(name)
    file = checkout / path
    if (
        path.is_absolute()
        or path.as_posix() != name
        or ".." in path.parts
        or file.resolve() != file
        or not file.is_file()
        or not git(checkout, "ls-files", "--error-unmatch", "--", f":(literal){name}")
    ):
        raise ValueError("Task paths must be exact tracked regular files")


def references(checkout, state, uvx, request):
    result = asyncio.run(
        asyncio.wait_for(
            call_serena(
                checkout,
                state,
                uvx,
                "find_referencing_symbols",
                {**request, "max_answer_chars": 12000},
            ),
            90,
        )
    )
    structured = result.get("structuredContent")
    if not isinstance(structured, dict) or not isinstance(structured.get("result"), str):
        raise ValueError("Serena returned malformed structured reference evidence")
    groups = json.loads(structured["result"])
    found = Counter()
    if not isinstance(groups, dict):
        raise ValueError("Serena did not return grouped call-site evidence")
    for path, kinds in groups.items():
        if not path.strip() or not isinstance(kinds, dict):
            raise ValueError("Serena returned malformed reference groups")
        for kind, rows in kinds.items():
            if (
                not kind.strip()
                or not isinstance(rows, list)
                or not all(
                    isinstance(row, dict) and isinstance(row.get("name_path"), str) and row["name_path"].strip()
                    for row in rows
                )
            ):
                raise ValueError("Serena returned malformed reference rows")
            found.update((path, kind, row["name_path"]) for row in rows)
    return found


def publish_fallback(root, path, languages, error, reason):
    suffix = PurePosixPath(path).suffix
    language = ",".join(languages) or f"auto ({suffix or 'no extension'})"
    if isinstance(error, SerenaUnavailable):
        label = f"{json.dumps(path)} ({json.dumps(language)})"
        reason = f"Serena {error} for {label[:140]}"
    elif isinstance(error, asyncio.TimeoutError):
        reason = f"Serena language-server request timed out for {json.dumps(path)[:120]} ({json.dumps(language)[:55]})"
    publisher = Path(__file__).with_name("workflow-fallback.py")
    subprocess.run(
        [
            sys.executable,
            publisher,
            "serena",
            "codebase_memory_or_rg",
            reason,
            "--workspace",
            root,
            "--file",
            path,
            "--language",
            language,
        ],
        check=True,
        stdout=sys.stderr,
        timeout=10,
    )
    return 75


def graph_preflight(binding_path, root, owned, source_path, symbol):
    binding = json.loads(binding_path.read_bytes())
    fields = ("binary", "statePath", "taskId", "checkpointId", "repoId", "checkout")
    if (
        not isinstance(binding, dict)
        or any(not isinstance(binding.get(key), str) or not binding[key] for key in (*fields, "node"))
        or Path(binding["checkout"]).resolve() != root
        or not all(Path(binding[key]).is_absolute() for key in ("node", "binary", "statePath"))
    ):
        raise ValueError("Graph binding must identify this checkout and its current checkpoint")
    if git(root, "status", "--porcelain", "--untracked-files=normal"):
        raise ValueError("Shared interface graph evidence requires a clean source checkout")
    query = Path(__file__).with_name("context-graph-query.ts")
    result = subprocess.run(
        [
            binding["node"],
            "--experimental-strip-types",
            query,
            *(binding[key] for key in fields),
            "impact",
            json.dumps({"paths": sorted(owned), "args": {"function_name": symbol, "code_path": source_path}}),
        ],
        cwd=root,
        capture_output=True,
        timeout=70,
    )
    if result.returncode == 75:
        sys.stderr.buffer.write(result.stdout)
        return False
    result.check_returncode()
    impact = json.loads(result.stdout)
    if impact.get("graphDefinition") != {"path": source_path, "symbol": symbol}:
        raise ValueError("Graph impact did not attest the shared interface")
    trace = impact["callPathsAndImpact"]["structuredContent"]
    if any(
        trace.get(f"{direction}_total_relation") != "eq" or type(trace.get(f"{direction}_total")) is not int
        for direction in ("callers", "callees")
    ):
        raise ValueError("Shared interface impact trace did not report complete indexed totals")
    print(
        f"Codebase Memory checked {source_path} {symbol}: "
        f"{trace['callers_total']} indexed callers, {trace['callees_total']} indexed callees within two hops.",
        file=sys.stderr,
    )
    return True


def checked_patch(checkout, command):
    diff_args = (
        "diff",
        "HEAD",
        "--binary",
        "--no-ext-diff",
        "--no-textconv",
        "--no-color",
        "--src-prefix=a/",
        "--dst-prefix=b/",
    )
    patch = git(checkout, *diff_args)
    if len(patch) > 512 * 1024:
        raise ValueError("Serena candidate patch exceeds the output limit")
    with tempfile.TemporaryFile() as diagnostics:
        status = subprocess.run(
            command, cwd=checkout, timeout=90, stdout=diagnostics, stderr=subprocess.STDOUT
        ).returncode
        if status:
            end = diagnostics.seek(0, os.SEEK_END)
            diagnostics.seek(max(0, end - 8192))
            if end > 8192:
                print("Validation failed. Showing the last 8192 bytes of diagnostics.", file=sys.stderr)
            sys.stderr.buffer.write(diagnostics.read())
            raise ValueError(f"Task validation exited {status}; candidate patch withheld")
    if git(checkout, *diff_args) != patch:
        raise ValueError("Task validation changed the tracked candidate patch")
    return patch


def verify_rename_bytes(checkout, paths, name_path, replacement):
    original = re.sub(r"\[\d+\]$", "", name_path.rsplit("/", 1)[-1])
    if not re.fullmatch(r"\w+", original) or original == replacement:
        raise ValueError("Native rename requires distinct original and replacement identifier tokens")
    if git(checkout, "diff", "HEAD", "--summary"):
        raise ValueError("Native rename changed file metadata")
    token_pattern = re.compile(r"\w+|[^\w]+")
    for path in paths:
        before = git(checkout, "cat-file", "--filters", f"HEAD:{path}").decode(errors="surrogateescape")
        after = (checkout / path).read_bytes().decode(errors="surrogateescape")
        original_tokens = (match.group() for match in token_pattern.finditer(before))
        edited_tokens = (match.group() for match in token_pattern.finditer(after))
        for pair in zip_longest(original_tokens, edited_tokens):
            if pair[0] != pair[1] and pair != (original, replacement):
                raise ValueError(f"Native rename changed bytes outside the requested identifier in {path}")


def record_invariant(checkout, declaration, owned, source, symbol):
    with declaration.open("rb") as stream:
        payload = stream.read(4097)
    if len(payload) > 4096:
        raise ValueError("Invariant declaration exceeds the input limit")

    def unique_fields(pairs):
        fields = dict(pairs)
        if len(fields) != len(pairs):
            raise ValueError("Invariant declaration contains duplicate fields")
        return fields

    value = json.loads(payload, object_pairs_hook=unique_fields)
    if not isinstance(value, dict) or set(value) != {"id", "document", "statement"}:
        raise ValueError("Invariant declaration requires id, document and statement")
    identifier, document, statement = (value[key] for key in ("id", "document", "statement"))
    if (
        not all(isinstance(item, str) for item in (identifier, document, statement))
        or not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", identifier)
        or len(identifier) > 64
        or document not in owned
        or document == source
        or not document.endswith(".md")
        or not 1 <= len(statement) <= 400
        or statement.strip() != statement
        or not statement.isprintable()
    ):
        raise ValueError("Invariant requires a stable ID, an owned Markdown document, and one printable statement")
    tracked_file(checkout, document)
    marker = f"<!-- serena-invariant:{identifier} -->"
    relative_source = quote(relpath(source, dirname(document) or "."), safe="/")
    entry = [marker, f"- {statement}", f"  Verified against [`{symbol}`]({relative_source}) by the task check."]
    target = checkout / document
    limit = 256 * 1024
    with target.open("rb") as stream:
        raw = stream.read(limit + 1)
    if len(raw) > limit:
        raise ValueError("Invariant document exceeds the edit limit")
    current = raw.decode("utf-8")
    lines = current.splitlines()
    positions = [index for index, line in enumerate(lines) if line == marker]
    if positions:
        if len(positions) == 1 and lines[positions[0] : positions[0] + len(entry)] == entry:
            return
        raise ValueError(f"Invariant {identifier} already has a different or duplicate record")
    newline = "\r\n" if "\r\n" in current else "\n"
    separator = "" if not current else newline if current.endswith("\n") else newline * 2
    updated = raw + (separator + newline.join(entry) + newline).encode()
    if len(updated) > limit:
        raise ValueError("Invariant document exceeds the edit limit")
    target.write_bytes(updated)


def reference_report(before, after, workspace, state, server):
    files_before = sorted({path for path, _, _ in before})
    files_after = sorted({path for path, _, _ in after})
    counts = {"referencesBefore": sum(before.values()), "referencesAfter": sum(after.values())}
    wide = max(counts.values()) > 8 or len(json.dumps([files_before, files_after])) > 2048
    if not wide:
        return {**counts, "referenceFilesBefore": files_before, "referenceFilesAfter": files_after}
    marker = "serenareferencesummary"
    preview = f"{marker}: {counts['referencesBefore']} before, {counts['referencesAfter']} after"
    rows = [f"## {marker}\n{preview}"]
    rows.extend(
        f"## {path}\n{kind} {name} | before {before[path, kind, name]} | after {after[path, kind, name]}"
        for path, kind, name in sorted(before.keys() | after.keys())
    )
    try:
        if server is None or not server.is_file():
            raise OSError("Context Mode server unavailable")
        [excerpt] = asyncio.run(
            asyncio.wait_for(
                index_and_search(
                    server.resolve(),
                    workspace,
                    state,
                    "serena-reference-evidence",
                    "\n\n".join(rows),
                    [marker],
                ),
                30,
            )
        )
        if preview not in excerpt:
            raise ValueError("Context Mode did not retrieve the reference summary")
        bounded = budget_excerpt(excerpt, 2048)
        if preview not in bounded["excerpt"]:
            bounded = {"excerpt": preview, "excerptLimited": True}
        evidence = announce_excerpt_limits({"route": "context_mode", **bounded}, 2048)
        return {**counts, "referenceEvidence": evidence}
    except (TimeoutError, OSError, RuntimeError, ValueError) as error:
        timed_out = isinstance(error, asyncio.TimeoutError)
        reason = (
            "Context Mode wide Serena reference query exceeded its 30-second deadline"
            if timed_out
            else "Context Mode could not retrieve wide Serena reference evidence"
        )
        banner = publish_context_fallback(workspace, reason)
        preview_paths = files_after[:8]
        while len(json.dumps(preview_paths)) > 1536:
            preview_paths.pop()
        evidence = announce_excerpt_limits(
            {
                "route": "bounded_read",
                "fileCountAfter": len(files_after),
                "preview": preview_paths,
                "fallbackBanner": banner,
                "excerptLimited": len(preview_paths) < len(files_after),
            },
            1536,
        )
        if timed_out:
            evidence.setdefault("notices", []).insert(0, {"kind": "context_timeout", "message": reason})
        return {**counts, "referenceEvidence": evidence}


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--workspace", type=Path, required=True)
    cli.add_argument("--base", required=True)
    cli.add_argument("--path", required=True)
    cli.add_argument("--symbol", required=True)
    operation = cli.add_mutually_exclusive_group(required=True)
    operation.add_argument("--new-name")
    operation.add_argument("--signature-patch", type=Path)
    cli.add_argument("--owned-path", action="append", required=True)
    cli.add_argument("--language-server", action="append", default=[])
    cli.add_argument("--ignore-path", action="append", default=[])
    cli.add_argument("--shared-interface", action="store_true")
    cli.add_argument("--graph-binding", type=Path)
    cli.add_argument("--record-invariant", type=Path)
    cli.add_argument("--context-mode-server", type=Path, default=DEFAULT_SERVER)
    cli.add_argument("--uvx", default="uvx")
    cli.add_argument(
        "--check",
        "--typecheck",
        dest="check",
        nargs=argparse.REMAINDER,
        required=True,
        help="Final arguments: command and arguments for the project syntax, type, or lint check",
    )
    args = cli.parse_args()
    if not args.check:
        cli.error("A task validation command is required")
    if args.record_invariant and not args.new_name:
        cli.error("Invariant records are exported with native rename patches")
    if (
        len(args.language_server) > 8
        or len(args.ignore_path) > 64
        or any(not re.fullmatch(r"[a-z][a-z0-9_]{0,39}", name) for name in args.language_server)
        or any(not 1 <= len(path) <= 240 or "\0" in path or "\n" in path for path in args.ignore_path)
        or (args.ignore_path and not args.language_server)
    ):
        cli.error("Index scoping requires explicit language-server IDs and bounded ignore patterns")
    root = args.workspace.resolve(strict=True)
    owned = set(args.owned_path)
    if (
        args.path not in owned
        or not re.fullmatch(r"[0-9a-f]{40}", args.base)
        or git(root, "rev-parse", "--verify", "HEAD").decode().strip() != args.base
        or not re.fullmatch(r"[^\s\x00]{1,200}", args.symbol)
        or (args.new_name is not None and not re.fullmatch(r"[^\W\d]\w{0,199}", args.new_name))
    ):
        raise ValueError("Rename requires the current base, an owned source file, and valid symbol names")
    if args.shared_interface and not args.graph_binding:
        raise ValueError("Shared interface edits require a guarded graph binding")
    if args.graph_binding and not graph_preflight(
        args.graph_binding, root, owned, args.path, args.symbol.rsplit("/", 1)[-1]
    ):
        return 75

    with tempfile.TemporaryDirectory(prefix="serena-rename-") as temp:
        checkout = Path(temp).resolve() / "checkout"
        git(
            root,
            "clone",
            "--quiet",
            "--no-local",
            "--depth=1",
            "--no-tags",
            "-c",
            "core.hooksPath=/dev/null",
            "--",
            str(root),
            str(checkout),
        )
        if git(checkout, "rev-parse", "HEAD").decode().strip() != args.base:
            raise ValueError("Source revision changed during checkout")
        for path in owned:
            tracked_file(checkout, path)
        request = {"relative_path": args.path, "name_path": args.symbol}
        state = Path(temp) / "state"
        configure_scope(state, args.language_server, args.ignore_path)
        try:
            if args.signature_patch:
                before = references(checkout, state, args.uvx, request)
            else:
                asyncio.run(
                    asyncio.wait_for(
                        call_serena(
                            checkout,
                            state,
                            args.uvx,
                            "rename_symbol",
                            {**request, "new_name": args.new_name},
                            mode="editing",
                        ),
                        90,
                    )
                )
        except (TimeoutError, OSError, RuntimeError, ValueError) as error:
            return publish_fallback(
                root,
                args.path,
                args.language_server,
                error,
                "Serena could not resolve pre-change call sites"
                if args.signature_patch
                else "Serena could not complete the task-scoped symbol rename",
            )
        if args.signature_patch:
            patch_path = args.signature_patch.resolve(strict=True)
            if not patch_path.is_file() or patch_path.stat().st_size > 512 * 1024:
                raise ValueError("Signature patch must be a regular file within the output limit")
            git(checkout, "apply", "--index", "--", str(patch_path))
        changed = git(checkout, "diff", "HEAD", "--no-renames", "--name-only", "-z").decode().split("\0")[:-1]
        if args.path not in changed or not set(changed) <= owned:
            raise ValueError("Serena rename did not stay within task ownership")
        for path in changed:
            tracked_file(checkout, path)
        if args.new_name:
            verify_rename_bytes(checkout, changed, args.symbol, args.new_name)
            if args.record_invariant:
                record_invariant(checkout, args.record_invariant, owned, args.path, args.new_name)
        git(
            checkout,
            "-c",
            "core.whitespace=blank-at-eol,blank-at-eof,space-before-tab,cr-at-eol",
            "diff",
            "--check",
            "HEAD",
        )
        if args.signature_patch:
            after_state = Path(temp) / "after"
            configure_scope(after_state, args.language_server, args.ignore_path)
            try:
                after = references(checkout, after_state, args.uvx, request)
            except (TimeoutError, OSError, RuntimeError, ValueError) as error:
                return publish_fallback(
                    root, args.path, args.language_server, error, "Serena could not resolve post-change call sites"
                )
            if before - after:
                raise ValueError("Signature patch lost previously indexed references")
            after_files = sorted({path for path, _, _ in after})
            for path in after_files:
                tracked_file(checkout, path)
        patch = checked_patch(checkout, args.check)
        if git(root, "rev-parse", "--verify", "HEAD").decode().strip() != args.base:
            raise ValueError("Source revision changed during verification")
        if args.signature_patch:
            evidence = reference_report(before, after, root, Path(temp) / "context", args.context_mode_server)
            print(json.dumps({"base": args.base, **evidence, "typecheck": "passed"}))
            return 0
        sys.stdout.buffer.write(patch)
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except (OSError, ValueError, subprocess.SubprocessError) as error:
        sys.exit(f"serena-task-rename: {error}")
