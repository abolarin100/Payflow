-- 002: log processed webhook events so provider retries can be skipped (v1.2)
CREATE TABLE webhook_events (
    id           bigserial PRIMARY KEY,
    event_id     text        NOT NULL,
    event_type   text        NOT NULL,
    received_at  timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX webhook_events_event_id_idx ON webhook_events (event_id);
