(() => {
  const frame = document.getElementById('notebook-export');
  const root = document.documentElement;
  const mobile = window.matchMedia('(max-width: 40rem)');
  const chartDialog = document.getElementById('notebook-chart-dialog');
  const chartScroll = chartDialog.querySelector('.notebook-chart-scroll');
  const chartImage = chartDialog.querySelector('.notebook-chart-image');
  const chartTitle = document.getElementById('notebook-chart-title');
  let chartTrigger;
  let resizeObserver;

  chartDialog.addEventListener('close', () => {
    chartImage.replaceChildren();
    chartTrigger?.focus({preventScroll: true});
    chartTrigger = null;
  });

  function addChartButtons(doc) {
    if (typeof chartDialog.showModal !== 'function') return;
    const images = Array.from(doc.querySelectorAll('.output_png img:not(.ml-plot-data)'))
      .filter(image => image.naturalWidth >= 600);

    for (const [index, image] of images.entries()) {
      const source = image.closest('.ml-plot') || image;
      if (source.parentElement.matches('.notebook-chart-open')) continue;
      const number = index + 1;
      const button = doc.createElement('button');
      button.type = 'button';
      button.className = 'notebook-chart-open';
      button.setAttribute('aria-label', 'Enlarge chart ' + number);
      button.setAttribute('aria-haspopup', 'dialog');

      button.addEventListener('click', () => {
        const copy = source.cloneNode(true);
        const enlargedImage = copy.matches('img') ? copy : copy.querySelector('img[data-plot-data]');
        enlargedImage.alt ||= 'Chart ' + number + ' from the notebook';
        chartImage.style.width = image.naturalWidth + 'px';
        chartImage.replaceChildren(copy);
        chartTitle.textContent = 'Enlarged chart ' + number;
        chartTrigger = button;
        chartDialog.showModal();
        chartScroll.scrollTo(0, 0);
      });
      source.before(button);
      button.append(source);
    }
  }

  function watchTableOverflow(notebook, observer) {
    const tables = [];
    for (const scroller of notebook.querySelectorAll('.notebook-table-scroll, .output_html')) {
      const table = scroller.querySelector('table');
      if (!table) continue;

      let hint = scroller.querySelector(':scope > .notebook-table-swipe');
      if (!hint) {
        hint = notebook.ownerDocument.createElement('p');
        hint.className = 'notebook-table-swipe';
        hint.textContent = 'Swipe to see more';
        hint.hidden = true;
        scroller.prepend(hint);

        const tableId = scroller.dataset.tableId || table.closest('[id^="df-"]')?.id;
        const path = notebook.ownerDocument.location.pathname;
        const storageKey = tableId && `portfolio-notebook-table-swipe:v1:${path}:${tableId}`;
        try {
          if (storageKey && localStorage.getItem(storageKey) === 'dismissed') {
            hint.setAttribute('data-dismissed', '');
          }
        } catch { /* Storage can be disabled. */ }

        if (!hint.hasAttribute('data-dismissed')) scroller.addEventListener('scroll', function dismissHint() {
          if (hint.hidden || scroller.scrollLeft <= 0) return;
          hint.setAttribute('data-dismissed', '');
          hint.hidden = true;
          scroller.removeEventListener('scroll', dismissHint);
          try {
            if (storageKey) localStorage.setItem(storageKey, 'dismissed');
          } catch { /* The hint still stays hidden for this visit. */ }
        }, {passive: true});
      }
      tables.push({scroller, hint});
      observer.observe(scroller);
      observer.observe(table);
    }

    return () => {
      for (const {scroller, hint} of tables) {
        hint.hidden = hint.hasAttribute('data-dismissed')
          || !mobile.matches || scroller.scrollWidth <= scroller.clientWidth;
      }
    };
  }

  function fragment() {
    try { return decodeURIComponent(location.hash.slice(1)); }
    catch { return ''; }
  }

  function scrollToCell(id) {
    const cell = frame.contentDocument?.getElementById(id);
    if (!cell || !frame.contentDocument.getElementById('notebook')?.contains(cell)) return;
    const header = document.querySelector('body > header');
    const top = window.scrollY + frame.getBoundingClientRect().top
      + cell.getBoundingClientRect().top - header.offsetHeight - 16;
    window.scrollTo({top, behavior: 'instant'});
    cell.setAttribute('tabindex', '-1');
    cell.focus({preventScroll: true});
  }

  function visitCell(id) {
    const hash = '#' + encodeURIComponent(id);
    if (fragment() !== id) history.pushState(null, '', hash);
    scrollToCell(id);
  }

  function connectNotebook() {
    resizeObserver?.disconnect();
    const doc = frame.contentDocument;
    const notebook = doc?.getElementById('notebook');
    if (!notebook) return;

    function syncTheme() {
      const theme = root.dataset.theme;
      if (theme) doc.documentElement.dataset.theme = theme;
      else delete doc.documentElement.dataset.theme;
    }

    function fitNotebook() {
      frame.style.height = Math.ceil(notebook.getBoundingClientRect().height) + 2 + 'px';
    }

    syncTheme();
    addChartButtons(doc);
    resizeObserver = new ResizeObserver(() => {
      updateTableHints();
      fitNotebook();
    });
    const updateTableHints = watchTableOverflow(notebook, resizeObserver);
    updateTableHints();
    fitNotebook();
    resizeObserver.observe(notebook);

    doc.addEventListener('click', event => {
      const link = event.target.closest('a[href^="#"]');
      if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const id = decodeURIComponent(link.hash.slice(1));
      if (!doc.getElementById(id)) return;
      event.preventDefault();
      visitCell(id);
    });
    scrollToCell(fragment());
  }

  for (const link of document.querySelectorAll('[data-notebook-fragment]')) {
    link.addEventListener('click', event => {
      const id = link.dataset.notebookFragment;
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
          || !frame.contentDocument?.getElementById(id)) return;
      event.preventDefault();
      visitCell(id);
    });
  }

  new MutationObserver(() => {
    const notebookRoot = frame.contentDocument?.documentElement;
    if (notebookRoot) notebookRoot.dataset.theme = root.dataset.theme || '';
  }).observe(root, {attributeFilter: ['data-theme']});

  window.addEventListener('hashchange', () => scrollToCell(fragment()));
  frame.addEventListener('load', connectNotebook);
  if (frame.contentDocument?.readyState === 'complete') connectNotebook();
})();
