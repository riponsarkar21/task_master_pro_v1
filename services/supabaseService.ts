import { createClient } from '@supabase/supabase-js';
import { SUPABASE_CONFIG } from '../supabase_config';
import { AppData, User, Task, Goal, Document, Shift, AppPermission } from '../types';

// Create Supabase client
const supabase = createClient(SUPABASE_CONFIG.url, SUPABASE_CONFIG.anonKey);

/**
 * Fetch all application data from Supabase
 */
export const fetchAppData = async (): Promise<AppData> => {
  try {
    // Fetch all data tables
    const [usersResponse, tasksResponse, goalsResponse, documentsResponse, shiftsResponse] = await Promise.all([
      supabase.from('profiles').select('*'),
      supabase.from('tasks').select('*'),
      supabase.from('goals').select('*'),
      supabase.from('documents').select('*'),
      supabase.from('shifts').select('*')
    ]);

    // Check for errors
    if (usersResponse.error) throw new Error(`Users fetch error: ${usersResponse.error.message}`);
    if (tasksResponse.error) throw new Error(`Tasks fetch error: ${tasksResponse.error.message}`);
    if (goalsResponse.error) throw new Error(`Goals fetch error: ${goalsResponse.error.message}`);
    if (documentsResponse.error) throw new Error(`Documents fetch error: ${documentsResponse.error.message}`);
    if (shiftsResponse.error) throw new Error(`Shifts fetch error: ${shiftsResponse.error.message}`);

    // Process data to match our AppData structure
    let users = usersResponse.data?.filter(profile => {
      // Only include users with valid UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      return uuidRegex.test(profile.id);
    }).map(profile => ({
      id: profile.id,
      userId: profile.user_id,
      username: profile.username,
      password: undefined, // Password is not stored in profiles table
      mobile: profile.mobile,
      email: profile.email,
      designation: profile.designation,
      section: profile.section,
      department: profile.department,
      image: profile.image,
      permissions: profile.permissions as AppPermission[],
      isActive: profile.is_active
    })) as User[] || [];

    const tasks = tasksResponse.data?.map(task => ({
      id: task.id,
      title: task.title,
      assignedShiftIds: task.assigned_shift_ids || [],
      assignedUserId: task.assigned_user_id,
      isActive: task.is_active,
      isCompleted: task.is_completed,
      createdAt: task.created_at
    })).filter(task => {
      // Filter out tasks with invalid user IDs
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      return uuidRegex.test(task.assignedUserId);
    }) as Task[] || [];
    
    // First fetch goal steps to associate with goals
    const goalStepsResponse = await supabase.from('goal_steps').select('*');
    if (goalStepsResponse.error) throw new Error(`Goal steps fetch error: ${goalStepsResponse.error.message}`);
    
    const goalSteps = goalStepsResponse.data?.reduce((acc, step) => {
      if (!acc[step.goal_id]) acc[step.goal_id] = [];
      acc[step.goal_id].push({
        id: step.id,
        title: step.title,
        completed: step.completed
      });
      return acc;
    }, {} as Record<string, { id: string; title: string; completed: boolean }[]>);
    
    const goals = goalsResponse.data?.map(goal => ({
      id: goal.id,
      title: goal.title,
      category: goal.category,
      deadline: goal.deadline,
      assignedUserId: goal.assigned_user_id,
      steps: goalSteps?.[goal.id] || [],
      completed: goal.completed,
      points: goal.points
    })).filter(goal => {
      // Filter out goals with invalid user IDs
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      return uuidRegex.test(goal.assignedUserId);
    }) as Goal[] || [];
    const documents = documentsResponse.data?.map(document => ({
      id: document.id,
      title: document.title,
      content: document.content,
      tags: document.tags || [],
      createdAt: document.created_at
    })) as Document[] || [];
    // Filter shifts to exclude any with null/empty start_time or end_time
    const shifts = shiftsResponse.data?.filter(shift => 
      shift.start_time && shift.start_time.trim() !== '' && 
      shift.end_time && shift.end_time.trim() !== ''
    ).map(shift => ({
      id: shift.id,
      label: shift.label,
      type: shift.type,
      startTime: shift.start_time,
      endTime: shift.end_time
    })) as Shift[] || [];

    // If no users exist, create the initial admin user
    if (users.length === 0) {
      const initialAdmin = {
        id: '00000000-0000-0000-0000-000000000000',
        user_id: 'admin',
        username: 'Administrator',
        password: '123',
        mobile: '000',
        email: 'admin@taskmaster.pro',
        designation: 'System Admin',
        section: 'Global',
        department: 'IT',
        image: '',
        permissions: ['Dashboard', 'Users', 'Patterns', 'Tasks', 'Goals', 'Docs', 'Task Tracker'],
        is_active: true
      };
      
      // Insert directly into the profiles table since the User type might have different field names
      const { data, error } = await supabase
        .from('profiles')
        .insert([{
          id: '00000000-0000-0000-0000-000000000000',
          user_id: 'admin',
          username: 'Administrator',
          mobile: '000',
          email: 'admin@taskmaster.pro',
          designation: 'System Admin',
          section: 'Global',
          department: 'IT',
          image: '',
          permissions: ['Users', 'Patterns', 'Tasks', 'Goals', 'Docs', 'Dashboard', 'Task Tracker'],
          is_active: true
        }])
        .select()
        .single();
        
      if (!error && data) {
        // Also create a stats entry for the user
        await supabase.from('user_stats').insert([{
          user_id: '00000000-0000-0000-0000-000000000000',
          points: 0,
          level: 1,
          completed_tasks: 0,
          quizzes_taken: 0
        }]);
        
        // Add the admin user to our users array
        users = [{
          id: data.id,
          userId: data.user_id,
          username: data.username,
          password: '123',
          mobile: data.mobile,
          email: data.email,
          designation: data.designation,
          section: data.section,
          department: data.department,
          image: data.image,
          permissions: data.permissions as AppPermission[],
          isActive: data.is_active
        }];
      } else {
        console.error('Error creating initial admin:', error);
      }
    }

    // Calculate stats based on tasks
    const completedTasks = tasks.filter(task => task.isCompleted).length;
    const points = completedTasks * 50 + (tasks.length - completedTasks) * 0; // Simplified calculation

    return {
      users,
      tasks,
      goals,
      documents,
      shifts,
      stats: {
        points,
        level: Math.floor(points / 1000) + 1, // Level increases every 1000 points
        completedTasks,
        quizzesTaken: 0 // This would need to be stored separately if tracked
      }
    };
  } catch (error) {
    console.error('Error fetching app data:', error);
    // Return default data if fetch fails
    return {
      shifts: [],
      users: [],
      tasks: [],
      goals: [],
      documents: [],
      stats: {
        points: 0,
        level: 1,
        completedTasks: 0,
        quizzesTaken: 0
      }
    };
  }
};

/**
 * Save application data to Supabase
 */
export const saveAppData = async (data: AppData): Promise<boolean> => {
  try {
    // We'll update each table separately to maintain data integrity
    // First, clear existing data (except admin user)
    
    // Clear existing records (except admin user)
    const adminUser = data.users.find(u => u.id === '00000000-0000-0000-0000-000000000000');
    const regularUsers = data.users.filter(u => u.id !== '00000000-0000-0000-0000-000000000000');
    
    // Filter out invalid UUID users
    const validUsers = regularUsers.filter(user => {
      // Check if the user ID is a valid UUID format
      const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      return uuidRegex.test(user.id);
    });
    
    // Update users (preserving admin)
    if (validUsers.length > 0) {
      // Don't delete admin, only delete non-admin users
      await supabase.from('profiles').delete().neq('id', '00000000-0000-0000-0000-000000000000'); // Don't delete admin
      if (validUsers.length > 0) {
        // Transform User objects to profile format before saving
        const profileUsers = validUsers.map(user => ({
          id: user.id,
          user_id: user.userId,
          username: user.username,
          mobile: user.mobile,
          email: user.email,
          designation: user.designation,
          section: user.section,
          department: user.department,
          image: user.image,
          permissions: user.permissions,
          is_active: user.isActive
        }));
        const { error: usersError } = await supabase.from('profiles').upsert(profileUsers);
        if (usersError) throw new Error(`Users save error: ${usersError.message}`);
      }
    }

    // Update tasks
    if (data.tasks.length > 0) {
      // Map camelCase properties to snake_case for database
      const tasksForDb = await Promise.all(data.tasks.map(async (task) => {
        // Validate and potentially correct the assigned user ID to ensure it's a valid UUID
        let assignedUserId = task.assignedUserId;
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(task.assignedUserId)) {
          // If it's not a valid UUID, try to find the actual user by other identifiers
          // For now, let's try to get a default admin user
          const { data: adminUser } = await supabase
            .from('profiles')
            .select('id')
            .eq('username', 'Administrator')
            .single();
          
          if (adminUser) {
            assignedUserId = adminUser.id;
          } else {
            // If no admin user exists, try to get the first user
            const { data: firstUser } = await supabase
              .from('profiles')
              .select('id')
              .limit(1)
              .single();
              
            if (firstUser) {
              assignedUserId = firstUser.id;
            } else {
              // If no users exist, set to a default value that will be handled by the database constraints
              // Or skip this task entirely
              console.warn(`Skipping task ${task.id} due to invalid user assignment`);
              return null;
            }
          }
        }
        
        return {
          id: task.id,
          title: task.title,
          assigned_shift_ids: task.assignedShiftIds || [],
          assigned_user_id: assignedUserId,
          is_active: task.isActive,
          is_completed: task.isCompleted,
          created_at: task.createdAt
        };
      }));
      
      // Filter out any null tasks (those that couldn't be processed due to invalid user IDs)
      const validTasksForDb = tasksForDb.filter(task => task !== null);
      
      if (validTasksForDb.length > 0) {
        const { error: tasksError } = await supabase.from('tasks').upsert(validTasksForDb).select();
        if (tasksError) throw new Error(`Tasks save error: ${tasksError.message}`);
      }
    }

    // Update goals
    if (data.goals.length > 0) {
      // Map camelCase properties to snake_case for database
      const goalsForDb = await Promise.all(data.goals.map(async (goal) => {
        // Validate and potentially correct the assigned user ID to ensure it's a valid UUID
        let assignedUserId = goal.assignedUserId;
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (!uuidRegex.test(goal.assignedUserId)) {
          // If it's not a valid UUID, try to find the actual user by other identifiers
          // For now, let's try to get a default admin user
          const { data: adminUser } = await supabase
            .from('profiles')
            .select('id')
            .eq('username', 'Administrator')
            .single();
          
          if (adminUser) {
            assignedUserId = adminUser.id;
          } else {
            // If no admin user exists, try to get the first user
            const { data: firstUser } = await supabase
              .from('profiles')
              .select('id')
              .limit(1)
              .single();
              
            if (firstUser) {
              assignedUserId = firstUser.id;
            } else {
              // If no users exist, set to a default value that will be handled by the database constraints
              // Or skip this goal entirely
              console.warn(`Skipping goal ${goal.id} due to invalid user assignment`);
              return null;
            }
          }
        }
        
        return {
          id: goal.id,
          title: goal.title,
          category: goal.category,
          deadline: goal.deadline,
          assigned_user_id: assignedUserId,
          completed: goal.completed,
          points: goal.points
        };
      }));
      
      // Filter out any null goals (those that couldn't be processed due to invalid user IDs)
      const validGoalsForDb = goalsForDb.filter(goal => goal !== null);
      
      if (validGoalsForDb.length > 0) {
        const { error: goalsError } = await supabase.from('goals').upsert(validGoalsForDb).select();
        if (goalsError) throw new Error(`Goals save error: ${goalsError.message}`);
        
        // Now save the goal steps associated with these goals
        // First, delete existing steps for these goals to avoid duplicates
        const goalIds = validGoalsForDb.map(g => g.id);
        if (goalIds.length > 0) {
          await supabase.from('goal_steps').delete().in('goal_id', goalIds);
          
          // Now insert the new steps
          const stepsToInsert = [];
          for (const goal of data.goals) {
            if (goal.steps && goal.steps.length > 0) {
              for (const step of goal.steps) {
                stepsToInsert.push({
                  goal_id: goal.id,
                  title: step.title,
                  completed: step.completed
                });
              }
            }
          }
          
          if (stepsToInsert.length > 0) {
            const { error: stepsError } = await supabase.from('goal_steps').insert(stepsToInsert).select();
            if (stepsError) throw new Error(`Goal steps save error: ${stepsError.message}`);
          }
        }
      }
    }

    // Update documents
    if (data.documents.length > 0) {
      // Map camelCase properties to snake_case for database
      const documentsForDb = data.documents.map(document => ({
        id: document.id,
        title: document.title,
        content: document.content,
        tags: document.tags,
        created_at: document.createdAt
      }));
      const { error: documentsError } = await supabase.from('documents').upsert(documentsForDb).select();
      if (documentsError) throw new Error(`Documents save error: ${documentsError.message}`);
    }

    // Update shifts - filter out shifts with null/empty startTime or endTime
    if (data.shifts.length > 0) {
      // Filter out shifts with null or empty required fields
      const validShifts = data.shifts.filter(shift => 
        shift.startTime && shift.startTime.trim() !== '' && 
        shift.endTime && shift.endTime.trim() !== ''
      );
      
      if (validShifts.length > 0) {
        // Map camelCase properties to snake_case for database
        const shiftsForDb = validShifts.map(shift => ({
          id: shift.id,
          label: shift.label,
          type: shift.type,
          start_time: shift.startTime,
          end_time: shift.endTime
        }));
        const { error: shiftsError } = await supabase.from('shifts').upsert(shiftsForDb).select();
        if (shiftsError) throw new Error(`Shifts save error: ${shiftsError.message}`);
      }
    }

    return true;
  } catch (error) {
    console.error('Error saving app data:', error);
    return false;
  }
};

/**
 * CRUD operations for Users
 */
export const createUser = async (user: User): Promise<User | null> => {
  try {
    // Map User interface to profiles table structure
    // Prepare the profile data without ID to let the database generate it
    const profileData = {
      user_id: user.userId,
      username: user.username,
      mobile: user.mobile,
      email: user.email,
      designation: user.designation,
      section: user.section,
      department: user.department,
      image: user.image,
      permissions: user.permissions,
      is_active: user.isActive
    };
    
    // Insert and let the database generate the UUID
    const { data, error } = await supabase.from('profiles').insert([profileData]).select().single();
    if (error) throw error;
    
    // Map back to User interface
    return {
      id: data.id,
      userId: data.user_id,
      username: data.username,
      password: user.password,
      mobile: data.mobile,
      email: data.email,
      designation: data.designation,
      section: data.section,
      department: data.department,
      image: data.image,
      permissions: data.permissions,
      isActive: data.is_active
    } as User;
  } catch (error) {
    console.error('Error creating user:', error);
    return null;
  }
};

export const updateUser = async (user: User): Promise<User | null> => {
  try {
    // Map User interface to profiles table structure
    const profileData = {
      user_id: user.userId,
      username: user.username,
      mobile: user.mobile,
      email: user.email,
      designation: user.designation,
      section: user.section,
      department: user.department,
      image: user.image,
      permissions: user.permissions,
      is_active: user.isActive
    };
    
    const { data, error } = await supabase.from('profiles').update(profileData).eq('id', user.id).select().single();
    if (error) throw error;
    
    // Map back to User interface
    return {
      id: data.id,
      userId: data.user_id,
      username: data.username,
      password: user.password, // Password is not stored in profiles
      mobile: data.mobile,
      email: data.email,
      designation: data.designation,
      section: data.section,
      department: data.department,
      image: data.image,
      permissions: data.permissions,
      isActive: data.is_active
    } as User;
  } catch (error) {
    console.error('Error updating user:', error);
    return null;
  }
};

export const deleteUser = async (id: string): Promise<boolean> => {
  try {
    const { error } = await supabase.from('profiles').delete().eq('id', id);
    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error deleting user:', error);
    return false;
  }
};

/**
 * CRUD operations for Tasks
 */
export const createTask = async (task: Task): Promise<Task | null> => {
  try {
    // Validate and potentially correct the assigned user ID to ensure it's a valid UUID
    let assignedUserId = task.assignedUserId;
    // If the assignedUserId is not a valid UUID, we need to either find the correct UUID or set to a default
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(task.assignedUserId)) {
      // If it's not a valid UUID, try to find the actual user by other identifiers
      // For now, let's try to get a default admin user
      const { data: adminUser } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', 'Administrator')
        .single();
      
      if (adminUser) {
        assignedUserId = adminUser.id;
      } else {
        // If no admin user exists, try to get the first user
        const { data: firstUser } = await supabase
          .from('profiles')
          .select('id')
          .limit(1)
          .single();
          
        if (firstUser) {
          assignedUserId = firstUser.id;
        } else {
          // If no users exist, we can't create the task properly
          throw new Error('No valid user found to assign task to');
        }
      }
    }
    
    // Map camelCase properties to snake_case for database
    const taskData = {
      title: task.title,
      assigned_shift_ids: task.assignedShiftIds || [],
      assigned_user_id: assignedUserId,
      is_active: task.isActive,
      is_completed: task.isCompleted,
      created_at: task.createdAt
    };
    const { data, error } = await supabase.from('tasks').insert([taskData]).select().single();
    if (error) throw error;
    // Map back to Task interface
    return {
      id: data.id,
      title: data.title,
      assignedShiftIds: data.assigned_shift_ids,
      assignedUserId: data.assigned_user_id,
      isActive: data.is_active,
      isCompleted: data.is_completed,
      createdAt: data.created_at
    } as Task;
  } catch (error) {
    console.error('Error creating task:', error);
    return null;
  }
};

export const updateTask = async (task: Task): Promise<Task | null> => {
  try {
    // Validate and potentially correct the assigned user ID to ensure it's a valid UUID
    let assignedUserId = task.assignedUserId;
    // If the assignedUserId is not a valid UUID, we need to either find the correct UUID or set to a default
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(task.assignedUserId)) {
      // If it's not a valid UUID, try to find the actual user by other identifiers
      // For now, let's try to get a default admin user
      const { data: adminUser } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', 'Administrator')
        .single();
      
      if (adminUser) {
        assignedUserId = adminUser.id;
      } else {
        // If no admin user exists, try to get the first user
        const { data: firstUser } = await supabase
          .from('profiles')
          .select('id')
          .limit(1)
          .single();
          
        if (firstUser) {
          assignedUserId = firstUser.id;
        } else {
          // If no users exist, we can't update the task properly
          throw new Error('No valid user found to assign task to');
        }
      }
    }
    
    // Map camelCase properties to snake_case for database
    const taskData = {
      title: task.title,
      assigned_shift_ids: task.assignedShiftIds || [],
      assigned_user_id: assignedUserId,
      is_active: task.isActive,
      is_completed: task.isCompleted,
      created_at: task.createdAt
    };
    const { data, error } = await supabase.from('tasks').update(taskData).eq('id', task.id).select().single();
    if (error) throw error;
    // Map back to Task interface
    return {
      id: data.id,
      title: data.title,
      assignedShiftIds: data.assigned_shift_ids,
      assignedUserId: data.assigned_user_id,
      isActive: data.is_active,
      isCompleted: data.is_completed,
      createdAt: data.created_at
    } as Task;
  } catch (error) {
    console.error('Error updating task:', error);
    return null;
  }
};

export const deleteTask = async (id: string): Promise<boolean> => {
  try {
    const { error } = await supabase.from('tasks').delete().eq('id', id);
    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error deleting task:', error);
    return false;
  }
};

/**
 * CRUD operations for Goals
 */
export const createGoal = async (goal: Goal): Promise<Goal | null> => {
  try {
    // Validate and potentially correct the assigned user ID to ensure it's a valid UUID
    let assignedUserId = goal.assignedUserId;
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(goal.assignedUserId)) {
      // If it's not a valid UUID, try to find the actual user by other identifiers
      // For now, let's try to get a default admin user
      const { data: adminUser } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', 'Administrator')
        .single();
      
      if (adminUser) {
        assignedUserId = adminUser.id;
      } else {
        // If no admin user exists, try to get the first user
        const { data: firstUser } = await supabase
          .from('profiles')
          .select('id')
          .limit(1)
          .single();
          
        if (firstUser) {
          assignedUserId = firstUser.id;
        } else {
          // If no users exist, we can't create the goal properly
          throw new Error('No valid user found to assign goal to');
        }
      }
    }
    
    // Map camelCase properties to snake_case for database
    const goalData = {
      title: goal.title,
      category: goal.category,
      deadline: goal.deadline,
      assigned_user_id: assignedUserId,
      completed: goal.completed,
      points: goal.points
    };
    const { data, error } = await supabase.from('goals').insert([goalData]).select().single();
    if (error) throw error;
    
    // Now add the steps for this goal
    if (goal.steps && goal.steps.length > 0) {
      const stepsToInsert = goal.steps.map(step => ({
        goal_id: data.id,  // Use the newly created goal ID
        title: step.title,
        completed: step.completed
      }));
      
      const { error: stepsError } = await supabase.from('goal_steps').insert(stepsToInsert).select();
      if (stepsError) throw new Error(`Error inserting goal steps: ${stepsError.message}`);
    }
    
    // Map back to Goal interface with the actual steps
    return {
      id: data.id,
      title: data.title,
      category: data.category,
      deadline: data.deadline,
      assignedUserId: data.assigned_user_id,
      steps: goal.steps || [], // Use the original steps from the input
      completed: data.completed,
      points: data.points
    } as Goal;
  } catch (error) {
    console.error('Error creating goal:', error);
    return null;
  }
};

export const updateGoal = async (goal: Goal): Promise<Goal | null> => {
  try {
    // Validate and potentially correct the assigned user ID to ensure it's a valid UUID
    let assignedUserId = goal.assignedUserId;
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(goal.assignedUserId)) {
      // If it's not a valid UUID, try to find the actual user by other identifiers
      // For now, let's try to get a default admin user
      const { data: adminUser } = await supabase
        .from('profiles')
        .select('id')
        .eq('username', 'Administrator')
        .single();
      
      if (adminUser) {
        assignedUserId = adminUser.id;
      } else {
        // If no admin user exists, try to get the first user
        const { data: firstUser } = await supabase
          .from('profiles')
          .select('id')
          .limit(1)
          .single();
          
        if (firstUser) {
          assignedUserId = firstUser.id;
        } else {
          // If no users exist, we can't update the goal properly
          throw new Error('No valid user found to assign goal to');
        }
      }
    }
    
    // Map camelCase properties to snake_case for database
    const goalData = {
      title: goal.title,
      category: goal.category,
      deadline: goal.deadline,
      assigned_user_id: assignedUserId,
      completed: goal.completed,
      points: goal.points
    };
    const { data, error } = await supabase.from('goals').update(goalData).eq('id', goal.id).select().single();
    if (error) throw error;
    
    // Update the goal steps
    if (goal.steps) {
      // First, delete existing steps for this goal to avoid duplicates
      await supabase.from('goal_steps').delete().eq('goal_id', goal.id);
      
      // Now insert the updated steps
      if (goal.steps.length > 0) {
        const stepsToInsert = goal.steps.map(step => ({
          goal_id: goal.id,
          title: step.title,
          completed: step.completed
        }));
        
        const { error: stepsError } = await supabase.from('goal_steps').insert(stepsToInsert).select();
        if (stepsError) throw new Error(`Error updating goal steps: ${stepsError.message}`);
      }
    }
    
    // Map back to Goal interface, preserving the updated steps
    return {
      id: data.id,
      title: data.title,
      category: data.category,
      deadline: data.deadline,
      assignedUserId: data.assigned_user_id,
      steps: goal.steps || [], // Use the updated steps from the input
      completed: data.completed,
      points: data.points
    } as Goal;
  } catch (error) {
    console.error('Error updating goal:', error);
    return null;
  }
};

export const deleteGoal = async (id: string): Promise<boolean> => {
  try {
    // First delete the associated goal steps
    await supabase.from('goal_steps').delete().eq('goal_id', id);
    
    // Then delete the goal itself
    const { error } = await supabase.from('goals').delete().eq('id', id);
    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error deleting goal:', error);
    return false;
  }
};

/**
 * Update a specific goal step
 */
export const updateGoalStep = async (stepId: string, completed: boolean): Promise<boolean> => {
  try {
    const { error } = await supabase.from('goal_steps').update({ completed }).eq('id', stepId).select();
    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error updating goal step:', error);
    return false;
  }
};

/**
 * CRUD operations for Documents
 */
export const createDocument = async (document: Document): Promise<Document | null> => {
  try {
    // Map camelCase properties to snake_case for database
    const documentData = {
      title: document.title,
      content: document.content,
      tags: document.tags,
      created_at: document.createdAt
    };
    const { data, error } = await supabase.from('documents').insert([documentData]).select().single();
    if (error) throw error;
    // Map back to Document interface
    return {
      id: data.id,
      title: data.title,
      content: data.content,
      tags: data.tags,
      createdAt: data.created_at
    } as Document;
  } catch (error) {
    console.error('Error creating document:', error);
    return null;
  }
};

export const updateDocument = async (document: Document): Promise<Document | null> => {
  try {
    // Map camelCase properties to snake_case for database
    const documentData = {
      title: document.title,
      content: document.content,
      tags: document.tags,
      created_at: document.createdAt
    };
    const { data, error } = await supabase.from('documents').update(documentData).eq('id', document.id).select().single();
    if (error) throw error;
    // Map back to Document interface
    return {
      id: data.id,
      title: data.title,
      content: data.content,
      tags: data.tags,
      createdAt: data.created_at
    } as Document;
  } catch (error) {
    console.error('Error updating document:', error);
    return null;
  }
};

export const deleteDocument = async (id: string): Promise<boolean> => {
  try {
    const { error } = await supabase.from('documents').delete().eq('id', id);
    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error deleting document:', error);
    return false;
  }
};

/**
 * CRUD operations for Shifts
 */
export const createShift = async (shift: Shift): Promise<Shift | null> => {
  try {
    // Map camelCase properties to snake_case for database
    const shiftData = {
      label: shift.label,
      type: shift.type,
      start_time: shift.startTime,
      end_time: shift.endTime
    };
    
    const { data, error } = await supabase.from('shifts').insert([shiftData]).select().single();
    if (error) throw error;
    // Map back to Shift interface
    return {
      id: data.id,
      label: data.label,
      type: data.type,
      startTime: data.start_time,
      endTime: data.end_time
    } as Shift;
  } catch (error) {
    console.error('Error creating shift:', error);
    return null;
  }
};

export const updateShift = async (shift: Shift): Promise<Shift | null> => {
  try {
    // Map camelCase properties to snake_case for database
    const shiftData = {
      label: shift.label,
      type: shift.type,
      start_time: shift.startTime,
      end_time: shift.endTime
    };
    
    const { data, error } = await supabase.from('shifts').update(shiftData).eq('id', shift.id).select().single();
    if (error) throw error;
    // Map back to Shift interface
    return {
      id: data.id,
      label: data.label,
      type: data.type,
      startTime: data.start_time,
      endTime: data.end_time
    } as Shift;
  } catch (error) {
    console.error('Error updating shift:', error);
    return null;
  }
};

export const deleteShift = async (id: string): Promise<boolean> => {
  try {
    const { error } = await supabase.from('shifts').delete().eq('id', id);
    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error deleting shift:', error);
    return false;
  }
};

/**
 * User Stats operations
 */
export const getUserStats = async (userId: string): Promise<any> => {
  try {
    // First check if the user exists in the profiles table
    const { data: userData, error: userError } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .single();
    
    if (userError || !userData) {
      console.warn(`User with ID ${userId} does not exist in profiles table, returning default stats`);
      return {
        user_id: userId,
        points: 0,
        level: 1,
        completed_tasks: 0,
        quizzes_taken: 0
      };
    }
    
    const { data, error } = await supabase.from('user_stats').select('*').eq('user_id', userId).single();
    if (error) {
      // If no record exists, create a default one
      if (error.code === 'PGRST116') {
        return {
          user_id: userId,
          points: 0,
          level: 1,
          completed_tasks: 0,
          quizzes_taken: 0
        };
      }
      throw error;
    }
    return data;
  } catch (error) {
    console.error('Error getting user stats:', error);
    return {
      user_id: userId,
      points: 0,
      level: 1,
      completed_tasks: 0,
      quizzes_taken: 0
    };
  }
};

export const updateUserStats = async (userId: string, stats: any): Promise<any> => {
  try {
    // First check if the user exists in the profiles table
    const { data: userData, error: userError } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .single();
    
    if (userError || !userData) {
      console.warn(`User with ID ${userId} does not exist in profiles table, skipping stats update`);
      return null;
    }
    
    const { data, error } = await supabase.from('user_stats').upsert({
      user_id: userId,
      points: stats.points,
      level: stats.level,
      completed_tasks: stats.completedTasks,
      quizzes_taken: stats.quizzesTaken
    }).select().single();
    if (error) throw error;
    return data;
  } catch (error) {
    console.error('Error updating user stats:', error);
    return null;
  }
};

// Helper function to create an initial admin user via Supabase Auth
export const createInitialAdminUser = async (email: string, password: string) => {
  try {
    // This would typically be called from a secure environment/server-side
    // because it requires elevated privileges
    console.log('Creating initial admin user...');
    // Note: This requires special privileges and is usually done server-side
    // or via the Supabase dashboard
  } catch (error) {
    console.error('Error creating initial admin user:', error);
  }
};

export default supabase;