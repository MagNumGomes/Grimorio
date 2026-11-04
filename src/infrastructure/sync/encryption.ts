import { gcm } from '@noble/ciphers/aes.js';
import { pbkdf2Async } from '@noble/hashes/pbkdf2.js';
import { sha256 } from '@noble/hashes/sha2.js';
import { bytesToHex, hexToBytes, utf8ToBytes } from '@noble/hashes/utils.js';

export interface EncryptedEnvelope { version: 1; salt: string; nonce: string; ciphertext: string }
const aad = utf8ToBytes('grimorio-backup-v1');
export async function encryptDocument(value: unknown, password: string, random: (length: number) => Uint8Array): Promise<EncryptedEnvelope> {
  if (password.length < 12) throw new Error('Use uma senha de backup com pelo menos 12 caracteres.');
  const salt = random(16), nonce = random(12);
  const key = await pbkdf2Async(sha256, utf8ToBytes(password), salt, { c: 210000, dkLen: 32 });
  try { return { version: 1, salt: bytesToHex(salt), nonce: bytesToHex(nonce), ciphertext: bytesToHex(gcm(key, nonce, aad).encrypt(utf8ToBytes(JSON.stringify(value)))) }; }
  finally { key.fill(0); }
}
export async function decryptDocument(envelope: EncryptedEnvelope, password: string): Promise<unknown> {
  if (envelope?.version !== 1 || !/^[\da-f]{32}$/.test(envelope.salt) || !/^[\da-f]{24}$/.test(envelope.nonce) || typeof envelope.ciphertext !== 'string' || envelope.ciphertext.length > 20000000 || envelope.ciphertext.length < 32 || envelope.ciphertext.length % 2 !== 0 || !/^[\da-f]+$/.test(envelope.ciphertext)) throw new Error('Backup criptografado inválido.');
  const key = await pbkdf2Async(sha256, utf8ToBytes(password), hexToBytes(envelope.salt), { c: 210000, dkLen: 32 });
  try { return JSON.parse(new TextDecoder().decode(gcm(key, hexToBytes(envelope.nonce), aad).decrypt(hexToBytes(envelope.ciphertext)))); }
  catch { throw new Error('Senha incorreta ou backup danificado. Os dados locais foram preservados.'); }
  finally { key.fill(0); }
}
