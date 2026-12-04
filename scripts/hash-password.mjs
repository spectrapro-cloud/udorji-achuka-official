import { randomBytes, scryptSync } from 'node:crypto';
import { stdin, stdout } from 'node:process';
stdout.write('Enter an admin password (input may echo): ');
for await (const chunk of stdin) { const password=String(chunk).trim(); if(password.length<14) { console.error('Use at least 14 characters.'); process.exitCode=1; break; } const salt=randomBytes(16).toString('hex'); console.log('ADMIN_PASSWORD_HASH='+salt+':'+scryptSync(password,salt,64).toString('hex')); break; }
