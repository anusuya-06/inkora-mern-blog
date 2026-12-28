import { clearUploads, resetAndSeedE2e } from './helpers.js';

/** Resets the isolated e2e database, seeds demo content and clears old uploads. */
export default async function globalSetup() {
  clearUploads();
  resetAndSeedE2e();
}
