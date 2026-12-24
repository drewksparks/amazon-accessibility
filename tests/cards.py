"""Offline large-text search fixtures. Use the original links and actual sharing script."""
from pathlib import Path
from playwright.sync_api import sync_playwright

layout = Path('web/layout.js').read_text()
share = Path('web/share.js').read_text()
simple = Path('web/simple.js').read_text()
title = 'Sample kitchen organizer with many additional words to demonstrate how long a search title can become'
source = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="260" height="80"%3E%3Crect width="260" height="80" fill="teal"/%3E%3C/svg%3E'
image = f"""<a class="photo" href="/dp/B000000006"><img class="s-image" alt="Sample" src='{source}'></a>"""
heading = f"""<h2><a class="name" href="/dp/B000000006"><span class="a-line-clamp-2">{title}</span></a></h2>"""
nested = f"""
  <div class="a-section"><div class="puisg-row">
    <div class="puisg-col left"><div class="s-image-container">{image}</div></div>
    <div class="puisg-col right">
      <div data-cy="title-recipe">{heading}</div>
      <div class="a-price">$12.50</div>
      <form><button>Add to cart</button></form>
    </div>
  </div></div>
"""
fixture = f"""
  <style>
    html {{font-size:32px}} body {{margin:8px}}
    .puisg-row {{display:flex;height:450px;margin:0 -8px}}
    .puisg-col {{box-sizing:border-box;flex:none;width:50%;max-width:50%}}
    .s-image-container {{height:0;position:relative;padding-bottom:100%}}
    .s-image {{position:absolute;inset:0;width:100%;height:100%}}
    h2 {{margin:0;font:inherit}}
    .a-line-clamp-2 {{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}}
    .a-fixed-left-grid-inner {{position:relative;padding-left:108px}}
    .a-col-left {{width:108px;position:absolute;top:0;left:0}}
    .a-col-right {{margin-left:108px}}
  </style>
  <article data-component-type="s-search-result" data-asin="B000000006">{nested}</article>
  <div id="other"><img width="40" alt="Other" src='{source}'><h2>Unrelated heading</h2></div>
  <script>
    window.opened = [];
    document.addEventListener('click',e=>{{
      const a = e.target.closest('a');
      if (a) {{ e.preventDefault(); opened.push(a.pathname); }}
    }});
  </script>
"""
with sync_playwright() as p:
    browser = p.chromium.launch()
    page = browser.new_page()
    page.set_default_timeout(4000)
    page.route('**/*', lambda route: route.fulfill(content_type='text/html',body=fixture))
    page.goto('https://www.amazon.com/s?k=example')
    for script in (layout,simple,layout):
        page.add_script_tag(content=script)
    assert page.evaluate(share.rstrip().rstrip(';'))
    page.evaluate("""() => {
      const channel = new MessageChannel();
      window.received = [];
      window.nativePort = channel.port1;
      nativePort.onmessage = e => e.data !== "ready" && received.push(JSON.parse(e.data));
      window.familySharePending('family-port-1');
      dispatchEvent(new MessageEvent('message',{data:'family-port-1',ports:[channel.port2]}));
      nativePort.postMessage('Example');
    }""")
    result = page.locator('article')

    def check_card():
        result.locator('[data-family-stack]').wait_for()
        button = result.get_by_role('button', name='Send to Example')
        button.wait_for()
        metrics = result.evaluate("""card=>{
          const img = card.querySelector('img');
          const title = card.querySelector('h2');
          const b = card.querySelector('.family-share');
          const photo = img.getBoundingClientRect();
          const text = title.getBoundingClientRect();
          const action = b.getBoundingClientRect();
          const line = parseFloat(getComputedStyle(title).lineHeight);
          return [photo.bottom<=text.top, text.bottom<=action.top,
            text.width >= card.clientWidth*0.90, photo.width>=card.clientWidth*0.90,
            action.width>=card.clientWidth*0.90, action.height>=52,
            Math.abs(text.height/line-3)<0.05, getComputedStyle(img).objectFit==='contain',
            document.documentElement.scrollWidth<=innerWidth];
        }""")
        assert all(metrics), metrics
        assert result.locator('h2').text_content() == title
        assert page.locator('#other [data-family-part]').count() == 0

    for width in (260,280,320,344,412):
        page.set_viewport_size(dict(width=width,height=800))
        check_card()
        print('Stacked results passed at',width)
    result.locator('img').click()
    result.locator('h2').click(position=dict(x=6,y=8))
    assert page.evaluate('opened') == ['/dp/B000000006'] * 2
    result.locator('.family-share').click()
    page.wait_for_function('received.length === 1')
    assert page.evaluate('received[0].items[0].name') == title

    # Emulate returning to a cached search after the WebView lost its scroll.
    result.evaluate("""card=>{
      card.insertAdjacentHTML('beforebegin','<div style="height:1500px"></div>');
      card.insertAdjacentHTML('afterend','<div style="height:1500px"></div>');
    }""")
    def restore_case(mode):
        result.evaluate("card=>window.scrollBy(0,card.getBoundingClientRect().top-100)")
        result.locator('img').click()
        return page.evaluate("""async mode=>{
          const el = document.querySelector('article');
          const before = el.getBoundingClientRect().top;
          const event = type=>dispatchEvent(new PageTransitionEvent(type,{persisted:true}));
          if (mode !== 'no-leave') event('pagehide');
          if (mode === 'recycled') el.dataset.asin='B000000012';
          if (mode === 'redrawn') el.outerHTML=el.outerHTML;
          scrollTo(0,mode==='visible' ? scrollY-60 : 0);
          const position = scrollY;
          event('pageshow');
          if (mode === 'interrupt') dispatchEvent(new WheelEvent('wheel'));
          await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(resolve))));
          return mode==='restore'||mode==='redrawn' ?
            Math.abs(document.querySelector('article').getBoundingClientRect().top-before)<2 : scrollY===position;
        }""",mode)
    for mode in ('restore','visible','no-leave','interrupt','recycled','redrawn'):
        result.evaluate("el=>el.dataset.asin='B000000006'")
        assert restore_case(mode), mode
    assert result.locator('.family-share').count() == 1
    print('Return position, visible result, interaction and reused item checks passed')

    # Recycle the same result with the opposite source order and absolute columns.
    replacement = f"""<div class="a-fixed-left-grid-inner">
      <div class="a-col-right">{heading}<button>Add to cart</button></div>
      <div class="a-col-left">{image}</div></div>"""
    result.evaluate('(el, html)=>el.innerHTML=html', replacement)
    check_card()
    page.set_viewport_size(dict(width=840,height=800))
    assert result.locator('h2').evaluate('h=>getComputedStyle(h).webkitLineClamp!=="3"')
    page.set_viewport_size(dict(width=280,height=800))
    result.evaluate("(el,html)=>el.innerHTML=html", heading)
    page.wait_for_function("!document.querySelector('article [data-family-part]')")
    assert result.locator('h2').evaluate('h=>h.scrollHeight<=h.clientHeight+1')
    # Mobile rows sharing a nowrap flex parent must wrap, without reviving ads.
    direct = f'<div data-component-type="s-search-result">{image}{heading}</div>'
    page.add_style_tag(content='.AdHolder{display:none!important}')
    page.evaluate("""html=>{
      const row=document.createElement('div');
      row.className='s-result-list';
      row.style.cssText='display:flex;flex-wrap:nowrap';
      row.innerHTML=html.repeat(3);
      row.lastElementChild.className='AdHolder';
      document.body.append(row);
    }""",direct)
    cards = page.locator('.s-result-list > [data-family-stack]')
    assert cards.count() == 3
    assert cards.nth(1).bounding_box()['y'] > cards.first.bounding_box()['y']
    assert not cards.last.is_visible()
    print('Dynamic split, full share text, link behavior and fallback passed')
    # A late grid insert mixes an already vertical card with split columns.
    grid = f"""
      <div id="insert" style="display:grid;grid-template-columns:1fr 1fr">
        {direct}
        <div data-component-type="s-search-result">{nested}</div>
      </div>"""
    page.locator('body').evaluate("(el,html)=>el.insertAdjacentHTML('beforeend',html)", grid)
    rows = page.locator('#insert > div')
    rows.last.locator('[data-family-stack]').wait_for()
    for width in (260, 280, 320, 344, 412):
        page.set_viewport_size(dict(width=width, height=800))
        first, second = rows.all()
        # Read both sides in the same frame. Chromium can adjust the scroll
        # anchor between separate Playwright calls after a resize.
        assert rows.evaluate_all('([a,b])=>b.getBoundingClientRect().top>=a.getBoundingClientRect().bottom')
        for row in (first, second):
            assert row.evaluate('''el=>{
              const photo=el.querySelector('img').getBoundingClientRect();
              const name=el.querySelector('h2').getBoundingClientRect();
              return photo.bottom<=name.top && name.width>=0.9*el.parentElement.clientWidth;
            }''')
            assert row.locator('h2').text_content() == title
        assert second.locator('.a-price').inner_text() == '$12.50'
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    print('Mixed cards in a two-column insert passed')
    browser.close()
