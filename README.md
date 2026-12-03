# Day 4: MySQL Installation, Configuration & Security Setup Master Guide

A complete, cross-platform engineering guide to installing, configuring, securing, and verifying **MySQL 8.x Community Server**, **MySQL Workbench**, **MySQL Shell**, and **Dockerized MySQL** across **Windows**, **macOS**, and **Linux**.

---

## 📑 Table of Contents
1. [The MySQL Ecosystem Components](#1-the-mysql-ecosystem-components)
2. [Installation Guides by Platform](#2-installation-guides-by-platform)
   - [Windows (MySQL Installer + PATH Setup)](#windows-mysql-installer--path-setup)
   - [macOS (Homebrew & Native DMG)](#macos-homebrew--native-dmg)
   - [Linux (Ubuntu / Debian APT)](#linux-ubuntu--debian-apt)
   - [Docker (Zero-Pollution Container Setup)](#docker-zero-pollution-container-setup)
3. [Environment Variables & Service Management](#3-environment-variables--service-management)
4. [Post-Installation Security & User Provisioning](#4-post-installation-security--user-provisioning)
   - [Running `mysql_secure_installation`](#running-mysql_secure_installation)
   - [Authentication Plugins (`caching_sha2_password` vs `mysql_native_password`)](#authentication-plugins-caching_sha2_password-vs-mysql_native_password)
   - [Creating a Least-Privilege Developer User](#creating-a-least-privilege-developer-user)
5. [Core Configuration (`my.ini` / `my.cnf`)](#5-core-configuration-myini--mycnf)
6. [Connecting via CLI & GUI Clients](#6-connecting-via-cli--gui-clients)
7. [Verifying Your Installation](#7-verifying-your-installation)
8. [Troubleshooting Common Setup Errors](#8-troubleshooting-common-setup-errors)
9. [Summary & Next Steps](#9-summary--next-steps)

---

## 1. The MySQL Ecosystem Components

When setting up MySQL, you will encounter several distinct tools:

| Tool | Role | Interface |
| :--- | :--- | :--- |
| **MySQL Server (`mysqld`)** | The core background daemon/service that manages databases, memory buffers, and disk I/O | Background Service (Port `3306`) |
| **MySQL CLI Client (`mysql`)** | Standard terminal client for running SQL queries and importing/exporting `.sql` dumps | Command Line |
| **MySQL Shell (`mysqlsh`)** | Modern interactive shell supporting SQL, JavaScript, and Python modes + InnoDB Cluster admin | Command Line |
| **MySQL Workbench** | Official GUI for visual E-R modeling, SQL query editing, server status, and user administration | Desktop GUI |
| **MySQL Router / Connectors** | Drivers (`mysql2` for Node.js, `mysql-connector-python`, JDBC) connecting apps to MySQL | Application Libraries |

---

## 2. Installation Guides by Platform

### Windows (MySQL Installer + PATH Setup)
1. **Download**: Visit [dev.mysql.com/downloads/installer/](https://dev.mysql.com/downloads/installer/) and download the **MySQL Installer for Windows** (choose the full offline ~450MB MSI if you want offline reliability).
2. **Setup Type**: Choose **Custom** (or Developer Default) and select:
   - `MySQL Server 8.x`
   - `MySQL Workbench 8.x`
   - `MySQL Shell 8.x`
3. **Configuration**:
   - **Config Type**: *Development Computer* (uses minimal RAM while idle).
   - **Connectivity**: Keep TCP/IP Port `3306` enabled.
   - **Authentication**: Select *Use Strong Password Encryption* (`caching_sha2_password`).
   - **Accounts**: Set a strong `root` password. Optionally create a secondary developer user right in the wizard.
   - **Windows Service**: Keep *Configure MySQL Server as a Windows Service* checked (Service Name: `MySQL80`, Start at System Startup: checked).
4. **Configure System PATH** (Crucial so `mysql` works in PowerShell/CMD!):
   - Search Windows for *Edit the system environment variables* $\rightarrow$ *Environment Variables* $\rightarrow$ *System Variables* $\rightarrow$ edit `Path` $\rightarrow$ add:
     ```text
     C:\Program Files\MySQL\MySQL Server 8.0\bin
     ```
   - Open a **new** PowerShell/Terminal window and verify:
     ```powershell
     mysql --version
     ```

---

### macOS (Homebrew & Native DMG)
Using **Homebrew** is the fastest and cleanest method on Apple Silicon (`M1`–`M4`) and Intel Macs:

```bash
# 1. Install MySQL 8
brew install mysql

# 2. Start MySQL immediately and register as background login service
brew services start mysql

# 3. Run security hardening wizard (set root password, remove test db)
mysql_secure_installation

# 4. Verify CLI version
mysql --version
```
*Homebrew `my.cnf` location*: `/opt/homebrew/etc/my.cnf` (Apple Silicon) or `/usr/local/etc/my.cnf` (Intel).

---

### Linux (Ubuntu / Debian APT)
```bash
# 1. Update package index
sudo apt update

# 2. Install MySQL Server
sudo apt install mysql-server -y

# 3. Verify systemd daemon is active and running
sudo systemctl status mysql

# 4. Run security wizard
sudo mysql_secure_installation
```

> [!NOTE]
> On modern Ubuntu systems, MySQL's `root` user uses the `auth_socket` plugin by default—meaning you log in with `sudo mysql` without a password, rather than `mysql -u root -p`. To connect from GUI tools like Workbench or DBeaver, create a dedicated password-authenticated user (see Section 4).

---

### Docker (Zero-Pollution Container Setup)
Ideal for isolated development without modifying host system services:

```bash
# Run an isolated MySQL 8 container with persistent storage volume
docker run -d \
  --name mysql8-dev \
  -e MYSQL_ROOT_PASSWORD=SuperSecretPassword123 \
  -e MYSQL_DATABASE=app_db \
  -p 3306:3306 \
  -v mysql_data:/var/lib/mysql \
  mysql:8.4 \
  --character-set-server=utf8mb4 \
  --collation-server=utf8mb4_unicode_ci

# Connect to the container's CLI:
docker exec -it mysql8-dev mysql -u root -p
```
*(See `docker-compose.yml` in this repo for a declarative multi-option setup with healthchecks.)*

---

## 3. Environment Variables & Service Management

| OS | Start Service | Stop Service | Check Status |
| :--- | :--- | :--- | :--- |
| **Windows (Admin)** | `net start MySQL80` | `net stop MySQL80` | `sc query MySQL80` |
| **macOS (Brew)** | `brew services start mysql` | `brew services stop mysql` | `brew services list` |
| **Linux (Systemd)**| `sudo systemctl start mysql` | `sudo systemctl stop mysql` | `sudo systemctl status mysql` |

---

## 4. Post-Installation Security & User Provisioning

### Running `mysql_secure_installation`
Always secure a fresh non-Docker installation:
1. Enable **VALIDATE PASSWORD COMPONENT** (enforces strong password policies).
2. Remove **anonymous users** (`''@'localhost'`).
3. Disallow **remote `root` login** (`root` should only log in from `localhost`).
4. Remove the default **`test` database**.
5. Reload privilege tables.

### Authentication Plugins
- **`caching_sha2_password`** (Default in MySQL 8+): High-security SHA-256 authentication with server-side caching. Supported by all modern drivers (`mysql2`, `PyMySQL`, MySQL Workbench 8+).
- **`mysql_native_password`**: Legacy SHA-1 plugin (deprecated in MySQL 8.0 and removed in MySQL 9.0). Only use if connecting legacy tools that fail with `Client does not support authentication protocol`.

### Creating a Least-Privilege Developer User
Never run application code as `root`! Create an application-specific user:

```sql
-- Create user accessible only from localhost
CREATE USER 'dev_app'@'localhost' 
  IDENTIFIED WITH caching_sha2_password BY 'StrongDevPass!2026';

-- Grant privileges strictly on the target project database
GRANT SELECT, INSERT, UPDATE, DELETE, CREATE, ALTER, INDEX, REFERENCES 
  ON my_project_db.* 
  TO 'dev_app'@'localhost';

FLUSH PRIVILEGES;
```

---

## 5. Core Configuration (`my.ini` / `my.cnf`)

The MySQL server configuration file controls ports, character sets, and InnoDB memory sizing:
- **Windows path**: `C:\ProgramData\MySQL\MySQL Server 8.0\my.ini`
- **Linux path**: `/etc/mysql/mysql.conf.d/mysqld.cnf`

```ini
[mysqld]
port = 3306
bind-address = 127.0.0.1

# Always enforce full 4-byte UTF-8 (supports emojis & global scripts)
character-set-server = utf8mb4
collation-server = utf8mb4_unicode_ci

# InnoDB Memory Tuning (Rule of thumb: 50-70% RAM on dedicated DB servers; 256M-1G for laptops)
default-storage-engine = InnoDB
innodb_buffer_pool_size = 512M

# Strict SQL Mode (prevents silent truncation or invalid dates like '2026-02-31')
sql_mode = STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION

[client]
default-character-set = utf8mb4
```

---

## 6. Connecting via CLI & GUI Clients

```bash
# Connect locally as root:
mysql -u root -p

# Connect directly to a specific database on custom host/port:
mysql -h 127.0.0.1 -P 3306 -u dev_app -p my_project_db

# Execute an external .sql file directly from terminal:
mysql -u root -p my_project_db < schema.sql
```

**Popular GUI Clients:**
1. **MySQL Workbench** (Official, visual ER diagrams + admin dashboards).
2. **DBeaver Community** (Universal multi-DB client).
3. **TablePlus / DataGrip** (Modern sleek UI / JetBrains ecosystem).
4. **VS Code Extensions** (*MySQL* by Weijan Chen or *SQLTools*).

---

## 7. Verifying Your Installation

Once logged in (`mysql -u root -p`), run this health check query:

```sql
SELECT 
  VERSION() AS mysql_version,
  @@port AS active_port,
  @@datadir AS data_directory,
  @@character_set_server AS server_charset,
  @@default_storage_engine AS storage_engine,
  USER() AS connected_user;
```

---

## 8. Troubleshooting Common Setup Errors

| Error Code & Message | Root Cause | Exact Fix |
| :--- | :--- | :--- |
| **`'mysql' is not recognized as an internal or external command`** | `bin` directory missing from Windows `PATH` | Add `C:\Program Files\MySQL\MySQL Server 8.0\bin` to System `Path` and restart terminal |
| **`ERROR 1045 (28000): Access denied for user 'root'@'localhost'`** | Wrong password, or Ubuntu `auth_socket` plugin requires `sudo` | On Ubuntu run `sudo mysql`; or reset password / create dedicated user |
| **`ERROR 2002 (HY000): Can't connect to local MySQL server through socket / localhost`** | `mysqld` background service is stopped | Start service (`net start MySQL80` / `brew services start mysql` / `systemctl start mysql`) |
| **`Port 3306 already in use`** | Another MySQL/MariaDB/XAMPP instance owns `3306` | Stop conflicting XAMPP/MariaDB service or map Docker to `-p 3307:3306` |
| **`ER_NOT_SUPPORTED_AUTH_MODE: Client does not support authentication protocol`** | Old Node.js/legacy driver doesn't support `caching_sha2_password` | Upgrade driver (e.g., use `mysql2` instead of `mysql` in Node.js) |

---

## 9. Summary & Next Steps

With MySQL 8 installed, `PATH` configured, `utf8mb4` active, and a least-privilege developer account created, your local environment is production-ready.

In **Day 5**, we will dive into **MySQL Data Types Deep-Dive (`INT`, `DECIMAL`, `VARCHAR`, `TEXT`, `DATETIME`, `ENUM`, `JSON`) and Column Constraints**!

---

*Author: Sameer Mohammed | 30 Days of Database Mastery*
