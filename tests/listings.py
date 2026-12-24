"""Offline synthetic WebView fixtures. No account or real messaging."""
from playwright.sync_api import sync_playwright
from pathlib import Path

layout, share, simple = [Path('web/' + n + '.js').read_text() for n in ('layout','share','simple')]
fixture = """
<style>
html{font-size:32px} h2,#productTitle{height:20px;white-space:nowrap;overflow:hidden}
section{display:grid;grid-template-columns:38% minmax(0,1fr)}
section > div{min-width:0}.a-button{display:block}button{max-width:100%}
</style>
<section data-component-type="s-search-result" data-asin="B000000001">
  <aside>Photo</aside><div>
    <h2>Long example listing with a verylongunbrokenwordfortesting</h2>
    <button aria-label="Like">Heart</button>
    <span class="s-social-proof-text">500 bought</span>
    <form><span class="a-button"><input type="submit" name="submit.add-to-cart">
    <span class="a-button-text">Add to cart</span></span></form>
  </div>
</section>
<section data-component-type="s-search-result" data-asin="B000000004">
  <aside>Photo</aside><div><a href="/dp/B000000004">See options</a></div>
</section>
<div role="search"><input type="search" size="8"><button aria-label="Voice search">Mic</button><button aria-label="Camera search">Cam</button></div>
<div id="dp">
  <div id="bylineInfo_feature_div"><a>Visit the Example Store</a></div>
  <div id="title_feature_div"><div id="productTitle">Example product name for a narrow screen</div></div>
  <button aria-label="Share">Share</button><div id="protectionPlan_feature_div">Plan</div>
  <input type="hidden" id="ASIN" value="B000000002">
  <div id="imageBlock_feature_div">Photos</div>
  <div class="a-row" id="finance"><span>Pay over time at 0% APR</span></div>
  <div class="a-cardui" id="plans"><h3>Protection Plans</h3><p>Options</p></div>
  <div id="cost" class="a-price priceToPay">$10</div>
  <form id="buybox">
    <button id="add-to-cart-button" type="button" onclick="window.cart++">Add to cart</button>
    <div id="buyNow_feature_div"><span class="a-button">
      <input type="submit" id="buy-now-button" value="Buy Now">
      <span class="a-button-text">Buy Now</span></span></div>
  </form>
  <ul id="seller"><li>Ships from Amazon</li><li>Sold by Example</li></ul>
  <div id="topHighlights_feature_div">
    <h3>Top highlights</h3><button>See more</button><img alt="Alexa">
    <div hidden aria-hidden="true" class="a-expander-content" style="display:none">Size 10</div>
  </div>
  <div id="productDescription"><p>Sample description.</p></div>
</div>
<script>window.cart=0; window.orders=0; document.onsubmit=e=>{e.preventDefault();window.orders++}</script>
"""
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.set_default_timeout(4000)
    page.route('**/*', lambda route: route.fulfill(content_type="text/html",body=fixture))

    def inject():
        for script in (layout,simple,layout,simple):
            page.add_script_tag(content=script)
        assert page.evaluate(share.rstrip().rstrip(';'))
        assert not page.evaluate(share.rstrip().rstrip(';'))
        page.evaluate("""() => {
          const channel = new MessageChannel();
          window.ids = [];
          channel.port1.onmessage = e => ids.push(e.data);
          dispatchEvent(new MessageEvent('message',{data:'family-port-v1',ports:[channel.port2]}));
        }""")

    for width in (280, 320, 344, 412):
        page.set_viewport_size(dict(width=width,height=800))
        page.goto('https://www.amazon.com/dp/B000000002?ref=test')
        inject()
        assert page.locator('#family-layout').count() == 1
        assert page.locator('#family-simple').count() == 1
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        for selector in ('h2','#productTitle'):
            assert page.locator(selector).evaluate('e => e.offsetHeight > 40 && e.scrollHeight <= e.clientHeight')
        for sel in ('section .a-button','#buy-now-button','[aria-label=Like]','[aria-label=Share]',
                    '.s-social-proof-text','#protectionPlan_feature_div'):
            assert not page.locator(sel).is_visible(), sel
        assert page.get_by_text('See options').is_visible()
        send = page.get_by_role('button',name='Send to Drew')
        ask = page.get_by_role('button',name='Ask Drew')
        assert send.count() == 2 and ask.count() == 1
        assert ask.evaluate("el => el.nextElementSibling.id === 'add-to-cart-button'")
        assert page.locator('#imageBlock_feature_div + #family-preview').inner_text() == 'Sample description.'
        for sel in ('#finance','#plans','#seller','#bylineInfo_feature_div a','#topHighlights_feature_div button',
                    '[alt=Alexa]', '[aria-label="Voice search"]', '[aria-label="Camera search"]'):
            assert not page.locator(sel).is_visible(), sel
        for sel in ('input[type=search]','#productDescription','#cost','.a-expander-content','#imageBlock_feature_div'):
            assert page.locator(sel).is_visible(), sel
        page.evaluate("""() => {
          document.querySelector('#dp').insertAdjacentHTML('beforeend','<div class="a-cardui" id="extras"><h3>Customers also bought</h3></div>');
          document.querySelector('#productDescription p').textContent = 'Changed description.';
        }""")
        page.wait_for_function("document.querySelector('#family-preview').textContent === 'Changed description.'")
        assert not page.locator('#extras').is_visible()
        assert send.first.evaluate("""e => {
          const b = e.getBoundingClientRect();
          const title = document.querySelector('h2').getBoundingClientRect();
          return b.top >= title.bottom && b.left >= title.left && b.height>=48 && e.scrollWidth<=e.clientWidth;
        }""")
        send.first.evaluate('e => e.click()')
        send.first.click()
        send.last.click()
        ask.click()
        page.locator('#add-to-cart-button').click()
        page.evaluate("""() => {
          document.querySelector('#ASIN').value='B000000005';
          const card = document.querySelector('section');
          card.dataset.asin = 'B000000003';
          card.querySelector('form').innerHTML='<button>Add to Cart</button>';
        }""")
        page.locator('section[data-asin="B000000003"] form .family-share').click()
        ask.click()
        page.wait_for_function('ids.length >= 5')
        assert page.evaluate('ids') == ['B000000001','B000000004','B000000002','B000000003','B000000005'], page.evaluate('ids')
        assert page.evaluate('[window.orders,window.cart]') == [0,1]
        assert page.locator('.family-share').count() == 3
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
        print(width, 'px passed')
        page.goto('https://www.amazon.com/s?k=test')
        page.evaluate("""() => {
          const result = document.querySelector('section');
          result.querySelector('aside').innerHTML = `
            <div class="s-image-container"><a id="photo" href="/dp/B000000001">Photo</a>
              <button id="heart"><span class="a-icon-heart">Save</span></button>
              <button id="more" aria-label="More options"><svg></svg></button>
              <button id="zoom" aria-label="Zoom"><svg></svg></button>
            </div>`;
          result.querySelector('form').style.minHeight='190px';
          document.querySelector('[role=search]').innerHTML = `
            <input type="search" size="5"><button id="mic" aria-label="Microphone">Voice</button>
            <button id="cam"><img alt="Camera"></button>`;
          document.body.insertAdjacentHTML('beforeend','<nav role="navigation"><a href="/cart" id="cartlink">Cart</a><button id="menu" aria-label="Open menu">Menu</button></nav>');
        }""")
        card = page.locator('section').first
        before = card.locator('form').bounding_box()['height']
        inject()
        for selector in ('#heart','#more','#mic','#cam','#menu'):
            assert page.locator(selector).evaluate('e=>getComputedStyle(e).display==="none"'), selector
        for selector in ('#photo','#zoom','#cartlink','input[type=search]'):
            assert page.locator(selector).is_visible(), selector
        assert card.locator('.family-share').bounding_box()['height'] >= 52
        after = card.locator('form').bounding_box()['height']
        print(width, 'synthetic form height', before, 'to', after)
        assert after < before
    page.goto('https://www.amazon.com/gp/cart/view.html')
    page.evaluate("document.querySelectorAll('section').forEach(el=>el.remove())")
    inject()
    assert not page.locator('.family-share').count()
    assert page.locator('#add-to-cart-button').is_visible()
    page.goto('https://www.amazon.com.example.org/dp/B000000002')
    assert not page.evaluate(share.rstrip().rstrip(';'))
    for script in (layout,simple):
        page.add_script_tag(content=script)
    assert not page.locator('#family-layout,#family-simple').count()
    print('Cart and origin checks passed')
    browser.close()
