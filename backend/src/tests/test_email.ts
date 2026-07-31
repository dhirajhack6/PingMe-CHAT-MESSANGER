import dns from 'dns';

// Mock dns.resolveMx before importing the validator so it runs offline in the sandbox
dns.resolveMx = ((domain: string, callback: (err: Error | null, addresses?: any[]) => void) => {
  const validDomains = ['gmail.com', 'outlook.com', 'github.com'];
  if (validDomains.includes(domain.toLowerCase())) {
    callback(null, [{ exchange: 'mail.mock.com', priority: 10 }]);
  } else {
    const err = new Error('queryMx ENOTFOUND ' + domain);
    (err as any).code = 'ENOTFOUND';
    callback(err);
  }
}) as any;

import { validateEmail } from '../utils/emailValidator';

async function testEmailValidator() {
  console.log('--- STARTING EMAIL VALIDATION TESTS ---');

  const testCases = [
    // Valid emails (should pass)
    { email: 'test.user@gmail.com', expected: true },
    { email: 'john.doe@outlook.com', expected: true },
    { email: 'dev.support@github.com', expected: true },

    // Format errors (should fail)
    { email: 'plainaddress', expected: false, reason: 'Invalid email format' },
    { email: '@domain.com', expected: false, reason: 'Invalid email format' },
    { email: 'user@domain@domain.com', expected: false, reason: 'Invalid email format' },
    { email: 'user@domain.', expected: false, reason: 'Invalid email format' },

    // Disposable/demo domains (should fail)
    { email: 'test@yopmail.com', expected: false, reason: 'Disposable, temporary, or demo email addresses are not allowed' },
    { email: 'user@mailinator.com', expected: false, reason: 'Disposable, temporary, or demo email addresses are not allowed' },
    { email: 'admin@demo.com', expected: false, reason: 'Disposable, temporary, or demo email addresses are not allowed' },
    { email: 'hello@example.com', expected: false, reason: 'Disposable, temporary, or demo email addresses are not allowed' },

    // Non-existent domains (should fail due to missing DNS MX records)
    { email: 'user@nonexistentdomain123456789.xyz', expected: false, reason: 'Email domain does not exist , Please enter the valid email' },
  ];

  let passed = 0;
  for (const tc of testCases) {
    try {
      const res = await validateEmail(tc.email);
      const isOk = res.isValid === tc.expected;
      if (isOk) {
        console.log(`✓ [PASSED] "${tc.email}" -> Expected: ${tc.expected}, Got: ${res.isValid}`);
        passed++;
      } else {
        console.error(`✗ [FAILED] "${tc.email}" -> Expected: ${tc.expected}, Got: ${res.isValid} (Reason: ${res.reason || 'None'})`);
      }
    } catch (e: any) {
      console.error(`✗ [EXCEPTION] "${tc.email}":`, e.message);
    }
  }

  console.log(`\nTests completed: ${passed}/${testCases.length} passed.`);
  if (passed !== testCases.length) {
    process.exit(1);
  }
}

testEmailValidator();
