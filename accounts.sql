CREATE TABLE wa_users(phone text PRIMARY KEY, password_hash text NOT NULL, space text UNIQUE NOT NULL);
CREATE TABLE wa_sessions(id text PRIMARY KEY, phone text REFERENCES wa_users(phone) ON DELETE CASCADE, expires timestamptz NOT NULL);
CREATE TABLE wa_attempts(id text PRIMARY KEY, attempts int NOT NULL, expires timestamptz NOT NULL);
