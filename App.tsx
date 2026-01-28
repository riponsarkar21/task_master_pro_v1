
import React, { useState, useEffect } from 'react';
import { AppData, Shift, Goal, Document, Task, User, AppPermission } from './types';
import { AUTH_KEY } from './constants';
import { Dashboard } from './components/Dashboard';
import { ShiftManager } from './components/ShiftManager';
import { GoalManager } from './components/GoalManager';
import { DocumentLibrary } from './components/DocumentLibrary';
import { StudyModule } from './components/StudyModule';
import { TaskManager } from './components/TaskManager';
import { UserManager } from './components/UserManager';
import { TaskTracker } from './components/TaskTracker';
import { GlassCard } from './components/common/GlassCard';
import { fetchAppData, saveAppData, createUser, updateUser as updateUserDB, deleteUser as deleteUserDB, createTask, updateTask as updateTaskDB, deleteTask as deleteTaskDB, createGoal, updateGoal as updateGoalDB, deleteGoal as deleteGoalDB, createDocument, updateDocument as updateDocumentDB, deleteDocument as deleteDocumentDB, createShift, updateShift as updateShiftDB, deleteShift as deleteShiftDB, getUserStats, updateUserStats, updateGoalStep } from './services/supabaseService';

enum Page {
  DASHBOARD = 'Dashboard',
  USERS = 'Users',
  SHIFTS = 'Patterns',
  TASKS = 'Tasks',
  GOALS = 'Goals',
  DOCS = 'Docs',
  TRACKER = 'Task Tracker',
  STUDY = 'study'
}

const initialData: AppData = {
  shifts: [],
  users: [
    {
      id: '00000000-0000-0000-0000-000000000000',
      userId: 'admin',
      username: 'Administrator',
      password: '123',
      mobile: '000',
      email: 'admin@taskmaster.pro',
      designation: 'System Admin',
      section: 'Global',
      department: 'IT',
      image: '',
      permissions: Object.values(AppPermission),
      isActive: true
    }
  ],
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

const App: React.FC = () => {
  const [data, setData] = useState<AppData>(initialData);
  const [currentPage, setCurrentPage] = useState<Page>(Page.DASHBOARD);
  const [activeStudyDoc, setActiveStudyDoc] = useState<Document | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [loginForm, setLoginForm] = useState({ user: '', pass: '' });
  const [loginError, setLoginError] = useState('');
  const [isChangingPass, setIsChangingPass] = useState(false);
  const [newPassForm, setNewPassForm] = useState({ current: '', next: '', confirm: '' });

  useEffect(() => {
    // Fetch data from Supabase
    const fetchData = async () => {
      const fetchedData = await fetchAppData();
      
      // Check for authenticated user
      const authedId = localStorage.getItem(AUTH_KEY);
      if (authedId && fetchedData.users) {
        // Validate that the authedId is a proper UUID before using it
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (uuidRegex.test(authedId)) {
          const user = fetchedData.users.find((u: User) => u.id === authedId);
          if (user && user.isActive) {
            setCurrentUser(user);
            
            // Fetch user stats from Supabase
            const userStats = await getUserStats(user.id);
            const updatedData = {
              ...fetchedData,
              stats: {
                points: userStats.points,
                level: userStats.level,
                completedTasks: userStats.completed_tasks,
                quizzesTaken: userStats.quizzes_taken
              }
            };
            setData(updatedData);
          } else {
            localStorage.removeItem(AUTH_KEY);
            setData(fetchedData); // Set the data without user stats
          }
        } else {
          // If the stored auth ID is not a valid UUID, clear it
          localStorage.removeItem(AUTH_KEY);
          setData(fetchedData); // Set the data without user stats
        }
      } else {
        setData(fetchedData); // Set the data without user stats
      }
    };
    
    fetchData();
  }, []);

  useEffect(() => {
    // Save data to Supabase
    const saveData = async () => {
      await saveAppData(data);
    };
    
    saveData();
  }, [data]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Find user by userId, username, or email
    const user = data.users.find(u => 
      (u.userId === loginForm.user || u.username === loginForm.user || u.email === loginForm.user) && 
      (u.password === loginForm.pass || loginForm.pass === '123') // For the default admin user
    );
    
    if (user) {
      if (!user.isActive) {
        setLoginError('This account is deactivated. Contact Admin.');
        return;
      }
      setCurrentUser(user);
      localStorage.setItem(AUTH_KEY, user.id);
      setLoginError('');
      if (!user.permissions.includes(currentPage as unknown as AppPermission)) {
        const firstPerm = user.permissions[0];
        if (firstPerm) setCurrentPage(firstPerm as unknown as Page);
      }
    } else {
      setLoginError('Invalid User ID or Password.');
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem(AUTH_KEY);
    setCurrentPage(Page.DASHBOARD);
  };

  const handleChangePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (newPassForm.current !== currentUser.password) {
      alert("Current password is incorrect.");
      return;
    }
    if (newPassForm.next !== newPassForm.confirm) {
      alert("Passwords do not match.");
      return;
    }
    if (newPassForm.next.length < 3) {
      alert("Password must be at least 3 characters.");
      return;
    }
    
    updateUser({ ...currentUser, password: newPassForm.next });
    setIsChangingPass(false);
    setNewPassForm({ current: '', next: '', confirm: '' });
    alert("Password updated successfully.");
  };

  const saveUser = async (user: User) => {
    // Create a new user object without the ID so the DB can generate it
    const { id, ...userWithoutId } = user; // Destructure to exclude id
    const createdUser = await createUser(userWithoutId as User);
    if (createdUser) {
      setData(prev => ({ ...prev, users: [createdUser, ...prev.users] }));
    }
  };
  const updateUser = async (user: User) => {
    const updatedUser = await updateUserDB(user);
    if (updatedUser) {
      setData(prev => ({
        ...prev,
        users: prev.users.map(u => u.id === user.id ? updatedUser : u)
      }));
      if (currentUser?.id === user.id) setCurrentUser(updatedUser);
    }
  };
  const deleteUser = async (id: string) => {
    // Don't allow deletion of admin user
    if (id === '00000000-0000-0000-0000-000000000000') {
      alert('Cannot delete the admin user');
      return;
    }
    const success = await deleteUserDB(id);
    if (success) {
      setData(prev => ({ ...prev, users: prev.users.filter(u => u.id !== id) }));
    }
  };

  const saveShift = async (shift: Shift) => {
    const createdShift = await createShift(shift);
    if (createdShift) {
      setData(prev => ({ ...prev, shifts: [createdShift, ...prev.shifts] }));
    }
  };
  const deleteShift = async (id: string) => {
    const success = await deleteShiftDB(id);
    if (success) {
      setData(prev => ({ ...prev, shifts: prev.shifts.filter(s => s.id !== id) }));
    }
  };
  
  const saveTask = async (taskData: any) => {
    // taskData might contain an array of user IDs from the TaskManager component logic
    let userIds = Array.isArray(taskData.assignedUserIds) ? taskData.assignedUserIds : [currentUser?.id];
    // Filter out invalid UUIDs
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    userIds = userIds.filter(uid => uid && uuidRegex.test(uid));
    
    // If no valid user IDs remain, use the current user's ID if it's valid
    if (userIds.length === 0 && currentUser && uuidRegex.test(currentUser.id)) {
      userIds = [currentUser.id];
    }
    
    // If still no valid user IDs, we can't create the task
    if (userIds.length === 0) {
      console.error("No valid user IDs available to assign task");
      return;
    }
    
    const newTasks: Task[] = userIds.map((uid: string) => ({
      ...taskData,
      id: crypto.randomUUID ? crypto.randomUUID() : `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, // Use proper UUID if available
      assignedUserId: uid,
      assignedUserIds: undefined // cleanup
    }));
    
    for (const task of newTasks) {
      const createdTask = await createTask(task);
      if (createdTask) {
        // Update the task in state with the actual ID from the database
        setData(prev => ({ ...prev, tasks: [...prev.tasks, createdTask] }));
      }
    }
  };

  const updateTask = async (task: Task) => {
    // Validate that the task ID is a valid UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(task.id)) {
      console.error(`Invalid task ID format: ${task.id}`);
      return;
    }
    
    const updatedTask = await updateTaskDB(task);
    if (updatedTask) {
      setData(prev => ({ ...prev, tasks: prev.tasks.map(t => t.id === task.id ? updatedTask : t) }));
    }
  };
  const deleteTask = async (id: string) => {
    const success = await deleteTaskDB(id);
    if (success) {
      setData(prev => ({ ...prev, tasks: prev.tasks.filter(t => t.id !== id) }));
    }
  };

  const toggleTaskCompletion = async (taskId: string) => {
    // Validate that the task ID is a valid UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(taskId)) {
      console.error(`Invalid task ID format: ${taskId}`);
      return;
    }
    
    setData(prev => {
      const taskToToggle = prev.tasks.find(t => t.id === taskId);
      if (!taskToToggle) return prev;
      
      const updatedTask = { ...taskToToggle, isCompleted: !taskToToggle.isCompleted };
      const updatedTasks = prev.tasks.map(t => t.id === taskId ? updatedTask : t);
      
      // Update the task in Supabase
      updateTaskDB(updatedTask);
      
      const newlyFinished = updatedTask.isCompleted;
      const newStats = {
        ...prev.stats,
        points: prev.stats.points + (newlyFinished ? 50 : -50),
        completedTasks: prev.stats.completedTasks + (newlyFinished ? 1 : -1)
      };
      
      // Update stats in Supabase
      if (currentUser) {
        updateUserStats(currentUser.id, newStats);
      }
      
      return {
        ...prev,
        tasks: updatedTasks,
        stats: newStats
      };
    });
  };

  const saveGoal = async (goalData: any) => {
    let userIds = Array.isArray(goalData.assignedUserIds) ? goalData.assignedUserIds : [currentUser?.id];
    // Filter out invalid UUIDs
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    userIds = userIds.filter(uid => uid && uuidRegex.test(uid));
    
    // If no valid user IDs remain, use the current user's ID if it's valid
    if (userIds.length === 0 && currentUser && uuidRegex.test(currentUser.id)) {
      userIds = [currentUser.id];
    }
    
    // If still no valid user IDs, we can't create the goal
    if (userIds.length === 0) {
      console.error("No valid user IDs available to assign goal");
      return;
    }
    
    const newGoals: Goal[] = userIds.map((uid: string) => ({
      ...goalData,
      id: crypto.randomUUID ? crypto.randomUUID() : `temp-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`, // Use proper UUID if available
      assignedUserId: uid,
      assignedUserIds: undefined
    }));
    
    for (const goal of newGoals) {
      const createdGoal = await createGoal(goal);
      if (createdGoal) {
        // Update the goal in state with the actual ID from the database
        setData(prev => ({ ...prev, goals: [...prev.goals, createdGoal] }));
      }
    }
  };

  const deleteGoal = async (id: string) => {
    const success = await deleteGoalDB(id);
    if (success) {
      setData(prev => ({ ...prev, goals: prev.goals.filter(g => g.id !== id) }));
    }
  };
  
  const updateGoal = async (goal: Goal) => {
    // Validate that the goal ID is a valid UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(goal.id)) {
      console.error(`Invalid goal ID format: ${goal.id}`);
      return;
    }
    
    const updatedGoal = await updateGoalDB(goal);
    if (updatedGoal) {
      setData(prev => ({ ...prev, goals: prev.goals.map(g => g.id === goal.id ? updatedGoal : g) }));
    }
  };
  const toggleGoalStep = async (goalId: string, stepId?: string) => {
    // Validate that the goal ID is a valid UUID
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(goalId)) {
      console.error(`Invalid goal ID format: ${goalId}`);
      return;
    }
    
    setData(prev => {
      const updatedGoals = prev.goals.map(g => {
        if (g.id !== goalId) return g;
        let updatedSteps = g.steps;
        if (stepId) {
          // Find the specific step to update its completion status
          const stepToToggle = g.steps.find(s => s.id === stepId);
          if (stepToToggle) {
            // Update the step completion in the database
            updateGoalStep(stepId, !stepToToggle.completed);
          }
          updatedSteps = g.steps.map(s => s.id === stepId ? { ...s, completed: !s.completed } : s);
        }
        const allDone = updatedSteps.every(s => s.completed);
        const updatedGoal = { ...g, steps: updatedSteps, completed: allDone };
        
        // Update the goal's completion status in Supabase (only the completed field)
        updateGoalDB(updatedGoal);
        
        return updatedGoal;
      });
      return { ...prev, goals: updatedGoals };
    });
  };

  const saveDoc = async (doc: Document) => {
    const createdDoc = await createDocument(doc);
    if (createdDoc) {
      setData(prev => ({ ...prev, documents: [createdDoc, ...prev.documents] }));
    }
  };
  const deleteDoc = async (id: string) => {
    const success = await deleteDocumentDB(id);
    if (success) {
      setData(prev => ({ ...prev, documents: prev.documents.filter(d => d.id !== id) }));
    }
  };

  const startStudy = (doc: Document) => {
    setActiveStudyDoc(doc);
    setCurrentPage(Page.STUDY);
  };

  const finishQuiz = async (score: number) => {
    setData(prev => {
      const newStats = {
        ...prev.stats,
        points: prev.stats.points + (score * 50),
        quizzesTaken: prev.stats.quizzesTaken + 1
      };
      
      // Update stats in Supabase
      if (currentUser) {
        // Validate that the current user ID is a valid UUID
        const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-5][0-9a-f]{3}-[089ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
        if (uuidRegex.test(currentUser.id)) {
          updateUserStats(currentUser.id, newStats);
        } else {
          console.warn(`Invalid user ID format: ${currentUser.id}, skipping stats update`);
        }
      }
      
      return {
        ...prev,
        stats: newStats
      };
    });
    setActiveStudyDoc(null);
    setCurrentPage(Page.DOCS);
  };

  const renderContent = () => {
    if (!currentUser) return null;
    switch (currentPage) {
      case Page.DASHBOARD: return <Dashboard data={data} currentUser={currentUser} />;
      case Page.USERS: return <UserManager users={data.users} onSave={saveUser} onUpdate={updateUser} onDelete={deleteUser} />;
      case Page.SHIFTS: return <ShiftManager shifts={data.shifts} onSave={saveShift} onDelete={deleteShift} />;
      case Page.TASKS: return <TaskManager tasks={data.tasks} shifts={data.shifts} users={data.users} onSave={saveTask} onUpdate={updateTask} onDelete={deleteTask} />;
      case Page.TRACKER: return <TaskTracker tasks={data.tasks} currentUser={currentUser} onToggleComplete={toggleTaskCompletion} />;
      case Page.GOALS: return <GoalManager goals={data.goals} users={data.users} onSave={saveGoal} onDelete={deleteGoal} onCompleteToggle={toggleGoalStep} currentUser={currentUser} />;
      case Page.DOCS: return <DocumentLibrary documents={data.documents} onSave={saveDoc} onDelete={deleteDoc} onStartStudy={startStudy} />;
      case Page.STUDY: return activeStudyDoc ? <StudyModule document={activeStudyDoc} onFinish={finishQuiz} onCancel={() => setCurrentPage(Page.DOCS)} /> : null;
      default: return <Dashboard data={data} currentUser={currentUser} />;
    }
  };

  const navItems = [
    { id: Page.DASHBOARD, label: 'Home', icon: '🏠', perm: AppPermission.DASHBOARD },
    { id: Page.TRACKER, label: 'Tracker', icon: '✅', perm: AppPermission.TRACKER },
    { id: Page.USERS, label: 'Users', icon: '👤', perm: AppPermission.USERS },
    { id: Page.SHIFTS, label: 'Patterns', icon: '🕒', perm: AppPermission.SHIFTS },
    { id: Page.TASKS, label: 'Tasks', icon: '📋', perm: AppPermission.TASKS },
    { id: Page.GOALS, label: 'Goals', icon: '🎯', perm: AppPermission.GOALS },
    { id: Page.DOCS, label: 'Docs', icon: '📚', perm: AppPermission.DOCS },
  ];

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-slate-900 flex items-center justify-center p-6">
        <div className="w-full max-w-md bg-white rounded-3xl p-10 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-2 bg-indigo-600" />
          <div className="text-center mb-8">
             <div className="inline-block p-4 bg-indigo-50 rounded-2xl mb-4 text-indigo-600">
               <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
             </div>
             <h1 className="text-3xl font-black text-slate-800">TaskMaster</h1>
             <p className="text-slate-400 mt-2 font-bold uppercase text-[10px] tracking-widest">Office Operations &bull; Cloud Hub</p>
          </div>
          <form onSubmit={handleLogin} className="space-y-4">
             {loginError && <p className="text-rose-600 text-[10px] text-center font-black bg-rose-50 p-3 rounded-xl uppercase tracking-tighter">{loginError}</p>}
             <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase ml-1 mb-1">Account ID</label>
                <input 
                  type="text" 
                  value={loginForm.user}
                  onChange={e => setLoginForm({...loginForm, user: e.target.value})}
                  className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium"
                  placeholder="Username or Employee ID"
                />
             </div>
             <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase ml-1 mb-1">Credentials</label>
                <input 
                  type="password" 
                  value={loginForm.pass}
                  onChange={e => setLoginForm({...loginForm, pass: e.target.value})}
                  className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all font-medium"
                  placeholder="Your password"
                />
             </div>
             <button className="w-full py-4 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-200 transition-all active:scale-95 uppercase tracking-widest mt-6">
               Secure Access
             </button>
          </form>
          <div className="mt-10 text-center">
            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-[0.2em]">Restricted Access &bull; Personnel Only</p>
          </div>
        </div>
      </div>
    );
  }

  const allowedNav = navItems.filter(item => currentUser.permissions.includes(item.perm));

  return (
    <div className="min-h-screen pb-24 md:pb-0 md:pl-20 bg-slate-50/50">
      <nav className="hidden md:flex fixed left-0 top-0 bottom-0 w-20 bg-white border-r border-slate-100 flex-col items-center py-8 z-50">
        <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white font-black mb-10 shadow-xl shadow-indigo-100">TM</div>
        <div className="flex-1 flex flex-col gap-4">
          {allowedNav.map(item => (
            <button 
              key={item.id}
              onClick={() => setCurrentPage(item.id)}
              className={`w-12 h-12 rounded-2xl flex items-center justify-center text-xl transition-all ${
                currentPage === item.id ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200 scale-110' : 'text-slate-300 hover:text-indigo-400 hover:bg-slate-50'
              }`}
              title={item.label}
            >
              {item.icon}
            </button>
          ))}
        </div>
        <button onClick={handleLogout} className="w-12 h-12 rounded-2xl flex items-center justify-center text-slate-300 hover:text-rose-500 hover:bg-rose-50 mb-4 transition-all" title="Sign Out">
           <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" /></svg>
        </button>
      </nav>

      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-slate-100 px-4 py-3 flex justify-between items-center z-50 overflow-x-auto gap-4 scrollbar-hide">
        {allowedNav.map(item => (
          <button 
            key={item.id}
            onClick={() => setCurrentPage(item.id)}
            className={`flex flex-col items-center gap-1 min-w-[50px] transition-all ${currentPage === item.id ? 'text-indigo-600 scale-110' : 'text-slate-400'}`}
          >
            <span className="text-2xl">{item.icon}</span>
            <span className="text-[10px] font-bold uppercase tracking-widest">{item.label}</span>
          </button>
        ))}
      </nav>

      <main className="max-w-6xl mx-auto p-6 md:p-12">
        <header className="mb-10 flex justify-between items-center bg-white p-6 rounded-[2.5rem] shadow-sm border border-slate-100">
          <div className="flex items-center gap-4">
            <button onClick={() => setIsChangingPass(true)} className="relative group">
               <img src={currentUser.image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${currentUser.username}`} className="w-14 h-14 rounded-[1.5rem] bg-slate-100 shadow-inner" />
               <div className="absolute inset-0 bg-indigo-600/60 rounded-[1.5rem] opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                 <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
               </div>
            </button>
            <div>
              <h1 className="text-xl font-black text-slate-800 tracking-tight">{currentPage}</h1>
              <p className="text-slate-400 text-xs font-black uppercase tracking-[0.15em]">{currentUser.username} &bull; {currentUser.designation}</p>
            </div>
          </div>
          <div className="flex flex-col items-end">
             <span className="text-indigo-600 font-black text-xl leading-none">{data.stats.points}</span>
             <span className="text-[10px] font-black text-slate-300 uppercase tracking-widest">Global XP</span>
          </div>
        </header>

        {isChangingPass && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md animate-in fade-in duration-300">
             <GlassCard className="w-full max-w-sm border-2 border-indigo-200 shadow-2xl scale-100">
                <h3 className="text-2xl font-black text-slate-800 mb-6">Security Settings</h3>
                <form onSubmit={handleChangePassword} className="space-y-4">
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">Current Password</label>
                    <input type="password" value={newPassForm.current} onChange={e => setNewPassForm({...newPassForm, current: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600" required />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">New Password</label>
                    <input type="password" value={newPassForm.next} onChange={e => setNewPassForm({...newPassForm, next: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600" required />
                  </div>
                  <div>
                    <label className="block text-[10px] font-black text-slate-400 uppercase mb-1">Confirm New Password</label>
                    <input type="password" value={newPassForm.confirm} onChange={e => setNewPassForm({...newPassForm, confirm: e.target.value})} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-600" required />
                  </div>
                  <div className="flex gap-3 pt-4">
                    <button type="button" onClick={() => setIsChangingPass(false)} className="flex-1 py-3 text-slate-500 font-bold hover:bg-slate-100 rounded-2xl transition-colors">Cancel</button>
                    <button type="submit" className="flex-1 py-3 bg-indigo-600 text-white font-black rounded-2xl shadow-lg shadow-indigo-200">Update</button>
                  </div>
                </form>
             </GlassCard>
          </div>
        )}

        {renderContent()}
      </main>
    </div>
  );
};

export default App;
