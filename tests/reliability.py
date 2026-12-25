"""Offline interaction tests for the shopping review. No real orders or messages."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

layout, simple, browse, share = [Path('web', n + '.js').read_text() for n in ('layout', 'simple', 'browse', 'share')]
product = '/dp/B000000001'
cart = '/gp/cart/view.html'
search = '/s?k=sample'
form = """<form onsubmit="attempts.push(event.submitter?.id || 'form');return false">"""
add = '<button type="button" id="add-to-cart-button">Add to cart</button>'
buy = '<button id="buy-now-button">Buy now</button>'
row = '<div class="sc-list-item" data-asin="B000000002" data-quantity="1">'
checkout = '<span class="a-button"><input type="submit" name="proceedToRetailCheckout"></span>'
styles = """<!DOCTYPE html><meta charset="utf-8">
<style>html{font:32px sans-serif;overflow-wrap:anywhere}
button,input,select{font:inherit;max-width:100%;box-sizing:border-box}</style>
<script>window.attempts=[];window.messages=[]</script>"""

with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page(viewport=dict(width=260, height=700), has_touch=True)
    page.set_default_timeout(5000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.route('**/*', lambda r: r.fulfill(content_type='text/html', body=html))

    def settle():
        page.evaluate('''async()=>{for(let i=0;i<4;i++) await new Promise(requestAnimationFrame)}''')

    def connect(key='family-port-1', offer=True):
        if offer:
            assert page.evaluate('key=>window.familySharePending(key)', key)
        page.evaluate("""key=>{
          const c = new MessageChannel();
          window.nativePort = c.port1;
          nativePort.onmessage = e => e.data!=='ready' && messages.push(e.data);
          dispatchEvent(new MessageEvent('message',{data:key,ports:[c.port2]}));
          nativePort.postMessage('7\\nExample');
        }""", key)
        settle()

    def load(path, body, pending=False):
        global html
        if path == product:
            body = '<div id="dp"><h1 id="productTitle">Sample</h1>' + body + '</div>'
        html = styles + body
        page.goto('https://www.amazon.com' + path)
        page.add_script_tag(content=layout)
        page.add_script_tag(content=simple + '\n' + browse)
        assert page.evaluate(share.rstrip().rstrip(';'))
        if not pending:
            connect()

    def draft():
        page.evaluate('messages.length=0')
        page.locator('.family-share:visible').first.click()
        page.wait_for_function('messages.length>0')
        payload = json.loads(page.evaluate('messages[0]'))
        assert payload['recipient'] == 'Example' and payload['revision'] == 7
        assert len(payload['items']) == 1
        return payload['items'][0]

    ask = page.locator('[data-family-kind=product]')
    recap = page.locator('#family-selection')
    purchase = page.locator('#buy-now-button')
    load(product, form + '<input type="number" id="quantity" value="1">' + buy + add + '</form>', pending=True)
    assert purchase.is_disabled() and not purchase.is_visible() and ask.is_disabled()
    assert not page.evaluate(share.rstrip().rstrip(';'))
    assert page.evaluate("window.familySharePending('family-port-1')")
    assert page.evaluate("window.familySharePending('family-port-2')")
    connect(offer=False)  # first port arrived late
    assert ask.is_disabled()
    connect('family-port-2', offer=False)
    assert ask.get_attribute('aria-label') == 'Send to Example' and ask.is_enabled()
    assert page.evaluate('!window.familySharePending')
    page.locator('#quantity').press('Enter')
    purchase.evaluate("""el=>{
      el.removeAttribute('data-family-replaced');
      el.disabled=false;
      el.form.requestSubmit(el);
    }""")
    settle()
    assert not purchase.is_visible() and purchase.is_disabled()
    assert page.evaluate('[attempts.length,messages.length]') == [0, 0]
    ask.focus()
    page.locator('#add-to-cart-button').evaluate("e=>e.insertAdjacentHTML('beforebegin','<span>Updated</span>')")
    settle()
    assert ask.evaluate('e=>e===document.activeElement')
    assert draft()['qty'] == '1'
    load(product, add + buy, pending=True)
    page.evaluate("""()=>{
      window.familySharePending('family-port-3');
      const c = new MessageChannel();
      window.lost = c.port1;
      dispatchEvent(new MessageEvent('message',{data:'family-port-3',ports:[c.port2]}));
    }""")
    assert ask.is_disabled()
    connect('family-port-4')
    page.evaluate("lost.postMessage('Old name')")
    settle()
    assert ask.inner_text() == 'Send to Example'
    load(product, add + buy, pending=True)
    page.wait_for_function("document.querySelector('.family-share').textContent.includes('reopen')", timeout=8000)
    assert ask.is_disabled() and not purchase.is_visible()
    assert not page.evaluate(share.rstrip().rstrip(';'))
    connect('family-port-5')
    assert ask.is_enabled() and ask.count() == 1 and not page.evaluate('messages.length')
    print('Pending connection, retry, stale port, timeout, implicit purchase and focus checks passed')

    load(product, """
      <div hidden><input type="hidden" id="ASIN" value="B000000003"><button>Add to cart</button></div>
      <div id="corePrice_feature_div" hidden><span class="a-price">$8</span></div>
      <div id="variation_blue"><label>Color:</label><span class="selection">Blue</span></div>
      <div id="variation_red" hidden><label>Color:</label><span class="selection">Red</span></div>
      <section class="a-cardui"><h3>Subscribe &amp; Save</h3>
        <button role="switch" aria-checked="true">Active</button>
        <p id="terms">$12/month until canceled</p></section>
      <div class="a-row" id="delivery">FREE delivery Apr 21</div>
      <div class="a-row" id="promo">Pay over time at 0% APR</div>
      <div id="buybox">
        <input type="hidden" name="ASIN" value="B000000004">
        <div id="snsAccordionRowBottom"><input type="radio"><span class="a-price">$10</span></div>
        <div id="newAccordionRow"><input type="radio" checked><span class="a-price">$15</span></div>
        <input type="hidden" name="quantity" value="3">
        <select name="quantity"><option>1</option></select>
      """ + add + buy + '</div>')
    assert page.locator('#terms').is_visible() and page.locator('#delivery').is_visible()
    assert not page.locator('#promo').is_visible() and not page.locator('#snsAccordionRowBottom').is_visible()
    assert ask.is_visible() and not purchase.is_visible()
    assert recap.inner_text() == 'Color: Blue\nQuantity: 1'
    assert draft() == dict(id='B000000004', name='Sample', options='Color: Blue', qty='1', price='$15')
    page.evaluate("""()=>{
      document.querySelector('#variation_blue').hidden=true;
      document.querySelector('#variation_red').hidden=false;
      document.querySelector('#promo').textContent='Only 1 left in stock';
    }""")
    settle()
    assert page.locator('#promo').is_visible()
    assert recap.inner_text() == 'Color: Red\nQuantity: 1'
    assert draft()['options'] == 'Color: Red'
    page.locator('#buybox').evaluate("""el=>el.insertAdjacentHTML('beforeend',
        '<input type="hidden" name="ASIN" value="B000000007">')""")
    page.evaluate('messages.length=0')
    ask.click()
    page.wait_for_function("messages[0]==='check-item'")
    print('Visible selections, active offer, disclosure, delivery, reused promotion and ASIN checks passed')

    for attr in ('hidden', 'aria-hidden=true', 'style="display:none"'):
        load(cart, form + '<button ' + attr + ' name="proceedToRetailCheckout">Checkout</button>'
             + '<div id="sc-active-cart">' + row + '<input name="quantity" value="1"></div></div></form>')
        page.locator('input').press('Enter')
        assert not page.evaluate('attempts.length'), attr
        assert page.locator('.family-share:visible').count() == 1
        assert draft()['qty'] == '1'
    for originally_disabled in (False, True):
        load(product, '<button id="buy-now-button" ' + ('disabled' if originally_disabled else '') + '>Buy now</button>' + add)
        assert purchase.is_disabled()
        purchase.evaluate("el=>{el.id='remove';el.textContent='Remove'}")
        settle()
        assert page.locator('#remove').is_visible()
        assert page.locator('#remove').is_disabled() == originally_disabled

    load(cart, form + checkout + '<div id="sc-active-cart">' + row + """
      <span class="a-dropdown-prompt">2 Pack</span><input type="checkbox" name="activeItems" checked></div>
      <div class="sc-list-item" data-asin="B000000003" data-selected="false">
      <input type="checkbox" name="warranty" checked>Protection</div></div></form>""")
    status = page.locator('.family-status')
    assert status.inner_text().startswith('1 product selected')
    assert draft()['qty'] == '1'
    page.locator('.sc-list-item').last.evaluate("e=>e.dataset.selected='true'")
    settle()
    assert status.inner_text().startswith('2 products selected')
    page.locator('.sc-list-item').last.evaluate("e=>e.style.display='none'")
    settle()
    assert status.inner_text().startswith('1 product selected')
    page.locator('.sc-list-item').first.evaluate("""e=>e.insertAdjacentHTML('beforeend',
      '<input type="number" name="quantity" value="2">')""")
    page.locator('input[type=number]').press('Enter')
    assert not page.evaluate('attempts.length')
    assert draft()['qty'] == '2'
    # A change during the tap must not silently change the set being shared.
    page.evaluate("""()=>{
      messages.length=0;
      window.addEventListener('click',()=>{
        document.querySelectorAll('.sc-list-item')[1].style.display='block';
      },{capture:true,once:true});
    }""")
    page.locator('.family-share').click()
    page.wait_for_function("messages[0]==='check-cart'")
    assert status.inner_text().startswith('2 products selected')
    print('Cart implicit checkout, stale count, warranty and explicit quantity checks passed')

    load(search, """<div role="search"><input type="search" aria-label="Search for camera bags">
      <button aria-label="Camera search">Camera</button>
      <button id="clear" aria-label="Clear camera bags">Clear</button></div>
      <div id="noise"></div><main></main>""")
    page.get_by_role('searchbox').fill('camera bags')
    assert page.locator('#clear').is_visible() and not page.locator('[aria-label="Camera search"]').is_visible()
    page.locator('main').evaluate("""main=>{
      main.innerHTML=Array.from({length:250},(_,i)=>
        '<article data-component-type="s-search-result" data-asin="B'+String(i).padStart(9,'0')+'">'+
        '<img class="s-image" alt="Sample"><h2>Sample</h2><span class="a-dropdown-prompt">2 Pack</span>'+
        '<button>Add to cart</button></article>').join('');
      main.firstChild.hidden=true;
    }""")
    settle()
    first = page.locator('article').first
    assert not first.is_visible() and page.locator('.family-share').count() == 249
    first.evaluate('e=>e.hidden=false')
    settle()
    assert first.is_visible() and page.locator('.family-share').count() == 250
    assert draft()['qty'] == '1'
    for width in (260, 280, 320, 344, 412):
        page.set_viewport_size(dict(width=width, height=700))
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
    settle()
    count = page.evaluate("""async()=>{
      const original=Element.prototype.querySelectorAll;
      let count=0;
      Element.prototype.querySelectorAll=function(s){
        if(this.tagName==='ARTICLE' && s.includes('add-to-cart')) count++;
        return original.call(this,s);
      };
      try {
        for(let i=0;i<5;i++){
          document.querySelector('#noise').textContent=String(i);
          await new Promise(requestAnimationFrame);
          await new Promise(requestAnimationFrame);
        }
        return count;
      } finally {Element.prototype.querySelectorAll=original}
    }""")
    assert count == 0, count
    assert not errors, errors
    print('Typed search, inactive cards, pack labels and localized result refresh passed')
    browser.close()
