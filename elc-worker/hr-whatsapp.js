import { WorkerEntrypoint } from 'cloudflare:workers';
import { sendHrIntake } from './wa-meta-inbox.js';

export class HRWhatsApp extends WorkerEntrypoint {
  sendIntake(invitation) {
    return sendHrIntake(this.env, invitation);
  }
}
