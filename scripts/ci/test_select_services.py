import os
import subprocess
from pathlib import Path
from runpy import run_path
from unittest import TestCase
from unittest.mock import patch

selector = run_path(str(Path(__file__).with_name("select-services.py")))


class ServiceSelectionTest(TestCase):
    def test_shared_changes_trigger_pr_checks_without_publishing_candidates(self):
        select = selector["select_services"]
        paths = [".github/workflows/_release.yml", "docker-compose.yml"]
        self.assertEqual(select(paths), list(selector["SERVICES"]))
        self.assertEqual(select(paths, publish=True), [])
        self.assertEqual(select([], publish=True), [])

    def test_publish_selects_only_changed_service_contexts(self):
        paths = ["frontend/package-lock.json", ".github/actions/audit/action.yml", "services/users-service/Dockerfile"]
        self.assertEqual(selector["select_services"](paths, publish=True), ["users-service", "frontend"])

    def test_missing_push_base_stops_publishing(self):
        with (
            patch.dict(os.environ, {"PUSH_BASE_SHA": "a" * 40}),
            patch.object(subprocess, "run", return_value=subprocess.CompletedProcess([], 1)),
            self.assertRaisesRegex(SystemExit, "push base .* is unavailable"),
        ):
            selector["changed_paths"](publish=True)
