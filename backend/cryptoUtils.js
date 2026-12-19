const crypto = require('crypto');

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12;

/**
 * Derive a 32-byte AES-256 key from ENCRYPTION_KEY.
 * Accepts a 64-character hex key directly or derives one via SHA-256 from a passphrase.
 */
function getEncryptionKey() {
  const rawKey = (process.env.ENCRYPTION_KEY || '').trim();
  if (!rawKey || rawKey.length < 16) {
    throw new Error('ENCRYPTION_KEY must be set and at least 16 characters long.');
  }

  if (/^[0-9a-fA-F]{64}$/.test(rawKey)) {
    return Buffer.from(rawKey, 'hex');
  }

  return crypto.createHash('sha256').update(rawKey).digest();
}

/**
 * Encrypt a plaintext password using AES-256-GCM.
 * Returns "ivHex:authTagHex:cipherHex".
 */
function encryptPassword(plainText) {
  if (typeof plainText !== 'string') {
    throw new TypeError('Password to encrypt must be a string.');
  }

  const key = getEncryptionKey();
  const iv = crypto.randomBytes(IV_LENGTH);
  const cipher = crypto.createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(plainText, 'utf8'),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return `${iv.toString('hex')}:${authTag.toString('hex')}:${encrypted.toString('hex')}`;
}

/**
 * Decrypt a password string produced by encryptPassword.
 */
function decryptPassword(payload) {
  if (typeof payload !== 'string') {
    throw new TypeError('Encrypted payload must be a string.');
  }

  const parts = payload.split(':');
  if (parts.length !== 3) {
    throw new Error('Invalid encrypted password format.');
  }

  const [ivHex, authTagHex, cipherHex] = parts;
  const key = getEncryptionKey();
  const iv = Buffer.from(ivHex, 'hex');
  const authTag = Buffer.from(authTagHex, 'hex');
  const encrypted = Buffer.from(cipherHex, 'hex');

  const decipher = crypto.createDecipheriv(ALGORITHM, key, iv);
  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(encrypted),
    decipher.final(),
  ]);

  return decrypted.toString('utf8');
}

module.exports = {
  encryptPassword,
  decryptPassword,
  getEncryptionKey,
};

