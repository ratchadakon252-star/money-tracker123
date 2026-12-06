import { describe, expect, it } from 'vitest';
import { adviceError } from './advice';

describe('adviceError', () => {
  it.each([
    [{ code: 'AI/api-not-enabled', message: 'Firebase AI Logic API has not been used in project' }, 'setup'],
    [{ code: 'AI/fetch-error', message: '403 PERMISSION_DENIED' }, 'setup'],
    [{ message: 'models/gemini-x is not found for API version v1beta' }, 'model'],
    [{ message: '429 RESOURCE_EXHAUSTED quota' }, 'quota'],
    [{ message: 'App Check token is invalid' }, 'appcheck'],
    [{ message: 'something odd' }, 'other'],
  ])('%j -> %s', (e, kind) => {
    expect(adviceError(e)).toBe(kind);
  });
});
