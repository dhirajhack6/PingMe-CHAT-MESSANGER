import bcrypt from 'bcrypt';
import { prisma } from '../config/db';
import { UserRepository } from '../repositories/UserRepository';
import { SessionRepository } from '../repositories/SessionRepository';
import { AIService } from '../services/ai.service';

const userRepo = new UserRepository();
const sessionRepo = new SessionRepository();

const run = async () => {
  console.log('--- STARTING PLATFORM INTEGRATION TESTS ---');
  try {
    await prisma.$connect();
    console.log('✓ Successfully connected to PostgreSQL for testing.');

    // Clear previous auto-test mock items
    await prisma.user.deleteMany({ where: { email: 'test@autotest.com' } });
    await prisma.session.deleteMany({ where: { deviceId: 'test-device-uuid' } });

    // Test 1: User creation & Password hashing validation
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash('secret123', salt);

    const user = await userRepo.create({
      email: 'test@autotest.com',
      username: 'autotester',
      displayName: 'Auto Tester',
      password: hashedPassword,
      isVerified: true,
      onlineStatus: 'online',
    });
    console.log('✓ Test 1: User Repository creation passed.');

    // Test 2: Password verification checks
    const match = await bcrypt.compare('secret123', user.password!);
    if (!match) throw new Error('Password mismatch: encryption verification failure');
    console.log('✓ Test 2: Hashed Password validation passed.');

    // Test 3: Session Model persistence
    const session = await sessionRepo.createSession({
      user: user.id,
      deviceId: 'test-device-uuid',
      deviceName: 'Node CLI Runner',
      os: 'Node Environment',
      browser: 'Console script',
      refreshToken: 'test-refresh-token',
      isActive: true,
    });
    console.log('✓ Test 3: Device Session Log persistence passed.');

    // Test 4: AI Translation Mock fallback
    const translated = await AIService.translateMessage('Hello', 'Spanish');
    if (!translated) throw new Error('AI service translation failed');
    console.log('✓ Test 4: AIService local mock/REST API integration passed.');

    console.log('--- ALL INTEGRATION TESTS PASSED SUCCESSFULLY ---');
  } catch (err: any) {
    console.error('✗ TEST FAILURE ENCOUNTERED:', err.message);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
};

run();
