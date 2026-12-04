-- ==============================================================
-- CARECONNECT — FULL DATABASE SCHEMA (FRESH START)
-- This script will WIPE the database and recreate it perfectly.
-- ==============================================================

SET FOREIGN_KEY_CHECKS = 0;
DROP DATABASE IF EXISTS careconnect;
CREATE DATABASE careconnect;
USE careconnect;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. USERS
CREATE TABLE users (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(120) NOT NULL,
    email      VARCHAR(120) UNIQUE NOT NULL,
    password   VARCHAR(255) NOT NULL,
    role       ENUM('elderly','parent','volunteer') DEFAULT 'elderly',
    phone      VARCHAR(10),
    location           VARCHAR(255),
    linked_elderly_id  INT NULL,
    created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (linked_elderly_id) REFERENCES users(id) ON DELETE SET NULL
);

-- 2. ADMINS
CREATE TABLE admins (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    name       VARCHAR(100),
    email      VARCHAR(120) UNIQUE,
    password   VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. VOLUNTEERS
CREATE TABLE volunteers (
    id              INT AUTO_INCREMENT PRIMARY KEY,
    user_id         INT UNIQUE,
    rating          FLOAT DEFAULT 0,
    completed_tasks INT DEFAULT 0,
    carecoins       INT DEFAULT 0,
    is_verified     TINYINT(1) DEFAULT 0,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 4. SUBSCRIPTIONS
CREATE TABLE subscriptions (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    user_id    INT UNIQUE,
    plan       ENUM('free','premium','gold') DEFAULT 'free',
    started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    expires_at DATETIME NULL,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 5. HELP REQUESTS
CREATE TABLE help_requests (
    id                 INT AUTO_INCREMENT PRIMARY KEY,
    user_id            INT,
    title              VARCHAR(200),
    category           VARCHAR(100),
    urgency            ENUM('low','medium','high','critical') DEFAULT 'medium',
    description        TEXT,
    status             ENUM('open','in-progress','delivered','completed') DEFAULT 'open',
    assigned_volunteer INT,
    latitude           DECIMAL(10,8) NULL,
    longitude          DECIMAL(11,8) NULL,
    delivery_address   VARCHAR(300) NULL,
    is_priority        TINYINT(1) DEFAULT 0,
    rating             FLOAT NULL,
    carecoins          INT DEFAULT 0,
    rated_at           DATETIME NULL,
    created_at         TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    FOREIGN KEY (assigned_volunteer) REFERENCES users(id) ON DELETE SET NULL
);

-- 6. WELLNESS LOGS
CREATE TABLE wellness_logs (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    user_id      INT NOT NULL,
    phone        VARCHAR(20),
    status       VARCHAR(20) DEFAULT 'pending',
    sentiment    VARCHAR(20),
    raw_speech   TEXT,     
    keywords     TEXT,     
    auto_alert   TINYINT(1) DEFAULT 0,
    completed_at DATETIME NULL,
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 7. CARECOIN TRANSACTIONS
CREATE TABLE carecoin_transactions (
    id            INT AUTO_INCREMENT PRIMARY KEY,
    user_id       INT NOT NULL,
    type          VARCHAR(20),
    amount        INT,
    description   VARCHAR(255),
    balance_after INT DEFAULT 0,
    created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 8. EMERGENCY CONTACTS
CREATE TABLE emergency_contacts (
    id       INT AUTO_INCREMENT PRIMARY KEY,
    user_id  INT,
    name     VARCHAR(100),
    phone    VARCHAR(20),
    email    VARCHAR(120),
    relation VARCHAR(50),
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 9. SOS ALERTS
CREATE TABLE sos_alerts (
    id         INT AUTO_INCREMENT PRIMARY KEY,
    user_id    INT,
    latitude   DECIMAL(10,8), 
    longitude  DECIMAL(11,8),
    message    TEXT,
    status     ENUM('active','resolved') DEFAULT 'active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 10. NOTIFICATIONS
CREATE TABLE notifications (
    id      INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    type    ENUM('email','sms','app'),
    message TEXT,
    is_read TINYINT(1) DEFAULT 0,
    sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- 11. HEALTH VITALS
CREATE TABLE health_vitals (
    id           INT AUTO_INCREMENT PRIMARY KEY,
    user_id      INT NOT NULL,
    heart_rate   INT,
    bp_systolic  INT,
    bp_diastolic INT,
    mood         INT,
    activity     VARCHAR(50),
    notes        TEXT,
    created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ── VIEWS ──────────────────────────────────────────────────

CREATE OR REPLACE VIEW view_help_requests AS
SELECT 
    hr.id, 
    u.name                         AS requested_by, 
    u.phone                        AS requester_phone, 
    u.location                     AS requester_address,
    hr.title, 
    hr.category, 
    hr.urgency, 
    hr.description, 
    hr.status,
    hr.latitude,
    hr.longitude,
    COALESCE(v.name, 'Unassigned') AS assigned_volunteer,
    v.phone                        AS volunteer_phone,
    hr.rating,
    hr.carecoins,
    hr.rated_at,
    hr.created_at
FROM help_requests hr
LEFT JOIN users u ON hr.user_id = u.id
LEFT JOIN users v ON hr.assigned_volunteer = v.id;

CREATE OR REPLACE VIEW view_volunteers AS
SELECT 
    vol.id, 
    u.name            AS volunteer_name, 
    u.email, 
    u.phone, 
    u.location,
    vol.rating, 
    vol.completed_tasks, 
    vol.carecoins, 
    vol.is_verified
FROM volunteers vol
JOIN users u ON vol.user_id = u.id;

-- ── SEED ADMIN ─────────────────────────────────────────────
-- Password: admin123
INSERT INTO admins (name, email, password) 
VALUES ('Admin', 'admin@care.com', '$2b$12$KixkSFGKpXCMVMt7danvyOFnSBLayjBnhRqBOGPDMDnEWxSMqGMki');

SELECT 'Database recreated successfully!' AS status;
