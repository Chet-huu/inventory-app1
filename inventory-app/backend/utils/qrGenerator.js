const QRCode = require('qrcode');
const config = require('../config/env');

/**
 * Builds the public, stable URL that an item's QR code points to.
 * This URL never changes for the lifetime of the item, because the
 * item's qrToken is generated once and never regenerated. Anything
 * that resolves this URL (the qrController) always looks up the
 * item fresh from the database, so scanning always reflects the
 * latest price and quantity without ever needing to reprint a code.
 */
function buildItemPublicUrl(qrToken) {
  return `${config.publicAppUrl}/scan/${qrToken}`;
}

/**
 * Generates a QR code as a PNG data URL (base64) for the given item.
 * Suitable for embedding directly in an <img src="..."> on the frontend
 * or for the backend to stream as an image response.
 */
async function generateQRDataUrl(qrToken) {
  const url = buildItemPublicUrl(qrToken);
  return QRCode.toDataURL(url, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 300,
  });
}

/**
 * Generates a QR code as a PNG buffer, for direct file download endpoints.
 */
async function generateQRBuffer(qrToken) {
  const url = buildItemPublicUrl(qrToken);
  return QRCode.toBuffer(url, {
    errorCorrectionLevel: 'M',
    margin: 2,
    width: 600,
  });
}

module.exports = { buildItemPublicUrl, generateQRDataUrl, generateQRBuffer };
