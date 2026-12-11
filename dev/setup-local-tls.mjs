import { existsSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

process.umask(0o077);
mkdirSync('.sume-local', { mode: 0o700, recursive: true });
const key = '.sume-local/localhost-key.pem';
const cert = '.sume-local/localhost.pem';
if (existsSync(key) !== existsSync(cert)) throw new Error('Incomplete TLS setup. Existing files were not overwritten.');
if (!existsSync(cert)) {
  execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-sha256', '-nodes', '-days', '14',
    '-subj', '/CN=localhost', '-addext', 'subjectAltName=DNS:localhost',
    '-addext', 'basicConstraints=critical,CA:FALSE', '-addext', 'extendedKeyUsage=serverAuth',
    '-keyout', key, '-out', cert], { stdio: ['ignore', 'ignore', 'pipe'] });
}
console.log('Local certificate: .sume-local/localhost.pem (public certificate only)');
