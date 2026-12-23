export function bindSupplierDateRange(form) {
  const start = form.querySelector('[name="joinedAt"]');
  const end = form.querySelector('[name="joinedUntil"]');
  const host = form.querySelector('.supplier-date-range');
  const panel = document.createElement('div');
  panel.className = 'supplier-range-calendar';
  panel.hidden = true;
  host.append(panel);
  let month = new Date();
  let selecting = 'start';
  const key = (y, m, d) => `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const trigger = host.querySelector('.supplier-range-trigger');
  const display = host.querySelector('[data-range-value]');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', '选择合作起止时间');
  const updateDisplay = () => {
    display.textContent = start.value ? start.value + ' — ' + (end.value || '请选择结束日期') : '开始日期 — 结束日期';
    trigger.classList.toggle('has-value', Boolean(start.value));
  };
  updateDisplay();
  trigger.onclick = () => panel.hidden ? open(start.value && !end.value ? 'end' : 'start') : close();
  trigger.onkeydown = event => {
    if(event.key === 'ArrowDown') {event.preventDefault();open(start.value && !end.value ? 'end' : 'start');panel.querySelector('[data-day]:not(:disabled)')?.focus();}
  };
  function open(part) {
    selecting = part === 'end' && start.value ? 'end' : 'start';
    const value = selecting === 'end' ? end.value || start.value : start.value;
    if (value) month = new Date(`${value}T12:00:00`);
    panel.hidden = false;
    trigger.setAttribute('aria-expanded', 'true');
    render();
  }
  function close() {
    panel.hidden = true;
    trigger.setAttribute('aria-expanded', 'false');
  }
  function render() {
    const y = month.getFullYear(), m = month.getMonth();
    const offset = (new Date(y, m, 1).getDay() + 6) % 7;
    const count = new Date(y, m + 1, 0).getDate();
    panel.innerHTML = `<div class="supplier-calendar-heading"><button type="button" data-month="-1" aria-label="上个月">‹</button><b>${y}年 ${m + 1}月</b><button type="button" data-month="1" aria-label="下个月">›</button></div><p role="status">${selecting === 'start' ? '请选择开始日期' : '请选择结束日期'}</p><div class="supplier-calendar-days">${['一','二','三','四','五','六','日'].map(d=>`<span>${d}</span>`).join('')}${'<span></span>'.repeat(offset)}${Array.from({length:count},(_,i)=>{const date=key(y,m,i+1);return `<button type="button" data-day="${date}" aria-label="${date}" ${selecting==='end'&&date<start.value?'disabled':''} class="${date===start.value||date===end.value?'selected':start.value&&end.value&&date>start.value&&date<end.value?'in-range':''}">${i+1}</button>`;}).join('')}</div><div class="supplier-calendar-bottom"><button type="button" data-clear>清空</button><button type="button" data-close-calendar>收起</button></div>`;
    panel.querySelectorAll('[data-month]').forEach(button=>button.onclick=()=>{month=new Date(y,m+Number(button.dataset.month),1);render();});
    panel.querySelectorAll('[data-day]').forEach(button=>button.onclick=()=>{
      if(selecting==='start') {start.value=button.dataset.day;end.value='';selecting='end';updateDisplay();render();panel.querySelector(`[data-day="${start.value}"]`)?.focus();}
      else {end.value=button.dataset.day;updateDisplay();close();trigger.focus();}
    });
    panel.querySelector('[data-clear]').onclick=()=>{start.value='';end.value='';selecting='start';updateDisplay();render();};
    panel.querySelector('[data-close-calendar]').onclick=close;
  }
  host.addEventListener('keydown',event=>{if(event.key==='Escape'&&!panel.hidden){event.stopPropagation();close();trigger.focus();}});
  const submit = form.onsubmit;
  form.onsubmit = event => {
    if ((start.value || end.value) && (!start.value || !end.value)) {event.preventDefault();open(!start.value?'start':'end');panel.querySelector('[data-day]:not(:disabled)')?.focus();return;}
    submit.call(form,event);
  };
}
