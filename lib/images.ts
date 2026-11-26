import sharp from "sharp";

/** Product cards and the product page show images as squares. */
export const PRODUCT_IMAGE = { width: 1200, height: 1200 } as const;
const PADDING = 0.07; // breathing room around products on a plain background

/** Average colour of the four corners — tells us whether the photo has a plain (studio) background. */
async function cornerColor(img: Buffer, w: number, h: number) {
  const s = Math.max(1, Math.round(Math.min(w, h) * 0.02));
  const corners = [
    { left: 0, top: 0 }, { left: w - s, top: 0 }, { left: 0, top: h - s }, { left: w - s, top: h - s },
  ];
  const values = await Promise.all(
    corners.map(async (c) => {
      // stats() reads the source image, not the pipeline, so cut the corner out first
      const patch = await sharp(img).extract({ ...c, width: s, height: s }).png().toBuffer();
      const { channels } = await sharp(patch).stats();
      return channels.slice(0, 3).map((ch) => ch.mean);
    })
  );
  const avg = [0, 1, 2].map((i) => values.reduce((sum, v) => sum + v[i], 0) / values.length);
  const spread = Math.max(...[0, 1, 2].map((i) => Math.max(...values.map((v) => v[i])) - Math.min(...values.map((v) => v[i]))));
  return { avg, uniform: spread < 18 };
}

/**
 * Turn any uploaded photo into a 1200×1200 WebP that fills a product card neatly:
 *  - plain/white background → trim the empty border, centre the product with even padding on white
 *  - real photo background → keep the whole product (never cropped) over a soft blurred fill
 */
export async function processProductImage(input: Buffer): Promise<Buffer> {
  const { width: W, height: H } = PRODUCT_IMAGE;

  // Upright (EXIF), opaque (transparent → white), first frame only
  const base = await sharp(input, { failOn: "none", animated: false })
    .rotate()
    .flatten({ background: "#ffffff" })
    .png()
    .toBuffer({ resolveWithObject: true });
  const { width: bw, height: bh } = base.info;

  const corners = await cornerColor(base.data, bw, bh);
  const plainBackground = corners.uniform && corners.avg.every((c) => c > 225);

  if (plainBackground) {
    let trimmed = base.data;
    try {
      trimmed = await sharp(base.data).trim({ background: "#ffffff", threshold: 18 }).png().toBuffer();
    } catch { /* nothing to trim */ }

    const innerW = Math.round(W * (1 - 2 * PADDING));
    const innerH = Math.round(H * (1 - 2 * PADDING));
    const fitted = await sharp(trimmed)
      .resize(innerW, innerH, { fit: "inside", kernel: "lanczos3" })
      .png()
      .toBuffer({ resolveWithObject: true });

    const left = Math.floor((W - fitted.info.width) / 2);
    const top = Math.floor((H - fitted.info.height) / 2);
    return sharp(fitted.data)
      .extend({ left, top, right: W - fitted.info.width - left, bottom: H - fitted.info.height - top, background: "#ffffff" })
      .webp({ quality: 86 })
      .toBuffer();
  }

  // Real-world photo: whole image visible, gaps filled with a blurred, slightly lightened copy
  const backdrop = await sharp(base.data)
    .resize(W, H, { fit: "cover" })
    .blur(45)
    .modulate({ brightness: 1.08, saturation: 0.9 })
    .png()
    .toBuffer();
  const fg = await sharp(base.data)
    .resize(W, H, { fit: "inside", kernel: "lanczos3" })
    .png()
    .toBuffer({ resolveWithObject: true });

  return sharp(backdrop)
    .composite([{ input: fg.data, left: Math.floor((W - fg.info.width) / 2), top: Math.floor((H - fg.info.height) / 2) }])
    .webp({ quality: 86 })
    .toBuffer();
}
