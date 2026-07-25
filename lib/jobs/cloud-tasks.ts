import { CloudTasksClient } from '@google-cloud/tasks';
import type { JobDispatcher, WorkerJobPayload } from './types';
import { signWorkerPayload } from './protocol';

export interface CloudTasksConfig {
  project: string;
  location: string;
  queue: string;
  workerUrl: string;
  serviceAccountEmail: string;
  signingSecret: string;
}

export function createCloudTasksDispatcher(config: CloudTasksConfig, client = new CloudTasksClient()): JobDispatcher {
  const parent = client.queuePath(config.project, config.location, config.queue);
  return {
    async dispatch(payload) {
      const body = Buffer.from(JSON.stringify(payload)).toString('base64');
      await client.createTask({
        parent,
        task: {
          httpRequest: {
            httpMethod: 'POST', url: config.workerUrl, body,
            headers: { 'Content-Type': 'application/json', 'X-OmniX-Signature': signWorkerPayload(payload, config.signingSecret) },
            oidcToken: { serviceAccountEmail: config.serviceAccountEmail },
          },
        },
      });
    },
  };
}
