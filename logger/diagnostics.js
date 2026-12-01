const log = require("./log.js");

function sanitize(value) {
  const raw = value instanceof Error ? value.message : String(value ?? "Unknown error");
  return raw
    .replace(/(cookie|token|password|secret|appstate|authorization)\s*[:=]\s*[^\s,;]+/gi, "$1=[REDACTED]")
    .replace(/EA[A-Za-z0-9]{20,}/g, "[REDACTED]");
}

module.exports = function installDiagnostics() {
  process.on("uncaughtException", (error) => {
    log.error("PROCESS", "Uncaught exception: " + sanitize(error));
    process.exit(1);
  });

  process.on("unhandledRejection", (reason) => {
    log.error("PROCESS", "Unhandled rejection: " + sanitize(reason));
  });

  process.on("warning", (warning) => {
    log.warn("PROCESS", sanitize(warning));
  });

  log.info("DIAGNOSTICS", "Process diagnostics enabled.");
};
