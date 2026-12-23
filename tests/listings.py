"""Offline Amazon-like fixture. No account, device, or actual messaging."""
from playwright.sync_api import sync_playwright
from pathlib import Path

layout, share = [Path('web/' + name + '.js').read_text() for name in ('layout','share')]
fixture = """
<style>html{font-size:32px} h2,#productTitle{height:20px;white-space:nowrap;overflow:hidden}</style>
<section data-component-type="s-search-result" data-asin="B000000001"><h2>Very long example listing with a verylongunbrokenwordfortesting</h2></section>
<div id="title_feature_div"><div id="productTitle">Very long product name for a narrow screen</div></div>
"""
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.route('**/*', lambda route: route.fulfill(content_type="text/html",body=fixture))
    for width in (280, 320, 412):
        page.set_viewport_size(dict(width=width,height=800))
        page.goto('https://www.amazon.com/dp/B000000002?ref=test')
        page.add_script_tag(content=layout)
        page.add_script_tag(content=layout)
        assert page.locator('#family-layout').count() == 1
        assert page.evaluate('() => document.documentElement.scrollWidth <= innerWidth')
        for selector in ('h2','#productTitle'):
            assert page.locator(selector).evaluate('e => e.offsetHeight > 40 && e.scrollHeight <= e.clientHeight')
        assert page.evaluate(share.rstrip().rstrip(';'))
        assert not page.evaluate(share.rstrip().rstrip(';'))
        page.evaluate("""() => {
          const channel = new MessageChannel();
          window.ids = [];
          channel.port1.onmessage = e => ids.push(e.data);
          dispatchEvent(new MessageEvent('message',{data:'family-port-v1',ports:[channel.port2]}));
        }""")
        buttons = page.locator('.family-share')
        assert buttons.count() == 2
        buttons.first.evaluate('e => e.click()')
        buttons.first.click()
        buttons.last.click()
        page.evaluate("""() => {
          const card = document.querySelector('section');
          card.dataset.asin = 'B000000003';
          document.body.insertAdjacentHTML('beforeend','<section data-component-type="s-search-result" data-asin="B000000004"></section>');
        }""")
        buttons.first.click()
        buttons.nth(2).click(timeout=2500)
        page.wait_for_function('ids.length >= 4',timeout=2000)
        assert page.evaluate('ids') == ['B000000001','B000000002','B000000003','B000000004']
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        print(width, 'px passed')
    page.goto('https://www.amazon.com.example.org/dp/B000000002')
    assert not page.evaluate(share.rstrip().rstrip(';'))
    page.add_script_tag(content=layout)
    assert not page.locator('#family-layout').count()
    print('Origin check passed')
    browser.close()
