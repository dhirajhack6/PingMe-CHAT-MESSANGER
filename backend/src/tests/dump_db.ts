import { prisma } from '../config/db';
import { ChatRepository } from '../repositories/ChatRepository';

const chatRepo = new ChatRepository();

async function main() {
  console.log('--- USERS IN DATABASE ---');
  const users = await prisma.user.findMany({
    select: {
      id: true,
      email: true,
      username: true,
      displayName: true,
    }
  });
  console.log(JSON.stringify(users, null, 2));

  console.log('\n--- CHATS IN DATABASE ---');
  const chats = await prisma.chat.findMany({
    include: {
      participants: {
        include: {
          user: {
            select: {
              username: true,
            }
          }
        }
      }
    }
  });
  console.log(JSON.stringify(chats, null, 2));

  if (users.length >= 2) {
    const u1 = users[0].id;
    const u2 = users[1].id;
    console.log(`\nTesting findDM between ${users[0].username} (${u1}) and ${users[1].username} (${u2}):`);
    const dm = await chatRepo.findDM(u1, u2);
    console.log('RESULT:', JSON.stringify(dm, null, 2));
  }
}

main()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
