"""Run the Java filter's actual WebView script against synthetic ad slots."""
from pathlib import Path
import json
import re
from playwright.sync_api import sync_playwright

src = next(Path('extensions').rglob('ShoppingAdsFilter.java')).read_text()
def literals(block):
    block = re.sub(r"(?m)^\s*//.*$", "", block)
    return [json.loads(v) for v in re.findall(r'"(?:[^"\\]|\\.)*"',block)]
selectors = src.split('AMAZON_SPONSORED = {',1)[1].split('};',1)[0]
joined = json.dumps(','.join(literals(selectors)))
code = src.split('HIDE_AMAZON_SPONSORED = ',1)[1].split('private static String jsString',1)[0]
prefix,suffix = code.split('jsString(android.text.TextUtils.join(",", AMAZON_SPONSORED))')
script = ''.join(literals(prefix))+joined+''.join(literals(suffix))
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.set_default_timeout(4000)
    page.route('**/*',lambda r:r.fulfill(content_type='text/html',body='<main></main>'))
    page.goto('https://www.amazon.com/s?k=sample')
    page.set_content("""
       <main style="font-size:32px"><p>Products</p>
         <div id="old"><div class="s-result-item AdHolder">Sponsored</div></div>
         <div id="mixed"><div class="s-result-item AdHolder">Ad</div><p>Original listing</p></div>
       </main>
    """)
    page.add_script_tag(content=script)
    page.add_script_tag(content=script)
    assert page.locator('#msp-hide-sponsored').count() == 1
    assert not page.locator('#old').is_visible() and page.locator('#mixed p').is_visible()
    page.set_viewport_size(dict(width=260, height=800))
    page.locator('main').evaluate("m=>m.insertAdjacentHTML('afterend','<p id=next>Next result</p>')")
    before = page.locator('#next').bounding_box()['y']
    page.locator('main').evaluate("""m=>m.insertAdjacentHTML('beforeend',
      '<section id="new" style="min-height:90px"><article class="s-result-item"><span class="puis-sponsored-label-text">Ad</span></article></section>')""")
    page.locator('#new').wait_for(state='hidden')
    assert page.locator('#next').bounding_box()['y'] == before
    page.locator('#new').evaluate("box=>box.innerHTML='<p>Reused slot</p>'")
    page.locator('#new p').wait_for()
    assert page.locator('#next').bounding_box()['y'] > before
    assert page.locator('#mixed p').is_visible()
    page.locator('#old div').evaluate("e=>e.classList.remove('AdHolder')")
    page.locator('#old div').wait_for()
    page.locator('#old div').evaluate("e=>e.classList.add('AdHolder')")
    page.locator('#old').wait_for(state='hidden')
    page.goto('https://www.amazon.com.example.org/')
    page.add_script_tag(content=script)
    assert not page.locator('#msp-hide-sponsored').count()
    print('Initial ad, late ad, mixed and recycled container checks passed')
    browser.close()
