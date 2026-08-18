
// Main entry point for background Cloud Functions

// Export scheduled functions, callable functions, pub/sub triggers, etc.
export { scheduledPlanChecker } from './lib/verfunc';
export { sendVerificationEmail } from './lib/verification';
