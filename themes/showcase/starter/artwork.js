// Example content only. Replace this file when adapting the scaffold to another task.
// A classic script keeps the downloaded starter usable directly from disk.
window.JunoArtwork = (() => {
  // Original contour drawing, also the source for the downloaded artwork.
  function landscape(style, sun, seed = 0) {
    const [paper, ink, disk] = {
      ink: ['#f7f7f5', '#191919', '#151515'],
      mist: ['#deebff', '#16437c', '#ffffff'],
      graphite: ['#101114', '#f0f0f0', '#ffffff'],
      orbit: ['#0D2033', '#65DCF8', '#F4F8FD'],
    }[style];
    const drawing = ['<rect width="800" height="360" fill="' + paper + '"/>'];
    if (sun) drawing.push('<circle cx="535" cy="111" r="54" fill="' + disk + '"/>');
    for (let line = 0; line < 75; line++) {
      const t = line / 74;
      const points = [];
      for (let x = -4; x <= 808; x += 4) {
        const a = (x - 400) / 100;
        const y =
          151 +
          278 * t +
          44 * Math.sin(a * 1.07 - t * 6 + seed) +
          26 * Math.sin(a * 1.92 + 0.4 + t * 4 + seed * 2) +
          10 * Math.cos(a * 2.46 + t * 2);
        points.push(x + ',' + y.toFixed(1));
      }
      drawing.push(
        '<path d="M' +
          points.join(' ') +
          ' V460 H-4Z" fill="' +
          paper +
          '" stroke="' +
          ink +
          '" stroke-width="1.45"/>',
      );
    }
    return drawing.join('');
  }

  async function encode(svg, format) {
    const vector = new Blob([new XMLSerializer().serializeToString(svg)], {
      type: 'image/svg+xml',
    });
    if (format === 'svg') return vector;
    const image = new Image();
    image.src = URL.createObjectURL(vector);
    try {
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.naturalWidth;
      canvas.height = image.naturalHeight;
      canvas.getContext('2d').drawImage(image, 0, 0);
      return await new Promise((resolve) => canvas.toBlob(resolve, 'image/' + format, 0.95));
    } finally {
      URL.revokeObjectURL(image.src);
    }
  }

  async function download(svg, format, filename) {
    const file = await encode(svg, format);
    const link = document.createElement('a');
    link.download = filename + '.' + format;
    link.href = URL.createObjectURL(file);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30000);
  }
  return { landscape, download };
})();
