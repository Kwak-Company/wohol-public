import { Injectable } from '@nestjs/common';
import { bad } from '../errors';
import { exactObject } from '../validation';
import { FeedbackRepository } from './feedback.repository';
import { toFeedbackResponse } from './dto/feedback.response.dto';
import { CreateFeedbackRequestDto } from './dto/feedback-write.request.dto';

const MAX_MESSAGE_LENGTH = 2000;

@Injectable()
export class FeedbackService {
  constructor(private readonly repository: FeedbackRepository) {}

  async create(userId: string, input: CreateFeedbackRequestDto | unknown) {
    const body = exactObject(input, ['message']);
    if (typeof body.message !== 'string' || !body.message.trim()) {
      throw bad('message', 'required');
    }
    const message = body.message.trim();
    if (message.length > MAX_MESSAGE_LENGTH) {
      throw bad('message', `max ${MAX_MESSAGE_LENGTH} characters`);
    }
    const inserted = await this.repository.insert(userId, message);
    return toFeedbackResponse(inserted);
  }
}
