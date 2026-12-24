// Extras for Simple browsing. Leave the site's own links, gallery, search and
// navigation available. No saved browsing history or added network endpoints.
(() => {
  if (!['https://www.amazon.com','https://amazon.com'].includes(location.origin)
      || document.getElementById('family-browse')) return;
  const home = () => /^\/(?:ref=[^/]*|gp\/(?:aw\/(?:h|home)|homepage)|gateway)?\/?$/.test(location.pathname);
  const product = () => /\/(?:dp|gp\/product|gp\/aw\/d)\/[A-Z0-9]{10}(?:\/|$)/.test(location.pathname);
  const off = new Set((document.documentElement.dataset.familyOff || '').split(' '));
  if (off.has('simple') || (!home() && !product())) return;
  const style = document.createElement('style');
  style.id = 'family-browse';
  style.textContent = `
    html[data-family-quiet] [data-family-offer] {display:none!important}
    .family-browse-button {
      box-sizing:border-box; min-width:0; width:100%; min-height:52px; max-width:100%;
      padding:8px 4px; margin:6px 0; border:2px solid #143f63; border-radius:12px;
      color:#143f63; background:#fff; font:600 max(18px,1rem)/1.25 sans-serif;
      white-space:normal; overflow-wrap:anywhere; touch-action:manipulation;
    }
    html:not([data-family-off~="contrast"]) .family-browse-button:not(:disabled) {
      border:3px solid #08365a;color:#08365a;background:#fff
    }
    .family-browse-button:focus-visible {outline:3px solid #086ea3;outline-offset:1px}
    .family-browse-button:disabled {border-color:#ccc;color:#666;background:#eee}
    #family-photos[open] {
      box-sizing:border-box; display:flex; flex-direction:column; padding:8px; margin:0;
      position:fixed; inset:0; width:100%; max-width:none; height:100%; max-height:none;
      border:0; background:white; color:#143f63; overflow:auto; overscroll-behavior:contain;
    }
    #family-photos .family-photo-row {display:flex; gap:8px; align-items:stretch}
    #family-photos .family-photo-row[hidden] {display:none}
    #family-photos .family-photo-stage {flex:1; min-height:80px; overflow:auto; overscroll-behavior:contain}
    #family-photos img {display:block; width:100%; height:100%; max-width:none; max-height:none; object-fit:contain}
    #family-photos .family-photo-zoom img {width:200%;height:200%}
    #family-photos [role=status] {text-align:center; font:600 max(18px,1rem)/1.3 sans-serif; overflow-wrap:anywhere}
  `;
  (document.head || document.documentElement).append(style);
  const make = (tag,cls) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    return el;
  };
  function button(text,fn) {
    const b = make('button','family-browse-button');
    b.type = 'button';
    b.textContent = text;
    b.addEventListener('click',e=>{e.stopPropagation();fn();});
    return b;
  }

  // Limit the home filter to standalone promotional cards. Keep the active
  // browsing section, account notices and the native header/footer in place.
  let quiet = true;
  const show = button('Show deals and suggestions',()=>{
    quiet = !quiet;
    refreshHome();
  });
  function refreshHome() {
    const deals = new Set();
    if (home() && !off.has('promos')) {
      for (const heading of document.querySelectorAll('.a-cardui-header h2,.a-cardui-header h3,.a-cardui-header [role=heading],#gw-layout h2,#gw-content-grid h2,[data-cel-widget] h2')) {
        const label = heading.textContent.replace(/\s+/g,' ').trim();
        if (!/^(?:deals for you|items you may like|consider these items|selected for you|top deals|deals of the day|recommended for you|more items to consider|inspired by your browsing history)$/i.test(label)) continue;
        const box = heading.closest('.a-cardui,section,[data-cel-widget]');
        if (!box || box.closest('form,nav,header,a,button,dialog,[role=dialog]') ||
            box.querySelector('input,form,[role=alert],#productTitle,#sc-active-cart,[data-component-type="s-search-result"]') ||
            box.querySelectorAll('h2,h3,[role=heading]').length !== 1) continue;
        deals.add(box);
      }
    }
    for (const box of document.querySelectorAll('[data-family-offer]')) {
      if (!deals.has(box)) box.removeAttribute('data-family-offer');
    }
    for (const box of deals) box.setAttribute('data-family-offer','');
    const first = deals.values().next().value;
    if (first) {
      const label = quiet ? 'Show deals and suggestions' : 'Hide deals and suggestions';
      if (show.textContent !== label) show.textContent = label;
      show.setAttribute('aria-expanded',String(!quiet));
      if (first.previousElementSibling !== show) first.before(show);
    } else show.remove();
    document.documentElement.toggleAttribute('data-family-quiet',!!first && quiet);
  }

  const galleries = '#imageBlock_feature_div,#imageBlock,#main-image-container,#imageCarousel_feature_div,#image-block';
  function photos(gallery) {
    const found = new Map();
    for (const img of gallery.querySelectorAll('img')) {
      if (!img.complete || Math.max(img.naturalWidth,img.naturalHeight) < 200 ||
          img.closest('video,#altImages,.videoThumbnail,[data-video-url],[data-family-muted],#twister,[id^=variation_]')) continue;
      const src = img.currentSrc || img.src;
      if (!/^https:\/\/(?:m\.media-amazon\.com|images(?:-[a-z0-9]+)?\.ssl-images-amazon\.com|images\.amazon\.com)\/images\/I\//i.test(src)) continue;
      const key = src.split('/').pop().split('.')[0];
      if (!found.has(key)) found.set(key,{src,alt:img.alt});
    }
    return [...found.values()];
  }
  let viewer, gallery, productKey;
  function currentKey() {
    const values = [...document.querySelectorAll('#ASIN,#buybox input[name="ASIN"]')].map(el=>el.value);
    return JSON.stringify([location.pathname,...values]);
  }
  const view = button('View photos',()=>{
    if (!gallery?.isConnected || viewer?.open || !product()) return;
    const images = photos(gallery);
    if (!images.length) return;
    productKey = currentKey();
    const d = make('dialog');
    d.id = 'family-photos';
    d.setAttribute('aria-label','Product photos');
    const top = make('div','family-photo-row');
    const stage = make('div','family-photo-stage');
    const pic = make('img');
    const count = make('div');
    count.setAttribute('role','status');
    const controls = make('div','family-photo-row');
    let index = 0;
    const zoom = button('Larger',()=>magnify(!stage.classList.contains('family-photo-zoom')));
    const close = button('Close',()=>d.close());
    const prev = button('Previous',()=>display(index-1));
    const next = button('Next',()=>display(index+1));
    function magnify(large) {
      stage.classList.toggle('family-photo-zoom',large);
      zoom.textContent = large ? 'Fit' : 'Larger';
      stage.scrollLeft = (stage.scrollWidth-stage.clientWidth)/2;
      stage.scrollTop = (stage.scrollHeight-stage.clientHeight)/2;
    }
    function display(i) {
      if (i<0 || i>=images.length) return;
      index = i;
      pic.alt = images[i].alt || 'Product photo';
      pic.src = images[i].src;
      count.textContent = (i+1)+' of '+images.length;
      prev.disabled = i === 0;
      next.disabled = i === images.length-1;
      magnify(false);
    }
    pic.onerror = () => d.close();
    d.addEventListener('close',()=>{
      d.remove();
      if (viewer === d) viewer = null;
    },{once:true});
    top.append(close,zoom);
    controls.append(prev,next);
    controls.hidden = images.length === 1;
    stage.append(pic);
    d.append(top,stage,count,controls);
    document.body.append(d);
    viewer = d;
    display(0);
    d.showModal();
  });
  function refreshPhotos() {
    if (typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
    const block = product() && document.getElementById('productTitle') && document.querySelector(galleries);
    if (viewer?.open && (block !== gallery || productKey !== currentKey() ||
        !photos(block).some(image=>image.src === viewer.querySelector('img').src))) viewer.close();
    gallery = block;
    if (!block || block.closest('form,a,button,[role=button],[hidden],[aria-hidden=true]') || !photos(block).length) {
      view.remove();
      return;
    }
    // The description preview uses the slot immediately after the gallery.
    const place = block.nextElementSibling?.id === 'family-preview' ? block.nextElementSibling : block;
    if (place.nextElementSibling !== view) place.after(view);
  }
  let pending = false;
  function refresh() {
    pending = false;
    if (home() || show.isConnected) refreshHome();
    if (product() || view.isConnected || viewer) refreshPhotos();
  }
  function schedule() {
    if (!pending) {pending = true;requestAnimationFrame(refresh);}
  }
  refresh();
  new MutationObserver(records=>{
    if (records.some(r=>r.type === 'childList' || r.target.matches('#ASIN,#buybox input[name="ASIN"]') ||
        r.target.closest(galleries))) schedule();
  }).observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['src','srcset','value']});
  document.addEventListener('change',schedule,true);
  document.addEventListener('load',e=>{
    if (e.target instanceof HTMLImageElement && e.target.closest(galleries)) schedule();
  },true);
  window.addEventListener('popstate',schedule);
  window.addEventListener('pagehide',()=>{if (viewer?.open) viewer.close();});
})();
