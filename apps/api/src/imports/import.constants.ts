export const IMPORT_DECISION = { NEW: 'new', UPDATE: 'update', HOLD: 'hold' } as const;
export type ImportDecision = (typeof IMPORT_DECISION)[keyof typeof IMPORT_DECISION];
export const IMPORT_BATCH_STATUS = { PREVIEW: 'preview', CONFIRMED: 'confirmed' } as const;

export const IMPORT_APPROVAL_DATE_BASIS = {
  EXPLICIT: 'explicit',
  MESSAGE_DATE: 'message_date',
} as const;
export const IMPORT_COMMAND = { PREVIEW: 'preview', CONFIRM: 'confirm' } as const;
