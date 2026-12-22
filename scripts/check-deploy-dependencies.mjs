// Fail early if a platform-specific native package becomes mandatory in the
// root install, which is what caused npm EBADPLATFORM on Linux/Vercel.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url)));
const lock = JSON.parse(readFileSync(new URL('../package-lock.json', import.meta.url)));
assert.deepEqual(lock.packages[''].dependencies ?? {}, manifest.dependencies ?? {}, 'Root dependency manifest and lockfile disagree');
assert.deepEqual(lock.packages[''].devDependencies ?? {}, manifest.devDependencies ?? {}, 'Root dev dependency manifest and lockfile disagree');
const mandatoryNative = Object.entries(lock.packages).filter(([name, entry]) =>
  name && (entry.os || entry.cpu || entry.libc) && !entry.optional);
assert.equal(mandatoryNative.length, 0,
  'Platform-specific packages must remain optional: ' + mandatoryNative.map(([name]) => name).join(', '));
assert.ok(lock.packages['node_modules/lightningcss-linux-x64-gnu']?.optional, 'Linux LightningCSS native package is missing or mandatory');
assert.ok(lock.packages['node_modules/lightningcss-win32-x64-msvc']?.optional, 'Windows LightningCSS native package is missing or mandatory');
console.log('Deployment dependency check passed: root lockfile is synchronized and all platform-specific packages are optional.');
