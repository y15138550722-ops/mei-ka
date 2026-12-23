export function bindSupplierNameSelect(form, names) {
  const input = form.elements.name;
  input.removeAttribute('list');
  form.querySelector('datalist')?.remove();
  const wrapper = document.createElement('div');
  wrapper.className = 'supplier-name-select';
  input.before(wrapper);
  wrapper.append(input);
  const toggle = document.createElement('button');
  toggle.type = 'button';
  toggle.className = 'supplier-name-toggle';
  toggle.setAttribute('aria-label', '展开供应商选项');
  toggle.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="m6 9 6 6 6-6"/></svg>';
  wrapper.append(toggle);
  const list = document.createElement('div');
  list.className = 'supplier-name-options';
  list.id = 'supplier-name-list';
  list.setAttribute('role', 'listbox');
  list.hidden = true;
  wrapper.append(list);
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', list.id);
  input.setAttribute('aria-expanded', 'false');
  let active = -1;
  let matches = [];
  function close() { list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; }
  function choose(name) { input.value = name; input.dispatchEvent(new Event('input', {bubbles:true})); close(); input.focus(); }
  function render(all = false) {
    matches = names.filter(name => all || name.toLowerCase().includes(input.value.trim().toLowerCase()));
    list.replaceChildren(); active = -1;
    input.removeAttribute('aria-activedescendant');
    const caption = document.createElement('div'); caption.className = 'supplier-name-caption';caption.textContent = '常用供应商';list.append(caption);
    for (const [index, name] of matches.entries()) {
      const option = document.createElement('button'); option.type='button';option.id=`supplier-name-option-${index}`;option.setAttribute('role','option');option.setAttribute('aria-selected',String(name===input.value));option.textContent=name;
      option.onmousedown=event=>event.preventDefault();option.onclick=()=>choose(name);list.append(option);
    }
    if (!matches.length) {const hint=document.createElement('div');hint.className='supplier-name-empty';hint.textContent='暂无匹配选项，可直接使用输入的名称';list.append(hint);}
    list.hidden=false;input.setAttribute('aria-expanded','true');
  }
  input.addEventListener('input',()=>render());
  input.onclick=()=>render(true);
  input.onkeydown=event=>{
    if(event.key==='Escape'&&!list.hidden){event.preventDefault();event.stopPropagation();close();}
    else if(event.key==='ArrowDown'||event.key==='ArrowUp'){
      event.preventDefault();if(list.hidden)render(true);if(!matches.length)return;
      active=(active+(event.key==='ArrowDown'?1:-1)+matches.length)%matches.length;
      list.querySelectorAll('[role="option"]').forEach((option,i)=>option.classList.toggle('is-active',i===active));
      input.setAttribute('aria-activedescendant',`supplier-name-option-${active}`);
    }else if(event.key==='Enter'&&!list.hidden){event.preventDefault();if(active>=0)choose(matches[active]);else close();}
    else if(event.key==='Tab')close();
  };
  toggle.onclick=()=>{if(list.hidden){input.focus();render(true);}else close();};
  wrapper.addEventListener('focusout',event=>{if(!wrapper.contains(event.relatedTarget))close();});
  form.addEventListener('pointerdown',event=>{if(!wrapper.contains(event.target))close();});
}
