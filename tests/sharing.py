"""Synthetic price, carousel, recycled controls and sticky product fixtures."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

scripts = [Path('web', n + '.js').read_text() for n in ('layout', 'simple', 'browse', 'share')]
styles = """<!doctype html><meta charset="utf-8"><style>
html {font:32px sans-serif;overflow-wrap:anywhere}
.a-price-decimal {position:absolute;opacity:0;display:none}
.a-price-fraction {position:relative;top:-10px}
.a-offscreen {position:absolute;left:-10000px}
.a-carousel {padding:0;display:flex;overflow:auto}
.a-carousel-card {flex:0 0 70%;min-width:0}
</style>"""
split = '<span class="a-price"><span class="a-price-symbol">$</span><span class="a-price-whole">12</span><span class="a-price-fraction">09</span></span>'
explicit = split.replace('12</span>', '12<span class="a-price-decimal">.</span></span>')
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport=dict(width=260, height=670), has_touch=True)
    page.set_default_timeout(4000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('**/*', lambda r: r.fulfill(content_type='text/html', body=html))

    def load(path, body):
        global html
        html = styles + body
        page.goto('https://www.amazon.com' + path)
        for script in scripts:
            page.add_script_tag(content=script)
        page.evaluate("""()=>{
          window.messages=[]; window.added=0;
          const c = new MessageChannel();
          window.nativePort = c.port1;
          nativePort.onmessage=e=>messages.push(e.data);
          window.familySharePending('family-port-1');
          dispatchEvent(new MessageEvent('message',{data:'family-port-1',ports:[c.port2]}));
          nativePort.postMessage('6\\nDrew');
        }""")
        page.wait_for_function("messages[0]==='ready'")
        page.evaluate('messages.length=0')

    def settle():
        page.evaluate('async()=>{for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)}')

    def draft(button):
        page.evaluate('messages.length=0')
        button.tap()
        page.wait_for_function('messages.length>0')
        return json.loads(page.evaluate('messages[0]'))['items'][0]

    load('/s?k=test', f"""
      <article data-component-type="s-search-result" data-asin="B000000001">
        <h2><a href="/dp/B000000001">Example</a></h2>{explicit}</article>
      <article class="s-result-item" data-asin="B000000002"><h2>Only a title</h2></article>
      <ul class="a-carousel">
        <li class="a-carousel-card"><a href="/gp/aw/d/B000000003"><h2>Third</h2>{split}</a></li>
        <li class="a-carousel-card"><section data-asin="B000000004">
          <h2>Fourth</h2>{split}<button>Add to cart</button></section></li>
        <li class="a-carousel-card"><a href="/dp/B000000005">One</a><a href="/dp/B000000006">Two</a></li>
        <li class="a-carousel-card"><a href="https://www.amazon.com.example.org/dp/B000000007">Wrong origin</a></li>
      </ul>
      <section data-cy="product-card"><a id="late"><h2>Late link</h2></a></section>
      <div id="prices">{split.replace("12</span>", "12.</span>")}{split.replace('09','0')}
        <span class="a-price">$12.09</span><span class="a-price">$1209</span></div>""")
    send = page.get_by_role('button', name='Send to Drew', exact=True)
    assert send.count() == 4 and not page.locator('a .family-share').count()
    assert not page.get_by_text('Add to cart', exact=True).is_visible()
    assert page.locator('article .a-price,li .a-price').all_inner_texts() == ['$12.09']*3
    assert page.locator('#prices .a-price').all_inner_texts() == ['$12.09', '$12.0', '$12.09', '$1209']
    partial = page.locator('#prices .a-price').nth(1)
    partial.locator('.a-price-fraction').evaluate("el=>el.firstChild.data='05'")
    assert partial.inner_text() == '$12.05'
    assert page.locator('.a-price-decimal').evaluate('el=>getComputedStyle(el).opacity==="1" && el.offsetWidth>0')
    for width in (260, 280, 320, 344, 412):
        page.set_viewport_size(dict(width=width, height=670))
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert send.evaluate_all('buttons=>buttons.every(b=>b.scrollWidth<=b.clientWidth && b.offsetHeight>=48)')
    assert draft(send.first)['price'] == '$12.09'
    assert draft(send.nth(2)) == dict(name='Third', id='B000000003', price='$12.09', qty='1', options='')
    assert draft(send.nth(3))['id'] == 'B000000004'
    page.locator('#late').evaluate("el=>el.href='/gp/product/B000000008'")
    send.nth(4).wait_for()
    assert draft(send.nth(4))['id'] == 'B000000008'
    page.locator('li').first.evaluate("""el=>{
      el.querySelector('.a-price-whole').textContent='14.';
      el.querySelector('.a-price-fraction').firstChild.data='00';
      el.outerHTML=el.outerHTML;
    }""")
    settle()
    assert page.locator('li .a-price').first.inner_text() == '$14.00'
    assert send.count() == 5
    assert draft(send.nth(2))['price'] == '$14.00'
    page.locator('body').evaluate("""el=>el.insertAdjacentHTML('beforeend',
      '<div data-index="5" data-asin="B000000011"><h2>More results</h2><span class="a-price">$<span class="a-price-whole">18</span></span></div>')""")
    assert draft(send.nth(5))['price'] == '$18'
    print('Visible decimal, literal prices, alternate cards, late links and carousel drafts passed')

    load('/dp/B000000009', f"""<div id="dp"><h1 id="productTitle">Sample</h1>
      <div id="corePrice_feature_div">{explicit}</div><div id="buybox">
      <input id="ASIN" type="hidden" value="B000000010">
      <select id="quantity"><option>1</option><option>2</option></select>
      <button id="add-to-cart-button" onclick="added++">Add to cart</button></div>
      <div class="a-carousel-card"><button id="other">Add to cart</button></div></div>
      <div style="height:150vh"></div>
      <footer id="sticky-atc" hidden style="position:fixed;bottom:0;width:100%;left:0;height:32px;overflow:hidden">
      <form onsubmit="added++;return false"><span class="a-button">
      <input type="submit" name="submit.add-to-cart"><span class="a-button-text">Add to Cart</span></span></form></footer>""")
    assert send.count() == 1 and page.locator('#other').is_visible()
    assert not page.locator('#add-to-cart-button').is_visible()
    page.locator('#quantity').select_option('2')
    page.evaluate("scrollTo(0,document.body.scrollHeight);document.querySelector('footer').hidden=false")
    bar = page.locator('footer .family-share')
    bar.wait_for()
    assert send.count() == 2
    assert bar.evaluate('b=>b.getBoundingClientRect().bottom<=innerHeight && b.offsetHeight<=b.closest("footer").offsetHeight')
    assert page.locator('footer input').is_disabled() and not page.locator('footer input').is_visible()
    assert draft(bar) == dict(name='Sample', id='B000000010', price='$12.09', options='', qty='2')
    page.evaluate("nativePort.postMessage('tap-product')")
    settle()
    assert page.evaluate('messages.length===1 && added===0')
    page.locator('footer').evaluate("el=>el.outerHTML=el.outerHTML")
    settle()
    assert send.count() == 2
    page.locator('#quantity').select_option('1')
    assert draft(bar)['qty'] == '1'
    page.locator('footer').evaluate("""el=>el.outerHTML=
      '<button style="position:fixed;bottom:0" id="late-add" onclick="added++">Add to Cart</button>'""")
    page.locator('.family-share[data-sticky=fixed]').wait_for()
    assert not page.locator('#late-add').is_visible()
    page.locator('#late-add').evaluate("el=>el.textContent='Keep shopping'")
    settle()
    assert page.locator('#late-add').is_enabled() and page.locator('#late-add').is_visible()
    assert send.count() == 1 and not page.evaluate('added')
    page.locator('#buybox').evaluate('el=>el.remove()')
    settle()
    assert send.count() == 1 and draft(send)['id'] == 'B000000009'
    assert not errors, errors
    print('Sticky replacement, duplicate taps, cloned forms, reused actions and missing buy box passed')
    browser.close()
