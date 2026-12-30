import type { ApiCallInput } from '@/lib/db/api-calls';
import type { Job, JobStatus, JobSummary, Module } from '@/lib/db/jobs';

export interface CreateJobInput {
  module: Module;
  type: string;
  inputAssetKey?: string;
  requestJson?: Record<string, unknown>;
}

export interface UpdateJobInput {
  outputAssetKey?: string;
  provider?: string;
  costEstimate?: number;
  error?: string;
  progress?: number;
}

export interface JobRepository {
  create(input: CreateJobInput): Promise<Job>;
  get(id: string): Promise<Job | undefined>;
  updateStatus(id: string, status: JobStatus, fields?: UpdateJobInput): Promise<Job>;
  list(limit?: number): Promise<Job[]>;
  summary(): Promise<JobSummary>;
  recordApiCall(call: ApiCallInput): Promise<void>;
  /** Sets `cost` aside for a day in one step. False, and nothing set aside, when it would pass `budget`. */
  reserveVisitorSpend(day: string, cost: number, budget: number): Promise<boolean>;
}
