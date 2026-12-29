import { BoasInputError, baseName, load, type BoasPdfFile } from './core';

export type SigningCertificate =
  | { type: 'pkcs12'; data: Buffer; password?: string }
  | { type: 'pem'; key: Buffer; certificate: Buffer; password?: string };

/** Applies an invisible digital signature with the person's own certificate, which is never stored. */
export async function signPdf(file: BoasPdfFile, credentials: SigningCertificate, reason = 'Signed'): Promise<Buffer> {
  if (/\/ByteRange\s*\[/.test(file.buffer.toString('latin1'))) {
    throw new BoasInputError(`${file.name} is already signed. Signing it again here would break the first signature.`);
  }
  // Checks for a lock or damage first, with messages people can act on.
  const checked = await load(file);
  const plain = Buffer.from(await checked.save({ useObjectStreams: false }));

  const [{ default: forge }, { PDFDocument }, { pdflibAddPlaceholder }, { SignPdf }, { P12Signer }] = await Promise.all([
    import('node-forge'),
    // The signing helper only accepts documents from the original library.
    import('pdf-lib'),
    import('@signpdf/placeholder-pdf-lib'),
    import('@signpdf/signpdf'),
    import('@signpdf/signer-p12'),
  ]);

  let p12: Buffer;
  let passphrase = credentials.password ?? '';
  if (credentials.type === 'pkcs12') {
    p12 = credentials.data;
  } else {
    try {
      const pem = credentials.key.toString('utf8');
      const key = /ENCRYPTED/.test(pem) ? forge.pki.decryptRsaPrivateKey(pem, passphrase) : forge.pki.privateKeyFromPem(pem);
      if (!key) throw new Error('wrong password');
      const certificates = credentials.certificate.toString('utf8').match(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/g) ?? [];
      if (!certificates.length) throw new Error('no certificate');
      passphrase ||= 'in-memory';
      const bundle = forge.pkcs12.toPkcs12Asn1(key, certificates.map((entry) => forge.pki.certificateFromPem(entry)), passphrase, { algorithm: '3des' });
      p12 = Buffer.from(forge.asn1.toDer(bundle).getBytes(), 'binary');
    } catch {
      throw new BoasInputError('The key and certificate could not be read. Check that both are RSA .pem files and that the password is right.');
    }
  }

  let signer: string;
  try {
    const store = forge.pkcs12.pkcs12FromAsn1(forge.asn1.fromDer(forge.util.createBuffer(p12.toString('binary'))), false, passphrase);
    const bags = store.getBags({ bagType: forge.pki.oids.certBag })[forge.pki.oids.certBag] ?? [];
    signer = String(bags[0]?.cert?.subject.getField('CN')?.value ?? baseName(file.name));
  } catch {
    throw new BoasInputError('The certificate file could not be opened. Check the password, and that it is a .p12 or .pfx file.');
  }

  const pdf = await PDFDocument.load(plain, { updateMetadata: false });
  pdflibAddPlaceholder({ pdfDoc: pdf, reason, contactInfo: '', name: signer, location: '' });
  try {
    return await new SignPdf().sign(Buffer.from(await pdf.save({ useObjectStreams: false })), new P12Signer(p12, { passphrase }));
  } catch (error) {
    throw new BoasInputError(`Signing failed: ${error instanceof Error ? error.message : 'the certificate was not accepted'}`);
  }
}
