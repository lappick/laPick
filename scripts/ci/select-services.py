"""Select services from a PR merge or a main branch push."""

import argparse
import json
import os
import subprocess

SERVICES = {
    "scraper-service": "services/scraper-service/",
    "catalog-service": "services/catalog-service/",
    "ai-recommender-service": "services/ai-recommender-service/",
    "users-service": "services/users-service/",
    "frontend": "frontend/",
    "notifications-service": "services/notifications-service/",
}


def select_services(paths, *, publish=False):
    selected = set()
    for path in paths:
        service = next(
            (
                name
                for name, directory in SERVICES.items()
                if path.startswith(directory)
            ),
            None,
        )
        if service is not None:
            selected.add(service)
        elif not publish:
            return list(SERVICES)
    if not selected and not publish:
        return list(SERVICES)
    return [service for service in SERVICES if service in selected]


def changed_paths(*, publish=False):
    base = os.environ.get("PUSH_BASE_SHA", "HEAD^1")
    if base != "HEAD^1":
        # New branches or force pushes may lack the previous commit locally.
        previous = subprocess.run(
            ["git", "cat-file", "-e", f"{base}^{{commit}}"],
            check=False,
            stderr=subprocess.DEVNULL,
        )
        if previous.returncode != 0:
            if publish:
                raise SystemExit(f"Cannot select services to publish because push base {base} is unavailable")
            return []
    changes = subprocess.check_output(
        ["git", "diff", "--no-renames", "--name-only", "-z", base, "HEAD", "--"]
    )
    return [os.fsdecode(path) for path in changes.split(b"\0") if path]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--publish", action="store_true", help="Select only changed service build contexts")
    args = parser.parse_args()
    services = select_services(changed_paths(publish=args.publish), publish=args.publish)
    print("Selected services:", ", ".join(services))
    with open(os.environ["GITHUB_OUTPUT"], "a", encoding="utf-8") as output:
        print(f"services={json.dumps(services)}", file=output)


if __name__ == "__main__":
    main()
