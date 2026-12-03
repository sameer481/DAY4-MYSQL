-- =====================================================================
-- DAY 4: MYSQL POST-INSTALLATION VERIFICATION & SECURITY SETUP SCRIPT
-- Topic: Server Diagnostics, Least-Privilege Users & Smoke Test
-- =====================================================================

-- 1. SERVER ENVIRONMENT DIAGNOSTICS
-- Run immediately after installation to confirm configuration & defaults
SELECT 
  VERSION()                  AS mysql_version,
  @@hostname                 AS server_hostname,
  @@port                     AS tcp_port,
  @@datadir                  AS physical_data_dir,
  @@character_set_server     AS server_charset,
  @@collation_server         AS server_collation,
  @@default_storage_engine   AS default_engine,
  @@sql_mode                 AS active_sql_mode,
  CURRENT_USER()             AS authenticated_as;

-- 2. VERIFY STORAGE ENGINES AVAILABLE
SHOW ENGINES;

-- 3. VERIFY CHARACTER SET VARIABLES (Confirm utf8mb4 everywhere)
SHOW VARIABLES LIKE 'character_set%';

-- 4. INSPECT EXISTING USER ACCOUNTS & AUTHENTICATION PLUGINS
SELECT 
  user, 
  host, 
  plugin, 
  account_locked, 
  password_expired
FROM mysql.user;

-- =====================================================================
-- 5. SECURITY HARDENING & LEAST-PRIVILEGE APPLICATION USER SETUP
-- =====================================================================

-- Create a sandbox project database using utf8mb4
CREATE DATABASE IF NOT EXISTS setup_verification_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

-- Create a dedicated developer user (avoid using 'root' in app code!)
CREATE USER IF NOT EXISTS 'app_developer'@'localhost'
  IDENTIFIED WITH caching_sha2_password BY 'DevSecurePass#2026';

-- Grant CRUD + Schema permissions ONLY on setup_verification_db
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, DROP, INDEX, REFERENCES
  ON setup_verification_db.*
  TO 'app_developer'@'localhost';

-- Apply privilege table updates
FLUSH PRIVILEGES;

-- Inspect granted permissions for the new user
SHOW GRANTS FOR 'app_developer'@'localhost';

-- =====================================================================
-- 6. SMOKE TEST: CREATE, SEED & QUERY WITH UTF8MB4 EMOJI SUPPORT
-- =====================================================================
USE setup_verification_db;

CREATE TABLE IF NOT EXISTS health_check_logs (
  log_id INT AUTO_INCREMENT PRIMARY KEY,
  checked_by VARCHAR(60) NOT NULL,
  status_badge VARCHAR(50) NOT NULL,
  notes VARCHAR(255) NOT NULL,
  checked_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

INSERT INTO health_check_logs (checked_by, status_badge, notes) VALUES
('Installer Smoke Test', '✅ READY', 'MySQL 8 utf8mb4 & InnoDB verified successfully! 🚀');

SELECT * FROM health_check_logs;
