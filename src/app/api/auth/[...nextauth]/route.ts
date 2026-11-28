/**
 * Auth.js catch-all route handler.
 *
 * Auth.js v5 exports `handlers` (GET/POST) that must be mounted at
 * `/api/auth/[...nextauth]`. These are the real Auth.js routes — no endpoints
 * are invented here.
 */
import { handlers } from '@/auth';

export const { GET, POST } = handlers;
