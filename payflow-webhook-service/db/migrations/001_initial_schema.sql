-- 001: initial schema (v1.0)
CREATE TABLE payments (
    id                     text PRIMARY KEY,
    amount_minor           bigint      NOT NULL,
    amount_refunded_minor  bigint      NOT NULL DEFAULT 0,
    currency               char(3)     NOT NULL,
    status                 text        NOT NULL,
    reference              text,
    customer_name          text,
    created_at             timestamptz NOT NULL DEFAULT now(),
    updated_at             timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE ledger_entries (
    id            bigserial PRIMARY KEY,
    event_id      text        NOT NULL,
    payment_id    text        NOT NULL,
    entry_type    text        NOT NULL CHECK (entry_type IN ('capture', 'refund')),
    amount_minor  bigint      NOT NULL,
    currency      char(3)     NOT NULL,
    booked_at     timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX ledger_entries_payment_id_idx ON ledger_entries (payment_id);
