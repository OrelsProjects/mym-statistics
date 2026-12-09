import sharp from "sharp";
import { OG_HEIGHT, OG_WIDTH } from "./deepsiamOg";

/** Cover-crop a hero into a WhatsApp-sized JPEG under 300KB. */
export async function renderOgJpeg(input: Buffer): Promise<Buffer> {
  const resized = await sharp(input).rotate().resize(OG_WIDTH, OG_HEIGHT, { fit: "cover", position: "centre" }).toBuffer();
  let quality = 82;
  let out = await sharp(resized).jpeg({ quality, mozjpeg: true }).toBuffer();
  while (out.length > 290_000 && quality > 46) {
    quality -= 8;
    out = await sharp(resized).jpeg({ quality, mozjpeg: true }).toBuffer();
  }
  return out;
}
