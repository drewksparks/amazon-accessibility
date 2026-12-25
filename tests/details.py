"""Offline checks for product choices and recurring purchase disclosures."""
from pathlib import Path
from playwright.sync_api import sync_playwright

simple = Path('web/simple.js').read_text()
fixture = """
<style>
  html {font-size:32px;overflow-wrap:anywhere}
  button {font:inherit;max-width:100%;white-space:normal}
</style>
<div id="dp">
  <h1 id="productTitle">Sample product</h1>
  <div id="imageBlock">Photo</div>
  <div id="socialProofing_feature_div">Popular</div>
  <div id="creditCardUpsell_feature_div">Credit card offer</div>
  <section id="related"><h2>Similar products</h2><span>Other item</span></section>
  <div class="a-cardui" id="subscribe-card">
    <h3>Subscribe &amp; Save</h3><button role="switch" aria-checked="false">Subscribe</button>
    <p>5% off with 5 or more subscriptions in an auto-delivery</p>
  </div>
  <div class="a-box" id="auto"><button>Add to Auto Buy</button></div>
  <a id="save" href="/save">Save this item</a>
  <div class="a-cardui" id="returns"><span>Customers usually keep this</span></div>
  <div class="a-cardui" id="similar"><span>Competitively priced item</span></div>
  <div class="a-cardui" id="alexa"><h3>Looking for specific info?</h3></div>
  <div class="a-cardui" id="others"><h3>Other sellers on Amazon</h3></div>
  <div id="productDescription"><p>Instructions</p></div>
  <div id="variation_color_name"><label>Color:</label><span class="selection">Red</span></div>
  <div id="variation_style_name" hidden><label>Style:</label><span class="selection">Hidden</span></div>
  <div id="variation_size_name"><label>Size:</label><select><option>Small</option><option>Large</option></select></div>
  <div id="buybox">
    <div id="offer-group">
      <div id="newAccordionRow"><input type="radio" name="offer" id="once" checked>One-time purchase
        <span class="a-price priceToPay">$12</span>
      </div>
      <div id="snsAccordionRowBottom"><input type="radio" name="offer" id="regular">Subscribe &amp; Save
        <p id="terms">$10/month</p>
      </div>
    </div>
    <select id="quantity"><option>1</option><option>2</option></select>
    <button id="add-to-cart-button">Add to cart</button>
  </div>
</div>
"""
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.set_default_timeout(4000)
    page.route('**/*', lambda r: r.fulfill(content_type='text/html', body=fixture))
    page.goto('https://www.amazon.com/dp/B000000123')
    page.add_script_tag(content=simple)
    page.add_script_tag(content=simple)
    assert page.evaluate(Path('web/share.js').read_text().rstrip().rstrip(';'))
    page.evaluate("""()=>{
      const c = new MessageChannel();
      window.nativePort = c.port1;
      window.familySharePending('family-port-1');
      dispatchEvent(new MessageEvent('message',{data:'family-port-1',ports:[c.port2]}));
    }""")
    recap = page.locator('#family-selection')
    recap.wait_for()
    assert recap.count() == 1
    assert recap.text_content() == 'Color: Red\nSize: Small\nQuantity: 1'
    assert page.locator('#family-selection + .family-share').is_visible()
    assert not page.locator('#add-to-cart-button').is_visible()
    for width in (280, 320, 344, 412):
        page.set_viewport_size(dict(width=width, height=800))
        assert recap.evaluate('e => e.scrollWidth <= e.clientWidth && e.offsetWidth <= innerWidth')
    for sel in ('#socialProofing_feature_div', '#creditCardUpsell_feature_div', '#related', '#snsAccordionRowBottom'):
        assert not page.locator(sel).is_visible(), sel
    for sel in ('#newAccordionRow', '.priceToPay', '#productDescription', '#variation_color_name', '#quantity'):
        assert page.locator(sel).is_visible(), sel
    for sel in ('#subscribe-card','#auto button','#save','#returns','#similar','#alexa','#others'):
        assert not page.locator(sel).is_visible(), sel
    toggle = page.locator('#subscribe-card [role=switch]')
    assert toggle.get_attribute('aria-checked') == 'false'
    toggle.evaluate("e=>e.setAttribute('aria-checked','true')")
    assert page.locator('#subscribe-card').is_visible()
    toggle.evaluate("e=>e.removeAttribute('aria-checked')")
    assert page.locator('#subscribe-card').is_visible()
    assert page.locator('#once').is_checked()
    page.locator('#regular').evaluate('e => e.checked = true')
    assert page.locator('#terms').is_visible()
    page.locator('#regular').evaluate('e => e.checked = false')
    assert page.locator('#terms').is_visible()
    page.locator('#newAccordionRow').evaluate('e => e.remove()')
    assert page.locator('#terms').is_visible()
    page.locator('#variation_size_name select').select_option(label='Large')
    page.locator('#quantity').select_option(label='2')
    page.locator('#variation_color_name .selection').evaluate("e => e.firstChild.data='Blue'")
    page.wait_for_function("document.querySelector('#family-selection')?.textContent === 'Color: Blue\\nSize: Large\\nQuantity: 2'")
    page.evaluate("""() => {
      document.querySelector('#variation_color_name').remove();
      document.querySelector('#variation_size_name').remove();
    }""")
    recap.wait_for(state='detached')
    assert page.locator('.family-share').is_visible() and not page.locator('#add-to-cart-button').is_visible()
    page.evaluate("""() => {
      document.querySelector('#quantity').value = '1';
      document.querySelector('#buybox').insertAdjacentHTML('beforebegin',
        '<div id="variation_number_of_items"><label>Number of Items:</label><span class="selection">2</span></div>');
    }""")
    page.wait_for_function("document.querySelector('#family-selection')?.textContent === 'Number of Items: 2\\nQuantity: 1'")
    print('Selection summary, promo removal and recurring purchase safeguards passed')
    browser.close()
