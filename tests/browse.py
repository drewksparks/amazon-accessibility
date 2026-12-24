"""Home filtering, loaded gallery images, long labels and native link fallback."""
from pathlib import Path
from playwright.sync_api import sync_playwright

scripts = [Path('web/' + f + '.js').read_text() for f in ('simple','browse')]
home = """
<style>html{font-size:32px;overflow-wrap:anywhere}</style>
<nav><a href="/cart">Cart</a></nav><main id="gw-layout">
  <section id="deals"><h2>Deals for you</h2></section>
  <section id="continue"><h2>Keep shopping for</h2><a href="/s?k=example">Example</a></section>
  <section id="account"><h2>Items you may like</h2><div role="alert">Important</div></section>
</main>
"""
product = """
<style>html{font-size:32px;overflow-wrap:anywhere}body{margin:8px}#imageBlock img{max-width:100%}</style>
<div id="dp">
  <h1 id="productTitle">Example</h1>
  <input id="ASIN" type="hidden" value="B000000010">
  <div id="imageBlock">
    <a id="original" href="#example"><img alt="First" src="https://m.media-amazon.com/images/I/abc.large.jpg"></a>
    <img src="https://m.media-amazon.com/images/I/abc.duplicate.jpg">
    <img src="https://images-na.ssl-images-amazon.com/images/I/xyz.jpg" alt="Second">
    <img src="https://example.org/images/I/unrelated.jpg">
    <img src="https://m.media-amazon.com/images/I/thumb.jpg">
  </div>
  <div id="productDescription"><p>Example description</p></div>
  <button id="add-to-cart-button">Add to cart</button>
</div>
"""
def offline(route):
    url = route.request.url
    if url.endswith('.jpg'):
        width = 30 if 'thumb' in url else 300
        return route.fulfill(content_type='image/svg+xml',body=f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{width}"><rect width="100%" height="100%" fill="green"/></svg>')
    return route.fulfill(content_type='text/html',body=product if '/dp/' in url else home)
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport=dict(width=280,height=615))
    page.set_default_timeout(4000)
    page.route('**/*',offline)
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    def open_fixture(path):
        page.goto('https://www.amazon.com'+path)
        for script in scripts*2:
            page.add_script_tag(content=script)
    open_fixture('/')
    assert not page.locator('#deals').is_visible()
    for sel in ('#continue','#account','nav a'):
        assert page.locator(sel).is_visible(), sel
    page.locator('main').evaluate("""m=>m.insertAdjacentHTML('beforeend','<section id="extra"><h2>Selected for you</h2></section>')""")
    page.locator('#extra').wait_for(state='hidden')
    page.get_by_role('button', name='Show deals and suggestions').click()
    assert page.locator('#deals').is_visible() and page.locator('#extra').is_visible()
    page.get_by_role('button', name='Hide deals and suggestions').click()
    assert not page.locator('#extra').is_visible()
    open_fixture('/gp/cart/view.html')
    assert page.locator('#deals').is_visible()
    assert not page.locator('.family-browse-button').count()
    print('Home hides only recognized promotions and restores the feed')
    open_fixture('/dp/B000000010')
    launch = page.get_by_role('button',name='View photos')
    launch.wait_for()
    assert page.locator('#productDescription').is_visible()
    assert not page.locator('#family-preview').count()
    page.locator('#productDescription').evaluate("""e=>e.insertAdjacentHTML(
      'beforebegin','<div class="a-price">$20</div>')""")
    page.locator('#imageBlock + #family-preview').wait_for()
    page.locator('.a-price').evaluate('e=>e.remove()')
    page.locator('#family-preview').wait_for(state='detached')
    assert page.locator('#original').is_visible() and launch.count() == 1
    launch.click()
    dialog = page.get_by_role('dialog')
    dialog.wait_for()
    assert dialog.get_by_role('status').inner_text() == '1 of 2'
    prev = dialog.get_by_role('button',name='Previous')
    nxt = dialog.get_by_role('button',name='Next')
    assert prev.is_disabled()
    for width in (260,280,320,344,412):
        page.set_viewport_size(dict(width=width,height=615))
        assert dialog.evaluate("""el=>el.scrollWidth<=el.clientWidth && el.scrollHeight<=el.clientHeight &&
           [...el.querySelectorAll('button')].every(b=>b.offsetHeight>=52 && b.scrollWidth<=b.clientWidth)""")
    nxt.click()
    assert nxt.is_disabled() and dialog.locator('img').get_attribute('alt') == 'Second'
    dialog.get_by_role('button',name='Larger').click()
    assert dialog.locator('img').evaluate("i=>i.width>i.parentElement.clientWidth")
    dialog.get_by_role('button',name='Fit').click()
    prev.click()
    assert dialog.locator('img').get_attribute('alt') == 'First'
    dialog.get_by_role('button',name='Close').click()
    page.locator('#family-photos').wait_for(state='detached')
    launch.click()
    page.keyboard.press('Escape')
    page.locator('#family-photos').wait_for(state='detached')
    assert launch.evaluate("b=>b===document.activeElement")
    launch.click()
    page.locator('#ASIN').evaluate("el=>el.value='B000000011'")
    page.locator('#family-photos').wait_for(state='detached')
    launch.click()
    page.locator('#original img').evaluate("el=>el.src='https://m.media-amazon.com/images/I/new.jpg'")
    page.locator('#family-photos').wait_for(state='detached')
    page.locator('#imageBlock').evaluate("e=>e.innerHTML='<a href=\"#fallback\">Gallery</a>'")
    launch.wait_for(state='detached')
    assert page.get_by_text('Gallery',exact=True).is_visible()
    assert page.locator('#add-to-cart-button').is_visible()
    assert not errors, errors
    print('Gallery navigation, zoom, close, fallback and large-text checks passed')
    browser.close()
