import { displayable, formatHex, oklch, parse, formatRgb, formatHsl } from 'culori';
export function convert(input: string) {
  const color = parse(input.trim());
  if (!color || (color.alpha ?? 1) !== 1) return;
  return { value: formatHex(color), clipped: !displayable(color) };
}
export function formats(hex: string) {
  const { l, c, h } = oklch(hex);
  return [
    hex,
    formatRgb(hex),
    formatHsl(hex),
    `oklch(${l.toFixed(5)} ${c.toFixed(5)} ${(h ?? 0).toFixed(4)})`,
  ];
}
export const harmonies = {
  Complementary: [0, 180],
  Analogous: [0, 30, -30],
  Triadic: [0, 120, 240],
  Monochromatic: [0, 0, 0],
};
export function adjust(hex: string, change: Partial<{ l: number; c: number; h: number }>) {
  const color = { ...oklch(hex), ...change };
  return { value: formatHex(color), clipped: !displayable(color) };
}
export async function extract(file: File) {
  if (file.size > 6 * 1024 ** 2 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
    throw Error('Use a PNG, JPEG or WebP under 6 MB.');
  const image = await createImageBitmap(file, { resizeWidth: 96, resizeHeight: 96 }).catch(() => {
    throw Error('Cannot decode image. Try another file.');
  });
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  ctx.drawImage(image, 0, 0);
  image.close();
  const pixels = ctx.getImageData(0, 0, 96, 96).data;
  const buckets = new Map<number, number[]>();
  for (let i = 0; i < pixels.length; i += 4) {
    const [r, g, b, a] = pixels.subarray(i, i + 4);
    if (a < 128) continue;
    const key = (r >> 5) * 64 + (g >> 5) * 8 + (b >> 5);
    const [n, x, y, z] = buckets.get(key) ?? [0, 0, 0, 0];
    buckets.set(key, [n + 1, x + r, y + g, z + b]);
  }
  if (!buckets.size) throw Error('No opaque colors found.');
  return [...buckets.values()]
    .sort((a, b) => b[0] - a[0])
    .slice(0, 8)
    .map(
      ([n, ...rgb]) =>
        '#' +
        rgb
          .map((c) =>
            Math.round(c / n)
              .toString(16)
              .padStart(2, '0'),
          )
          .join(''),
    );
}
