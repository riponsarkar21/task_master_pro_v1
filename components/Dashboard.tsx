
import React, { useState } from 'react';
import { GlassCard } from './common/GlassCard';
import { AppData, User, Goal } from '../types';
import { SHIFT_DETAILS } from '../constants';

interface DashboardProps {
  data: AppData;
  currentUser: User;
}

export const Dashboard: React.FC<DashboardProps> = ({ data, currentUser }) => {
  const [isSkillCollapsed, setIsSkillCollapsed] = useState(false);
  
  const activeShift = data.shifts[0];
  const myGoals = data.goals.filter(g => g.assignedUserId === currentUser.id);
  const incompleteGoals = myGoals.filter(g => !g.completed).slice(0, 3);
  
  const resolvedTasks = activeShift 
    ? data.tasks.filter(t => t.isActive && t.assignedUserId === currentUser.id && t.assignedShiftIds.includes(activeShift.id))
    : [];

  // Goal Progress Calculation for the new card
  const calculateGoalProgress = (goal: Goal) => {
    if (goal.steps.length === 0) return goal.completed ? 100 : 0;
    const completed = goal.steps.filter(s => s.completed).length;
    return Math.round((completed / goal.steps.length) * 100);
  };

  const averageGoalProgress = incompleteGoals.length > 0
    ? Math.round(incompleteGoals.reduce((acc, g) => acc + calculateGoalProgress(g), 0) / incompleteGoals.length)
    : 0;

  const taskCompletionCount = resolvedTasks.filter(t => t.isCompleted).length;
  const taskProgress = resolvedTasks.length > 0 ? (taskCompletionCount / resolvedTasks.length) * 100 : 0;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <header className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Your Overview</h1>
          <p className="text-slate-500">Personal performance and assigned duties.</p>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-start">
        {/* Card 1: New Goal Progress Tracker */}
        <GlassCard className="border-l-4 border-l-emerald-500">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider">Active Goal Progress</h3>
            <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">{averageGoalProgress}% AVG</span>
          </div>
          
          <div className="mb-6">
            <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
              <div className="bg-emerald-500 h-full transition-all duration-700" style={{ width: `${averageGoalProgress}%` }} />
            </div>
          </div>

          <div className="space-y-5">
            {incompleteGoals.length > 0 ? incompleteGoals.map(goal => {
              const progress = calculateGoalProgress(goal);
              return (
                <div key={goal.id} className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <span className="text-xs font-bold text-slate-700 truncate pr-2">{goal.title}</span>
                    <span className="text-[10px] font-black text-slate-400">{progress}%</span>
                  </div>
                  <div className="w-full bg-slate-50 h-1.5 rounded-full overflow-hidden border border-slate-100">
                    <div className="bg-emerald-400 h-full transition-all duration-500" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              );
            }) : (
              <p className="text-xs text-slate-400 italic py-4 text-center">No active goals found.</p>
            )}
          </div>
        </GlassCard>

        {/* Card 2: Active Pattern Tasks */}
        <GlassCard className="border-l-4 border-l-indigo-500">
          <h3 className="text-sm font-semibold text-slate-500 mb-4 uppercase tracking-wider">Active Pattern Tasks</h3>
          {activeShift ? (
            <div className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="text-3xl">{(SHIFT_DETAILS as any)[activeShift.type]?.icon || '🕒'}</span>
                <div>
                  <p className="font-bold text-slate-800">{activeShift.label}</p>
                  <p className="text-xs text-slate-500 font-bold">{activeShift.startTime} - {activeShift.endTime}</p>
                </div>
              </div>
              
              <div className="mt-4 pt-4 border-t border-slate-50">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Duty Progress</span>
                  <span className="text-[10px] font-black text-indigo-600">{Math.round(taskProgress)}%</span>
                </div>
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-indigo-600 h-full transition-all duration-700" style={{ width: `${taskProgress}%` }} />
                </div>
              </div>

              <div className="space-y-1.5 mt-4">
                {resolvedTasks.length > 0 ? resolvedTasks.map((t, i) => (
                  <div key={i} className="flex items-center justify-between p-2 rounded-lg bg-slate-50/80">
                    <span className={`text-[11px] font-bold ${t.isCompleted ? 'text-emerald-600' : 'text-slate-600'}`}>{t.title}</span>
                    <span className={`w-2.5 h-2.5 rounded-full ${t.isCompleted ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.3)]' : 'bg-rose-500 shadow-[0_0_8px_rgba(244,63,94,0.3)]'}`} />
                  </div>
                )) : (
                  <p className="text-xs text-slate-400 italic">No tasks assigned for this shift.</p>
                )}
              </div>
            </div>
          ) : (
            <p className="text-slate-400 italic">No patterns active.</p>
          )}
        </GlassCard>

        {/* Card 3: Skill Growth (Collapsible) */}
        <GlassCard className="bg-gradient-to-br from-indigo-50 to-white overflow-hidden transition-all duration-300">
          <button 
            onClick={() => setIsSkillCollapsed(!isSkillCollapsed)}
            className="w-full flex justify-between items-center mb-4 text-left group"
          >
            <h3 className="text-sm font-semibold text-slate-500 uppercase tracking-wider group-hover:text-indigo-600 transition-colors">Skill Growth</h3>
            <svg 
              className={`w-4 h-4 text-slate-400 transition-transform duration-300 ${isSkillCollapsed ? 'rotate-180' : ''}`} 
              fill="none" stroke="currentColor" viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          
          <div className={`transition-all duration-300 ease-in-out ${isSkillCollapsed ? 'max-h-0 opacity-0 overflow-hidden' : 'max-h-[500px] opacity-100'}`}>
            <div className="space-y-6 pt-2">
              <div className="space-y-2">
                 <div className="flex justify-between items-end">
                   <p className="text-3xl font-black text-indigo-600 leading-none">Lvl {data.stats.level}</p>
                   <p className="text-[10px] font-bold text-slate-400">XP: {data.stats.points}</p>
                 </div>
                 <div className="w-full bg-slate-200 h-2.5 rounded-full overflow-hidden">
                   <div className="bg-indigo-600 h-full transition-all duration-1000" style={{ width: `${(data.stats.points % 1000) / 10}%` }} />
                 </div>
              </div>
              <div className="grid grid-cols-2 gap-2 mt-4">
                <div className="bg-white/50 p-3 rounded-xl border border-white/50">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Quizzes</p>
                  <p className="text-sm font-bold text-slate-700">{data.stats.quizzesTaken}</p>
                </div>
                <div className="bg-white/50 p-3 rounded-xl border border-white/50">
                  <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-1">Tasks</p>
                  <p className="text-sm font-bold text-slate-700">{data.stats.completedTasks}</p>
                </div>
              </div>
            </div>
          </div>
        </GlassCard>
      </div>

      <div className="space-y-4">
        <h2 className="text-xl font-bold text-slate-800">Your Priority Goals</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {incompleteGoals.map(goal => (
            <GlassCard key={goal.id}>
               <div className="flex justify-between items-start mb-2">
                 <span className="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase bg-slate-100 text-slate-600">
                   {goal.category}
                 </span>
                 <p className="text-[10px] text-slate-400 font-bold">{new Date(goal.deadline).toLocaleDateString()}</p>
               </div>
               <h4 className="font-bold text-slate-700">{goal.title}</h4>
               <div className="mt-3">
                 <div className="flex justify-between text-[9px] font-black text-slate-400 uppercase mb-1">
                   <span>Goal Progress</span>
                   <span>{calculateGoalProgress(goal)}%</span>
                 </div>
                 <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                   <div className="bg-indigo-500 h-full" style={{ width: `${calculateGoalProgress(goal)}%` }} />
                 </div>
               </div>
            </GlassCard>
          ))}
          {incompleteGoals.length === 0 && <div className="col-span-full py-10 text-center text-slate-400 border-2 border-dashed border-slate-100 rounded-3xl">No pending personal goals.</div>}
        </div>
      </div>
    </div>
  );
};
