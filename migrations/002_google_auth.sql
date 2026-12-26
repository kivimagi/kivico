alter table users alter column password_hash drop not null;

alter table users add column if not exists google_sub text unique;

create table if not exists oauth_states (
  state_hash text primary key,
  code_verifier text not null,
  nonce text not null,
  redirect_uri text not null,
  next_path text not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
