"""Exercise both RTK bridges using isolated homes and local transport fixtures."""

import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

CONTROL = Path(__file__).resolve().parents[1]
PRESENTER = CONTROL / "rtk-present.py"
COLLECTOR = CONTROL.parent / "bin/collect-opencode-rtk-cloud.sh"
RAW = b"modified: fixture.ts\n" * 150


class BridgeTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory(prefix="private fixture ")
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name).resolve()
        self.env = {
            "HOME": str(self.root),
            "PATH": str(self.root) + os.pathsep + os.environ["PATH"],
            "TMPDIR": str(self.root),
        }
        self.store = self.root / "store"
        self.filter = self.script("rtk", 'touch filtered; cat >/dev/null; printf "short\\n"')
        self.reader = self.script(
            "reader",
            """
case "$2" in
  --lookback-hours) printf '%s' "$3" > omen; exit "${OMEN_STATUS:-0}" ;;
  --paperclip-batch) cat > received; exit "${SINK_STATUS:-0}" ;;
  *) exit 99 ;;
esac
""",
        )
        self.script(
            "ssh",
            """
printf '%s' "$*" > remote
cat payload
exit "${SSH_STATUS:-0}"
""",
        )

    def script(self, name, body):
        path = self.root / name
        path.write_text("#!/bin/sh\n" + body + "\n")
        path.chmod(0o700)
        return path

    def run_local(self, *args, **env):
        return subprocess.run(args, cwd=self.root, env={**self.env, **env}, input=RAW, capture_output=True, timeout=10)

    def test_reject_ambiguous_or_private_arguments_before_filtering(self):
        base = ["--rtk", self.filter, "--store", self.store]
        for flags in [
            [*base, "--rtk", self.filter],
            [*base, "--store", self.store],
            ["--rt", self.filter, "--store", self.store],
            ["--rtk", self.filter, "--sto", self.store],
            ["--rtk", "", "--store", self.store],
            ["--rtk", self.filter, "--store", " "],
            ["--rtk", "rtk", "--store", self.store],
            ["--rtk", self.filter, "--store", "relative"],
            [*base, "--PRIVATE_FIXTURE"],
            [*base, "PRIVATE_FIXTURE"],
        ]:
            with self.subTest(flags=flags):
                result = self.run_local(sys.executable, "-B", PRESENTER, *flags, "--", "git status")
                self.assertEqual(result.returncode, 2)
                self.assertNotIn(b"PRIVATE_FIXTURE", result.stderr)
                self.assertNotIn(str(self.root).encode(), result.stderr)
                self.assertEqual(result.stdout, b"")
                self.assertFalse(self.store.exists())
                self.assertFalse((self.root / "filtered").exists())

    def test_option_like_command_is_data(self):
        for command, code in [
            ("--store", 10),
            ("git status --porcelain", 14),
            ("", 2),
            (" " * 5, 2),
            ("x" * 4096, 10),
            ("x" * 4097, 2),
        ]:
            result = self.run_local(
                sys.executable, "-B", PRESENTER, "--rtk", self.filter, "--store", self.store, "--", command
            )
            self.assertEqual(result.returncode, code)
            self.assertEqual(result.stdout, b"")
        self.assertFalse(self.store.exists())

    def test_bundled_profile_ignores_ambient_python_modules(self):
        (self.root / "sitecustomize.py").write_text(
            "import os, pathlib\npathlib.Path(os.environ['HOME'], 'ambient').touch()\n"
        )
        profile = (CONTROL / "rtk-opencode-profile.mjs").as_uri()
        code = """
const hook = (await (await import(process.argv[1])).default.server())['tool.execute.after'];
const output = {output:'modified: fixture.ts\\n'.repeat(150),metadata:{exit:0,truncated:false}};
await hook({tool:'bash',args:{command:'git status'}}, output);
console.log(JSON.stringify(output));
"""
        result = self.run_local("node", "--input-type=module", "-e", code, profile, PYTHONPATH=str(self.root))
        self.assertEqual(result.returncode, 0, result.stderr)
        value = json.loads(result.stdout)
        self.assertEqual(value["metadata"]["emdashRtk"]["classification"], "filtered")
        reference = value["output"].split("Raw output artifact: ")[1].strip()
        store = json.loads(value["output"].split("Recovery store: ")[1].splitlines()[0])
        self.assertTrue(Path(store).is_relative_to(self.root))
        self.assertEqual((Path(store) / reference).read_bytes(), RAW)
        self.assertFalse((self.root / "ambient").exists())

    def collect(self, *hours, data=b"{}", **env):
        (self.root / "payload").write_bytes(data)
        return self.run_local("/bin/bash", COLLECTOR, self.reader, "/tmp/fixture.py", *hours, **env)

    def test_collector_validates_both_sources_before_work(self):
        for args in [
            (),
            ("1",),
            ("1", "2", "3"),
            ("0", "1"),
            ("2", "169"),
            ("169", "3"),
            ("1", "0"),
            ("1", "9" * 100),
            ("PRIVATE_FIXTURE", "1"),
            ("1", "1+1"),
        ]:
            with self.subTest(args=args):
                result = self.collect(*args)
                self.assertEqual(result.returncode, 2)
                self.assertNotIn(b"PRIVATE_FIXTURE", result.stderr)
                self.assertFalse((self.root / "omen").exists())
                self.assertFalse((self.root / "remote").exists())

    def test_failed_or_oversized_transfer_never_reaches_receiver(self):
        for data, status in [(b"{}", "7"), (b"a" * 262145, "0"), (b"", "0")]:
            with self.subTest(size=len(data)):
                before = set(self.root.iterdir())
                result = self.collect("1", "168", data=data, SSH_STATUS=status)
                self.assertNotEqual(result.returncode, 0)
                self.assertFalse((self.root / "received").exists())
                self.assertLessEqual({p.name for p in set(self.root.iterdir()) - before}, {"payload", "omen", "remote"})

    def test_successful_bytes_and_independent_failure_statuses(self):
        data = b"a\x00" * 131072
        for first, second, expected in [("0", "0", 0), ("6", "0", 6), ("0", "8", 8)]:
            result = self.collect("168", "1", data=data, OMEN_STATUS=first, SINK_STATUS=second)
            self.assertEqual(result.returncode, expected, result.stderr)
            self.assertEqual((self.root / "received").read_bytes(), data)
            self.assertEqual((self.root / "omen").read_text(), "168")
            self.assertTrue((self.root / "remote").read_text().endswith("--lookback-hours 1"))
            self.assertEqual(list(self.root.glob("rtk-batch.*")), [])

    def test_invalid_runtime_and_remote_path_do_not_start_either_reader(self):
        for binary, reader in [
            ("relative", "/tmp/fixture.py"),
            (self.root, "/tmp/fixture.py"),
            (self.reader, "relative"),
            (self.reader, "/tmp/PRIVATE_FIXTURE;echo bad"),
        ]:
            with self.subTest(binary=binary, reader=reader):
                result = self.run_local("/bin/bash", COLLECTOR, binary, reader, "1", "1")
                self.assertEqual(result.returncode, 2)
                self.assertNotIn(b"PRIVATE_FIXTURE", result.stderr)
                self.assertFalse((self.root / "omen").exists())
                self.assertFalse((self.root / "remote").exists())
