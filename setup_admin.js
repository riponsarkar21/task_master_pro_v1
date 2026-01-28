const { createClient } = require('@supabase/supabase-js');

// Your Supabase configuration
const supabaseUrl = 'https://bohpqbpfumrjrersvnsw.supabase.co';
const supabaseServiceRoleKey = 'sb_publishable_lUcLtEROjJVi6WG3qYiWkg_4o1POLze'; // Get this from your Supabase dashboard -> Project Settings -> API

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

async function setupAdminUser() {
  try {
    console.log('Setting up initial admin user...');
    
    // Create auth user
    const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
      email: 'admin@taskmaster.pro',
      password: '123',
      email_confirm: true,
    });
    
    if (authError) {
      console.error('Error creating auth user:', authError);
      return;
    }
    
    console.log('Auth user created:', authUser.user.id);
    
    // Create profile entry
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .insert([{
        id: authUser.user.id, // Use the auth user ID as the profile ID
        user_id: 'admin', // This is what the app uses for login
        username: 'Administrator',
        mobile: '000',
        email: 'admin@taskmaster.pro',
        designation: 'System Admin',
        section: 'Global',
        department: 'IT',
        permissions: ['Dashboard', 'Users', 'Patterns', 'Tasks', 'Goals', 'Docs', 'Task Tracker'],
        is_active: true
      }])
      .select()
      .single();
    
    if (profileError) {
      console.error('Error creating profile:', profileError);
      return;
    }
    
    console.log('Profile created:', profile);
    
    // Create stats entry
    const { data: stats, error: statsError } = await supabase
      .from('user_stats')
      .insert([{
        user_id: authUser.user.id,
        points: 0,
        level: 1,
        completed_tasks: 0,
        quizzes_taken: 0
      }])
      .select()
      .single();
    
    if (statsError) {
      console.error('Error creating stats:', statsError);
      return;
    }
    
    console.log('Stats created:', stats);
    console.log('Admin user setup complete!');
  } catch (error) {
    console.error('Error setting up admin user:', error);
  }
}

// Run the setup
setupAdminUser();