
import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';

import { PrismaClient } from '../generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy {

  constructor() {
    const adapter = new PrismaPg({
      connectionString: process.env.DATABASE_URL,
    });

    super({ adapter });
  }

  async onModuleInit() {
    await (this as unknown as { $connect: () => Promise<void> }).$connect();
    console.log('PostgreSQL connected through Prisma!');
  }

  async onModuleDestroy() {
    await (this as unknown as { $disconnect: () => Promise<void> }).$disconnect();
  }
}
