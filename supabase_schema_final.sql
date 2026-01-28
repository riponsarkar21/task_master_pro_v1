-- TaskMaster Pro - Supabase Schema
-- Complete database structure for the application

-- Enable necessary extensions
create extension if not exists "uuid-ossp";

-- Create custom enums
create type shift_type as enum ('A', 'B', 'C', 'G', 'CUSTOM');
create type goal_category as enum ('3-Day', 'Weekly', 'Monthly', 'Yearly', 'Custom');
create type app_permission as enum (
  'Dashboard',
  'Users', 
  'Patterns',
  'Tasks',
  'Goals',
  'Docs',
  'Task Tracker'
);

-- Create profiles table (extends auth.users)
create table profiles (
  id uuid references auth.users on delete cascade primary key,
  user_id text unique not null,
  username text not null,
  mobile text not null,
  email text not null,
  designation text not null,
  section text not null,
  department text not null,
  image text,
  permissions app_permission[] not null,
  is_active boolean not null default true,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create shifts table
create table shifts (
  id uuid primary key default uuid_generate_v4(),
  label text not null,
  type shift_type not null,
  start_time text not null,
  end_time text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create documents table
create table documents (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  content text not null,
  tags text[] not null default '{}',
  created_at bigint not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create goals table (must be created before goal_steps)
create table goals (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  category goal_category not null,
  deadline text not null,
  assigned_user_id uuid references profiles(id) on delete cascade not null,
  completed boolean not null default false,
  points integer not null default 0,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create goal steps table (child of goals)
create table goal_steps (
  id uuid primary key default uuid_generate_v4(),
  goal_id uuid references goals(id) on delete cascade not null,
  title text not null,
  completed boolean not null default false,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create tasks table
create table tasks (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  assigned_shift_ids uuid[] not null default '{}',
  assigned_user_id uuid references profiles(id) on delete cascade not null,
  is_active boolean not null default true,
  is_completed boolean not null default false,
  created_at bigint not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create responsibilities table
create table responsibilities (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  assigned_shift_ids uuid[] not null default '{}',
  assigned_user_ids uuid[] not null default '{}',
  is_active boolean not null default true,
  created_at bigint not null,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create user statistics table
create table user_stats (
  user_id uuid references profiles(id) on delete cascade primary key,
  points integer not null default 0,
  level integer not null default 1,
  completed_tasks integer not null default 0,
  quizzes_taken integer not null default 0,
  updated_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create quiz questions table
create table quiz_questions (
  id uuid primary key default uuid_generate_v4(),
  document_id uuid references documents(id) on delete cascade not null,
  question text not null,
  options text[] not null,
  correct_answer integer not null,
  explanation text not null,
  created_at timestamp with time zone default timezone('utc'::text, now()) not null
);

-- Create indexes for better performance
create index idx_profiles_user_id on profiles(user_id);
create index idx_profiles_email on profiles(email);
create index idx_tasks_assigned_user on tasks(assigned_user_id);
create index idx_tasks_created_at on tasks(created_at);
create index idx_goals_assigned_user on goals(assigned_user_id);
create index idx_goals_deadline on goals(deadline);
create index idx_goal_steps_goal_id on goal_steps(goal_id);
create index idx_responsibilities_created_at on responsibilities(created_at);
create index idx_documents_tags on documents using gin(tags);

-- Enable Row Level Security (RLS)
alter table profiles enable row level security;
alter table shifts enable row level security;
alter table tasks enable row level security;
alter table responsibilities enable row level security;
alter table goals enable row level security;
alter table goal_steps enable row level security;
alter table documents enable row level security;
alter table user_stats enable row level security;
alter table quiz_questions enable row level security;

-- RLS Policies

-- Profiles policies
create policy "Users can view their own profile"
  on profiles for select
  using (auth.uid() = id);

create policy "Users can update their own profile"
  on profiles for update
  using (auth.uid() = id);

create policy "Admins can view all profiles"
  on profiles for select
  using (
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Users' = any(p.permissions)
    )
  );

create policy "Admins can insert profiles"
  on profiles for insert
  with check (
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Users' = any(p.permissions)
    )
  );

create policy "Admins can update profiles"
  on profiles for update
  using (
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Users' = any(p.permissions)
    )
  );

-- Shifts policies
create policy "Authenticated users can view shifts"
  on shifts for select
  using (auth.role() = 'authenticated');

create policy "Users with Patterns permission can insert shifts"
  on shifts for insert
  with check (
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Patterns' = any(p.permissions)
    )
  );

create policy "Users with Patterns permission can update shifts"
  on shifts for update
  using (
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Patterns' = any(p.permissions)
    )
  );

create policy "Users with Patterns permission can delete shifts"
  on shifts for delete
  using (
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Patterns' = any(p.permissions)
    )
  );

-- Tasks policies
create policy "Users can view their own tasks"
  on tasks for select
  using (assigned_user_id = auth.uid());

create policy "Users with Tasks permission can view all tasks"
  on tasks for select
  using (
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Tasks' = any(p.permissions)
    )
  );

create policy "Users can insert their own tasks"
  on tasks for insert
  with check (
    assigned_user_id = auth.uid() or
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Tasks' = any(p.permissions)
    )
  );

create policy "Users can update their own tasks"
  on tasks for update
  using (
    assigned_user_id = auth.uid() or
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Tasks' = any(p.permissions)
    )
  );

create policy "Users can delete their own tasks"
  on tasks for delete
  using (
    assigned_user_id = auth.uid() or
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Tasks' = any(p.permissions)
    )
  );

-- Goals policies
create policy "Users can view their own goals"
  on goals for select
  using (assigned_user_id = auth.uid());

create policy "Users with Goals permission can view all goals"
  on goals for select
  using (
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Goals' = any(p.permissions)
    )
  );

create policy "Users can insert their own goals"
  on goals for insert
  with check (
    assigned_user_id = auth.uid() or
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Goals' = any(p.permissions)
    )
  );

create policy "Users can update their own goals"
  on goals for update
  using (
    assigned_user_id = auth.uid() or
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Goals' = any(p.permissions)
    )
  );

create policy "Users can delete their own goals"
  on goals for delete
  using (
    assigned_user_id = auth.uid() or
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Goals' = any(p.permissions)
    )
  );

-- Goal steps policies
create policy "Users can view steps of their goals"
  on goal_steps for select
  using (
    exists (
      select 1 from goals g 
      where g.id = goal_steps.goal_id 
      and g.assigned_user_id = auth.uid()
    )
  );

create policy "Users with Goals permission can view all goal steps"
  on goal_steps for select
  using (
    exists (
      select 1 from profiles p, goals g 
      where p.id = auth.uid() 
      and 'Goals' = any(p.permissions)
      and g.id = goal_steps.goal_id
    )
  );

create policy "Users can insert steps for their goals"
  on goal_steps for insert
  with check (
    exists (
      select 1 from goals g 
      where g.id = goal_steps.goal_id 
      and (
        g.assigned_user_id = auth.uid() or
        exists (
          select 1 from profiles p 
          where p.id = auth.uid() 
          and 'Goals' = any(p.permissions)
        )
      )
    )
  );

create policy "Users can update steps of their goals"
  on goal_steps for update
  using (
    exists (
      select 1 from goals g 
      where g.id = goal_steps.goal_id 
      and (
        g.assigned_user_id = auth.uid() or
        exists (
          select 1 from profiles p 
          where p.id = auth.uid() 
          and 'Goals' = any(p.permissions)
        )
      )
    )
  );

-- Documents policies
create policy "Authenticated users can view documents"
  on documents for select
  using (auth.role() = 'authenticated');

create policy "Users with Docs permission can insert documents"
  on documents for insert
  with check (
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Docs' = any(p.permissions)
    )
  );

create policy "Users with Docs permission can update documents"
  on documents for update
  using (
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Docs' = any(p.permissions)
    )
  );

create policy "Users with Docs permission can delete documents"
  on documents for delete
  using (
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Docs' = any(p.permissions)
    )
  );

-- User stats policies
create policy "Users can view their own stats"
  on user_stats for select
  using (user_id = auth.uid());

create policy "Users can update their own stats"
  on user_stats for update
  using (user_id = auth.uid());

create policy "Admins can view all user stats"
  on user_stats for select
  using (
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Users' = any(p.permissions)
    )
  );

-- Quiz questions policies
create policy "Authenticated users can view quiz questions"
  on quiz_questions for select
  using (auth.role() = 'authenticated');

create policy "Users with Docs permission can manage quiz questions"
  on quiz_questions for all
  using (
    exists (
      select 1 from profiles p 
      where p.id = auth.uid() 
      and 'Docs' = any(p.permissions)
    )
  );

-- Create function to handle new user registration
create or replace function public.handle_new_user()
returns trigger as $$
begin
  insert into public.profiles (id, user_id, username, mobile, email, designation, section, department, permissions)
  values (
    new.id,
    new.email,
    split_part(new.email, '@', 1),
    '',
    new.email,
    'New User',
    'General',
    'General',
    array['Dashboard'::app_permission]
  );
  
  insert into public.user_stats (user_id)
  values (new.id);
  
  return new;
end;
$$ language plpgsql security definer;

-- Create trigger for new user registration
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Create updated_at trigger function
create or replace function update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$ language plpgsql;

-- Add updated_at triggers to tables
create trigger update_profiles_updated_at 
  before update on profiles 
  for each row execute procedure update_updated_at_column();

create trigger update_shifts_updated_at 
  before update on shifts 
  for each row execute procedure update_updated_at_column();

create trigger update_tasks_updated_at 
  before update on tasks 
  for each row execute procedure update_updated_at_column();

create trigger update_responsibilities_updated_at 
  before update on responsibilities 
  for each row execute procedure update_updated_at_column();

create trigger update_goals_updated_at 
  before update on goals 
  for each row execute procedure update_updated_at_column();

create trigger update_documents_updated_at 
  before update on documents 
  for each row execute procedure update_updated_at_column();

create trigger update_user_stats_updated_at 
  before update on user_stats 
  for each row execute procedure update_updated_at_column();

-- Grant necessary permissions
grant usage on schema public to anon, authenticated;
grant all on all tables in schema public to authenticated;
grant all on all sequences in schema public to authenticated;
grant all on all functions in schema public to authenticated;

-- Grant select on auth.users to authenticated users
grant select on auth.users to authenticated;