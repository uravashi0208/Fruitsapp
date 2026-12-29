require("dotenv").config();
const app = require("./app");
const { PORT } = require("./config/env");
const logger = require("./utils/logger");

// Initialise Firebase on startup
require("./config/firebase");

// ── Start cron jobs ───────────────────────────────────────────
// Event reminder cron: every night at midnight
// Sends newsletter emails 2 days before each calendar event
const { startEventReminderCron } = require("./cron/eventReminder");
const { startCartAbandonmentCron } = require("./cron/cartAbandonment");
const {
  startOrderStatusAutomationCron,
} = require("./cron/orderStatusAutomation");
startEventReminderCron();
startCartAbandonmentCron();
startOrderStatusAutomationCron();
require("./cron/autoProducts").startAutoProductsCron();

const server = app.listen(PORT, () => {
  logger.info({ port: PORT, env: process.env.NODE_ENV }, `Vegefoods API listening — health: http://localhost:${PORT}/health`);
});

// Graceful shutdown
const shutdown = (signal) => {
  logger.info(`${signal} received — shutting down gracefully`);
  server.close(() => {
    logger.info("HTTP server closed");
    process.exit(0);
  });
  setTimeout(() => process.exit(1), 10000);
};

process.on("SIGTERM", () => shutdown("SIGTERM"));
process.on("SIGINT", () => shutdown("SIGINT"));

process.on("unhandledRejection", (reason) => {
  logger.fatal({ reason }, "Unhandled Rejection");
  server.close(() => process.exit(1));
});
