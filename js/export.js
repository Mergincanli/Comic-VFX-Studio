// Comic Word Studio • straight RGBA export. No URL fetches or canvas PNG encoding.
(() => {
  'use strict';
  const rawAtlas = new WeakMap(); // Canvas compositing discards RGB at A = 0.
  const surface = (w, h) => Object.assign(document.createElement('canvas'), {width: w, height: h});
  const pixels = c => c.getContext('2d').getImageData(0, 0, c.width, c.height);

  function threshold(data) {
    for (let a = 3; a < data.length; a += 4) data[a] = data[a] >= 128 ? 255 : 0;
  }

  function clip(canvas) {
    const result = surface(canvas.width, canvas.height);
    const image = pixels(canvas);
    threshold(image.data);
    result.getContext('2d').putImageData(image, 0, 0);
    return result;
  }

  const linear = Float64Array.from({length: 256}, (_, i) =>
    i <= 10 ? i / 3294.6 : ((i / 255 + .055) / 1.055) ** 2.4);
  const srgb = x => Math.round(255 * (x <= .0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - .055));

  // Straight RGB and coverage are averaged independently, as on a masked card.
  // Use the unassociated bytes for built atlases, including transparent texels.
  function mip(canvas, level) {
    const k = 2 ** Number(level), w = canvas.width, h = canvas.height;
    if (!Number.isInteger(k) || k < 1 || w % k || h % k) throw Error('Invalid mip level');
    const result = surface(w / k, h / k);
    const ctx = result.getContext('2d');
    if (k === 1) {
      ctx.drawImage(canvas, 0, 0);
      if (rawAtlas.has(canvas)) rawAtlas.set(result, rawAtlas.get(canvas));
      return result;
    }
    const src = rawAtlas.get(canvas) || pixels(canvas).data;
    const image = ctx.createImageData(w / k, h / k), dst = image.data;
    let dest = 0;
    for (let y = 0; y < h; y += k) {
      for (let x = 0; x < w; x += k) {
        let r = 0, g = 0, b = 0, a = 0;
        for (let j = y; j < y + k; j++) {
          let i = (j * w + x) * 4;
          for (let end = i + k * 4; i < end; i += 4) {
            r += linear[src[i]];
            g += linear[src[i + 1]];
            b += linear[src[i + 2]];
            a += src[i + 3];
          }
        }
        dst[dest++] = srgb(r / (k * k));
        dst[dest++] = srgb(g / (k * k));
        dst[dest++] = srgb(b / (k * k));
        dst[dest++] = Math.round(a / (k * k));
      }
    }
    ctx.putImageData(image, 0, 0);
    return result;
  }

  function bounds(data, n) {
    let left = n, right = -1, top = n, bottom = -1, covered = 0, opaque = 0, maxAlpha = 0;
    for (let y = 0, a = 3; y < n; y++) {
      for (let x = 0; x < n; x++, a += 4) {
        const alpha = data[a];
        if (!alpha) continue;
        covered++;
        if (alpha === 255) opaque++;
        if (alpha > maxAlpha) maxAlpha = alpha;
        if (x < left) left = x;
        if (x > right) right = x;
        if (y < top) top = y;
        bottom = y;
      }
    }
    return {
      inkW: covered ? right - left + 1 : 0, inkH: covered ? bottom - top + 1 : 0,
      padding: [left, top, n - 1 - right, n - 1 - bottom],
      covered, opaque, maxAlpha
    };
  }

  // Separable exact Euclidean nearest-site transform. Each column's lower
  // envelope contains parabolas with cost (y - row)^2 + horizontalDistance^2.
  // Work cell by cell, preventing even one colour sample from crossing slots.
  function dilate(data, n, seedAlpha) {
    const nearest = new Int32Array(n * n);
    for (let row = 0; row < n * n; row += n) {
      let site = -1;
      for (let x = 0; x < n; x++) {
        if (data[(row + x) * 4 + 3] === seedAlpha) site = x;
        nearest[row + x] = site;
      }
      site = -1;
      for (let x = n - 1; x >= 0; x--) {
        const left = nearest[row + x];
        if (left === x) site = x;
        if (site >= 0 && (left < 0 || site - x < x - left)) nearest[row + x] = site;
      }
    }
    const rows = new Int32Array(n), costs = new Int32Array(n), start = new Float64Array(n);
    let filled = 0, white = 0, maxChannel = 0;
    for (let x = 0; x < n; x++) {
      let last = -1;
      for (let y = 0; y < n; y++) {
        const sx = nearest[y * n + x];
        if (sx < 0) continue;
        const cost = (sx - x) ** 2 + y * y;
        let cross;
        while (last >= 0) {
          cross = (cost - costs[last]) / (2 * (y - rows[last]));
          if (cross > start[last]) break;
          last--;
        }
        last++;
        start[last] = last ? cross : -Infinity;
        rows[last] = y;
        costs[last] = cost;
      }
      let k = 0;
      for (let y = 0; y < n; y++) {
        const dest = 4 * (y * n + x);
        if (data[dest + 3]) continue;
        while (k < last && y > start[k + 1]) k++;
        const row = rows[k] * n;
        const source = 4 * (row + nearest[row + x]);
        const r = data[source], g = data[source + 1], b = data[source + 2];
        data[dest] = r;
        data[dest + 1] = g;
        data[dest + 2] = b;
        maxChannel = Math.max(maxChannel, r, g, b);
        if (r === 255 && b === 255 && g === 255) white++;
        filled++;
      }
    }
    return {dilatedPixels: filled, whiteHiddenPixels: white, maxHiddenChannel: maxChannel};
  }

  // Measure each perimeter directly from level zero. No intermediate rounding
  // that could hide a single leaking subpixel before level five.
  function checkMips(data, n) {
    return Array.from({length: 6}, (_, level) => {
      const step = 1 << level, size = n / step;
      let maxEdgeAlpha = 0, leakingTexels = 0;
      function inspect(x, y) {
        let sum = 0;
        for (let j = y; j < y + step; j++) {
          let a = (j * n + x) * 4 + 3;
          for (let end = a + 4 * step; a < end; a += 4) sum += data[a];
        }
        if (sum) {
          leakingTexels++;
          maxEdgeAlpha = Math.max(maxEdgeAlpha, sum / (step * step));
        }
      }
      for (let p = 0; p < n; p += step) {
        inspect(p, 0);
        inspect(p, n - step);
        if (p && p < n - step) {
          inspect(0, p);
          inspect(n - step, p);
        }
      }
      return {level, size, maxEdgeAlpha, leakingTexels};
    });
  }

  const crcTable = Uint32Array.from({length: 256}, (_, v) => {
    for (let j = 0; j < 8; j++) v = (v >>> 1) ^ ((v & 1) ? 0xedb88320 : 0);
    return v;
  });

  function chunk(name, bytes) {
    const type = new TextEncoder().encode(name);
    let crc = -1;
    for (const part of [type, bytes]) {
      for (let i = 0; i < part.length; i++) crc = (crc >>> 8) ^ crcTable[(crc ^ part[i]) & 255];
    }
    const length = new DataView(new ArrayBuffer(4)), checksum = new DataView(new ArrayBuffer(4));
    length.setUint32(0, bytes.length);
    checksum.setUint32(0, ~crc);
    return [length, type, bytes, checksum];
  }

  // Feed unassociated RGBA bytes directly to the PNG encoder. A canvas.toBlob()
  // round trip would turn the hidden RGB in every gutter and counter black.
  async function png(src, size) {
    const header = new Uint8Array(13), view = new DataView(header.buffer);
    view.setUint32(0, size);
    view.setUint32(4, size);
    header[8] = 8; // unsigned 8-bit channels
    header[9] = 6; // truecolour with straight alpha
    const stride = 4 * size;
    let y = 0;
    const scanlines = new ReadableStream({
      pull(controller) {
        const rows = Math.min(32, size - y);
        const block = new Uint8Array(rows * (stride + 1));
        for (let row = 0; row < rows; row++, y++) {
          // Filter 0. The untouched leading byte is zero on every scanline.
          block.set(src.subarray(y * stride, (y + 1) * stride), row * (stride + 1) + 1);
        }
        controller.enqueue(block);
        if (y === size) controller.close();
      }
    });
    const compressed = scanlines.pipeThrough(new CompressionStream('deflate'));
    const bytes = new Uint8Array(await new Response(compressed).arrayBuffer());
    return new Blob([
      Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10),
      ...chunk('IHDR', header), ...chunk('sRGB', Uint8Array.of(0)),
      ...chunk('IDAT', bytes), ...chunk('IEND', new Uint8Array())
    ], {type: 'image/png'});
  }

  async function build(slots, size, safe = false, progress = () => {}) {
    const grid = Math.sqrt(slots.length);
    size = Number(size);
    const n = size / grid;
    if (![1, 4].includes(grid) || ![512, 1024].includes(n)) throw Error('Expected 1 or 16 cells at 512 or 1024 px each');
    if (!slots.some(Boolean)) throw Error('Add a word before exporting');
    const items = slots.map(s => s ? {...s} : null);
    const manifest = {size, grid, cellSize: n, cells: []};
    const check = {
      pass: true, size, cellSize: n, safe: !!safe, minPadding: n, requiredPadding: 32,
      format: 'RGBA8 sRGB, straight alpha', dilation: 'Cell-local nearest opaque RGB',
      filter: 'Box from mip 0, unrounded perimeter coverage in 0–255 units', cells: []
    };
    const bytes = new Uint8Array(size * size * 4);
    const preview = surface(size, size), ctx = preview.getContext('2d');
    const empty = new ImageData(n, n);
    for (let index = 0; index < items.length; index++) {
      const col = index % grid, row = Math.floor(index / grid);
      const item = items[index];
      let image = empty, refitted = false;
      if (item) {
        const original = await window.Art.raster(item, n);
        if (original.width !== n || original.height !== n) throw Error('Wrong raster size in slot ' + index);
        image = pixels(original);
        const source = bounds(image.data, n);
        if (!source.covered) throw Error('No visible artwork in slot ' + index);
        const space = Math.min(...source.padding);
        if (!space) throw Error('Artwork touches the render edge in slot ' + index + '. Reduce its spread before export.');
        if (space < 32) {
          // Restore a clear 32-pixel border with a small resampling allowance.
          const factor = (n - 68) / (n - 2 * space);
          const fit = surface(n, n).getContext('2d');
          fit.imageSmoothingQuality = 'high';
          const offset = (1 - factor) * n / 2;
          fit.drawImage(original, offset, offset, n * factor, n * factor);
          image = fit.getImageData(0, 0, n, n);
          refitted = true;
        }
        if (safe) threshold(image.data);
      }
      const {inkW, inkH, padding, covered, opaque, maxAlpha} = bounds(image.data, n);
      if (item && !opaque && maxAlpha < 128) throw Error('Nothing survives the 0.5 mask in slot ' + index);
      const cardWidthMultiplier = inkW ? n / inkW : null;
      manifest.cells.push({index, col, row, word: item?.word ?? null, preset: item?.preset ?? null,
        inkW, inkH, padding, cardWidthMultiplier});
      const dilation = item ? dilate(image.data, n, maxAlpha) :
        {dilatedPixels: 0, whiteHiddenPixels: 0, maxHiddenChannel: 0};
      const mips = checkMips(image.data, n);
      const minPadding = Math.min(...padding);
      const pass = minPadding >= 32 && mips.every(m => !m.leakingTexels)
        && (!item || dilation.dilatedPixels + covered === n * n)
        && (!safe || opaque === covered);
      check.cells.push({index, pass, empty: !item, refitted, padding, minPadding, inkW, inkH,
        opaquePixels: opaque, fractionalPixels: covered - opaque, seedAlpha: maxAlpha, ...dilation, mips});
      check.pass &&= pass;
      check.minPadding = Math.min(check.minPadding, minPadding);
      if (item) {
        ctx.putImageData(image, col * n, row * n);
        for (let y = 0; y < n; y++) {
          const line = image.data.subarray(y * n * 4, (y + 1) * n * 4);
          bytes.set(line, ((row * n + y) * size + col * n) * 4);
        }
      }
      progress(index + 1, items.length);
      if (grid > 1 && item) await new Promise(resolve => setTimeout(resolve, 0));
    }
    if (!check.pass) throw Error('Unsafe padding or mip leak in slots ' +
      check.cells.filter(c => !c.pass).map(c => c.index).join(', '));
    rawAtlas.set(preview, bytes);
    return {blob: await png(bytes, size), manifest, check, preview};
  }

  window.Pack = Object.freeze({build, mip, clip});
})();
