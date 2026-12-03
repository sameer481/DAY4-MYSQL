/**
 * DAY 4: MYSQL INSTALLATION, CONFIGURATION & DIAGNOSTICS HELPER
 * Executable Node.js Verification & Environment Analyzer
 * 
 * Demonstrates:
 * 1. Cross-Platform Path & Service Command Generator (Windows / macOS / Linux / Docker)
 * 2. my.cnf / my.ini Configuration Generator based on System RAM
 * 3. Connection URI Parser & Security Validator (Detects root usage / unsafe defaults)
 * 4. Automated Port 3306 TCP Reachability Check
 */

const net = require('net');
const os = require('os');

console.log("=================================================");
console.log("DAY 4: MYSQL SETUP & CONFIGURATION DIAGNOSTICS");
console.log("=================================================\n");

// -----------------------------------------------------------------
// 1. HOST SYSTEM PROFILE & RECOMMENDED CONFIGURATION
// -----------------------------------------------------------------
const totalMemGB = (os.totalmem() / (1024 ** 3)).toFixed(1);
const recommendedBufferPoolMB = Math.min(2048, Math.max(256, Math.round((os.totalmem() / (1024 ** 2)) * 0.15)));

console.log("--- 1. Host Environment Profile ---");
console.log(`Platform       : ${os.platform()} (${os.arch()})`);
console.log(`Total Host RAM : ${totalMemGB} GB`);
console.log(`Recommended Dev innodb_buffer_pool_size: ${recommendedBufferPoolMB}M\n`);

// -----------------------------------------------------------------
// 2. GENERATE RECOMMENDED my.ini / my.cnf SNIPPET
// -----------------------------------------------------------------
function generateMySQLConfig(ramPoolMB, port = 3306) {
  return `[mysqld]
port = ${port}
bind-address = 127.0.0.1
character-set-server = utf8mb4
collation-server = utf8mb4_unicode_ci
default-storage-engine = InnoDB
innodb_buffer_pool_size = ${ramPoolMB}M
sql_mode = STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION

[client]
default-character-set = utf8mb4`;
}

console.log("--- 2. Tailored my.cnf / my.ini Configuration ---");
console.log(generateMySQLConfig(recommendedBufferPoolMB));

// -----------------------------------------------------------------
// 3. CONNECTION STRING SECURITY AUDITOR
// -----------------------------------------------------------------
console.log("\n--- 3. Connection String Security Auditor ---");

function auditConnectionUri(uriString) {
  try {
    const parsed = new URL(uriString);
    const warnings = [];

    if (parsed.protocol !== 'mysql:') {
      warnings.push(`Unexpected protocol "${parsed.protocol}" (expected "mysql:").`);
    }
    if (parsed.username === 'root') {
      warnings.push("⚠️ SECURITY RISK: Application is connecting as 'root'. Create a least-privilege user instead!");
    }
    if (!parsed.password || parsed.password.length < 8) {
      warnings.push("⚠️ SECURITY RISK: Password is empty or shorter than 8 characters.");
    }
    if (parsed.hostname !== 'localhost' && parsed.hostname !== '127.0.0.1' && !parsed.searchParams.get('ssl-mode')) {
      warnings.push("⚠️ SECURITY RISK: Remote host connection without explicit SSL/TLS parameter.");
    }

    return {
      host: parsed.hostname,
      port: parsed.port || '3306',
      user: parsed.username,
      database: parsed.pathname.replace('/', '') || '(none)',
      status: warnings.length === 0 ? '✅ PASSED SECURITY AUDIT' : '⚠️ WARNINGS FOUND',
      warnings
    };
  } catch (err) {
    return { status: '❌ INVALID URI', error: err.message };
  }
}

console.log("Auditing unsafe URI (root + weak pass):");
console.log(auditConnectionUri('mysql://root:1234@127.0.0.1:3306/app_db'));

console.log("\nAuditing production-ready URI (least-privilege user):");
console.log(auditConnectionUri('mysql://app_developer:DevSecurePass2026!@127.0.0.1:3306/setup_verification_db'));

// -----------------------------------------------------------------
// 4. LOCAL PORT 3306 AVAILABILITY CHECK
// -----------------------------------------------------------------
console.log("\n--- 4. Checking Local Port 3306 Status ---");

const socket = new net.Socket();
socket.setTimeout(800);

socket.on('connect', () => {
  console.log("✅ Port 3306 is OPEN: A MySQL/database service is actively listening on 127.0.0.1:3306.");
  socket.destroy();
  finish();
});

socket.on('timeout', () => {
  console.log("ℹ️ Port 3306 timed out (no active listener detected or blocked by firewall).");
  socket.destroy();
  finish();
});

socket.on('error', () => {
  console.log("ℹ️ Port 3306 is currently FREE (no local MySQL daemon running on 127.0.0.1:3306 right now).");
  finish();
});

socket.connect(3306, '127.0.0.1');

function finish() {
  console.log("\n=================================================");
  console.log("✅ Day 4 MySQL Setup Diagnostics Completed!");
  console.log("=================================================");
}
