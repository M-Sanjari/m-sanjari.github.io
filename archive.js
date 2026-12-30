
(function () {
  'use strict';
  const root = document.querySelector('.ms-publications');
  if (!root) return;
  const q = root.querySelector('#ms-query');
  const type = root.querySelector('#ms-category');
  const year = root.querySelector('#ms-year');
  const status = root.querySelector('.status');
  const empty = root.querySelector('.empty');
  const norm = text => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const groups = Array.from(root.querySelectorAll('.category')).map(section => ({
    section,
    type: section.dataset.type,
    count: section.querySelector('.category-count'),
    items: Array.from(section.querySelectorAll('.publication')).map(el => ({
      el, year: el.dataset.year, text: norm(el.textContent.replace(/\s+/g, ' '))
    }))
  }));
  const total = groups.reduce((n, group) => n + group.items.length, 0);
  function update() {
    const tokens = norm(q.value.trim()).split(/\s+/).filter(Boolean);
    let visible = 0;
    groups.forEach(g => {
      let count = 0;
      g.items.forEach(item => {
        const show = (!type.value || type.value === g.type) &&
          (!year.value || year.value === item.year) &&
          tokens.every(token => item.text.includes(token));
        item.el.hidden = !show;
        if (show) count++;
      });
      g.section.hidden = count === 0;
      g.count.textContent = count === g.items.length ? '(' + count + ')' : '(' + count + ' of ' + g.items.length + ')';
      visible += count;
    });
    empty.hidden = visible !== 0;
    status.textContent = visible === total
        ? 'Showing all ' + total + ' records'
        : 'Showing ' + visible + ' of ' + total + ' records';
  }
  q.addEventListener('input', update);
  type.addEventListener('change', update);
  year.addEventListener('change', update);
  root.querySelector('.reset').addEventListener('click', () => {
    q.value = ''; type.value = ''; year.value = ''; update(); q.focus();
  });
  root.querySelector('.control-panel').hidden = false;
  update();
})();
