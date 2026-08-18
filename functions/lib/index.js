"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
// Main entry point for background Cloud Functions
// Firebase Admin SDK initialization will be handled by specific modules needing it (e.g., verifyer.ts)
// or a shared utility if multiple functions need it.
// Avoid top-level generic initializeApp() here if specific initializations are done elsewhere.
// Export scheduled functions, callable functions, pub/sub triggers, etc.
var verfunc_1 = require("./lib/verfunc");
Object.defineProperty(exports, "scheduledPlanChecker", { enumerable: true, get: function () { return verfunc_1.scheduledPlanChecker; } });
Object.defineProperty(exports, "scheduledPaymentsCleanup", { enumerable: true, get: function () { return verfunc_1.scheduledPaymentsCleanup; } });
