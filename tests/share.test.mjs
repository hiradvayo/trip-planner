import test from 'node:test';
import assert from 'node:assert/strict';
import { shareMessage } from '../src/files.web.js';

const browser = (value) => Object.defineProperty(globalThis, 'navigator', { value, configurable: true });
const fail = (name) => async () => { throw Object.assign(new Error(name), { name }); };

test('web sharing falls back to copying', async () => {
  let copied = '';
  const clipboard = { writeText: async (text) => { copied = text; } };
  browser({ share: fail('NotAllowedError'), clipboard });
  assert.match(await shareMessage('plan'), /copied/);
  assert.equal(copied, 'plan');
  browser({ share: fail('AbortError'), clipboard });
  assert.equal(await shareMessage('plan'), null);
  browser({ share: fail('NotAllowedError'), clipboard: { writeText: fail('NotAllowedError') } });
  await assert.rejects(shareMessage('plan'));
});
