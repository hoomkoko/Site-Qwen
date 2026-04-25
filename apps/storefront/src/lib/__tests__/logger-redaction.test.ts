import { describe, expect, it } from 'vitest';
import { redactLogValue } from '@/lib/logger';

describe('redactLogValue', () => {
  it('redacts secrets, emails, phone numbers, and nested values before logging', () => {
    expect(
      redactLogValue({
        email: 'guest@example.com',
        phone: '+90 555 123 45 67',
        iyzicoToken: 'callback-token',
        nested: {
          authorization: 'Bearer secret',
          note: 'Reach support@example.com',
        },
      })
    ).toEqual({
      email: '[redacted-email]',
      phone: '[redacted-phone]',
      iyzicoToken: '[redacted]',
      nested: {
        authorization: '[redacted]',
        note: 'Reach [redacted-email]',
      },
    });
  });
});
