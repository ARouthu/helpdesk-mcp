-- Initial schema: tickets, ticket comments, and the IT status page.
-- Timestamps are ISO 8601 UTC strings with milliseconds, matching the UPDATEs in src/core/tickets.ts.

CREATE TABLE tickets (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_id          TEXT    NOT NULL,
  owner_login       TEXT    NOT NULL,
  title             TEXT    NOT NULL,
  description       TEXT    NOT NULL,
  category          TEXT    NOT NULL,
  priority          TEXT    NOT NULL DEFAULT 'normal'
                    CHECK (priority IN ('low', 'normal', 'high', 'urgent')),
  status            TEXT    NOT NULL DEFAULT 'open'
                    CHECK (status IN ('open', 'in_progress', 'waiting_on_user', 'resolved', 'closed')),
  escalated         INTEGER NOT NULL DEFAULT 0 CHECK (escalated IN (0, 1)),
  escalation_reason TEXT,
  created_at        TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at        TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Every ticket query filters by owner, and list() sorts by updated_at.
CREATE INDEX idx_tickets_owner_updated ON tickets (owner_id, updated_at DESC);

CREATE TABLE ticket_comments (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  ticket_id  INTEGER NOT NULL REFERENCES tickets (id) ON DELETE CASCADE,
  author     TEXT    NOT NULL,
  body       TEXT    NOT NULL,
  created_at TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX idx_ticket_comments_ticket ON ticket_comments (ticket_id);

CREATE TABLE system_status (
  service    TEXT PRIMARY KEY CHECK (service IN ('email', 'vpn', 'wifi', 'printers')),
  name       TEXT NOT NULL,
  state      TEXT NOT NULL CHECK (state IN ('operational', 'degraded', 'partial_outage', 'major_outage')),
  message    TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- Demo status page: two services with known issues.
INSERT INTO system_status (service, name, state, message) VALUES
  ('email',    'Email (Outlook / Exchange)', 'operational',    'No known issues.'),
  ('vpn',      'VPN',                        'degraded',       'Some users in the EU region see slow connections. Engineers are investigating.'),
  ('wifi',     'Office Wi-Fi',               'operational',    'No known issues.'),
  ('printers', 'Office printers',            'partial_outage', 'The 3rd floor printer is offline for maintenance. Use the 2nd floor printer.');
