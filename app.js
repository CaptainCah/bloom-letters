(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const art = $('art');
  const noteField = $('note');
  const signatureField = $('signature');
  const caption = $('caption');
  const byline = $('byline');
  const status = $('status');
  const defaultNote = noteField.defaultValue;
  const firstSeed = 817243;
  const publicHome = 'https://captaincah.github.io/bloom-letters/';
  const home = /^https?:$/.test(location.protocol)
    ? new URL(location.pathname, location.origin).href
    : publicHome;
  const segmenter = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('zh', {granularity: 'grapheme'})
    : null;
  const characters = value => segmenter
    ? [...segmenter.segment(value)].map(part => part.segment)
    : Array.from(value);
  const limit = (value, max) => characters(value).slice(0, max).join('');
  let seed = firstSeed;
  let dialog;
  let modalObjectURL;

  function encode(letter) {
    const data = new TextEncoder().encode(JSON.stringify([letter.seed, letter.note, letter.signature]));
    const base64 = btoa(String.fromCharCode(...data)).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
    return '#b1.' + base64;
  }

  function decode(hash) {
    if (!/^#b1\.[A-Za-z0-9_-]{1,15000}$/.test(hash)) return null;
    try {
      const bytes = Uint8Array.from(atob(hash.slice(4).replaceAll('-', '+').replaceAll('_', '/')), char => char.charCodeAt(0));
      const values = JSON.parse(new TextDecoder('utf-8', {fatal:true}).decode(bytes));
      if (!Array.isArray(values) || values.length !== 3) return null;
      const [seed, note, signature] = values;
      if (!Number.isInteger(seed) || seed < 0 || seed > 4294967295 ||
          typeof note !== 'string' || !note.trim() || typeof signature !== 'string' ||
          note.length > 1152 || signature.length > 240 ||
          characters(note).length > 96 || characters(signature).length > 20) return null;
      return {seed, note, signature};
    } catch { return null; }
  }

  function currentLetter() {
    return {seed, note: noteField.value.trim(), signature: signatureField.value.trim()};
  }

  function draw() {
    window.BloomArt.render(art, seed);
    const plate = $('plate-no');
    if (plate) plate.textContent = seed.toString(36).toUpperCase().padStart(5, '0');
  }

  function updateCaption() {
    const letter = currentLetter();
    caption.textContent = letter.note;
    byline.textContent = letter.signature;
    byline.hidden = !letter.signature;
  }

  function display(letter, invalid = false) {
    document.body.dataset.mode = letter ? 'recipient' : 'compose';
    document.body.classList.remove('opened');
    seed = letter ? letter.seed : firstSeed;
    noteField.value = letter ? letter.note : defaultNote;
    signatureField.value = letter ? letter.signature : '';
    status.textContent = invalid ? '这封信的链接不完整。你可以在这里另写一封。' : '';
    updateCaption();
    draw();
  }

  function loadLocation() {
    const letter = decode(location.hash);
    display(letter, !!location.hash && !letter);
  }

  function nextSeed() {
    const a = new Uint32Array(1);
    crypto.getRandomValues(a);
    return a[0] === seed ? (seed + 1) >>> 0 : a[0];
  }

  function validLetter() {
    const letter = currentLetter();
    if (letter.note) return letter;
    noteField.focus();
    status.textContent = '写一句想寄给对方的话吧。';
    return null;
  }

  function element(name, text, className) {
    const el = document.createElement(name);
    if (text) el.textContent = text;
    if (className) el.className = className;
    return el;
  }

  function modal(title, description) {
    if (!dialog) {
      dialog = element('dialog', '', 'letter-dialog');
      dialog.setAttribute('aria-labelledby', 'dialog-title');
      document.body.append(dialog);
      dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const outside = event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom;
        if (outside) dialog.close();
      });
      dialog.addEventListener('close', () => {
        if (modalObjectURL) URL.revokeObjectURL(modalObjectURL);
        modalObjectURL = undefined;
      });
    }
    const heading = element('h2', title);
    heading.id = 'dialog-title';
    const close = element('button', '关闭', 'dialog-close');
    close.type = 'button';
    close.addEventListener('click', () => dialog.close());
    dialog.replaceChildren(close, heading, element('p', description));
    return dialog;
  }

  async function copyURL(field, response) {
    let copied = false;
    try {
      await navigator.clipboard.writeText(field.value);
      copied = true;
    } catch {
      field.focus();
      field.select();
      try { copied = document.execCommand('copy'); } catch {}
    }
    response.textContent = copied ? '链接已复制，可以寄给对方了。' : '链接已选中，长按或用复制快捷键即可。';
  }

  function shareLetter() {
    const letter = validLetter();
    if (!letter) return;
    const url = home + encode(letter);
    const sheet = modal('花笺封好了。', '把链接发给想念的人，对方就能拆开这封信。');
    const field = element('input', '', 'dialog-field');
    field.type = 'url';
    field.readOnly = true;
    field.value = url;
    field.setAttribute('aria-label', '收信链接');
    field.addEventListener('focus', () => field.select());
    const actions = element('div', '', 'dialog-actions');
    const copy = element('button', '复制收信链接', 'dialog-primary');
    copy.autofocus = true;
    const response = element('p', '', 'dialog-feedback');
    response.setAttribute('role', 'status');
    copy.addEventListener('click', () => copyURL(field, response));
    actions.append(copy);
    if (typeof navigator.share === 'function') {
      const native = element('button', '系统分享', 'dialog-secondary');
      native.addEventListener('click', async () => {
        try { await navigator.share({title:'见字开花', url}); }
        catch (e) { if (e.name !== 'AbortError') response.textContent = '请复制上面的收信链接。'; }
      });
      actions.append(native);
    }
    const preview = element('a', '看看对方收到的信', 'dialog-preview');
    preview.href = url;
    preview.target = '_blank';
    preview.rel = 'noopener noreferrer';
    sheet.append(field, actions, preview, response);
    sheet.showModal();
  }

  function blobFromCanvas(canvas) {
    return new Promise((resolve, reject) => canvas.toBlob(blob => {
      if (blob) resolve(blob);
      else reject(new Error('Empty PNG'));
    }, 'image/png'));
  }

  async function saveLetter() {
    const letter = validLetter();
    if (!letter) return;
    const button = $('save');
    button.disabled = true;
    try {
      const print = window.BloomPrint.render(art, letter);
      const blob = await blobFromCanvas(print);
      const url = URL.createObjectURL(blob);
      const filename = '见字开花-' + seed.toString(36).toUpperCase() + '.png';
      const link = element('a', '下载原图', 'dialog-primary');
      link.href = url;
      link.download = filename;
      if (matchMedia('(pointer: coarse)').matches) {
        const sheet = modal('留住这张花笺', '长按花笺可以存图，也可以下载原图。');
        modalObjectURL = url;
        const img = element('img', '', 'dialog-print');
        img.alt = '含有花束、寄语和署名的完整花笺';
        img.src = url;
        sheet.append(img, link);
        sheet.showModal();
      } else {
        document.body.append(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        status.textContent = '花笺已生成，正在下载 PNG。';
      }
    } catch {
      status.textContent = '图片生成失败，请再试一次。';
    } finally {
      button.disabled = false;
    }
  }

  for (const [field, max] of [[noteField, 96], [signatureField, 20]]) {
    // Native maxlength counts UTF-16 code units. Limit whole characters instead.
    field.removeAttribute('maxlength');
    const refresh = () => {
      const text = limit(field.value.slice(0, max * 12), max);
      if (text !== field.value) field.value = text;
      status.textContent = '';
      updateCaption();
    };
    field.addEventListener('input', event => { if (!event.isComposing) refresh(); });
    field.addEventListener('compositionend', refresh);
  }

  $('shuffle').addEventListener('click', () => {
    seed = nextSeed();
    draw();
    if (art.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      art.animate([{opacity:0.55}, {opacity:1}], {duration:360});
    }
    status.textContent = '已换好花。';
  });
  $('share').addEventListener('click', shareLetter);
  $('save').addEventListener('click', saveLetter);
  $('reveal').addEventListener('click', () => {
    document.body.classList.add('opened');
    requestAnimationFrame(() => caption.focus({preventScroll:true}));
  });
  $('compose').addEventListener('click', () => {
    try { history.pushState(null, '', location.href.split('#')[0]); }
    catch { location.hash = ''; }
    display(null);
    seed = nextSeed();
    draw();
    window.scrollTo(0,0);
    noteField.focus({preventScroll:true});
  });
  window.addEventListener('hashchange', loadLocation);
  loadLocation();
})();
