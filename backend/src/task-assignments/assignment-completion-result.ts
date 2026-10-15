import { TaskAssignment } from './entities/task-assignment.entity';

export type CompletionOutcome = 'completed' | 'already_completed' | 'cancelled' | 'not_found';

export interface CompletionResult {
  outcome: CompletionOutcome;
  assignment: TaskAssignment | null;
}
