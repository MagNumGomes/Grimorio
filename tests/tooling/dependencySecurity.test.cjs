const assert = require('node:assert/strict');
const { test } = require('node:test');
const { createRequire } = require('node:module');
const { generateKeyPairSync, verify } = require('node:crypto');

// Resolve the actual dependencies used by Expo, including nested installations.
const expoRequire = createRequire(require.resolve('expo/package.json'));
const cliRequire = createRequire(expoRequire.resolve('@expo/cli/package.json'));
const forge = cliRequire('node-forge');
const { z } = cliRequire('zod');
const certificates = cliRequire('@expo/code-signing-certificates');
const certificateRequire = createRequire(cliRequire.resolve('@expo/code-signing-certificates'));
const pem = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicExponent: 3,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
  privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
});
const keyPair = {
  publicKey: forge.pki.publicKeyFromPem(pem.publicKey),
  privateKey: forge.pki.privateKeyFromPem(pem.privateKey),
};
const message = Buffer.from('Grimório: regressão de assinatura RSA', 'utf8');
const digest = () => forge.md.sha256.create().update(message.toString('binary'));

function digestInfo(includeNull, extraChildren) {
  const { asn1 } = forge;
  const universal = (type, constructed, value) => asn1.create(asn1.Class.UNIVERSAL, type, constructed, value);
  const algorithm = [universal(asn1.Type.OID, false, asn1.oidToDer(forge.pki.oids.sha256).getBytes())];
  if (includeNull) algorithm.push(universal(asn1.Type.NULL, false, ''));
  for (let i = 0; i < extraChildren; i++) algorithm.push(universal(asn1.Type.OCTETSTRING, false, 'unexpected bytes'));
  return asn1.toDer(universal(asn1.Type.SEQUENCE, true, [
    universal(asn1.Type.SEQUENCE, true, algorithm),
    universal(asn1.Type.OCTETSTRING, false, digest().digest().getBytes()),
  ])).getBytes();
}

test('RSA rejects extra nested DigestAlgorithm elements (CVE-2026-85393)', () => {
  assert.equal(certificateRequire('node-forge'), forge, 'Both Expo consumers must use the corrected implementation');
  for (const includeNull of [false, true]) {
    for (const extraChildren of [1, 2]) {
      // A controlled malformed signature isolates the vulnerable DigestInfo parser;
      // valid RSA padding and digest must not make the extra ASN.1 children acceptable.
      const signature = forge.pki.rsa.encrypt(digestInfo(includeNull, extraChildren), keyPair.privateKey, 0x01);
      assert.throws(() => keyPair.publicKey.verify(digest().digest().getBytes(), signature), /DigestInfo/);
    }
  }
});

test('RSA still accepts valid signatures with optional NULL and rejects changed messages', () => {
  for (const includeNull of [false, true]) {
    const signature = forge.pki.rsa.encrypt(digestInfo(includeNull, 0), keyPair.privateKey, 0x01);
    assert.equal(keyPair.publicKey.verify(digest().digest().getBytes(), signature), true);
    assert.equal(keyPair.publicKey.verify(forge.md.sha256.create().update('changed').digest().getBytes(), signature), false);
  }
  const signature = keyPair.privateKey.sign(digest());
  assert.equal(verify('sha256', message, pem.publicKey, Buffer.from(signature, 'binary')), true);
});

test('Expo certificate, CSR and code-signing workflows remain compatible', () => {
  const certificate = certificates.generateSelfSignedCodeSigningCertificate({
    keyPair,
    validityNotBefore: new Date(Date.now() - 60000),
    validityNotAfter: new Date(Date.now() + 3600000),
    commonName: 'Grimorio dependency regression test',
  });
  const decoded = certificates.convertCertificatePEMToCertificate(certificates.convertCertificateToCertificatePEM(certificate));
  assert.doesNotThrow(() => certificates.validateSelfSignedCertificate(decoded, keyPair));
  const signature = certificates.signBufferRSASHA256AndVerify(keyPair.privateKey, decoded, message);
  assert.equal(verify('sha256', message, pem.publicKey, Buffer.from(signature, 'base64')), true);
  const csr = certificates.generateCSR(keyPair, 'Grimorio test');
  assert.equal(certificates.convertCSRPEMToCSR(certificates.convertCSRToCSRPEM(csr)).verify(), true);
});

test('Zod rejects oversized constrained collections before visiting elements', () => {
  let visited = 0;
  const element = z.string().refine(() => { visited++; return true; });
  const result = z.array(element).max(2).safeParse(Array(10000).fill('value'));
  assert.equal(result.success, false);
  assert.equal(result.error.issues.length, 1);
  assert.equal(result.error.issues[0].code, 'too_big');
  assert.equal(visited, 0);
});

test('Expo DevTools schemas accept valid plugins and reject invalid commands and output', () => {
  const { PluginSchema, DevToolsPluginOutputSchema } = cliRequire('./build/src/start/server/DevToolsPlugin.schema.js');
  const { createMCPDevToolsExtensionSchema } = cliRequire('./build/src/start/server/createMCPDevToolsExtensionSchema.js');
  const plugin = {
    packageName: 'grimorio-test', packageRoot: process.cwd(),
    cliExtensions: {
      description: 'Regression test', entryPoint: 'test.js',
      commands: [{ name: 'inspect', title: 'Inspect', environments: ['cli', 'mcp'], parameters: [
        { name: 'count', type: 'number' }, { name: 'enabled', type: 'confirm' }, { name: 'label', type: 'text' },
      ] }],
    },
  };
  assert.equal(PluginSchema.safeParse(plugin).success, true);
  assert.equal(PluginSchema.safeParse({ ...plugin, packageName: '' }).success, false);
  const schema = createMCPDevToolsExtensionSchema(plugin);
  assert.equal(schema.safeParse({ command: 'inspect', count: 2, enabled: true, label: 'test' }).success, true);
  assert.equal(schema.safeParse({ command: 'unknown' }).success, false);
  assert.equal(schema.safeParse({ command: 'inspect', count: '2' }).success, false);
  assert.equal(schema.safeParse({ command: 'inspect', unexpected: true }).success, false);
  assert.equal(DevToolsPluginOutputSchema.safeParse([{ type: 'text', text: 'OK', level: 'info' }]).success, true);
  assert.equal(DevToolsPluginOutputSchema.safeParse([{ type: 'image', url: 'invalid-url' }]).success, false);
});
