"""Exercise publication with temporary feeds, never the repository's live files."""
from contextlib import chdir
from hashlib import sha256
import json
from pathlib import Path
import runpy
import tempfile
import unittest

feed = runpy.run_path(str(Path(__file__).resolve().parents[1] / "scripts/feed.py"))


class TestFeed(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.enterContext(chdir(tmp.name))
        self.manifest = Path("patches-bundle.json")
        self.manifest.write_text('{"version":"0.6.9"}')
        self.gradle = Path("gradle.properties")
        self.gradle.write_text("other = true\nversion = 0.6.9\n")
        self.old = Path("patches-0.6.9.mpp")
        self.old.write_bytes(b"old")
        self.build = Path("patches/build/libs")
        self.build.mkdir(parents=True)
        self.candidate = self.build / "patches-0.6.10.mpp"
        self.candidate.write_bytes(b"tested")
        self.digest = sha256(b"tested").hexdigest()

    def test_publish_and_advance(self):
        self.assertEqual(feed["prepare"](), "0.6.10")
        self.assertEqual(self.gradle.read_text(), "other = true\nversion = 0.6.10\n")
        feed["stage"](self.digest)
        published = json.loads(self.manifest.read_text())
        self.assertEqual(published["version"], "0.6.10")
        self.assertEqual(published["download_url"],
                         "https://raw.githubusercontent.com/drewksparks/amazon-accessibility/main/patches-0.6.10.mpp")
        self.assertEqual(Path(self.candidate.name).read_bytes(), b"tested")
        self.assertEqual(self.old.read_bytes(), b"old")
        with self.assertRaises(ValueError):
            feed["stage"](self.digest)
        self.assertEqual(feed["prepare"](), "0.6.11")

    def test_explicit_upgrade(self):
        self.gradle.write_text("version = 0.7.0\n")
        self.assertEqual(feed["prepare"](), "0.7.0")

    def test_wrong_bytes_and_existing_path_leave_feed_alone(self):
        original = self.manifest.read_bytes()
        feed["prepare"]()
        with self.assertRaises(ValueError):
            feed["stage"](sha256(b"other").hexdigest())
        target = Path(self.candidate.name)
        self.assertFalse(target.exists())
        target.write_bytes(b"reserved")
        with self.assertRaises(FileExistsError):
            feed["stage"](self.digest)
        self.assertEqual(target.read_bytes(), b"reserved")
        self.assertEqual(self.manifest.read_bytes(), original)


if __name__ == "__main__":
    unittest.main()
