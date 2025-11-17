-- db_setup.sql
-- SQL helper to create the `agri` user and grant privileges on `agrisuite`.
-- Edit the HOST part as needed. Replace YOUR_CLIENT_IP with your development machine's public IP.

-- Create database if it doesn't exist
CREATE DATABASE IF NOT EXISTS `agrisuite` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- For backend running on the same server (localhost)
CREATE USER IF NOT EXISTS 'agri'@'localhost' IDENTIFIED BY 'agri123';
GRANT ALL PRIVILEGES ON `agrisuite`.* TO 'agri'@'localhost';

-- For backend running remotely from a specific IP (replace YOUR_CLIENT_IP)
-- CREATE USER IF NOT EXISTS 'agri'@'YOUR_CLIENT_IP' IDENTIFIED BY 'agri123';
-- GRANT ALL PRIVILEGES ON `agrisuite`.* TO 'agri'@'YOUR_CLIENT_IP';

-- Quick (insecure) option for testing only: allow from any host
-- CREATE USER IF NOT EXISTS 'agri'@'%' IDENTIFIED BY 'agri123';
-- GRANT ALL PRIVILEGES ON `agrisuite`.* TO 'agri'@'%';

FLUSH PRIVILEGES;

-- After running this, import your tables (the CREATE TABLE/ALTER statements you already prepared)
