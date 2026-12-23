const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

export function searchableFilterMarkup(key, label, rows, selected = '') {
  const name = rows.find(row => row.id === selected)?.name || '全部';
  return `<div class="workspace-combobox" data-combobox="${key}">
    <label for="filter-${key}">${label}</label>
    <div class="combobox-control"><input id="filter-${key}" role="combobox" aria-autocomplete="list" aria-expanded="false" aria-controls="filter-${key}-options" autocomplete="off" placeholder="搜索${label}" value="${escapeHtml(name)}">
      <input type="hidden" data-filter="${key}" value="${escapeHtml(selected)}">
      <button type="button" class="combobox-toggle" aria-label="展开${label}" tabindex="-1"><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" aria-hidden="true"><path d="m5 7 5 5 5-5"/></svg></button>
    </div><div class="combobox-menu" hidden><div id="filter-${key}-options" role="listbox" aria-label="${label}选项"></div></div>
  </div>`;
}

export function bindSearchableFilters(root, dictionaries) {
  root.querySelectorAll('[data-combobox]').forEach(container => {
    const key = container.dataset.combobox;
    const rows = [{ id: '', name: '全部' }, ...(dictionaries[key] || [])];
    const input = container.querySelector('[role="combobox"]');
    const valueInput = container.querySelector('[data-filter]');
    const menu = container.querySelector('.combobox-menu');
    const list = container.querySelector('[role="listbox"]');
    let visibleRows = [], activeIndex = -1;
    const selectedName = () => rows.find(row => row.id === valueInput.value)?.name || '全部';
    function close() {
      menu.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
      input.value = selectedName();
    }
    function highlight(index) {
      activeIndex = index;
      list.querySelectorAll('[role="option"]').forEach((option, i) => {
        option.classList.toggle('active', i === activeIndex);
        if (i === activeIndex) {
          input.setAttribute('aria-activedescendant', option.id);
          option.scrollIntoView({ block: 'nearest' });
        }
      });
      if (activeIndex < 0) input.removeAttribute('aria-activedescendant');
    }
    function choose(index) {
      const row = visibleRows[index];
      if (!row) return;
      valueInput.value = row.id;
      close();
    }
    function render(query = '') {
      const term = query.trim().toLocaleLowerCase();
      visibleRows = rows.filter(row => !term || row.name.toLocaleLowerCase().includes(term));
      list.innerHTML = visibleRows.length
        ? visibleRows.map((row, index) => `<button type="button" role="option" id="filter-${key}-option-${index}" aria-selected="${row.id === valueInput.value}">${escapeHtml(row.name)}${row.id === valueInput.value ? '<span aria-hidden="true">✓</span>' : ''}</button>`).join('')
        : '<div class="combobox-empty" role="status">暂无匹配选项</div>';
      list.querySelectorAll('[role="option"]').forEach((option, index) => {
        option.onmousedown = event => event.preventDefault();
        option.onclick = () => choose(index);
        option.onmouseenter = () => highlight(index);
      });
      highlight(visibleRows.length ? 0 : -1);
    }
    function open() {
      menu.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      input.value = '';
      render();
    }
    input.onfocus = open;
    input.onclick = () => { if (menu.hidden) open(); };
    input.oninput = () => {
      menu.hidden = false;
      input.setAttribute('aria-expanded', 'true');
      render(input.value);
    };
    input.onkeydown = event => {
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
      else if (event.key === 'Tab') close();
      else if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (menu.hidden) { open(); return; }
        if (visibleRows.length) highlight((activeIndex + (event.key === 'ArrowDown' ? 1 : -1) + visibleRows.length) % visibleRows.length);
      } else if (event.key === 'Enter' && !menu.hidden) {
        event.preventDefault();
        choose(activeIndex);
      }
    };
    container.onfocusout = event => { if (!container.contains(event.relatedTarget)) close(); };
    container.querySelector('.combobox-toggle').onclick = () => {
      if (!menu.hidden) close();
      else { input.focus(); if (menu.hidden) open(); }
    };
  });
}
