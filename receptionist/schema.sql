-- PostgreSQL schema for the local demonstration and Supabase database setup.
CREATE TABLE IF NOT EXISTS leads (
  id text PRIMARY KEY,
  full_name text NOT NULL,
  business_name text NOT NULL DEFAULT '',
  email text NOT NULL,
  phone text NOT NULL,
  location text NOT NULL DEFAULT '',
  service text NOT NULL,
  project_description text NOT NULL,
  budget text NOT NULL DEFAULT '',
  timeline text NOT NULL,
  lead_score text NOT NULL CHECK (lead_score IN ('Hot', 'Warm', 'Cold')),
  lead_status text NOT NULL DEFAULT 'New' CHECK (lead_status IN ('New', 'Contacted', 'In discussion', 'Closed')),
  created_at text NOT NULL,
  session_id text NOT NULL
);
ALTER TABLE leads ADD COLUMN IF NOT EXISTS location text NOT NULL DEFAULT '';
CREATE TABLE IF NOT EXISTS conversations (
  id text PRIMARY KEY,
  session_id text NOT NULL,
  lead_id text NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  message_role text NOT NULL CHECK (message_role IN ('user', 'assistant')),
  message_content text NOT NULL,
  created_at text NOT NULL
);
CREATE TABLE IF NOT EXISTS services (
  id text PRIMARY KEY,
  service_name text NOT NULL,
  description text NOT NULL,
  is_active boolean NOT NULL DEFAULT true
);
CREATE TABLE IF NOT EXISTS notifications (
  id text PRIMARY KEY,
  lead_id text NOT NULL REFERENCES leads(id) ON DELETE CASCADE,
  created_at text NOT NULL
);
CREATE INDEX IF NOT EXISTS conversations_lead_id_idx ON conversations(lead_id);
CREATE INDEX IF NOT EXISTS leads_created_at_idx ON leads(created_at);

