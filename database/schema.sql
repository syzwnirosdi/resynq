-- ============================================
-- ResynQ Database Schema
-- ============================================

-- 1. SCHOOLS
CREATE TABLE schools (
    school_id SERIAL PRIMARY KEY,
    school_code VARCHAR(20) UNIQUE NOT NULL,
    school_name VARCHAR(255) NOT NULL,
    school_type VARCHAR(100),
    district VARCHAR(100) DEFAULT 'Besut',
    active_status BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);


-- 2. USERS
CREATE TABLE users (
    onboarding_completed BOOLEAN NOT NULL DEFAULT FALSE,
    user_id SERIAL PRIMARY KEY,
    full_name VARCHAR(150) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,

    school_id INTEGER NOT NULL,

    preferred_language VARCHAR(2)
        DEFAULT 'BM'
        CHECK (preferred_language IN ('BM', 'EN')),

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_user_school
        FOREIGN KEY (school_id)
        REFERENCES schools(school_id)
        ON DELETE RESTRICT
);


-- 3. BACKUP RECORDS
CREATE TABLE backup_records (
    backup_id SERIAL PRIMARY KEY,

    user_id INTEGER NOT NULL,
    school_id INTEGER NOT NULL,

    category VARCHAR(100),
    material_type VARCHAR(100),
    language VARCHAR(50),

    title VARCHAR(255),
    publication_year INTEGER,
    author VARCHAR(255),
    isbn VARCHAR(30),
    page_count INTEGER,
    publisher VARCHAR(255),
    website_url TEXT,

    rating INTEGER
        CHECK (rating BETWEEN 1 AND 5),

    summary TEXT,
    lesson TEXT,

    status VARCHAR(20)
        DEFAULT 'DRAFT'
        CHECK (status IN ('DRAFT', 'RECOVERED', 'COMPLETED')),

    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_backup_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_backup_school
        FOREIGN KEY (school_id)
        REFERENCES schools(school_id)
        ON DELETE RESTRICT
);


-- ============================================
-- INDEXES
-- ============================================

CREATE INDEX idx_users_school
ON users(school_id);

CREATE INDEX idx_backups_user
ON backup_records(user_id);

CREATE INDEX idx_backups_school
ON backup_records(school_id);

CREATE INDEX idx_backups_status
ON backup_records(status);