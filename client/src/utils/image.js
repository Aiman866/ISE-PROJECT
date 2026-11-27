// Crops an image file to a centred square and resizes it in the browser, so uploads stay
// small (the server still validates type and size).
export async function toSquareJpegDataUrl(file, size = 320, quality = 0.85) {
  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose an image file (JPEG, PNG or WebP).');
  }
  const bitmap = await createImageBitmap(file);
  const side = Math.min(bitmap.width, bitmap.height);
  const sx = (bitmap.width - side) / 2;
  const sy = (bitmap.height - side) / 2;

  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  canvas.getContext('2d').drawImage(bitmap, sx, sy, side, side, 0, 0, size, size);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', quality);
}
