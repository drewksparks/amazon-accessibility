(() => {
  if (!['https://www.amazon.com','https://amazon.com'].includes(location.origin)
      || window.familyShareInstalled) return false;
  const card = '[data-component-type="s-search-result"][data-asin]';
  const valid = id => /^[A-Z0-9]{10}$/.test(id || '');
  function current(host) {
    if (host.matches(card)) return host.dataset.asin;
    const path = location.pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d)\/([A-Z0-9]{10})(?:\/|$)/);
    if (!path) return null;
    return document.querySelector('input#ASIN')?.value || path[1];
  }
  function connect(event) {
    if (event.source !== null || event.data !== 'family-port-v1' || !event.ports.length) return;
    window.removeEventListener('message', connect);
    const port = event.ports[0];
    function insert(host) {
      if (!valid(current(host)) || host.querySelector('.family-share')) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'family-share';
      button.textContent = 'Ask Drew';
      button.style.cssText = 'display:block;width:100%;box-sizing:border-box;min-height:56px;' +
        'padding:12px;margin:12px 0;background:#143f63;color:white;border:2px solid #092842;' +
        'font:bold 1.25rem/1.35 sans-serif;white-space:normal;overflow-wrap:anywhere;border-radius:12px';
      button.addEventListener('click', e => {
        e.preventDefault();
        e.stopPropagation();
        const id = current(host);
        if (e.isTrusted && valid(id)) port.postMessage(id);
      });
      host.append(button);
    }
    function scan() {
      document.querySelectorAll(card).forEach(insert);
      const title = document.querySelector('#title_feature_div, #titleSection');
      if (title && title.querySelector('#productTitle')) insert(title);
    }
    let pending = false;
    new MutationObserver(() => {
      if (!pending) {
        pending = true;
        requestAnimationFrame(() => { pending = false; scan(); });
      }
    }).observe(document.documentElement, {childList:true, subtree:true, attributes:true, attributeFilter:['data-asin']});
    scan();
  }
  window.addEventListener('message', connect);
  window.familyShareInstalled = true;
  return true;
})();
