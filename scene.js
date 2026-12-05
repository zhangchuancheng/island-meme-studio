/* A stationary original postcard lets the editor be tried before choosing a photo. */
function makePostcard() {
  const card = document.createElement('canvas');
  card.width = card.height = 180;
  const g = card.getContext('2d');
  function rect(color,x,y,w,h) { g.fillStyle=color; g.fillRect(x,y,w,h); }
  function oval(color,x,y,rx,ry) {
    for (let dy=-ry;dy<=ry;dy++) {
      const half=Math.round(rx*Math.sqrt(Math.max(0,1-(dy/ry)**2)));
      rect(color,x-half,y+dy,2*half+1,1);
    }
  }
  function cloud(x,y) {
    rect('#f7f2d9',x,y,32,3);rect('#fff8dd',x+4,y-3,22,4);rect('#fff8dd',x+9,y-6,10,5);
  }
  rect('#c0dfd9',0,0,180,180);
  oval('#f9dfa7',28,29,13,13);cloud(11,40);cloud(125,18);
  for (let x=0;x<180;x+=3) {
    const y=Math.round(68+7*Math.sin(x/19)+4*Math.cos(x/11));
    rect('#9fcbb5',x,y,3,85-y);
    const near=Math.round(78+5*Math.cos(x/13)+2*Math.sin(x/5));
    rect('#7dad96',x,near,3,90-near);
  }
  rect('#dbe6b6',0,85,180,2);rect('#91c6b6',0,87,180,93);
  for(let i=0;i<98;i++) {
    const x=(i*79+7)%181,y=89+(i*37)%90;
    rect(i%4?'#b6d9c2':'#72b39f',x,y,3+(i*7)%14,1);
  }
  function pad(x,y,rx,ry) {
    oval('#6b9f83',x,y+2,rx,ry);oval('#a8c985',x,y,rx,ry);
    rect('#d0dd9a',x-rx+5,y-2,rx-2,1);rect('#91c6b6',x+rx-5,y,7,2);
  }
  pad(18,121,15,4);pad(157,103,12,3);pad(142,159,18,4);
  pad(75,147,42,9);oval('#729b69',74,145,26,4);
  const ink='#355343',leaf='#acd079',light='#c3dc8d',shade='#8db66e';
  oval(ink,75,130,20,16);oval('#f1ba7f',75,130,18,14);
  rect('#fff0ba',58,129,34,4);rect('#fff0ba',59,137,31,3);
  oval(ink,57,142,9,4);oval(leaf,57,141,7,3);oval(ink,91,142,9,4);oval(leaf,91,141,7,3);
  oval(ink,54,126,6,8);oval(leaf,54,125,4,6);oval(ink,96,126,6,8);oval(leaf,96,125,4,6);
  oval(ink,60,96,12,14);oval(ink,88,96,12,14);oval(ink,74,108,28,18);
  oval(leaf,60,96,10,12);oval(leaf,88,96,10,12);oval(leaf,74,107,26,16);
  oval(light,74,113,20,9);rect(shade,48,108,4,4);
  rect(ink,59,91,4,7);rect(ink,86,91,4,7);rect('#fcf3cf',59,91,1,2);rect('#fcf3cf',86,91,1,2);
  rect('#dfaa8b',51,105,7,3);rect('#dfaa8b',89,105,7,3);
  rect(ink,65,108,2,2);rect(ink,67,110,5,2);rect(ink,72,111,7,2);rect(ink,79,109,3,2);
  function flower(x,y) {
    oval('#fcf2c7',x,y-3,2,3);oval('#f8e6b2',x-3,y,3,2);oval('#fff4d1',x+3,y,3,2);oval('#f7dba8',x,y+3,2,3);rect('#e6ab66',x-1,y-1,3,3);
  }
  flower(142,155);flower(17,117);
  for(const [x,y] of [[1,154],[9,165],[168,158],[177,148]]) {
    rect('#638e73',x,y,2,181-y);rect('#7f9e69',x-3,y+7,3,6);rect('#a68f60',x-1,y-7,4,9);
  }
  return card;
}

const scene = (() => {
  const canvas = document.getElementById('scene');
  const g = canvas.getContext('2d');
  const poster = makePostcard();
  const size = canvas.width;
  // Coordinates and font size are in pixels of the native 484 px reference frame.
  const scale = size / 484;
  const textCenter = {x: 82, y: 63};
  const font = '500 16px "Microsoft YaHei", "PingFang SC", sans-serif';
  const maxLineWidth = 122;
  const segmenter = new Intl.Segmenter('zh', {granularity: 'grapheme'});
  const balloon = new Image();
  let matte = null, image = null, center = null, bounds = null, pages = [], caption = '';
  balloon.src = videoBubbleUrl;
  const ready = balloon.decode().then(() => {
    const mask = document.createElement('canvas');
    mask.width = balloon.naturalWidth;
    mask.height = balloon.naturalHeight;
    const ctx = mask.getContext('2d');
    ctx.drawImage(balloon, 0, 0);
    matte = ctx.getImageData(0, 0, mask.width, mask.height).data;
  });

  // A newline starts another dialogue. Longer paragraphs share the same balloon
  // across pages, with enough inset to clear its curved sides.
  function wrapParagraph(chars) {
    const lines = [];
    for (let first = 0; first < chars.length;) {
      let end = first, width = 0, lastBreak = first;
      while (end < chars.length) {
        const ch = chars[end];
        if (end > first && width + ch.width > maxLineWidth) break;
        width += ch.width;
        end++;
        if (width >= maxLineWidth / 2 && /[，。！？、；：,.!?;:\s]/u.test(ch.text)) lastBreak = end;
      }
      if (end < chars.length && lastBreak > first) end = lastBreak;
      lines.push(chars.slice(first, end));
      first = end;
    }
    for (let i = 0; i < lines.length; i += 3) {
      pages.push({start: lines[i][0].start, lines: lines.slice(i, i + 3)});
    }
  }

  function setCaption(text) {
    caption = text;
    pages = [];
    g.save();
    g.font = font;
    let paragraph = [];
    for (const {segment, index} of segmenter.segment(text)) {
      if (segment.includes('\n')) {
        wrapParagraph(paragraph);
        paragraph = [];
      } else {
        paragraph.push({text: segment, start: index, end: index + segment.length, width: g.measureText(segment).width});
      }
    }
    wrapParagraph(paragraph);
    g.restore();
  }

  function paint(end = null, seconds = 0) {
    const pic = image || poster;
    const fit = Math.min(size / pic.width, size / pic.height);
    const pw = pic.width * fit, ph = pic.height * fit;
    const px = (size - pw) / 2, py = (size - ph) / 2;
    g.fillStyle = '#e9e8d8';
    g.fillRect(0, 0, size, size);
    g.imageSmoothingEnabled = !!image;
    g.drawImage(pic, px, py, pw, ph);
    bounds = null;
    if (!matte || !pages.length) return;

    const width = balloon.naturalWidth * scale, height = balloon.naturalHeight * scale;
    const cx = center?.x ?? (px + pw * 398 / 484);
    const cy = center?.y ?? (py + ph * 16 / 470 + height / 2);
    const bob = -5 * scale * Math.sin(2 * Math.PI * seconds / 1.66);
    const x = Math.max(0, Math.min(size - width, cx - width / 2));
    const y = Math.max(0, Math.min(size - height, cy + bob - height / 2));
    bounds = {x, y, width, height};

    const shown = end ?? caption.length;
    const page = end === null ? pages[0] : pages.findLast(p => p.start < shown) || pages[0];
    const visible = page.lines.map(row => row.filter(ch => ch.end <= shown).map(ch => ch.text).join('')).filter(Boolean);
    g.save();
    g.translate(x, y);
    g.scale(scale, scale);
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = 'high';
    g.drawImage(balloon, 0, 0);
    g.font = font;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = '#000';
    for (let i = 0; i < visible.length; i++) {
      const baseline = textCenter.y + (i - (visible.length - 1) / 2) * 21;
      g.fillText(visible[i], textCenter.x, baseline, maxLineWidth);
    }
    g.restore();
  }

  function hit(x, y) {
    if (!bounds) return false;
    const col = Math.floor((x - bounds.x) / scale);
    const row = Math.floor((y - bounds.y) / scale);
    if (col < 0 || col >= balloon.naturalWidth || row < 0 || row >= balloon.naturalHeight) return false;
    return matte[(row * balloon.naturalWidth + col) * 4 + 3] > 32;
  }

  return {
    canvas, ready, paint, setCaption, hit,
    setImage(value) { image = value; },
    getCenter() { return bounds ? {x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2} : center; },
    move(x, y) { center = {x, y}; }
  };
})();
