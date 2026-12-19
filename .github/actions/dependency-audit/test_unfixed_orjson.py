from pathlib import Path
from runpy import run_path
from unittest import TestCase

is_unfixed = run_path(str(Path(__file__).with_name("unfixed-orjson.py")))["is_unfixed"]
ADVISORY_ID = "PYSEC-2026-4406"


class UnfixedOrjsonTest(TestCase):
    def test_git_fix_does_not_count_as_a_pypi_release(self):
        package = {
            "package": {"ecosystem": "PyPI", "name": "orjson"},
            "ranges": [
                {"type": "GIT", "events": [{"introduced": "0"}, {"fixed": "a" * 40}]},
                {"type": "ECOSYSTEM", "events": [{"introduced": "3.10.6"}, {"last_affected": "3.13.0"}]},
            ],
        }
        advisory = {"id": ADVISORY_ID, "affected": [package]}

        self.assertTrue(is_unfixed(advisory, ADVISORY_ID))
        package["ranges"][1]["events"][-1] = {"fixed": "3.13.1"}
        self.assertFalse(is_unfixed(advisory, ADVISORY_ID))
        package["ranges"].pop()
        self.assertFalse(is_unfixed(advisory, ADVISORY_ID))
