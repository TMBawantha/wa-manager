CREATE TABLE wa_spaces (visitor text PRIMARY KEY, rev int NOT NULL, items jsonb NOT NULL, updated timestamptz DEFAULT now());
