"""Check the deployment classifier through its Git commit interface."""

import subprocess
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).resolve().parents[1] / ".github/scripts/detect-changes.sh"


class DetectChangesTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.repo = Path(self.temp.name)
        self.git("init", "-q")
        self.git("config", "user.name", "Test")
        self.git("config", "user.email", "test@example.com")
        self.commit({"seed.txt": "seed"})

    def git(self, *args):
        result = subprocess.run(
            ["git", *args], cwd=self.repo, capture_output=True, text=True, check=True
        )
        return result.stdout.strip()

    def commit(self, files):
        for name, content in files.items():
            path = self.repo / name
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_text(content, encoding="utf-8")
        self.git("add", "-A")
        self.git("commit", "-qm", "fixture")
        return self.git("rev-parse", "HEAD")

    def classify(self, files):
        before = self.git("rev-parse", "HEAD")
        after = self.commit(files)
        result = subprocess.run(
            ["bash", str(SCRIPT), before, after],
            cwd=self.repo,
            capture_output=True,
            text=True,
            check=True,
        )
        return dict(line.split("=", 1) for line in result.stdout.splitlines())

    def test_markdown_only_does_not_select_an_app(self):
        output = self.classify(
            {
                "apps/api/AGENTS.md": "API guide",
                "apps/web/README.md": "Web guide",
                "phases/first-release-foundation/step4.md": "Harness guide",
            }
        )
        self.assertEqual(output["services"], "[]")
        self.assertEqual(output["proxy"], "false")
        self.assertEqual(output["infra"], "false")

    def test_guide_markdown_selects_web(self):
        output = self.classify({"apps/web/content/guides/example.md": "guide"})
        self.assertEqual(output["services"], '["web"]')

    def test_code_and_markdown_still_select_the_changed_app(self):
        output = self.classify(
            {"apps/api/AGENTS.md": "API guide", "apps/api/src/main.ts": "app code"}
        )
        self.assertEqual(output["services"], '["api"]')

    def test_web_code_still_selects_web(self):
        output = self.classify({"apps/web/app/page.tsx": "page code"})
        self.assertEqual(output["services"], '["web"]')


if __name__ == "__main__":
    unittest.main()
