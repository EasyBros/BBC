// 하단 시트(bottom sheet)와 확인 시트. confirm()/alert() 대신 사용한다.
export function openSheet(html, { onClose } = {}) {
  const back = document.createElement('div');
  back.className = 'm-sheet-back';
  back.innerHTML = `<div class="m-sheet" role="dialog" aria-modal="true">${html}</div>`;
  let closed = false;
  const close = () => { if (closed) return; closed = true; back.remove(); onClose?.(); };
  back.addEventListener('click', (e) => { if (e.target === back) close(); });
  document.body.append(back);
  return { el: back.firstElementChild, close };
}

export function confirmSheet(message, okLabel = '확인') {
  return new Promise((resolve) => {
    let done = false;
    const finish = (value) => { if (!done) { done = true; resolve(value); } };
    const { el, close } = openSheet(
      '<p class="m-sheet-msg"></p><div class="m-sheet-actions"><button type="button" class="m-btn" data-x="no"><span>취소</span></button><button type="button" class="m-btn danger" data-x="ok"><span></span></button></div>',
      { onClose: () => finish(false) },
    );
    el.querySelector('.m-sheet-msg').textContent = message;
    el.querySelector('[data-x="ok"] span').textContent = okLabel;
    el.addEventListener('click', (e) => {
      const button = e.target.closest('[data-x]');
      if (!button) return;
      finish(button.dataset.x === 'ok');
      close();
    });
  });
}
