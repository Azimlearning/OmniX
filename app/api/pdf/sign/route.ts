import { signPdf, type SigningCertificate } from '@/lib/boas-pdf';
import { BadRequest, oneUpload, pdfRoute, text } from '@/lib/pdf/route-helpers';

// The certificate is used in memory for this one request. It is never stored or logged.
export const POST = pdfRoute(async (form) => {
  const typed = form.get('password');
  const password = typeof typed === 'string' ? typed : '';
  let certificate: SigningCertificate;
  if (text(form, 'certType') === 'PEM') {
    const [key, cert] = await Promise.all([
      oneUpload(form, 'privateKeyFile', 'Choose your private key file.').read(),
      oneUpload(form, 'certFile', 'Choose your certificate file.').read(),
    ]);
    certificate = { type: 'pem', key: key.buffer, certificate: cert.buffer, password };
  } else if (text(form, 'certType') === 'PKCS12') {
    certificate = { type: 'pkcs12', data: (await oneUpload(form, 'p12File', 'Choose your .p12 or .pfx certificate.').read()).buffer, password };
  } else {
    throw new BadRequest('Choose a certificate type.');
  }
  return { type: 'sign', convert: (file) => signPdf(file, certificate) };
});
