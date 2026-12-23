INSERT INTO schools (school_code, school_name, school_type, district) VALUES ('DEMO001', 'Sekolah Demo RESYNQ', 'Demo', 'Demo') ON CONFLICT (school_code) DO NOTHING;
