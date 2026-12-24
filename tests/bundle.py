"""Smoke-check the CI artifact without publishing or modifying the live feed."""
from hashlib import sha256
from pathlib import Path
from zipfile import ZipFile

version = next(line.partition('=')[2].strip() for line in Path('gradle.properties').read_text().splitlines()
               if line.partition('=')[0].strip() == 'version')
bundle = Path('patches/build/libs', f'patches-{version}.mpp')
with ZipFile(bundle) as archive:
    assert archive.testzip() is None
    manifest = archive.read('META-INF/MANIFEST.MF').decode().splitlines()
    assert 'Name: Amazon Accessibility' in manifest and 'Version: ' + version in manifest
    assert archive.read('classes.dex').startswith(b'dex\n')
    extension = archive.read('extensions/extension.mpe')
    assert extension.startswith(b'dex\n')
    for name in ('layout', 'share', 'simple'):
        script = Path('web', name + '.js').read_bytes()
        if name == 'simple':
            script += b'\n' + Path('web/browse.js').read_bytes()
        assert script + b'\0' in extension, f'Unexpected embedded {name} script'
print(bundle.name, sha256(bundle.read_bytes()).hexdigest())
