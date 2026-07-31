import { prisma } from '../config/db';

async function cleanup() {
  console.log('--- STARTING DATABASE CLEANUP ---');

  // 1. Clean up duplicate DMs
  const chats = await prisma.chat.findMany({
    include: {
      participants: true
    }
  });

  const dms = chats.filter(c => c.type === 'dm');
  const dmGroups = new Map<string, typeof dms>();

  for (const dm of dms) {
    const userIds = dm.participants.map(p => p.userId).sort().join(':');
    if (!dmGroups.has(userIds)) {
      dmGroups.set(userIds, []);
    }
    dmGroups.get(userIds)!.push(dm);
  }

  let deletedCount = 0;
  for (const [userIds, group] of dmGroups.entries()) {
    if (group.length > 1) {
      // Keep the oldest chat (first one created)
      group.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
      const keep = group[0];
      const toDelete = group.slice(1);

      console.log(`Found ${group.length} DMs for users [${userIds}]. Keeping DM ID: ${keep.id}`);
      for (const item of toDelete) {
        console.log(`Deleting duplicate DM ID: ${item.id}`);
        await prisma.chat.delete({ where: { id: item.id } });
        deletedCount++;
      }
    }
  }

  // 2. Clean up duplicate Group chats with same name
  const groups = chats.filter(c => c.type === 'group');
  const groupByName = new Map<string, typeof groups>();

  for (const g of groups) {
    const name = g.name.toLowerCase().trim();
    if (!groupByName.has(name)) {
      groupByName.set(name, []);
    }
    groupByName.get(name)!.push(g);
  }

  for (const [name, list] of groupByName.entries()) {
    if (list.length > 1) {
      list.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
      const keep = list[0];
      const toDelete = list.slice(1);

      console.log(`Found ${list.length} Group chats named "${name}". Keeping Group ID: ${keep.id}`);
      for (const item of toDelete) {
        console.log(`Deleting duplicate Group ID: ${item.id}`);
        await prisma.chat.delete({ where: { id: item.id } });
        deletedCount++;
      }
    }
  }

  console.log(`\nCleanup complete! Deleted ${deletedCount} duplicate chats.`);
}

cleanup()
  .catch(e => console.error(e))
  .finally(() => prisma.$disconnect());
