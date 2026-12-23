// Konfigurasi khusus praktikum lokal. Tidak mencetak atau menimpa rahasia.
const fs = require('node:fs');
const { randomBytes, X509Certificate } = require('node:crypto');
const { execFileSync } = require('node:child_process');
const crt = 'certs/localhost.crt';
const key = 'certs/localhost.key';
fs.mkdirSync('certs', { recursive: true });
if (!fs.existsSync('.env')) {
  const names = ['API_KEY', 'ADMIN_PASSWORD', 'READER_PASSWORD'];
  const values = names.map(name => name + '=' + randomBytes(24).toString('hex'));
  fs.writeFileSync('.env', values.join('\n') + '\n', { flag: 'wx', mode: 0o600 });
}
if (fs.existsSync(key) !== fs.existsSync(crt)) throw Error('Pasangan sertifikat tidak lengkap. Pindahkan berkas lama sebelum mengulang.');
if (!fs.existsSync(crt)) {
  execFileSync('openssl', ['req','-x509','-newkey','rsa:2048','-sha256','-days','7','-nodes',
    '-keyout',key,'-out',crt,'-subj','/CN=localhost','-addext','subjectAltName=DNS:localhost,IP:127.0.0.1'],
    { windowsHide: true, stdio: ['ignore','ignore','pipe'] });
}
const cert = new X509Certificate(fs.readFileSync(crt));
if (!cert.checkHost('localhost') || !cert.checkIP('127.0.0.1') || Date.parse(cert.validTo) <= Date.now()) {
  throw Error('Sertifikat tidak sesuai atau kedaluwarsa. Ikuti README untuk membuat ulang.');
}
console.log('Konfigurasi lokal siap. SAN', cert.subjectAltName, '| akhir', cert.validTo);
