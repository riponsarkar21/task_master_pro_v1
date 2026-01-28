
import React, { useState } from 'react';
import { Goal, GoalCategory, GoalStep, User } from '../types';
import { GlassCard } from './common/GlassCard';

interface GoalManagerProps {
  goals: Goal[];
  users: User[];
  onSave: (goal: any) => void;
  onDelete: (id: string) => void;
  onCompleteToggle: (goalId: string, stepId?: string) => void;
  currentUser: User;
}

export const GoalManager: React.FC<GoalManagerProps> = ({ goals, users, onSave, onDelete, onCompleteToggle, currentUser }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newGoal, setNewGoal] = useState<Partial<Goal & { assignedUserIds: string[] }>>({
    title: '',
    category: GoalCategory.WEEKLY,
    deadline: new Date().toISOString().split('T')[0],
    steps: [],
    assignedUserIds: [currentUser.id]
  });
  const [currentStep, setCurrentStep] = useState('');

  const handleToggleUser = (userId: string) => {
    setNewGoal(prev => {
      const current = prev.assignedUserIds || [];
      return {
        ...prev,
        assignedUserIds: current.includes(userId) 
          ? current.filter(id => id !== userId) 
          : [...current, userId]
      };
    });
  };

  const handleAddStep = () => {
    if (!currentStep.trim()) return;
    const step: GoalStep = {
      id: Math.random().toString(36).substr(2, 9),
      title: currentStep,
      completed: false
    };
    setNewGoal(prev => ({ ...prev, steps: [...(prev.steps || []), step] }));
    setCurrentStep('');
  };

  const handleSave = () => {
    if (!newGoal.title || !newGoal.assignedUserIds?.length) return;
    onSave({
      title: newGoal.title!,
      category: newGoal.category!,
      deadline: newGoal.deadline!,
      steps: newGoal.steps || [],
      assignedUserIds: newGoal.assignedUserIds,
      completed: false,
      points: 100
    });
    setIsAdding(false);
    setNewGoal({ title: '', category: GoalCategory.WEEKLY, deadline: '', steps: [], assignedUserIds: [currentUser.id] });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-slate-800">Goal Tracking</h2>
        <button 
          onClick={() => setIsAdding(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl transition-colors shadow-lg shadow-indigo-100 flex items-center gap-2 font-bold"
        >
          <span className="text-xl">+</span> Add Goal
        </button>
      </div>

      {isAdding && (
        <GlassCard className="border-2 border-indigo-200 animate-in zoom-in-95 duration-200">
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Goal Title</label>
                <input 
                  type="text" 
                  value={newGoal.title}
                  onChange={e => setNewGoal({ ...newGoal, title: e.target.value })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 outline-none focus:ring-2 focus:ring-indigo-500"
                  placeholder="e.g., Q1 Revenue Target"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Assigned Personnel</label>
                <div className="max-h-32 overflow-y-auto p-2 border border-slate-200 rounded-lg bg-slate-50 space-y-1">
                  {users.map(user => (
                    <button
                      key={user.id}
                      onClick={() => handleToggleUser(user.id)}
                      className={`w-full text-left p-2 rounded-md text-xs font-bold transition-all ${
                        newGoal.assignedUserIds?.includes(user.id)
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white text-slate-500 border border-slate-100'
                      }`}
                    >
                      {user.username}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Timeframe</label>
                <select 
                  value={newGoal.category}
                  onChange={e => setNewGoal({ ...newGoal, category: e.target.value as GoalCategory })}
                  className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 outline-none"
                >
                  {Object.values(GoalCategory).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Deadline</label>
                <input type="date" value={newGoal.deadline} onChange={e => setNewGoal({ ...newGoal, deadline: e.target.value })} className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 outline-none" />
              </div>
            </div>

            <div className="bg-slate-50 p-4 rounded-xl">
              <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Checklist Steps</label>
              <div className="flex gap-2 mb-3">
                <input type="text" value={currentStep} onChange={e => setCurrentStep(e.target.value)} onKeyPress={e => e.key === 'Enter' && handleAddStep()} className="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-2 outline-none" placeholder="Add milestone..." />
                <button onClick={handleAddStep} className="bg-slate-200 px-4 rounded-lg text-slate-700 font-bold">+</button>
              </div>
              <ul className="space-y-1">
                {newGoal.steps?.map((step, idx) => (
                  <li key={step.id} className="text-xs text-slate-600 bg-white p-2 rounded-md border border-slate-100 flex gap-2">
                    <span className="font-black text-indigo-400">{idx+1}.</span> {step.title}
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex gap-3 justify-end pt-4">
              <button onClick={() => setIsAdding(false)} className="text-slate-500 font-bold px-4">Cancel</button>
              <button onClick={handleSave} className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold">Deploy Goal</button>
            </div>
          </div>
        </GlassCard>
      )}

      <div className="grid grid-cols-1 gap-4">
        {goals.map(goal => (
          <GlassCard key={goal.id} className={`${goal.completed ? 'opacity-60 grayscale' : ''}`}>
            <div className="flex justify-between items-start">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-full text-[9px] font-black uppercase">{goal.category}</span>
                  <span className="text-[10px] font-bold text-slate-400">Assigned To: {users.find(u => u.id === goal.assignedUserId)?.username || 'Unknown'}</span>
                </div>
                <h3 className={`text-lg font-bold text-slate-800 ${goal.completed ? 'line-through' : ''}`}>{goal.title}</h3>
              </div>
              <button onClick={() => onDelete(goal.id)} className="text-slate-200 hover:text-rose-500 p-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              </button>
            </div>
            
            <div className="mt-4 pt-4 border-t border-slate-50 grid grid-cols-1 md:grid-cols-2 gap-4">
              {goal.steps.map(step => (
                <label key={step.id} className={`flex items-center gap-3 p-3 rounded-xl border transition-all cursor-pointer ${step.completed ? 'bg-emerald-50 border-emerald-100 text-emerald-600' : 'bg-slate-50 border-transparent text-slate-600'}`}>
                  <input type="checkbox" checked={step.completed} onChange={() => onCompleteToggle(goal.id, step.id)} className="w-4 h-4 rounded text-indigo-600" />
                  <span className="text-sm font-bold">{step.title}</span>
                </label>
              ))}
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
};
