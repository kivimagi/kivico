create table if not exists users (
  id text primary key,
  email text not null unique,
  name text not null,
  password_hash text,
  is_admin integer not null default 0,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  google_sub text unique
);

create table if not exists sessions (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

create table if not exists jobs (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  original_filename text not null,
  original_mime text not null,
  settings text not null,
  status text not null,
  payment_mode text,
  stripe_session_id text,
  amount_cents integer not null,
  path_count integer not null default 0,
  width integer not null default 0,
  height integer not null default 0,
  error_message text,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  paid_at text
);

create table if not exists job_files (
  job_id text not null references jobs(id) on delete cascade,
  kind text not null,
  filename text not null,
  content_type text not null,
  byte_size integer not null,
  data blob not null,
  primary key (job_id, kind)
);

create table if not exists oauth_states (
  state_hash text primary key,
  code_verifier text not null,
  nonce text not null,
  redirect_uri text not null,
  next_path text not null,
  expires_at text not null,
  created_at text not null default (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

create index if not exists sessions_user_id_idx on sessions(user_id);
create index if not exists jobs_user_id_idx on jobs(user_id);
create index if not exists jobs_created_at_idx on jobs(created_at desc);
