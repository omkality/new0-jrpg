"""Exercise the preview CLI without Docker, Telegram or a local .env."""

import hashlib
import io
import sys
import unittest
from contextlib import redirect_stderr, redirect_stdout
from pathlib import Path
from subprocess import CompletedProcess
from tempfile import TemporaryDirectory
from unittest.mock import patch

if __package__:
    from . import preview
else:
    import preview

BASE = "https://preview-test.trycloudflare.com"
VERSION = "aB_4-12"
ASSET = f"/assets/index-{VERSION}.js"
INDEX = f'<script type="module" src="{ASSET}"></script>'
SCRIPT = b"const valid = true;"


class PreviewTests(unittest.TestCase):
    def setUp(self):
        root = TemporaryDirectory()
        self.addCleanup(root.cleanup)
        self.index = INDEX
        self.script = SCRIPT
        self.bound = []
        self.calls = []
        for change in (
            patch.object(preview, "ROOT", Path(root.name)),
            patch.object(preview, "local_settings", return_value={"TELEGRAM_BOT_TOKEN": "private-marker"}),
            patch.object(preview.subprocess, "run", self.compose),
            patch.object(preview.urllib.request, "urlopen", self.open_url),
        ):
            change.start()
            self.addCleanup(change.stop)

    def compose(self, cmd, **kwargs):
        self.assertNotIn("private-marker", " ".join(cmd))
        if cmd[-3:] == ["logs", "--no-log-prefix", "tunnel"]:
            output = BASE
        elif cmd[-3:] == ["web", "cat", "/usr/share/nginx/html/index.html"]:
            output = INDEX
        elif cmd[-3:] == ["web", "sha256sum", "/usr/share/nginx/html" + ASSET]:
            output = hashlib.sha256(SCRIPT).hexdigest() + "  " + ASSET
        elif cmd[-3:-1] == ["app.configure_bot", "--url"]:
            self.bound.append(cmd[-1])
            output = ""
        else:
            self.fail(f"Unexpected Compose command {cmd}")
        return CompletedProcess(cmd, 0, stdout=output, stderr="")

    def open_url(self, url, timeout):
        self.calls.append(url)
        body = {BASE + "/api/health": b"{}", BASE + "/": self.index.encode(), BASE + ASSET: self.script}
        response = io.BytesIO(body[url])
        response.status = 200
        response.geturl = lambda: url
        return response

    def invoke(self, *args):
        output = io.StringIO()
        with patch.object(sys, "argv", ["preview.py", *args]), redirect_stdout(output), redirect_stderr(output):
            preview.main()
        self.assertNotIn("private-marker", output.getvalue())
        return output.getvalue().strip()

    def test_links_and_bot_button(self):
        for flags, query in [
            ([], ""),
            (["--chapter", "forest"], "chapter=forest"),
            (["--chapter", "forest", "--autoplay"], "chapter=forest&check=1"),
            (["--castle"], "chapter=forest&check=castle"),
            (["--castle", "--autoplay"], "chapter=forest&check=castle"),
            (["--chapter", "forest", "--castle"], "chapter=forest&check=castle"),
            (["--chapter", "forest", "--autoplay", "--castle"], "chapter=forest&check=castle"),
        ]:
            with self.subTest(flags=flags):
                self.bound.clear()
                self.calls.clear()
                self.assertEqual(self.invoke("url", *flags), f"{BASE}/?{query}" if query else BASE)
                self.assertEqual(self.calls, [BASE + "/api/health"])
                self.assertEqual(self.bound, [])
                self.invoke("bind", *flags)
                self.assertEqual(self.bound, [f"{BASE}/?{query or 'check=1'}&v={VERSION}"])

    def test_rejects_unsupported_flags_before_compose(self):
        for action in ("start", "status", "stop", "report"):
            with self.subTest(action=action), self.assertRaises(SystemExit):
                self.invoke(action, "--castle")
        with self.assertRaises(SystemExit):
            self.invoke("url", "--autoplay")
        self.assertEqual(self.calls, [])

    def test_unknown_stale_or_ambiguous_entry_never_reaches_bot(self):
        for html in ("<html></html>", INDEX.replace(VERSION, "old"), INDEX + INDEX):
            with self.subTest(html=html), self.assertRaises(SystemExit):
                self.index = html
                self.invoke("bind", "--castle")
        self.assertEqual(self.bound, [])

    def test_matching_name_with_wrong_content_never_reaches_bot(self):
        self.script = INDEX.encode()
        with self.assertRaises(SystemExit):
            self.invoke("bind", "--chapter", "forest")
        self.assertEqual(self.bound, [])


if __name__ == "__main__":
    unittest.main()
