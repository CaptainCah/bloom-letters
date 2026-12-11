/* A print is drawn from the same developed plate shown in the browser. */
(() => {
  'use strict';

  const WIDTH = 1080;
  const MARGIN = 69;
  const PLATE_TOP = 160;
  const PLATE_WIDTH = WIDTH - MARGIN * 2;
  const PLATE_HEIGHT = Math.round(PLATE_WIDTH * 5 / 4);
  const PLATE_BOTTOM = PLATE_TOP + PLATE_HEIGHT;
  const INK = '#172f56';
  const SERIF = '"Songti SC", "Noto Serif CJK SC", "Source Han Serif SC", "STSong", "SimSun", Georgia, serif';
  const LATIN = '"Baskerville", "Iowan Old Style", "Palatino Linotype", Georgia, serif';
  const graphemes = typeof Intl.Segmenter === 'function'
    ? new Intl.Segmenter('zh', { granularity: 'grapheme' })
    : null;

  function characters(value) {
    const text = String(value ?? '');
    if (graphemes) return Array.from(graphemes.segment(text), ({ segment }) => segment);
    // Older engines still keep combining marks, joined emoji and flag pairs together.
    return text.match(/(?:[\u{1f1e6}-\u{1f1ff}]{2}|.)[\p{Mark}\u{1f3fb}-\u{1f3ff}\u{e0020}-\u{e007f}]*(?:\u200d.[\p{Mark}\u{1f3fb}-\u{1f3ff}\u{e0020}-\u{e007f}]*)*/gsu) || [];
  }

  function limitedText(value, limit) {
    return characters(String(value ?? '').replace(/\r\n?/g, '\n')).slice(0, limit).join('');
  }

  // Preserve deliberate paragraph breaks, and prefer breaks between English words.
  function wrapParagraph(ctx, text, width) {
    if (!text) return [''];
    const units = characters(text);
    const rows = [];
    const closing = /^[、。，．：；！？…）】」』〉》’”»,.!?:;%)\]}]/u;
    const opening = /^[（【「『〈《‘“«(\[{]$/u;
    const latin = /^[\p{Script=Latin}\p{Number}'’_-]$/u;
    let start = 0;

    while (start < units.length) {
      let end = start + 1;
      let lastBreak = 0;
      let line = units[start];
      while (end < units.length) {
        const left = units[end - 1];
        const right = units[end];
        if (!closing.test(right) && !opening.test(left) && !(latin.test(left) && latin.test(right))) {
          lastBreak = end;
        }
        if (ctx.measureText(line + right).width > width) break;
        line += right;
        end++;
      }
      if (end < units.length && lastBreak > start) end = lastBreak;
      rows.push(units.slice(start, end).join('').trimEnd());
      start = end;
      while (start < units.length && /^(?: |\t)$/u.test(units[start])) start++;
    }
    return rows;
  }

  function drawPaper(ctx, height, seed) {
    let state = 2166136261;
    for (const char of String(seed ?? 'bloom')) {
      state = Math.imul(state ^ char.codePointAt(0), 16777619);
    }
    function random() {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    }
    const tile = document.createElement('canvas');
    tile.width = 217;
    tile.height = 211;
    const paper = tile.getContext('2d');
    const pixels = paper.createImageData(tile.width, tile.height);
    for (let i = 0; i < pixels.data.length; i += 4) {
      const grain = Math.round((random() + random() - 1) * 5);
      pixels.data[i] = 244 + grain;
      pixels.data[i + 1] = 239 + grain;
      pixels.data[i + 2] = 228 + grain;
      pixels.data[i + 3] = 255;
    }
    paper.putImageData(pixels, 0, 0);
    paper.lineWidth = 0.65;
    paper.strokeStyle = 'rgba(106, 89, 61, .12)';
    paper.beginPath();
    for (let i = 0; i < 95; i++) {
      const x = random() * tile.width;
      const y = random() * tile.height;
      paper.moveTo(x, y);
      paper.lineTo(x + random() * 3 - 1.5, y + 0.7 + random() * 2);
    }
    paper.stroke();
    ctx.fillStyle = ctx.createPattern(tile, 'repeat');
    ctx.fillRect(0, 0, WIDTH, height);
  }

  // A six-petal printer's flower, drawn as a single little woodcut.
  function drawFleuron(ctx, x, y) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = INK;
    for (let i = 0; i < 6; i++) {
      ctx.save();
      ctx.rotate(i * Math.PI / 3 + 0.2);
      ctx.beginPath();
      ctx.moveTo(0.6, -3.3);
      ctx.bezierCurveTo(2.5, -8.5, 8.6, -12, 5.2, -17);
      ctx.bezierCurveTo(2.8, -20.5, -2.6, -18.6, -3.3, -14.5);
      ctx.bezierCurveTo(-4.1, -10.7, -1.9, -6, 0.6, -3.3);
      ctx.fill();
      ctx.restore();
    }
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawMasthead(ctx) {
    ctx.fillStyle = INK;
    ctx.textBaseline = 'alphabetic';
    drawFleuron(ctx, MARGIN + 19, 99);
    ctx.font = `39px ${SERIF}`;
    let x = MARGIN + 59;
    for (const character of '见字开花') {
      ctx.fillText(character, x, 112);
      x += ctx.measureText(character).width + 2.7;
    }
    ctx.textAlign = 'right';
    ctx.font = `italic 37px ${LATIN}`;
    ctx.fillText('Bloom Letters', WIDTH - MARGIN, 111);
    ctx.textAlign = 'left';
  }

  function drawPlate(ctx, artCanvas) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    const scale = Math.min(PLATE_WIDTH / artCanvas.width, PLATE_HEIGHT / artCanvas.height);
    const w = artCanvas.width * scale;
    const h = artCanvas.height * scale;
    const left = MARGIN + (PLATE_WIDTH - w) / 2;
    const top = PLATE_TOP + (PLATE_HEIGHT - h) / 2;
    ctx.drawImage(artCanvas, left, top, w, h);
    // A pair of opposing registration marks sits outside the image area.
    ctx.strokeStyle = 'rgba(23, 47, 86, .42)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(left - 16, top - 5);
    ctx.lineTo(left - 5, top - 5);
    ctx.lineTo(left - 5, top - 16);
    ctx.moveTo(left + w + 16, top + h + 5);
    ctx.lineTo(left + w + 5, top + h + 5);
    ctx.lineTo(left + w + 5, top + h + 16);
    ctx.stroke();
  }

  function render(artCanvas, { note = '', signature = '', seed = 0 } = {}) {
    if (!artCanvas?.width || !artCanvas.height) throw new TypeError('花影还未生成');
    const canvas = document.createElement('canvas');
    canvas.width = WIDTH;
    const ctx = canvas.getContext('2d');
    const noteText = limitedText(note, 96);
    const name = limitedText(signature, 20).replace(/\s+/gu, ' ').trim();
    const noteFont = `46px ${SERIF}`;
    ctx.font = noteFont;
    const rows = noteText ? noteText.split('\n').flatMap(line => wrapParagraph(ctx, line, PLATE_WIDTH - 12)) : [];
    const leading = 72;
    const firstBaseline = PLATE_BOTTOM + 107;
    const lastBaseline = rows.length ? firstBaseline + (rows.length - 1) * leading : PLATE_BOTTOM;
    const signatureBaseline = lastBaseline + (rows.length ? 86 : 100);
    canvas.height = (name ? signatureBaseline : lastBaseline) + 91;

    drawPaper(ctx, canvas.height, seed);
    drawMasthead(ctx);
    drawPlate(ctx, artCanvas);
    ctx.fillStyle = INK;
    ctx.font = noteFont;
    rows.forEach((line, i) => ctx.fillText(line, MARGIN + 4, firstBaseline + i * leading));
    if (name) {
      ctx.font = `32px ${SERIF}`;
      const nameWidth = ctx.measureText(name).width;
      ctx.textAlign = 'right';
      ctx.fillText(name, WIDTH - MARGIN - 5, signatureBaseline);
      ctx.fillStyle = '#79879a';
      ctx.fillRect(WIDTH - MARGIN - 25 - nameWidth - 42, signatureBaseline - 10, 42, 1.4);
    }
    return canvas;
  }

  window.BloomPrint = Object.freeze({ render });
})();
