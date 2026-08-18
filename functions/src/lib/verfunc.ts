import { onSchedule } from 'firebase-functions/v2/scheduler';
import { checkAndExpirePlans, cleanupOldPayments } from './verifyer'; // Adjusted path

// Ensure this function is exported so Firebase CLI can discover it
export const scheduledPlanChecker = onSchedule('every 24 hours', async (context) => {
    console.log('Running scheduled plan checker via functions/src/lib/verfunc.ts...');
    try {
        await checkAndExpirePlans();
        console.log('Plan checker completed successfully via functions/src/lib/verfunc.ts.');
    } catch (error) {
        console.error('Error in scheduled plan checker (functions/src/lib/verfunc.ts):', error);
        // Re-throwing the error ensures that the function execution is marked as failed
        // in Google Cloud Functions logs, which can be useful for monitoring and alerting.
        throw error;
    }
});

export const scheduledPaymentsCleanup = onSchedule('every 24 hours', async (context) => {
    console.log('Running scheduled old payments cleanup...');
    try {
        await cleanupOldPayments();
        console.log('Old payments cleanup completed successfully.');
    } catch (error) {
        console.error('Error in scheduled old payments cleanup:', error);
        throw error;
    }
});
