-- Credit Transactions Table
-- Tracks all flex credit usage for auditing and analytics

create table credit_transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount integer not null,
  action_type varchar(50) not null
    check (action_type in ('ask', 'manual_refresh', 'ask_live_web', 'monthly_reset', 'tier_upgrade', 'admin_adjustment')),
  related_id uuid,
  metadata jsonb,
  created_at timestamptz default now()
);

create index idx_credit_transactions_user_id on credit_transactions(user_id);
create index idx_credit_transactions_created_at on credit_transactions(created_at desc);
create index idx_credit_transactions_action_type on credit_transactions(action_type);

comment on table credit_transactions is 'Audit log of all flex credit transactions';
comment on column credit_transactions.amount is 'Credit amount (positive for credit, negative for debit)';
comment on column credit_transactions.action_type is 'Type of action that caused the transaction';
comment on column credit_transactions.related_id is 'Related entity ID (digest_id, tracker_id, etc.)';
comment on column credit_transactions.metadata is 'Additional context (tracker name, story details, etc.)';
