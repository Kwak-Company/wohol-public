import { Injectable } from '@nestjs/common';
import { prisma } from '../prisma';
import { FeedbackEntity } from './entities/feedback.entity';

@Injectable()
export class FeedbackRepository {
  async insert(userId: string, message: string): Promise<FeedbackEntity> {
    return prisma().userFeedback.create({
      data: { user_id: userId, message },
      select: { id: true, created_at: true },
    });
  }
}
