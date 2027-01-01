// Here for one run only, to show that one failure on one machine fails "Browser smoke test".
import { test, expect } from '@playwright/test';

test('this one fails on purpose', () => {
  expect('a failure on one machine').toBe('a failed check');
});
