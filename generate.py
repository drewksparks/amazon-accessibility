"""Embed the tested scripts in the Android extension before building."""
import json
from pathlib import Path
root = Path(__file__).resolve().parent
target = next((root / 'extensions').rglob('ShoppingAdsFilter.java')).with_name('Scripts.java')
with target.open('w') as out:
    print('package semicoloncolonel.mobilestream.extension.shared.misc;\n\nfinal class Scripts {', file=out)
    for name in ('layout', 'share', 'simple'):
        js = (root / 'web' / (name + '.js')).read_text()
        if name == 'simple':
            js += '\n' + (root / 'web' / 'browse.js').read_text()
        print(f'    static final String {name.upper()} = {json.dumps(js)};', file=out)
    print('}', file=out)
