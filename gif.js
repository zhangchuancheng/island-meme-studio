// Use one palette for the whole clip so the photo keeps the same colors as the bubble moves.
function makeGifPalette(rgba) {
  const colors = gifenc.quantize(rgba, 239, {format: 'rgb444'});
  // Reserve neutral shades for caption text and its antialiased edges, even on a solid-color photo.
  for (let gray = 0; gray <= 255; gray += 17) colors.push([gray, gray, gray]);
  const transparentIndex = colors.length;
  const cache = new Int16Array(65536).fill(-1);

  function indexFor(r, g, b) {
    const key = ((r >> 3) << 11) | ((g >> 2) << 5) | (b >> 3);
    if (cache[key] < 0) cache[key] = gifenc.nearestColorIndex(colors, [r, g, b]);
    return cache[key];
  }

  return {table: [...colors, [0, 0, 0]], transparentIndex, indexFor};
}

async function encodeGif(canvas, seconds, draw, progress) {
  const {width, height} = canvas;
  const capture = document.createElement('canvas');
  capture.width = width;
  capture.height = height;
  const reader = capture.getContext('2d', {willReadFrequently: true});
  const gif = gifenc.GIFEncoder();
  const indexed = new Uint8Array(width * height);
  const previous = new Uint8Array(width * height);
  const ticks = Math.max(1, Math.round(seconds * 100)); // GIF delays are in hundredths of a second.
  const frameCount = Math.max(1, Math.round(seconds * 15));
  let palette, lastUpdate = performance.now();

  for (let frame = 0; frame < frameCount; frame++) {
    const start = Math.round(frame * ticks / frameCount);
    const end = Math.round((frame + 1) * ticks / frameCount);
    draw(start / 100);
    reader.drawImage(canvas, 0, 0);
    const {data} = reader.getImageData(0, 0, width, height);
    if (frame === 0) palette = makeGifPalette(data);

    // Leave unchanged pixels transparent over the previous frame instead of storing the photo again.
    for (let pixel = 0; pixel < indexed.length; pixel++) {
      const offset = pixel * 4;
      const color = palette.indexFor(data[offset], data[offset + 1], data[offset + 2]);
      indexed[pixel] = frame > 0 && color === previous[pixel] ? palette.transparentIndex : color;
      previous[pixel] = color;
    }
    gif.writeFrame(indexed, width, height, {
      palette: frame === 0 ? palette.table : undefined,
      repeat: 0, dispose: 1, transparent: frame > 0, transparentIndex: palette.transparentIndex,
      delay: (end - start) * 10
    });

    if (performance.now() - lastUpdate >= 50 || frame + 1 === frameCount) {
      progress((frame + 1) / frameCount);
      await new Promise(resolve => setTimeout(resolve, 0));
      lastUpdate = performance.now();
    }
  }

  gif.finish();
  return {blob: new Blob([gif.bytesView()], {type: 'image/gif'}), ext: 'gif'};
}
