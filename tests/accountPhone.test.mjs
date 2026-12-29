import { test } from 'node:test';
import assert from 'node:assert/strict';
import { formatPhoneInput, isIraqiMobile, normalizeIraqiPhone } from '../src/lib/accountPhone.ts';

test('Iraqi phone input accepts local numerals and preserves the existing account ID', () => {
  for (const phone of ['7701234567', '07701234567', '9647701234567', '+964 770 123 4567', '009647701234567', '٠٧٧٠١٢٣٤٥٦٧', '+۹۶۴۷۷۰۱۲۳۴۵۶۷']) {
    assert.equal(isIraqiMobile(phone), true);
    assert.equal(normalizeIraqiPhone(phone), '7701234567');
  }
  assert.equal(formatPhoneInput('+٩٦٤ (۷۷۰) ١٢٣-٤٥٦٧'), '+9647701234567');
});

test('reject incomplete, mistyped or non-mobile numbers for new accounts and notifications', () => {
  for (const phone of ['', '0770123456', '077012345678', '06601234567', '+9657701234567', '0770abc1234567', '++9647701234567']) {
    assert.equal(isIraqiMobile(phone), false);
  }
});
