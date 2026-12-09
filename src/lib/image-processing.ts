import sharp from 'sharp';

export async function prepareUploadImage(bytes: Buffer, previewWidth: number) {
  const image = sharp(bytes, {limitInputPixels: 40_000_000, failOn: 'warning'}).autoOrient();
  const render = (width: number) => image.clone().resize({width, withoutEnlargement: true})
    .webp({quality: 82}).toBuffer({resolveWithObject: true});
  const preview = await render(previewWidth);
  return {
    width: preview.info.width,
    height: preview.info.height,
    variant: async (width: number) => width === previewWidth ? preview.data : (await render(width)).data,
  };
}

export function resizeReportLogo(bytes: Buffer) {
  return sharp(bytes).resize({width: 200, height: 120, fit: 'inside', withoutEnlargement: true})
    .png().toBuffer();
}
