/** Auth module barrel: provider, adapter, and the core Auth.js config. */
export { githubProvider } from './github';
export { authAdapter } from './adapter';
export { handlers, auth, signIn, signOut } from '@/auth';
export type { Session, User } from '@/auth';
