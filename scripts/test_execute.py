"""Integration checks for phase validation and runner state transitions."""

import importlib.util
import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch


spec = importlib.util.spec_from_file_location("harness_execute", Path(__file__).with_name("execute.py"))
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)


class PhaseRunnerTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.root = Path(self.temp.name)
        self.phase_dir = self.root / "phases" / "demo"
        self.phase_dir.mkdir(parents=True)
        (self.root / ".gitignore").write_text(
            "phases/*/step*-output.txt\nphases/*/step*-progress.jsonl\nphases/*/state.json\n",
            encoding="utf-8")
        (self.phase_dir / "step0.md").write_text("Create feature.txt", encoding="utf-8")
        self.index_path = self.phase_dir / "index.json"
        self.top_path = self.root / "phases" / "index.json"
        self.top_path.write_text(json.dumps({"phases": [{"dir": "demo", "status": "pending"}]}), encoding="utf-8")
        self.write_index([[sys.executable, "-c", "import sys; sys.exit(0)"]])
        for args in (["git", "init", "-q"], ["git", "config", "user.name", "Test"],
                     ["git", "config", "user.email", "test@example.com"],
                     ["git", "add", "."], ["git", "commit", "-qm", "initial"]):
            subprocess.run(args, cwd=self.root, check=True, capture_output=True)
        for patcher in (patch.object(module, "ROOT", self.root),
                        patch.object(module, "PHASES", self.root / "phases"),
                        patch.object(module.shutil, "which", side_effect=self.fake_which)):
            patcher.start()
            self.addCleanup(patcher.stop)

    real_which = staticmethod(module.shutil.which)

    def fake_which(self, name):
        return "claude" if name == "claude" else self.real_which(name)

    def write_index(self, verify):
        self.index_path.write_text(json.dumps({"project": "test", "phase": "demo", "steps": [
            {"step": 0, "name": "feature", "status": "pending", "verify": verify}
        ]}), encoding="utf-8")

    def read_state(self):
        return json.loads((self.phase_dir / "state.json").read_text(encoding="utf-8"))

    def fake_agent(self, args, prompt, progress_path, on_tool):
        self.assertIn("-p", args)
        self.assertIn("--settings", args)
        self.assertEqual(args[args.index("--output-format") + 1], "stream-json")
        self.assertEqual(self.read_state()["stage"], "agent")
        (self.root / "feature.txt").write_text("done", encoding="utf-8")
        on_tool("Write feature.txt")
        state = self.read_state()
        self.assertEqual((state["last_action"], state["tool_calls"]), ("Write feature.txt", 1))
        self.assertIn("feature.txt", state["files_changed"])
        progress_path.write_text("{}\n", encoding="utf-8")
        return 0, "기능 생성 완료\n", ""

    def test_success_commits_code_and_status(self):
        with patch.object(module, "run_agent", side_effect=self.fake_agent):
            module.execute("demo")
        index = json.loads(self.index_path.read_text(encoding="utf-8"))
        top = json.loads(self.top_path.read_text(encoding="utf-8"))
        self.assertEqual(index["steps"][0]["status"], "completed")
        self.assertEqual(top["phases"][0]["status"], "completed")
        self.assertEqual(self.read_state()["stage"], "phase-completed")
        self.assertEqual(subprocess.run(["git", "status", "--porcelain"], cwd=self.root,
                                        capture_output=True, text=True).stdout, "")
        self.assertGreaterEqual(int(subprocess.run(["git", "rev-list", "--count", "HEAD"],
                                                    cwd=self.root, capture_output=True, text=True).stdout), 3)

    def test_verification_failure_is_error_after_three_attempts(self):
        self.write_index([[sys.executable, "-c", "import sys; sys.exit(7)"]])
        subprocess.run(["git", "add", "."], cwd=self.root, check=True)
        subprocess.run(["git", "commit", "-qm", "test case"], cwd=self.root, check=True)
        with patch.object(module, "run_agent", side_effect=self.fake_agent) as called:
            with self.assertRaisesRegex(RuntimeError, "error"):
                module.execute("demo")
        self.assertEqual(called.call_count, 3)
        state = self.read_state()
        self.assertEqual((state["stage"], state["attempt"], state["result"]), ("error", 3, "error"))
        index = json.loads(self.index_path.read_text(encoding="utf-8"))
        self.assertEqual(index["steps"][0]["status"], "error")
        self.assertIn("→ 7", index["steps"][0]["error_message"])

    def test_branch_switch_during_step_stops_without_commit(self):
        def switching_agent(args, prompt, progress_path, on_tool):
            subprocess.run(["git", "switch", "-qc", "other-work"], cwd=self.root, check=True)
            (self.root / "other.txt").write_text("someone else", encoding="utf-8")
            return 0, "done\n", ""

        with patch.object(module, "run_agent", side_effect=switching_agent):
            with self.assertRaisesRegex(RuntimeError, "브랜치"):
                module.execute("demo")
        log = subprocess.run(["git", "log", "--format=%s", "other-work"], cwd=self.root,
                             capture_output=True, text=True).stdout
        self.assertNotIn("HARNESS", log)
        self.assertIn("other.txt", subprocess.run(["git", "status", "--porcelain"], cwd=self.root,
                                                  capture_output=True, text=True).stdout)
        index = json.loads(self.index_path.read_text(encoding="utf-8"))
        self.assertEqual(index["steps"][0]["status"], "pending")

    def test_run_agent_logs_events_and_reports_tools(self):
        script = "\n".join([
            "import json, sys",
            "sys.stdin.read()",
            "print(json.dumps({'type': 'system', 'subtype': 'init'}))",
            "print(json.dumps({'type': 'assistant', 'message': {'content': ["
            "{'type': 'text', 'text': 'hi'},"
            "{'type': 'tool_use', 'name': 'Bash', 'input': {'command': 'pnpm   test'}}]}}))",
            "print('not json')",
            "print(json.dumps({'type': 'result', 'result': '완료 요약'}, ensure_ascii=False))",
        ])
        actions = []
        log = self.root / "progress.jsonl"
        code, response, _ = module.run_agent([sys.executable, "-X", "utf8", "-c", script],
                                             "prompt", log, actions.append)
        self.assertEqual((code, response, actions), (0, "완료 요약", ["Bash pnpm test"]))
        self.assertEqual(len(log.read_text(encoding="utf-8").splitlines()), 4)

    def test_missing_verify_executable_is_recorded_as_failure(self):
        self.write_index([["definitely-not-a-real-command-xyz"]])
        subprocess.run(["git", "add", "."], cwd=self.root, check=True)
        subprocess.run(["git", "commit", "-qm", "test case"], cwd=self.root, check=True)
        with patch.object(module.shutil, "which", side_effect=lambda name: "claude" if name == "claude" else None),                 patch.object(module, "run_agent", side_effect=self.fake_agent):
            with self.assertRaisesRegex(RuntimeError, "error"):
                module.execute("demo")
        index = json.loads(self.index_path.read_text(encoding="utf-8"))
        self.assertIn("실행 실패", index["steps"][0]["error_message"])

    def test_resolve_command_uses_path_lookup(self):
        with patch.object(module.shutil, "which", return_value=r"C:\tools\pnpm.CMD"):
            self.assertEqual(module.resolve_command(["pnpm", "lint"]), [r"C:\tools\pnpm.CMD", "lint"])

    def test_invalid_verify_is_rejected_before_branch_creation(self):
        self.write_index(["echo test"])
        with self.assertRaisesRegex(ValueError, "step 0"):
            module.validate("demo")


if __name__ == "__main__":
    unittest.main()
