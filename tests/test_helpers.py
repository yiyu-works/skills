#!/usr/bin/env python3
"""Tests for the 6 flagship skills, scripts, and templates."""
import importlib.util
import shutil
import subprocess
import sys
import tempfile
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
            ROOT / "skills/yiyu-saas-landing/scripts/audit-compliance.mjs",
            ROOT / "skills/yiyu-ai-ux/scripts/test-ux-stream.mjs",
            ROOT / "skills/yiyu-browser-qa/scripts/qa-audit.mjs",
        ]
        for script in scripts:
            proc = subprocess.run(["node", "--check", str(script)], capture_output=True, text=True)
            self.assertEqual(proc.returncode, 0, msg=f"{script}: {proc.stderr}")

    @unittest.skipUnless(shutil.which("node"), "node is required")
    def test_ai_ux_stream_unit_suite(self):
        proc = subprocess.run(
            ["node", str(ROOT / "skills/yiyu-ai-ux/scripts/test-ux-stream.mjs")],
            capture_output=True,
            text=True,
        )
        self.assertEqual(proc.returncode, 0, msg=proc.stdout + proc.stderr)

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

    @unittest.skipUnless(shutil.which("node"), "node is required")
    def test_saas_landing_templates_pass_compliance(self):
        proc = subprocess.run(
            [
                "node",
                str(ROOT / "skills/yiyu-saas-landing/scripts/audit-compliance.mjs"),
                str(ROOT / "skills/yiyu-saas-landing/templates"),
            ],
            capture_output=True,
            text=True,
        )
        self.assertEqual(proc.returncode, 0, msg=proc.stdout + proc.stderr)

    def test_cover_craft_optimize_covers(self):
        try:
            from PIL import Image
        except ImportError:
            self.skipTest("Pillow (PIL) is not installed")

        with tempfile.TemporaryDirectory() as tmp:
            tmp_path = Path(tmp)
            src = tmp_path / "hero.png"
            out_dir = tmp_path / "out"
            Image.new("RGB", (2400, 1260), color=(24, 34, 56)).save(src)

            proc = subprocess.run(
                [
                    sys.executable,
                    str(ROOT / "skills/yiyu-cover-craft/scripts/optimize-covers.py"),
                    "--input",
                    str(src),
                    "--out",
                    str(out_dir),
                    "--max-width",
                    "1200",
                ],
                capture_output=True,
                text=True,
            )
            self.assertEqual(proc.returncode, 0, msg=proc.stdout + proc.stderr)
            out_file = out_dir / "hero.webp"
            self.assertTrue(out_file.is_file())
            with Image.open(out_file) as img:
                self.assertLessEqual(img.width, 1200)
            self.assertEqual(out_file.stat().st_mode & 0o777, 0o644)


if __name__ == "__main__":
    unittest.main()
