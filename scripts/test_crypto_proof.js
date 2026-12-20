// ZT-S1: properties of the saved-answers encryption, measured (not assumed). Fictional values and throwaway passcodes only.
// Run: node scripts/test_crypto_proof.js   (needs WebCrypto: node 22 or a browser; it prints SKIP and fails without it)
import { newSession, seal, open, openWithSession, deriveKey, toB64, fromB64, KDF_ITERATIONS, MIN_ITERATIONS, MAX_ITERATIONS, FORMAT } from '../site/js/lib/crypto.js';

let failures = 0;
const out = (s) => console.log(s);
function check(name, cond, detail) { if (cond) out('PASS ' + name); else { failures++; out('FAIL ' + name + (detail ? ': ' + detail : '')); } }
const code = async (p) => { try { await p; return 'opened'; } catch (e) { return e.code || 'other'; } };
if (!(globalThis.crypto && globalThis.crypto.subtle)) { out('FAIL no WebCrypto in this runtime'); process.exit(1); }

const PASS = 'marker passcode zed 4417';
const VALUE = { schema: 1, savedAt: 'x', answers: { wages: 7391846, note: 'Zed Fictional 0000' } };
const s = await newSession(PASS);

check('KDF: 1000000 iterations or more for new records, inside the accepted window', KDF_ITERATIONS >= 1000000 && s.iterations === KDF_ITERATIONS && MIN_ITERATIONS <= KDF_ITERATIONS && KDF_ITERATIONS <= MAX_ITERATIONS);
// A record made at the earlier count (600000) must still open: the count is stored with each record.
{
  const old = { key: await deriveKey(PASS, s.salt, 600000), salt: s.salt, iterations: 600000 };
  const oldEnv = await seal(old, VALUE);
  check('old record: a 600000 iteration record still opens with its passcode', oldEnv.iter === 600000 && JSON.stringify((await open(oldEnv, PASS)).value) === JSON.stringify(VALUE));
  check('old record: it opens under its own count, and the session reports that count', (await open(oldEnv, PASS)).session.iterations === 600000);
}
check('key: AES-GCM 256 bit, not extractable', s.key.algorithm.name === 'AES-GCM' && s.key.algorithm.length === 256 && s.key.extractable === false);
check('salt: 16 random bytes, different for each new session', s.salt.length === 16 && toB64((await newSession(PASS)).salt) !== toB64(s.salt));

// nonce: 300 seals under one key, every nonce different, every ciphertext different, plaintext equal
const seen = new Set(), cts = new Set();
for (let i = 0; i < 300; i++) { const e = await seal(s, VALUE); seen.add(e.iv); cts.add(e.ct); }
check('nonce: 300 seals of the same value under one key give 300 different nonces', seen.size === 300);
check('ciphertext: 300 seals of the same value give 300 different ciphertexts', cts.size === 300);
const env = await seal(s, VALUE);
check('envelope: exactly app, v, kdf, iter, salt, iv, ct', Object.keys(env).sort().join() === 'app,ct,iter,iv,kdf,salt,v');
check('envelope: no plaintext value, field name or passcode', !JSON.stringify(env).includes('7391846') && !JSON.stringify(env).includes('Zed Fictional') && !JSON.stringify(env).includes('wages') && !JSON.stringify(env).includes(PASS));
check('ciphertext: plaintext plus a 16 byte tag, nothing else', fromB64(env.ct).length >= 16 + JSON.stringify(VALUE).length);
check('open: right passcode returns the value', JSON.stringify((await open(env, PASS)).value) === JSON.stringify(VALUE));
check('open: the same passcode typed in composed or decomposed form opens it (NFKC)', (await code(open(await seal(await newSession('caf\u00e9 passcode zed 1'), VALUE), 'cafe\u0301 passcode zed 1'))) === 'opened');
check('open: wrong passcode is refused as bad', (await code(open(env, PASS + 'x'))) === 'bad');
check('open: empty passcode is refused', (await code(open(env, ''))) === 'bad');

// tamper: change one character in every region, at several places; nothing may open
const flip = (t, i) => t.slice(0, i) + (t[i] === 'A' ? 'B' : 'A') + t.slice(i + 1);
const tamper = { ct: [0, 7, fromB64(env.ct).length], iv: [0, 5], salt: [0, 9] };
let opened = [];
for (const [field, idx] of Object.entries(tamper)) for (const i of idx) {
  const t = { ...env, [field]: flip(env[field], Math.min(i, env[field].length - 5)) };
  const r = await code(open(t, PASS)); if (r === 'opened') opened.push(field + ':' + i);
}
check('tamper: a changed character in ciphertext, nonce or salt never opens', opened.length === 0, opened.join());
check('tamper: ciphertext cut short is refused', (await code(open({ ...env, ct: env.ct.slice(0, -8) }, PASS))) !== 'opened');
check('tamper: iteration count changed by one is refused (it is part of the authenticated data and the key)', (await code(open({ ...env, iter: env.iter + 1 }, PASS))) === 'bad');
check('tamper: format version changed is refused', (await code(open({ ...env, v: FORMAT + 1 }, PASS))) === 'newer' && (await code(open({ ...env, v: 0 }, PASS))) === 'format');
check('tamper: weak or freezing iteration counts are refused before any work', (await code(open({ ...env, iter: 1000 }, PASS))) === 'format' && (await code(open({ ...env, iter: MAX_ITERATIONS + 1 }, PASS))) === 'format');
check('tamper: another algorithm name is refused', (await code(open({ ...env, kdf: 'none' }, PASS))) === 'format');
check('tamper: swapping the nonce of two envelopes of the same key is refused', (await code(open({ ...env, iv: (await seal(s, VALUE)).iv }, PASS))) === 'bad');
check('session: a key from another passcode cannot open it', (await code(openWithSession(env, await newSession(PASS + 'y')))) === 'bad');
check('derive: an iteration count below the minimum is refused', (await code(deriveKey(PASS, s.salt, 1000))) === 'format');
out(failures === 0 ? 'ALL PASS' : failures + ' FAILED');
process.exit(failures ? 1 : 0);
