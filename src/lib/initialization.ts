/**
 * App Initialization
 * Runs on server startup to initialize services like email scheduler, cron jobs, etc.
 */

import { startEmailScheduler } from "@/lib/email-scheduler";
import { log } from "@/lib/logger";

let initialized = false;

/**
 * Initialize all background services
 */
export async function initializeServices(): Promise<void> {
  if (initialized) {
    return;
  }

  try {
    log("info", "INITIALIZING_APP_SERVICES", {});

    // Start email scheduler
    startEmailScheduler();

    // Add more background services here as needed:
    // - Notification scheduler
    // - Payment reconciliation
    // - Analytics batch jobs
    // - Data cleanup tasks

    initialized = true;
    log("info", "APP_SERVICES_INITIALIZED", {});
  } catch (err) {
    log("error", "APP_INITIALIZATION_ERROR", {
      details: { error: String(err) },
    });
    // Don't throw - allow app to start even if initialization fails
  }
}

/**
 * Cleanup services on app shutdown
 */
export async function cleanupServices(): Promise<void> {
  try {
    log("info", "CLEANING_UP_APP_SERVICES", {});
    initialized = false;
    // Add cleanup logic here
  } catch (err) {
    log("error", "APP_CLEANUP_ERROR", {
      details: { error: String(err) },
    });
  }
}
