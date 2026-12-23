(() => {
  if (!['https://www.amazon.com','https://amazon.com'].includes(location.origin)
      || document.getElementById('family-layout')) return;
  const style = document.createElement('style');
  style.id = 'family-layout';
  style.textContent = `
    #productTitle, #title_feature_div, #title,
    [data-component-type="s-search-result"] :is(h2, h2 a, h2 span, [data-cy="title-recipe"], .a-line-clamp-2, .a-line-clamp-3) {
      white-space: normal !important;
      overflow-wrap: anywhere !important;
      height: auto !important;
      max-height: none !important;
      line-height: 1.35 !important;
      -webkit-line-clamp: unset !important;
      overflow: visible !important;
    }
    [data-component-type="s-search-result"] {
      min-width: 0 !important;
      max-width: 100% !important;
      height: auto !important;
      box-sizing: border-box !important;
    }
    @media (max-width: 480px) {
      [data-component-type="s-search-result"] {
        width: 100% !important;
        flex: 0 0 100% !important;
        grid-column: 1 / -1 !important;
      }
      [data-component-type="s-search-result"] .a-section { min-width: 0 !important; }
    }`;
  (document.head || document.documentElement).append(style);
})();
