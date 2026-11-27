// Validates an uploaded profile photo sent as a data URL (HD-28). Pure function, no I/O.
// The declared type must match the file's real signature, so a renamed file is refused.
const { badRequest } = require('../../shared/errors');

const DATA_URL = /^data:(image\/[a-z]+);base64,([A-Za-z0-9+/=]+)$/;

const SIGNATURES = {
  'image/jpeg': (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  'image/png': (bytes) =>
    bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
  'image/webp': (bytes) =>
    bytes.subarray(0, 4).toString('ascii') === 'RIFF' && bytes.subarray(8, 12).toString('ascii') === 'WEBP',
};

function parsePhotoDataUrl(value, { photoMaxBytes, photoTypes }) {
  const match = typeof value === 'string' ? DATA_URL.exec(value) : null;
  if (!match) throw badRequest('Photo must be an image file.', { field: 'photo' });

  const [, contentType, base64] = match;
  if (!photoTypes.includes(contentType)) {
    throw badRequest('Photo must be a JPEG, PNG or WebP image.', { field: 'photo' });
  }

  const data = Buffer.from(base64, 'base64');
  if (data.length === 0) throw badRequest('Photo file is empty.', { field: 'photo' });
  if (data.length > photoMaxBytes) {
    throw badRequest(`Photo must be at most ${Math.round(photoMaxBytes / 1024)} KB.`, { field: 'photo' });
  }
  if (!SIGNATURES[contentType](data)) {
    throw badRequest('Photo file is not a valid image.', { field: 'photo' });
  }
  return { data, contentType };
}

module.exports = { parsePhotoDataUrl };
