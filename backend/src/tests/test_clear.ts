import dotenv from 'dotenv';
import path from 'path';
dotenv.config({ path: path.join(__dirname, '../../.env') });

import { prisma } from '../config/db';

async function checkReplies() {
  try {
    await prisma.$connect();
    console.log('Connected to DB.');
    
    // Find any messages with replies
    const messagesWithReplies = await prisma.message.findMany({
      where: {
        replyToId: {
          not: null
        }
      }
    });

    console.log(`Total messages with replyToId: ${messagesWithReplies.length}`);
    for (const msg of messagesWithReplies) {
      console.log(`Msg ID: ${msg.id}, ChatId: ${msg.chatId}, ReplyToId: ${msg.replyToId}`);
    }

  } catch (err: any) {
    console.error('Error during query:', err);
  } finally {
    await prisma.$disconnect();
  }
}

checkReplies();
