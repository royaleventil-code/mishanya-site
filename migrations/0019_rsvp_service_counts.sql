-- Aggregate RSVP interactions by Israel calendar day. No per-event data.
CREATE TABLE IF NOT EXISTS rsvp_service_counts (
  local_day TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('invitation_share', 'organizer_contact', 'invitation_save',
    'catalog_shown_ru', 'catalog_shown_he', 'catalog_open_ru', 'catalog_open_he')),
  clicks INTEGER NOT NULL DEFAULT 0 CHECK (clicks >= 0),
  PRIMARY KEY (local_day, action)
) WITHOUT ROWID;
