export const JOURNAL_FIELD_LIMITS = {
  journalEntry: 240,
  quickNotes: 150,
  lessonsLearned: 200,
  whatWentWell: 200,
  whatToImprove: 200,
} as const;

export type JournalFieldKey = keyof typeof JOURNAL_FIELD_LIMITS;
