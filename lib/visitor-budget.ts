import { jobRepository } from '@/lib/repository';
import { AI_CLOSED, isVisitor, visitorAiOpen, visitorBudget } from '@/lib/visitor';

const USED_UP = "Today's free AI allowance for visitors is used up. It starts again tomorrow (UTC). Everything else still works.";

/**
 * Call before any paid provider. For a visitor it sets the most this run could cost aside from the
 * day's budget, and returns the refusal to send when there is not enough left. It is never handed
 * back, so the real cost of a day stays at or below the budget.
 */
export async function visitorAiRefusal(highestCost: number): Promise<Response | null> {
  if (!(await isVisitor())) return null;
  if (!visitorAiOpen()) return Response.json({ error: AI_CLOSED }, { status: 403 });
  const day = new Date().toISOString().slice(0, 10);
  const reserved = await jobRepository().reserveVisitorSpend(day, highestCost, visitorBudget());
  return reserved ? null : Response.json({ error: USED_UP }, { status: 429 });
}
