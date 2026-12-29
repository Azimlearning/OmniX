import { PDFArray, PDFDict, PDFDocument, PDFHexString, PDFNumber, PDFRawStream, PDFString, decodePDFRawStream, type PDFObject } from '@cantoo/pdf-lib';
import { createHash, createVerify } from 'crypto';
import { BoasInputError, allDicts, load, name, type BoasPdfFile } from './core';

/** Requires a password to open the file. AES-256. */
export async function protect(file: BoasPdfFile, password: string): Promise<Buffer> {
  if (!password.trim()) throw new BoasInputError('Provide a password');
  const pdf = await load(file);
  pdf.encrypt({
    userPassword: password,
    ownerPassword: password,
    algorithm: 'AES-256',
    // The password is the lock. Whoever has it can use the document normally.
    permissions: {
      printing: 'highResolution', modifying: true, copying: true, annotating: true, fillingForms: true, contentAccessibility: true, documentAssembly: true,
    },
  });
  return Buffer.from(await pdf.save());
}

/** An empty password opens files that anyone can read but that forbid printing or copying. */
export async function unlock(file: BoasPdfFile, password = ''): Promise<Buffer> {
  let pdf: PDFDocument;
  try {
    pdf = await PDFDocument.load(file.buffer, { password, updateMetadata: false });
  } catch (error) {
    const message = error instanceof Error ? error.message : '';
    if (/needs password/i.test(message)) throw new BoasInputError(`${file.name} needs a password to open. Enter it and try again.`);
    if (/password/i.test(message)) throw new BoasInputError(`That password does not open ${file.name}.`);
    throw new BoasInputError(`${file.name} could not be unlocked. It may be damaged or use a certificate instead of a password.`);
  }
  return Buffer.from(await pdf.save());
}

/** Opens a file only to look at its structure, whether or not it is locked. */
async function inspect(file: BoasPdfFile): Promise<PDFDocument> {
  try {
    return await PDFDocument.load(file.buffer, { ignoreEncryption: true, updateMetadata: false });
  } catch {
    throw new BoasInputError(`${file.name} could not be read as a PDF. It may be damaged: try Repair PDF.`);
  }
}

const report = (title: string, lines: string[]) => Buffer.from([title, '='.repeat(title.length), '', ...lines, ''].join('\n'), 'utf8');

const PERMISSIONS: Array<[bit: number, label: string]> = [
  [3, 'Print'],
  [4, 'Change the document'],
  [5, 'Copy text and pictures'],
  [6, 'Add notes'],
  [9, 'Fill in forms'],
  [11, 'Add, turn or delete pages'],
  [12, 'Print in full quality'],
];

export async function permissionReport(file: BoasPdfFile): Promise<Buffer> {
  const pdf = await inspect(file);
  const title = `Permissions for ${file.name}`;
  const security = pdf.context.lookup(pdf.context.trailerInfo.Encrypt);
  if (!(security instanceof PDFDict)) return report(title, ['This PDF is not locked. Anyone can open, print, copy and change it.']);

  const value = (key: string) => {
    const found = pdf.context.lookup(security.get(name(key)));
    return found instanceof PDFNumber ? found.asNumber() : 0;
  };
  const version = value('V');
  const strength = version >= 5 ? 'AES-256' : version === 4 ? 'AES-128 or RC4-128' : `RC4-${value('Length') || 40} (weak)`;
  const opens = await PDFDocument.load(file.buffer, { password: '' }).then(() => true, () => false);
  const flags = value('P');
  return report(title, [
    opens ? 'Opens without a password, with limits on what readers may do.' : 'Needs a password to open.',
    `Encryption: ${strength}`,
    '',
    ...PERMISSIONS.map(([bit, label]) => `${flags & (1 << (bit - 1)) ? 'Allowed    ' : 'Not allowed'}  ${label}`),
  ]);
}

function readText(value: PDFObject | undefined): string {
  if (value instanceof PDFString || value instanceof PDFHexString) return value.decodeText();
  if (value instanceof PDFRawStream) return Buffer.from(decodePDFRawStream(value).decode()).toString('utf8');
  return '';
}

export async function showJavaScript(file: BoasPdfFile): Promise<Buffer> {
  // Opened normally on purpose: script text in a locked file is scrambled and would look clean.
  const pdf = await load(file);
  const scripts = new Set<string>();
  for (const dict of allDicts(pdf)) {
    const script = readText(pdf.context.lookup(dict.get(name('JS'))));
    if (script.trim()) scripts.add(script.trim());
  }
  return report(`JavaScript in ${file.name}`, scripts.size
    ? [
        `${scripts.size} script${scripts.size === 1 ? '' : 's'} found. Sanitize PDF removes ${scripts.size === 1 ? 'it' : 'them'}.`,
        ...[...scripts].map((script, index) => `\n--- Script ${index + 1} ---\n${script}`),
      ]
    : ['No JavaScript found.']);
}

interface SignatureCheck {
  signer: string;
  issuer: string;
  valid: boolean | null;
  selfSigned: boolean;
  expires?: Date;
}

const HASHES: Record<string, string> = {
  '1.3.14.3.2.26': 'sha1',
  '2.16.840.1.101.3.4.2.1': 'sha256',
  '2.16.840.1.101.3.4.2.2': 'sha384',
  '2.16.840.1.101.3.4.2.3': 'sha512',
};

async function checkSignature(contents: Uint8Array, signed: Buffer): Promise<SignatureCheck> {
  const { default: forge } = await import('node-forge');
  // The value is padded with zeros to a fixed size, so trailing bytes are expected.
  const parsed = forge.asn1.fromDer(forge.util.createBuffer(Buffer.from(contents).toString('binary')), { parseAllBytes: false } as never);
  const message = forge.pkcs7.messageFromAsn1(parsed) as unknown as {
    certificates: import('node-forge').pki.Certificate[];
    rawCapture: { serial?: string; digestAlgorithm: string; authenticatedAttributes?: import('node-forge').asn1.Asn1[]; signature: string };
  };
  const { digestAlgorithm, authenticatedAttributes: attributes, signature } = message.rawCapture;
  const hash = HASHES[forge.asn1.derToOid(digestAlgorithm)];
  const certificate = message.certificates[0];
  const label = (part: typeof certificate.subject) => String(part.getField('CN')?.value ?? part.getField('O')?.value ?? 'Unknown');
  const result: SignatureCheck = {
    signer: label(certificate.subject),
    issuer: label(certificate.issuer),
    selfSigned: certificate.isIssuer(certificate),
    expires: certificate.validity.notAfter,
    valid: null,
  };
  if (!hash) return result;

  const verify = (data: Buffer) =>
    createVerify(hash).update(data).verify(forge.pki.certificateToPem(certificate), Buffer.from(signature, 'binary'));
  if (!attributes?.length) return { ...result, valid: verify(signed) };

  const digestAttribute = attributes.find((attribute) => {
    const [oid] = attribute.value as import('node-forge').asn1.Asn1[];
    return forge.asn1.derToOid(oid.value as string) === forge.pki.oids.messageDigest;
  });
  const values = (digestAttribute?.value as import('node-forge').asn1.Asn1[] | undefined)?.[1].value as import('node-forge').asn1.Asn1[] | undefined;
  const expected = Buffer.from((values?.[0].value as string) ?? '', 'binary');
  const set = forge.asn1.create(forge.asn1.Class.UNIVERSAL, forge.asn1.Type.SET, true, attributes);
  const intact = expected.length > 0 && expected.equals(createHash(hash).update(signed).digest());
  return { ...result, valid: intact && verify(Buffer.from(forge.asn1.toDer(set).getBytes(), 'binary')) };
}

export async function signatureReport(file: BoasPdfFile): Promise<Buffer> {
  const pdf = await inspect(file);
  const title = `Signatures in ${file.name}`;
  const lines: string[] = [];
  let count = 0;
  const seen = new Set<PDFDict>();
  for (const dict of allDicts(pdf)) {
    const range = pdf.context.lookup(dict.get(name('ByteRange')));
    const contents = pdf.context.lookup(dict.get(name('Contents')));
    if (seen.has(dict) || !(range instanceof PDFArray) || !(contents instanceof PDFHexString || contents instanceof PDFString)) continue;
    seen.add(dict);
    count++;
    const [start, length, second, rest] = range.asArray().map((part) => (part instanceof PDFNumber ? part.asNumber() : 0));
    const signed = Buffer.concat([file.buffer.subarray(start, start + length), file.buffer.subarray(second, second + rest)]);
    const whole = second + rest >= file.buffer.length - 2;
    const check = await checkSignature(contents.asBytes(), signed).catch(() => null);
    lines.push(`Signature ${count}`);
    if (!check) {
      lines.push('  Could not be checked: it uses a format this tool does not read.', '');
      continue;
    }
    lines.push(
      `  Signed by: ${check.signer}`,
      `  Certificate from: ${check.issuer}${check.selfSigned ? ' (self-signed, so nobody else vouches for the name)' : ''}`,
      check.valid === null ? '  Result: could not be checked, unknown hash type'
        : check.valid ? `  Result: valid. ${whole ? 'Nothing has changed since it was signed.' : 'The signed part is unchanged, but more was added to the file afterwards.'}`
        : '  Result: NOT VALID. The file was changed after it was signed.',
      ...(check.expires ? [`  Certificate expires: ${check.expires.toISOString().slice(0, 10)}`] : []),
      '',
    );
  }
  if (!count) return report(title, ['This PDF is not signed.']);
  return report(title, [...lines, 'This checks that the file matches its signature. It does not check whether the certificate comes from an authority you trust.']);
}
