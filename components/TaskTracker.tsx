
import React from 'react';
import { Task, User } from '../types';
import { GlassCard } from './common/GlassCard';

interface TaskTrackerProps {
  tasks: Task[];
  currentUser: User;
  onToggleComplete: (taskId: string) => void;
}

export const TaskTracker: React.FC<TaskTrackerProps> = ({ tasks, currentUser, onToggleComplete }) => {
  // Fix: The Task schema was updated to use singular assignedUserId for individual progress tracking.
  const myTasks = tasks.filter(t => t.isActive && t.assignedUserId === currentUser.id);
  const completedCount = myTasks.filter(t => t.isCompleted).length;
  const progress = myTasks.length > 0 ? (completedCount / myTasks.length) * 100 : 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <header>
        <h2 className="text-2xl font-bold text-slate-800">My Task Tracker</h2>
        <p className="text-sm text-slate-500">Track and complete your assigned daily duties.</p>
      </header>

      <GlassCard className="bg-indigo-600 text-white border-none shadow-indigo-200">
        <div className="flex justify-between items-end mb-4">
          <div>
            <p className="text-indigo-100 text-xs font-bold uppercase tracking-widest">Overall Completion</p>
            <h3 className="text-3xl font-black">{Math.round(progress)}%</h3>
          </div>
          <p className="text-indigo-100 text-sm font-bold">{completedCount} of {myTasks.length} Done</p>
        </div>
        <div className="w-full bg-indigo-800/50 h-3 rounded-full overflow-hidden">
          <div 
            className="bg-white h-full transition-all duration-700 shadow-[0_0_10px_rgba(255,255,255,0.5)]" 
            style={{ width: `${progress}%` }}
          />
        </div>
      </GlassCard>

      <div className="grid grid-cols-1 gap-3">
        {myTasks.length > 0 ? myTasks.map(task => (
          <label 
            key={task.id} 
            className={`flex items-center gap-4 p-5 rounded-2xl border-2 transition-all cursor-pointer ${
              task.isCompleted 
                ? 'bg-emerald-50 border-emerald-100 text-emerald-800' 
                : 'bg-white border-slate-50 text-slate-700 hover:border-indigo-200'
            }`}
          >
            <input 
              type="checkbox" 
              checked={task.isCompleted} 
              onChange={() => onToggleComplete(task.id)}
              className="w-6 h-6 rounded-lg border-slate-200 text-indigo-600 focus:ring-indigo-500"
            />
            <div className="flex-1">
              <p className={`font-bold ${task.isCompleted ? 'line-through opacity-60' : ''}`}>{task.title}</p>
              {task.isCompleted && <span className="text-[10px] font-black uppercase tracking-tighter">Verified Completion</span>}
            </div>
            {task.isCompleted && <span className="text-2xl">✅</span>}
          </label>
        )) : (
          <div className="text-center py-20 bg-slate-100/50 rounded-3xl border-2 border-dashed border-slate-200">
            <p className="text-slate-400 font-medium">No tasks assigned to you today.</p>
          </div>
        )}
      </div>
    </div>
  );
};
