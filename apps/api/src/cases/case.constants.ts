export { CASE_STATUS } from '@whol/contracts';
export type { CaseStatus } from '@whol/contracts';
export const CASE_SOURCE = { MEMBER: 'member', TXT: 'txt' } as const;

export type CaseSource = (typeof CASE_SOURCE)[keyof typeof CASE_SOURCE];
export const CASE_ACTOR = { MEMBER: CASE_SOURCE.MEMBER, OPERATOR: 'operator' } as const;
