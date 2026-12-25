"""Prepare the Gradle version and stage a tested Morphe bundle without pushing."""
import argparse
from datetime import datetime, timezone
from hashlib import sha256
import json
from pathlib import Path
import re

FEED = Path("patches-bundle.json")
GRADLE = Path("gradle.properties")
BASE = "https://raw.githubusercontent.com/drewksparks/amazon-accessibility/main/"
VERSION = re.compile(r"^version[ \t]*=[ \t]*(\S+)[ \t]*$", re.MULTILINE)


def parts(value):
    if not re.fullmatch(r"(?:0|[1-9][0-9]*)(?:\.(?:0|[1-9][0-9]*)){2}", value):
        raise ValueError(f"Invalid bundle version {value!r}")
    return tuple(map(int, value.split(".")))


def prepare():
    live = parts(json.loads(FEED.read_text())["version"])
    properties = GRADLE.read_text()
    configured, = VERSION.findall(properties)
    major, minor, patch = live
    version = configured if parts(configured) > live else f"{major}.{minor}.{patch + 1}"
    if Path(f"patches-{version}.mpp").exists():
        raise FileExistsError(f"Bundle {version} already exists")
    GRADLE.write_text(VERSION.sub(f"version = {version}", properties))
    return version


def stage(expected_sha):
    feed = json.loads(FEED.read_text())
    version, = VERSION.findall(GRADLE.read_text())
    if parts(version) <= parts(feed["version"]):
        raise ValueError("The candidate must be newer than the live feed")
    filename = f"patches-{version}.mpp"
    data = (Path("patches/build/libs") / filename).read_bytes()
    if sha256(data).hexdigest() != expected_sha:
        raise ValueError("Bundle differs from the verified build")
    # Never modify a URL already used by a previous version.
    with Path(filename).open("xb") as target:
        target.write(data)
    feed.update(
        version=version,
        created_at=datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S"),
        description="Latest tested Amazon Accessibility build. Send items to Drew and review the product details in Messages. Experimental US layouts.",
        download_url=BASE + filename,
    )
    FEED.write_text(json.dumps(feed, indent=2) + "\n")
    print(f"Staged {filename} ({expected_sha})")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("prepare")
    commands.add_parser("stage").add_argument("sha256")
    args = parser.parse_args()
    if args.command == "prepare":
        print(prepare())
    else:
        stage(args.sha256)
