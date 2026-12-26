create table if not exists users (
  id text primary key,
  email text not null unique,
  name text not null,
  password_hash text not null,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists sessions (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  token_hash text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create table if not exists jobs (
  id text primary key,
  user_id text not null references users(id) on delete cascade,
  original_filename text not null,
  original_mime text not null,
  settings jsonb not null,
  status text not null,
  payment_mode text,
  stripe_session_id text,
  amount_cents integer not null,
  path_count integer not null default 0,
  width integer not null default 0,
  height integer not null default 0,
  error_message text,
  created_at timestamptz not null default now(),
  paid_at timestamptz
);

create table if not exists job_files (
  job_id text not null references jobs(id) on delete cascade,
  kind text not null,
  filename text not null,
  content_type text not null,
  byte_size integer not null,
  data bytea not null,
  primary key (job_id, kind)
);

create index if not exists sessions_user_id_idx on sessions(user_id);
create index if not exists jobs_user_id_idx on jobs(user_id);
create index if not exists jobs_created_at_idx on jobs(created_at desc);
