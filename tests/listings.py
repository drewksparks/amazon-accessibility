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
    <span class="a-price"><span class="a-offscreen">$13.45</span></span><button aria-label="Like">Heart</button>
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
  <div id="variation_color_name"><label>Color:</label><span class="selection">Red</span></div>
  <select id="quantity"><option selected>3</option></select>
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
          window.messages = [];
          window.nativePort = channel.port1;
          nativePort.onmessage = e => {
            if (e.data==='ready') return;
            const data = e.data.startsWith('{') ? JSON.parse(e.data) : e.data;
            messages.push(data);
            if (data.items) ids.push(data.items[0].id);
          };
          window.familySharePending('family-port-1');
          dispatchEvent(new MessageEvent('message',{data:'family-port-1',ports:[channel.port2]}));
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
        assert page.get_by_role('button',name='Share product').is_visible()
        page.evaluate("nativePort.postMessage('Drew')")
        page.locator('#dp').get_by_role('button',name='Send to Drew').wait_for()
        send = page.locator('section').get_by_role('button',name='Send to Drew')
        ask = page.locator('#dp').get_by_role('button',name='Send to Drew')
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
        send.first.dblclick()
        send.last.click()
        ask.dblclick()
        assert not page.locator('#add-to-cart-button').is_visible()
        page.locator('#add-to-cart-button').evaluate('el=>el.click()')
        page.evaluate("""() => {
          document.querySelector('#ASIN').value='B000000005';
          document.querySelector('#quantity').innerHTML='<option>1</option>';
          document.querySelector('#variation_color_name').insertAdjacentHTML('afterend',
            '<div id="variation_number_of_items"><label>Number of Items:</label><span class="selection">2</span></div>');
          const card = document.querySelector('section');
          card.dataset.asin = 'B000000003';
          card.querySelector('form').innerHTML='<button>Add to Cart</button>';
        }""")
        page.locator('section[data-asin="B000000003"] form .family-share').click()
        ask.dblclick()
        page.wait_for_function('ids.length >= 5')
        assert page.evaluate('ids') == ['B000000001','B000000004','B000000002','B000000003','B000000005'], page.evaluate('ids')
        assert page.evaluate('messages[0].items[0].price') == '$13.45'
        assert page.evaluate('messages[0].items[0].name').startswith('Long example')
        assert page.evaluate('messages[2].items[0]') == dict(id='B000000002',name='Example product name for a narrow screen',price='$10',qty='3',options='Color: Red')
        pack = page.evaluate('messages[4].items[0]')
        assert pack['options'] == 'Color: Red, Number of Items: 2' and pack['qty'] == '1', pack
        assert page.evaluate('[window.orders,window.cart]') == [0,0]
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
        search = page.get_by_role("searchbox")
        search.fill("camera case")
        assert search.input_value() == "camera case"
        after = card.locator('form').bounding_box()['height']
        print(width, 'synthetic form height', before, 'to', after)
        assert after < before
    page.goto('https://www.amazon.com/gp/cart/view.html')
    page.evaluate("document.querySelectorAll('section').forEach(el=>el.remove())")
    inject()
    assert not page.locator('.family-share').count()
    assert page.locator('#add-to-cart-button').is_visible()
    page.evaluate("nativePort.postMessage('Drew')")
    cart = """
      <form onsubmit="window.orders++;return false">
        <span class="a-button"><input name="proceedToRetailCheckout" type="submit" value="Proceed to checkout (3 items)"></span>
        <div id="sc-active-cart">
          <div class="sc-list-item" data-asin="B000000007" data-itemid="a">
            <input type="checkbox" name="activeItems" checked>
            <div class="sc-product-title"><span class="a-truncate-full">Green tea</span><span>Green...</span></div>
            <del class="a-price">$60</del><span class="sc-product-price">$12.99</span>
            <div class="sc-product-variation">Flavor: Mint</div>
            <select name="quantity"><option>1</option><option selected>2</option></select>
            <button type="button" class="remove">Delete</button>
          </div>
          <div class="sc-list-item" data-asin="B000000008" data-itemid="b" data-quantity="1">
            <input type="checkbox" name="activeItems" checked>
            <span class="sc-product-title">Mug</span><span class="a-price"><span class="a-offscreen">$9.50</span></span>
            <span class="sc-product-variation">Color: White</span>
            <span class="sc-product-variation">Size: Large</span>
          </div>
          <div class="sc-list-item" data-asin="B000000009"><input type="checkbox" name="activeItems">Unchecked</div>
          <div class="sc-list-item" data-asin="B000000012"><input type="checkbox" name="custom">Off</div>
          <div class="sc-list-item" data-asin="B000000013"><span role="checkbox" aria-checked="false">Off</span></div>
          <div class="sc-list-item" data-asin="B000000014"><input type="checkbox" disabled checked>Off</div>
          <div class="a-carousel-card"><div class="sc-list-item" data-asin="B000000010">Ad</div></div>
        </div>
        <button type="submit">Proceed to checkout</button>
      </form>
      <div id="sc-saved-cart"><div class="sc-list-item" data-asin="B000000011">Saved</div></div>
      <div id="sc-recommendations">Recommendations</div>
    """
    page.evaluate("(html)=>{document.body.innerHTML=html;window.orders=0}",cart)
    page.get_by_text('Sharing settings',exact=True).wait_for()
    share_cart = page.get_by_role('button',name='Send my cart to Drew')
    status = page.locator('#family-cart-status')
    page.wait_for_function("document.querySelector('#family-cart-status')?.textContent.startsWith('2 products selected')")
    assert share_cart.count() == 2
    for width in (280, 320, 344, 412):
        page.set_viewport_size(dict(width=width,height=800))
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        assert share_cart.first.evaluate("b=>b.scrollWidth<=b.clientWidth && b.offsetHeight>=52")
    assert not page.locator('input[type=submit]').is_visible()
    assert not page.locator('button[type=submit]').is_visible()
    assert not page.locator('#sc-saved-cart').is_visible()
    assert not page.locator('#sc-recommendations').is_visible()
    assert page.locator('button.remove').is_visible()
    share_cart.first.dblclick()
    page.wait_for_function('messages.length === 1')
    first = page.evaluate('messages[0]')
    assert first == {'kind':'cart','recipient':'Drew','revision':0,'items':[
        dict(id='B000000007',name='Green tea',price='$12.99',options='Flavor: Mint',qty='2'),
        dict(id='B000000008',name='Mug',price='$9.50',options='Color: White, Size: Large',qty='1')
    ]}, first
    page.locator('select[name=quantity]').select_option(label='1')
    page.locator('input[name=activeItems]').nth(1).uncheck()
    page.wait_for_function("document.querySelector('#family-cart-status').textContent.startsWith('1 product selected')")
    share_cart.last.click()
    page.wait_for_function('messages.length === 2')
    assert page.evaluate('messages[1].items') == [dict(first['items'][0],qty='1')]
    page.get_by_text('Sharing settings',exact=True).dblclick()
    page.wait_for_function("messages[2] === 'settings'")
    page.evaluate("nativePort.postMessage('Alex')")
    page.get_by_role('button',name='Send my cart to Alex').first.wait_for()
    page.locator('input[name=activeItems]').first.uncheck()
    page.get_by_role('button',name='Send my cart to Alex').first.click()
    page.wait_for_function("messages[3] === 'check-cart'")
    assert page.evaluate('window.orders') == 0
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    page.wait_for_function("document.querySelector('#family-cart-status').textContent.startsWith('Select an item')")
    page.evaluate("""() => {
      document.querySelectorAll('[data-family-replaced]').forEach(n=>n.remove());
      document.querySelector('[role=checkbox]').setAttribute('aria-checked','true');
    }""")
    page.wait_for_function("document.querySelectorAll('[data-family-kind=cart]').length===1")
    page.get_by_role('button',name='Send my cart to Alex').click()
    page.wait_for_function("messages.length===5")
    assert page.evaluate("messages[4].items") == [dict(id='B000000013',qty='',options='',price='',name='')]
    page.evaluate("nativePort.postMessage('Taylor')")
    page.get_by_role("button",name="Send my cart to Taylor").wait_for()
    assert page.locator("[data-family-kind=cart]").count() == 1
    assert page.evaluate("window.orders") == 0
    print('Cart selection, quantity, settings, empty selection and checkout replacement passed')
    page.goto('https://www.amazon.com.example.org/dp/B000000002')
    assert not page.evaluate(share.rstrip().rstrip(';'))
    for script in (layout,simple):
        page.add_script_tag(content=script)
    assert not page.locator('#family-layout,#family-simple').count()
    print('Cart and origin checks passed')
    browser.close()

# Keep a single test command for existing builds and pull requests.
if __name__ == '__main__':
    import runpy
    for suite in ('cards', 'details', 'browse', 'ads', 'reliability', 'comfort', 'sharing'):
        runpy.run_path(str(Path(__file__).with_name(suite + '.py')), run_name='__main__')
