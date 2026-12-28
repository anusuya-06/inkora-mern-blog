import { clearUploads, resetE2eDatabase } from './helpers.js';

/** Leaves no e2e data or uploaded test files behind after a run. */
export default async function globalTeardown() {
  clearUploads();
  resetE2eDatabase();
}
