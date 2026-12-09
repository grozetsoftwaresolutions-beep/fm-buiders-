import { env } from 'cloudflare:workers';

function stream(bytes: Buffer) {
  return new Blob([Uint8Array.from(bytes)]).stream();
}

async function resize(bytes: Buffer, width: number, format: 'image/webp' | 'image/png', height?: number) {
  const result = await env.IMAGES.input(stream(bytes))
    .transform({width, height, fit: 'scale-down'})
    .output({format, quality: format === 'image/webp' ? 82 : undefined, anim: false});
  return Buffer.from(await result.response().arrayBuffer());
}

export async function prepareUploadImage(bytes: Buffer, previewWidth: number) {
  const source = await env.IMAGES.info(stream(bytes));
  if (!('width' in source) || source.width * source.height > 40_000_000) {
    throw new Error('Unsupported image dimensions.');
  }
  const preview = await resize(bytes, previewWidth, 'image/webp');
  const info = await env.IMAGES.info(stream(preview));
  if (!('width' in info)) throw new Error('Unsupported image dimensions.');
  return {
    width: info.width,
    height: info.height,
    variant: (width: number) => width === previewWidth
      ? Promise.resolve(preview)
      : resize(bytes, width, 'image/webp'),
  };
}

export function resizeReportLogo(bytes: Buffer) {
  return resize(bytes, 200, 'image/png', 120);
}
