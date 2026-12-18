import { createHmac } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { verifyStripeSignature } from './route';

const secret = 'whsec_test_secret';
const body = '{"id":"evt_test","type":"ping","data":{"object":{}}}';

function sign(payload: string, timestamp: number) {
  const signature = createHmac('sha256', secret).update(`${timestamp}.${payload}`).digest('hex');
  return `t=${timestamp},v1=${signature}`;
}

describe('Stripe webhook signature verification', () => {
  it('accepts a valid, fresh signature', () => {
    const now = 1_800_000_000_000;
    expect(verifyStripeSignature(body, sign(body, now / 1000), secret, now)).toBe(true);
  });

  it('rejects altered payloads, malformed signatures, and stale timestamps', () => {
    const now = 1_800_000_000_000;
    expect(verifyStripeSignature(`${body} `, sign(body, now / 1000), secret, now)).toBe(false);
    expect(verifyStripeSignature(body, 't=1,v1=invalid', secret, now)).toBe(false);
    const stale = now / 1000 - 601;
    expect(verifyStripeSignature(body, sign(body, stale), secret, now)).toBe(false);
  });
});
