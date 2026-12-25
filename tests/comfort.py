"""Accessible actions and device settings, using a synthetic local message port."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

layout, simple, browse, share = [Path('web',n+'.js').read_text() for n in ('layout','simple','browse','share')]
styles = '<style>html{font-size:32px;overflow-wrap:anywhere}button{font:inherit;max-width:100%}</style>'
product = """
<div id="dp"><h1 id="productTitle">Sample</h1><div class="a-price priceToPay">$15.50</div>
<div id="availability">In stock</div>
<div id="deliveryBlockMessage">FREE delivery Apr 5</div>
<div id="variation_size"><label>Size:</label><span class="selection">2 Pack</span></div>
<select id="quantity"><option>1</option><option>2</option></select>
<div id="dealCountdownTimer">Offer ends soon</div>
<div id="imageBlock"><video autoplay></video></div>
<div data-cy="promo-video"><video autoplay></video></div>
<button id="add-to-cart-button" onclick="added++">Add to cart</button><button id="buy-now-button">Buy Now</button>
</div>
"""
listing = """
<article data-component-type="s-search-result" data-asin="B000000002" data-selected-model="K12">
  <a href="/dp/B000000002"><img class="s-image" alt="Product"></a>
  <h2><a href="/dp/B000000002">Example product, title says green, pack of 8</a></h2>
  <span class="a-price">$12</span><button>Add to cart</button>
</article>
"""
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport=dict(width=260,height=670),has_touch=True)
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.route('**/*',lambda r:r.fulfill(content_type='text/html',body=html))
    def load(path,body,off=''):
        global html
        html = '<!doctype html><html data-family-off="'+off+'">'+styles+body
        page.goto('https://www.amazon.com'+path)
        page.add_script_tag(content=layout)
        page.add_script_tag(content=simple+'\n'+browse)
        assert page.evaluate(share.rstrip().rstrip(';'))
        page.evaluate("""()=>{
          const c=new MessageChannel();
          window.messages=[];window.added=0;window.native=c.port1;
          native.onmessage=e=>e.data!=="ready" && messages.push(e.data);
          window.familySharePending('family-port-1');
          dispatchEvent(new MessageEvent('message',{data:'family-port-1',ports:[c.port2]}));
          native.postMessage('5\\nDrew');
        }""")
        page.wait_for_function("document.querySelector('.family-share')?.textContent.includes('Drew')")

    def settle():
        page.evaluate("async()=>{for(let i=0;i<4;i++)await new Promise(requestAnimationFrame)}")

    def draft():
        page.wait_for_function('messages.length>0')
        return json.loads(page.evaluate('messages[0]'))['items'][0]

    send = page.get_by_role('button',name='Send to Drew',exact=True)
    load('/s?k=sample',listing)
    note = page.locator('.family-options')
    assert note.inner_text() == 'Model: K12'
    assert page.locator('h2 + .family-options').count() == 1
    assert send.get_attribute('aria-description') == 'Review in Messages'
    for width in (260,280,320,344,412):
        page.set_viewport_size(dict(width=width,height=680))
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert send.bounding_box()['height'] >= 52
        page.wait_for_function('w=>innerWidth===w && document.querySelector("img").getBoundingClientRect().height>=w*.74',arg=width)
    page.locator('article').evaluate("""el=>{delete el.dataset.selectedModel;
       el.dataset.selectedSize='Large';el.dataset.selectedColor='Blue';el.dataset.selectedPackCount='2'}""")
    settle()
    assert note.inner_text() == 'Size: Large · Color: Blue · Pack count: 2'
    send.tap()
    item = draft()
    assert item['options'] == 'Size: Large, Color: Blue, Pack count: 2'
    assert item['qty'] == '1' and item['name'].endswith('pack of 8')
    page.locator('article').evaluate("""el=>{delete el.dataset.selectedSize;delete el.dataset.selectedColor;
         delete el.dataset.selectedPackCount}""")
    note.wait_for(state='detached')
    load('/s?k=sample',listing,'photos contrast')
    assert page.locator('img').bounding_box()['height'] < 220
    print('Single-item wording, explicit model, color, pack, large photos and recycled choices passed')

    # Simulate a connection drop while a search result is being recycled.
    # There must never be a draft mixing old links with a new product.
    load('/s?k=sample','<input type="search" aria-label="Find">'+listing)
    page.context.set_offline(True)
    page.get_by_role('searchbox').focus()
    page.locator('article').evaluate("el=>el.dataset.asin=''")
    send.wait_for(state='detached')
    page.evaluate("""()=>setTimeout(()=>{
      document.querySelector('article').dataset.asin='B000000007'
    },250)""")
    send.wait_for()
    assert page.evaluate("!navigator.onLine && document.activeElement.type==='search' && !messages.length")
    send.tap()
    page.wait_for_function("messages.length===1 && messages[0]==='check-item'")
    page.context.set_offline(False)
    page.evaluate("""()=>{
      messages.length=0;
      for(const link of document.querySelectorAll('article a')) link.href='/dp/B000000007';
      document.querySelector('h2 a').textContent='Updated item';
    }""")
    settle()
    assert page.evaluate('navigator.onLine && !messages.length')
    send.tap()
    updated = draft()
    assert updated['name']=='Updated item' and updated['id']=='B000000007'
    print('Delayed results, offline interruption and conflicting product links passed')

    page.set_viewport_size(dict(width=260,height=680))
    load('/dp/B000000001',product)
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    assert send.is_visible() and 'before sending' in send.get_attribute('aria-description')
    for selector in ('#availability','#deliveryBlockMessage','.priceToPay'):
        assert page.locator(selector).is_visible()
    assert page.locator('#quantity').evaluate('el=>parseFloat(getComputedStyle(el).fontSize)>=32')
    assert not page.locator('#dealCountdownTimer').is_visible()
    assert page.locator('video').evaluate_all('els=>els.map(e=>e.autoplay)') == [True,False]
    assert page.locator('#add-to-cart-button').is_disabled()
    page.locator('#add-to-cart-button').evaluate('el=>el.click()')
    assert page.evaluate('added') == 0
    page.evaluate("""()=>{
      dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
      dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
    }""")
    settle()
    assert not page.locator('#family-previous').count()
    assert page.locator('#quantity').input_value() == '1'
    page.evaluate("""()=>{
      dispatchEvent(new PageTransitionEvent('pagehide',{persisted:true}));
      document.querySelector('.selection').textContent='4 Pack';
      dispatchEvent(new PageTransitionEvent('pageshow',{persisted:true}));
    }""")
    warning = page.locator('#family-previous')
    warning.wait_for()
    assert '2 Pack' in warning.inner_text() and '4 Pack' in page.locator('#family-selection').inner_text()
    send.dblclick()
    settle()
    assert page.evaluate('messages.length') == 0
    page.wait_for_timeout(1250)
    send.click()
    assert draft()['options'] == 'Size: 4 Pack'
    load('/dp/B000000001',product,'promos guard motion')
    assert page.locator('#dealCountdownTimer').is_visible()
    assert page.locator('#buy-now-button').is_enabled() and page.locator('#buy-now-button').is_visible()
    assert page.locator('video').evaluate_all('els=>els.every(e=>e.autoplay)')
    assert send.is_visible()
    print('Cached return, changed choice warning, suppressed Add and scoped promotions passed')

    load('/gp/cart/view.html','''<div id="sc-active-cart"><div class="sc-list-item" data-asin="B000000008">Sample</div>
       <div class="sc-list-item-removed" data-asin="B000000002">
         <button onclick="added++">Undo</button>
       </div></div><a href="/s?k=more">Continue shopping</a>''')
    keep = page.get_by_role('link',name='Keep shopping')
    assert keep.get_attribute('href') == '/s?k=more'
    undo = page.get_by_role('button',name='Undo')
    assert undo.bounding_box()['height'] >= 52
    undo.dblclick()
    assert page.evaluate('added') == 1
    page.get_by_role('button',name='Shopping settings',exact=True).dblclick()
    page.wait_for_function("messages[0]==='options'")
    assert page.evaluate('messages.length') == 1
    page.get_by_role('button',name='Send my cart to Drew',exact=True).wait_for()
    assert not errors, errors
    print('Native undo, Keep shopping and separate settings passed')
    browser.close()
