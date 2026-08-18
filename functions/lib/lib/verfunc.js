"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.scheduledPlanChecker = void 0;
const scheduler_1 = require("firebase-functions/v2/scheduler");
const verifyer_1 = require("../verifyer"); // Adjusted path
// Ensure this function is exported so Firebase CLI can discover it
exports.scheduledPlanChecker = (0, scheduler_1.onSchedule)('every 24 hours', async (context) => {
    console.log('Running scheduled plan checker via functions/src/lib/verfunc.ts...');
    try {
        await (0, verifyer_1.checkAndExpirePlans)();
        console.log('Plan checker completed successfully via functions/src/lib/verfunc.ts.');
    }
    catch (error) {
        console.error('Error in scheduled plan checker (functions/src/lib/verfunc.ts):', error);
        // Re-throwing the error ensures that the function execution is marked as failed
        // in Google Cloud Functions logs, which can be useful for monitoring and alerting.
        throw error;
    }
});
//# sourceMappingURL=verfunc.js.map
