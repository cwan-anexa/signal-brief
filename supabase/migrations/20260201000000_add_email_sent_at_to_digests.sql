-- Add email delivery tracking to digests table
-- This enables idempotent email delivery (never send twice for same digest)

alter table digests
add column email_sent_at timestamptz default null;

-- Index for efficient queries on unsent digests
create index idx_digests_email_sent_at on digests(email_sent_at) where email_sent_at is null;

comment on column digests.email_sent_at is 'Timestamp when digest email was successfully sent. Used for delivery idempotency.';
