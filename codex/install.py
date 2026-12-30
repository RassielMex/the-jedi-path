#!/usr/bin/env python3
"""Link this checkout's Codex edition without replacing existing configuration."""

import argparse
import os
from pathlib import Path
import sys


SKILLS = (
    "the-jedi-path",
    "the-force-trials",
    "disturbance-in-the-force",
    "transmit-to-coruscant",
)
AGENTS = ("palpatine", "yoda", "obiwan-padawan", "obiwan", "obiwan-master", "vader")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--skills-dir", type=Path, default=Path.home() / ".agents/skills")
    codex_home = Path(os.environ.get("CODEX_HOME", str(Path.home() / ".codex")))
    parser.add_argument("--agents-dir", type=Path, default=codex_home / "agents")
    parser.add_argument("--dry-run", action="store_true", help="check all paths without writing")
    args = parser.parse_args()
    edition = Path(__file__).resolve().parent
    links = [(edition / "skills" / name, args.skills_dir / name) for name in SKILLS]
    links += [(edition / "agents" / f"{name}.toml", args.agents_dir / f"{name}.toml") for name in AGENTS]
    missing = [str(source) for source, _ in links if not source.exists()]
    conflicts = [str(dest) for source, dest in links
                 if os.path.lexists(dest) and not (dest.is_symlink() and dest.resolve() == source)]
    if missing or conflicts:
        for path in missing:
            print(f"Missing source: {path}", file=sys.stderr)
        for path in conflicts:
            print(f"Conflict (preserved): {path}", file=sys.stderr)
        return 1
    for source, dest in links:
        if dest.is_symlink() and dest.resolve() == source:
            print(f"Already linked: {dest}")
            continue
        if args.dry_run:
            print(f"Would link: {dest} -> {source}")
            continue
        # symlink_to fails if another process creates the destination after preflight.
        # Any links already created remain valid and a later run can resume safely.
        try:
            dest.parent.mkdir(parents=True, exist_ok=True)
            dest.symlink_to(source, target_is_directory=source.is_dir())
        except OSError as error:
            print(f"Could not link {dest}: {error}. Earlier links may already be installed.", file=sys.stderr)
            return 1
        print(f"Linked: {dest} -> {source}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
