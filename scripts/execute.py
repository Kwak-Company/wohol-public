#!/usr/bin/env python3
"""Run a phase with isolated Claude Code CLI sessions and checked verification commands."""

import argparse
import json
import re
import shutil
import subprocess
import sys
import threading
from datetime import datetime, timezone
from pathlib import Path


ROOT = Path(__file__).resolve().parent.parent
PHASES = ROOT / "phases"
SLUG = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*\Z")
MAX_ATTEMPTS = 3
CLAUDE_SETTINGS = Path(__file__).resolve().parent / "claude-step-settings.json"


def stamp():
    return datetime.now(timezone.utc).astimezone().isoformat(timespec="seconds")


def read_json(path):
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path, value):
    path.write_text(json.dumps(value, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def run(args, *, input_text=None, capture=True):
    return subprocess.run(args, cwd=ROOT, input=input_text, text=True,
                          encoding="utf-8", errors="replace",
                          capture_output=capture, check=False)


def resolve_command(args):
    """Resolve the executable through PATH/PATHEXT so Windows finds pnpm.cmd and similar shims."""
    found = shutil.which(args[0])
    return [found, *args[1:]] if found else list(args)


def git(*args):
    result = run(["git", *args])
    if result.returncode:
        raise RuntimeError(result.stderr.strip() or f"git {' '.join(args)} 실패")
    return result.stdout.strip()


def validate(phase):
    if not SLUG.fullmatch(phase):
        raise ValueError("Phase 이름은 kebab-case여야 합니다")
    folder = PHASES / phase
    index_path = folder / "index.json"
    if not index_path.is_file():
        raise ValueError(f"Phase 인덱스가 없습니다: {index_path}")
    index = read_json(index_path)
    top = read_json(PHASES / "index.json")
    if index.get("phase") != phase or not any(p.get("dir") == phase for p in top.get("phases", [])):
        raise ValueError("Phase 인덱스와 전체 인덱스가 일치하지 않습니다")
    steps = index.get("steps")
    if not isinstance(steps, list) or not steps:
        raise ValueError("최소 한 개의 step이 필요합니다")
    for number, step in enumerate(steps):
        commands = step.get("verify")
        if (step.get("step") != number or not SLUG.fullmatch(step.get("name", ""))
                or step.get("status") not in {"pending", "completed", "error", "blocked"}
                or not (folder / f"step{number}.md").is_file()
                or not isinstance(commands, list) or not commands
                or any(not isinstance(cmd, list) or not cmd or
                       any(not isinstance(arg, str) or not arg for arg in cmd) for cmd in commands)):
            raise ValueError(f"step {number} 형식 또는 파일이 잘못됐습니다")
    return folder, index_path, index, top


def ensure_branch(branch):
    """Stop before writing status or committing if another session switched this worktree's branch."""
    current = git("branch", "--show-current")
    if current != branch:
        raise RuntimeError(f"작업 중 브랜치가 {branch}에서 {current or '(detached)'}(으)로 바뀌어 "
                           "상태 기록과 커밋 없이 중단합니다. 다른 세션이 같은 폴더를 쓰지 않게 "
                           "git worktree로 폴더를 나누세요")


def save_status(phase, index_path, index, top, status):
    write_json(index_path, index)
    for entry in top["phases"]:
        if entry["dir"] == phase:
            entry["status"] = status
            if status in {"completed", "error", "blocked"}:
                entry[{"completed": "completed_at", "error": "failed_at", "blocked": "blocked_at"}[status]] = stamp()
    write_json(PHASES / "index.json", top)


class StateWriter:
    """Overwrite phases/<phase>/state.json so progress can be checked while a step runs."""

    def __init__(self, path, phase):
        self.path = path
        self.state = {"phase": phase}

    def update(self, **fields):
        self.state.update(fields, updated_at=stamp())
        write_json(self.path, self.state)


def describe_tool(block):
    data = block.get("input") or {}
    for key in ("file_path", "command", "pattern", "url", "path", "description"):
        if data.get(key):
            return f"{block.get('name', 'tool')} {' '.join(str(data[key]).split())}"[:200]
    return str(block.get("name", "tool"))


def run_agent(args, prompt, progress_path, on_tool):
    """Run claude -p with stream-json output, log every event, and return (code, response, stderr)."""
    process = subprocess.Popen(args, cwd=ROOT, stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                               stderr=subprocess.PIPE, text=True, encoding="utf-8", errors="replace")
    errors = []
    reader = threading.Thread(target=lambda: errors.append(process.stderr.read()), daemon=True)
    reader.start()
    process.stdin.write(prompt)
    process.stdin.close()
    response = ""
    with progress_path.open("w", encoding="utf-8") as log:
        for line in process.stdout:
            log.write(line)
            log.flush()
            try:
                event = json.loads(line)
            except json.JSONDecodeError:
                continue
            if event.get("type") == "assistant":
                for block in (event.get("message") or {}).get("content") or []:
                    if isinstance(block, dict) and block.get("type") == "tool_use":
                        on_tool(describe_tool(block))
            elif event.get("type") == "result":
                response = event.get("result") or ""
    code = process.wait()
    reader.join()
    return code, response, "".join(errors)


def commit_paths(message, paths):
    if paths:
        git("add", "--", *paths)
    if run(["git", "diff", "--cached", "--quiet"]).returncode == 1:
        git("commit", "-m", message)


def changed_paths():
    # A clean initial tree is required. Capture precisely the paths generated by this step.
    result = run(["git", "status", "--porcelain", "-z", "--untracked-files=all"])
    if result.returncode:
        raise RuntimeError(result.stderr.strip())
    fields = result.stdout.split("\0")
    paths = []
    i = 0
    while i < len(fields) and fields[i]:
        field = fields[i]
        paths.append(field[3:])
        i += 1
        if field[:2].strip() in {"R", "C"}:
            paths.append(fields[i])
            i += 1
    return paths


def execute(phase, push=False):
    folder, index_path, index, top = validate(phase)
    if git("status", "--porcelain"):
        raise RuntimeError("실행 전 작업 트리가 깨끗해야 합니다")
    blocked = [s for s in index["steps"] if s["status"] in {"error", "blocked"}]
    if blocked:
        raise RuntimeError("error/blocked step의 원인을 해결하고 상태를 pending으로 변경하세요")
    claude_bin = shutil.which("claude")
    if not claude_bin:
        raise RuntimeError("Claude Code CLI(claude)를 PATH에서 찾을 수 없습니다")
    branch = f"feat-{phase}"
    current = git("branch", "--show-current")
    if current != branch:
        exists = run(["git", "show-ref", "--verify", "--quiet", f"refs/heads/{branch}"]).returncode == 0
        git("switch", branch) if exists else git("switch", "-c", branch)
    index.setdefault("created_at", stamp())
    state = StateWriter(folder / "state.json", phase)
    for step in index["steps"]:
        if step["status"] == "completed":
            continue
        number = step["step"]
        step["started_at"] = stamp()
        prior = "\n".join(f"- {s['name']}: {s.get('summary', '')}" for s in index["steps"][:number])
        instruction = (folder / f"step{number}.md").read_text(encoding="utf-8")
        feedback = ""
        for attempt in range(1, MAX_ATTEMPTS + 1):
            prompt = (f"프로젝트 AGENTS.md 및 관련 문서를 따르세요. 다음 step만 구현하세요. "
                      f"Phase 인덱스와 git commit은 실행기가 관리하므로 수정하거나 커밋하지 마세요. "
                      f"필수 외부 작업으로 막히면 최종 답변 첫 줄에 [HARNESS_BLOCKED] 사유를 적으세요.\n\n"
                      f"완료된 단계:\n{prior}\n\n현재 작업:\n{instruction}\n\n이전 실패:\n{feedback}")
            output = folder / f"step{number}-output.txt"
            output.unlink(missing_ok=True)
            command = [claude_bin, "-p", "--output-format", "stream-json", "--verbose",
                       "--permission-mode", "acceptEdits", "--no-session-persistence",
                       "--settings", str(CLAUDE_SETTINGS)]
            print(f"step {number} ({step['name']}), 시도 {attempt}/{MAX_ATTEMPTS}", flush=True)
            state.update(step=number, name=step["name"], attempt=attempt, max_attempts=MAX_ATTEMPTS,
                         stage="agent", step_started_at=step["started_at"], attempt_started_at=stamp(),
                         tool_calls=0, last_action=None, files_changed=[], verify_command=None)

            def on_tool(action):
                state.update(tool_calls=state.state["tool_calls"] + 1, last_action=action,
                             files_changed=sorted(changed_paths()))

            code, response, stderr = run_agent(command, prompt, folder / f"step{number}-progress.jsonl", on_tool)
            output.write_text(response, encoding="utf-8")
            if response.lstrip().startswith("[HARNESS_BLOCKED]"):
                step.update(status="blocked", blocked_at=stamp(), blocked_reason=response.lstrip().splitlines()[0])
                break
            if code:
                feedback = f"Claude Code CLI 종료 코드 {code}: {stderr[-1500:]}"
                continue
            failures = []
            for args in step["verify"]:
                state.update(stage="verify", verify_command=" ".join(args), files_changed=sorted(changed_paths()))
                try:
                    checked = run(resolve_command(args))
                except OSError as exc:
                    failures.append(f"{' '.join(args)} → 실행 실패: {exc}")
                    continue
                if checked.returncode:
                    failures.append(f"{' '.join(args)} → {checked.returncode}\n{(checked.stdout + checked.stderr)[-2000:]}")
            if failures:
                feedback = "\n".join(failures)
                continue
            step.update(status="completed", completed_at=stamp(),
                        summary=response.strip().splitlines()[0][:240] if response.strip() else step["name"])
            break
        else:
            step.update(status="error", failed_at=stamp(), error_message=feedback[:3000])
        status = step["status"]
        ensure_branch(branch)
        state.update(stage="committing", result=status, verify_command=None)
        # The worktree was clean before this step. Stage explicit changed paths, excluding status files.
        metadata = {str(index_path.relative_to(ROOT)).replace("\\", "/"),
                    "phases/index.json"}
        save_status(phase, index_path, index, top, status if status != "completed" else "pending")
        code_paths = [p for p in changed_paths() if p.replace("\\", "/") not in metadata
                      and not p.endswith(("-output.txt", "-progress.jsonl", "/state.json"))]
        commit_paths(f"[HARNESS] feat: {phase} 단계 {number} {step['name']} 구현", code_paths)
        commit_paths(f"[HARNESS] chore: {phase} 단계 {number} 실행 결과 기록",
                     list(metadata))
        state.update(stage="done" if status == "completed" else status)
        if status != "completed":
            raise RuntimeError(f"step {number} {status}: {step.get('error_message') or step.get('blocked_reason')}")
    ensure_branch(branch)
    save_status(phase, index_path, index, top, "completed")
    state.update(stage="phase-completed")
    commit_paths(f"[HARNESS] chore: {phase} 완료 상태 기록", ["phases/index.json", str(index_path.relative_to(ROOT))])
    if push:
        git("push", "-u", "origin", branch)
    print(f"Phase {phase} 완료 ({branch})")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("phase")
    parser.add_argument("--push", action="store_true")
    args = parser.parse_args()
    try:
        execute(args.phase, args.push)
    except (ValueError, RuntimeError, OSError) as exc:
        print(f"ERROR: {exc}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
