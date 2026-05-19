-- ============================================================
-- AI Placement Preparation Platform — Database Setup
-- Run this file once in MySQL Workbench or terminal
-- ============================================================

CREATE DATABASE IF NOT EXISTS placement_platform;
USE placement_platform;

-- Users table
CREATE TABLE IF NOT EXISTS users (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  name      VARCHAR(100)  NOT NULL,
  email     VARCHAR(100)  NOT NULL UNIQUE,
  password  VARCHAR(255)  NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Quiz scores table
CREATE TABLE IF NOT EXISTS quiz_scores (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT          NOT NULL,
  score      INT          NOT NULL,
  total      INT          NOT NULL DEFAULT 10,
  taken_at   TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Resume uploads table
CREATE TABLE IF NOT EXISTS resumes (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT          NOT NULL,
  filename    VARCHAR(255) NOT NULL,
  original    VARCHAR(255) NOT NULL,
  uploaded_at TIMESTAMP    DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Verify
SELECT 'Database setup complete!' AS status;