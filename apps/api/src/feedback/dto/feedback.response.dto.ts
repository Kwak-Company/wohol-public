import { FeedbackEntity } from '../entities/feedback.entity';

export interface FeedbackResponseDto {
  id: string;
  createdAt: string;
}

export function toFeedbackResponse(feedback: FeedbackEntity): FeedbackResponseDto {
  return { id: feedback.id, createdAt: feedback.created_at.toISOString() };
}
