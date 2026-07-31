import dns from 'dns';
import { promisify } from 'util';

const resolveMx = promisify(dns.resolveMx);

// A list of common disposable/temporary/demo email domains
const DISPOSABLE_DOMAINS = new Set([
  'yopmail.com',
  'mailinator.com',
  'tempmail.com',
  'dispostable.com',
  '10minutemail.com',
  'guerrillamail.com',
  'sharklasers.com',
  'trashmail.com',
  'getairmail.com',
  'temp-mail.org',
  'maildrop.cc',
  'burnermail.io',
  'fakeinbox.com',
  'generator.email',
  'throwawaymail.com',
  'demo.com',
  'example.com',
  'test.com',
]);

export async function validateEmail(email: string): Promise<{ isValid: boolean; reason?: string }> {
  if (!email || typeof email !== 'string') {
    return { isValid: false, reason: 'Email is required' };
  }

  // 1. Basic format verification
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { isValid: false, reason: 'Invalid email format' };
  }

  const parts = email.split('@');
  if (parts.length !== 2) {
    return { isValid: false, reason: 'Invalid email format' };
  }

  const domain = parts[1].toLowerCase().trim();

  // 2. Check against common disposable domains
  if (DISPOSABLE_DOMAINS.has(domain)) {
    return { isValid: false, reason: 'Disposable, temporary, or demo email addresses are not allowed' };
  }

  // 3. DNS MX record lookup to check if the domain exists and can receive email
  try {
    const mx = await resolveMx(domain);
    if (!mx || mx.length === 0) {
      return { isValid: false, reason: 'Email domain does not have valid mail server configurations' };
    }
  } catch (err: any) {
    // If domain not found or has no MX record
    return { isValid: false, reason: 'Email domain does not exist, Please enter the valid email' };
  }

  return { isValid: true };
}
