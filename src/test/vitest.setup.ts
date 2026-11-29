import { ensureEnvForTests } from '@/env';

// Provide a minimal valid environment so modules that import `env` at import
// time do not throw during unit tests (no DB/auth required).
ensureEnvForTests();
