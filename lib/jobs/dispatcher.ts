import { createCloudTasksDispatcher } from './cloud-tasks';
import type { JobDispatcher } from './types';

function required(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is required when OMNIX_JOB_DISPATCHER=cloud-tasks`);
  return value;
}

export function productionJobDispatcher(): JobDispatcher {
  if (process.env.OMNIX_JOB_DISPATCHER !== 'cloud-tasks') {
    throw new Error('OMNIX_JOB_DISPATCHER=cloud-tasks is required for a durable production job');
  }
  return createCloudTasksDispatcher({
    project: required('GOOGLE_CLOUD_PROJECT'),
    location: required('OMNIX_TASKS_LOCATION'),
    queue: required('OMNIX_TASKS_QUEUE'),
    workerUrl: required('OMNIX_WORKER_URL'),
    serviceAccountEmail: required('OMNIX_WORKER_SERVICE_ACCOUNT'),
    signingSecret: required('OMNIX_WORKER_SIGNING_SECRET'),
  });
}
