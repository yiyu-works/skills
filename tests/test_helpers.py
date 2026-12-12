#!/usr/bin/env python3
"""Tests for the 2 flagship skills in this repository."""
import importlib.util
import shutil
import subprocess
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]


def load_validate_repo():
    spec = importlib.util.spec_from_file_location("validate_repo", ROOT / "scripts" / "validate_repo.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


class FlagshipSkillsTests(unittest.TestCase):
    def test_validate_repo_passes(self):
        mod = load_validate_repo()
        self.assertEqual(mod.validate(ROOT), [])

    @unittest.skipUnless(shutil.which("node"), "node is required")
    def test_node_scripts_syntax(self):
        scripts = [
            ROOT / "skills/yiyu-anti-slop/scripts/audit-slop.mjs",
        ]
        for script in scripts:
            proc = subprocess.run(["node", "--check", str(script)], capture_output=True, text=True)
            self.assertEqual(proc.returncode, 0, msg=f"{script}: {proc.stderr}")

    @unittest.skipUnless(shutil.which("node"), "node is required")
    def test_anti_slop_template_passes_audit(self):
        proc = subprocess.run(
            [
                "node",
                str(ROOT / "skills/yiyu-anti-slop/scripts/audit-slop.mjs"),
                str(ROOT / "skills/yiyu-anti-slop/templates/landing-editorial.html"),
            ],
            capture_output=True,
            text=True,
        )
        self.assertEqual(proc.returncode, 0, msg=proc.stdout + proc.stderr)


if __name__ == "__main__":
    unittest.main()
