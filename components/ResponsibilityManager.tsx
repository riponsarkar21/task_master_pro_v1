
import React, { useState } from 'react';
import { Responsibility, Shift, User } from '../types';
import { GlassCard } from './common/GlassCard';

interface ResponsibilityManagerProps {
  responsibilities: Responsibility[];
  shifts: Shift[];
  users: User[];
  onSave: (resp: Responsibility) => void;
  onUpdate: (resp: Responsibility) => void;
  onDelete: (id: string) => void;
}

export const ResponsibilityManager: React.FC<ResponsibilityManagerProps> = ({ 
  responsibilities, 
  shifts,
  users,
  onSave, 
  onUpdate, 
  onDelete 
}) => {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [userSearch, setUserSearch] = useState('');
  const [formData, setFormData] = useState<Partial<Responsibility>>({
    title: '',
    assignedShiftIds: [],
    assignedUserIds: [],
    isActive: true
  });

  const handleToggleShift = (shiftId: string) => {
    setFormData(prev => {
      const current = prev.assignedShiftIds || [];
      return {
        ...prev,
        assignedShiftIds: current.includes(shiftId) 
          ? current.filter(id => id !== shiftId) 
          : [...current, shiftId]
      };
    });
  };

  const handleToggleUser = (userId: string) => {
    setFormData(prev => {
      const current = prev.assignedUserIds || [];
      return {
        ...prev,
        assignedUserIds: current.includes(userId) 
          ? current.filter(id => id !== userId) 
          : [...current, userId]
      };
    });
  };

  const handleSave = () => {
    if (!formData.title?.trim()) return;
    
    const payload: Responsibility = {
      id: editingId || Math.random().toString(36).substr(2, 9),
      title: formData.title!,
      assignedShiftIds: formData.assignedShiftIds || [],
      assignedUserIds: formData.assignedUserIds || [],
      isActive: formData.isActive ?? true,
      createdAt: editingId ? (responsibilities.find(r => r.id === editingId)?.createdAt || Date.now()) : Date.now()
    };

    if (editingId) onUpdate(payload);
    else onSave(payload);
    
    resetForm();
  };

  const resetForm = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData({ title: '', assignedShiftIds: [], assignedUserIds: [], isActive: true });
    setUserSearch('');
  };

  const startEdit = (resp: Responsibility) => {
    setEditingId(resp.id);
    setFormData({ ...resp });
    setIsAdding(true);
  };

  const filteredUsers = users.filter(u => 
    u.username.toLowerCase().includes(userSearch.toLowerCase()) || 
    u.userId.toLowerCase().includes(userSearch.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Responsibility Central</h2>
          <p className="text-sm text-slate-500">Map duties to specific shifts and personnel.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 rounded-xl transition-all shadow-lg shadow-indigo-100 flex items-center gap-2 font-bold"
        >
          <span className="text-xl">+</span> Add Responsibility
        </button>
      </div>

      {isAdding && (
        <GlassCard className="border-2 border-indigo-200 animate-in zoom-in-95 duration-200">
          <div className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-400 uppercase mb-2 ml-1">Task Title</label>
              <input 
                type="text" 
                value={formData.title}
                onChange={e => setFormData({ ...formData, title: e.target.value })}
                className="w-full p-4 bg-white border border-slate-200 rounded-2xl outline-none focus:ring-2 focus:ring-indigo-500 transition-all"
                placeholder="e.g., Update Inventory Logs"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Shift Selection */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-400 uppercase ml-1">Assign to Shifts</label>
                <div className="max-h-48 overflow-y-auto pr-2 space-y-2">
                  {shifts.map(shift => (
                    <button
                      key={shift.id}
                      onClick={() => handleToggleShift(shift.id)}
                      className={`w-full p-3 rounded-xl border flex items-center justify-between transition-all ${
                        formData.assignedShiftIds?.includes(shift.id)
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-100 bg-white text-slate-600'
                      }`}
                    >
                      <span className="text-sm font-bold">{shift.label}</span>
                      <span className="text-[10px] opacity-60">{shift.startTime} - {shift.endTime}</span>
                    </button>
                  ))}
                  {shifts.length === 0 && <p className="text-xs text-slate-400 italic">No shifts created yet.</p>}
                </div>
              </div>

              {/* User Selection */}
              <div className="space-y-3">
                <label className="block text-xs font-bold text-slate-400 uppercase ml-1">Assign to Personnel</label>
                <input 
                  type="text" 
                  value={userSearch}
                  onChange={e => setUserSearch(e.target.value)}
                  placeholder="Search user..."
                  className="w-full p-2 text-sm bg-slate-50 border border-slate-200 rounded-lg outline-none"
                />
                <div className="max-h-48 overflow-y-auto pr-2 space-y-2">
                  {filteredUsers.map(user => (
                    <button
                      key={user.id}
                      onClick={() => handleToggleUser(user.id)}
                      className={`w-full p-3 rounded-xl border flex items-center gap-3 transition-all ${
                        formData.assignedUserIds?.includes(user.id)
                          ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                          : 'border-slate-100 bg-white text-slate-600'
                      }`}
                    >
                      <img src={user.image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} className="w-8 h-8 rounded-full bg-slate-100" />
                      <div className="text-left">
                        <p className="text-sm font-bold">{user.username}</p>
                        <p className="text-[10px] opacity-60">{user.designation}</p>
                      </div>
                    </button>
                  ))}
                  {users.length === 0 && <p className="text-xs text-slate-400 italic">No users created yet.</p>}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl">
              <div className="flex-1">
                <p className="text-sm font-bold text-slate-700">Set as Active</p>
                <p className="text-xs text-slate-500">Active tasks will appear in operational dashboard.</p>
              </div>
              <button 
                onClick={() => setFormData({ ...formData, isActive: !formData.isActive })}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${formData.isActive ? 'bg-indigo-600' : 'bg-slate-300'}`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${formData.isActive ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button onClick={resetForm} className="text-slate-500 px-4 font-bold">Cancel</button>
              <button onClick={handleSave} className="bg-indigo-600 text-white px-8 py-3 rounded-xl font-bold shadow-lg shadow-indigo-100">
                {editingId ? 'Update Duty' : 'Create Duty'}
              </button>
            </div>
          </div>
        </GlassCard>
      )}

      <div className="grid grid-cols-1 gap-4">
        {responsibilities.map(resp => (
          <GlassCard key={resp.id} className={`group ${!resp.isActive ? 'bg-slate-50/50 grayscale opacity-60' : ''}`}>
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
              <div className="flex-1 space-y-3">
                <div className="flex items-center gap-3">
                  <h3 className="text-lg font-bold text-slate-800">{resp.title}</h3>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-tight ${resp.isActive ? 'bg-emerald-100 text-emerald-600' : 'bg-slate-200 text-slate-500'}`}>
                    {resp.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
                
                <div className="flex flex-wrap gap-4">
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Assigned Shifts</p>
                    <div className="flex flex-wrap gap-1">
                      {resp.assignedShiftIds.map(sid => {
                        const s = shifts.find(sh => sh.id === sid);
                        return s ? <span key={sid} className="bg-slate-100 text-slate-600 px-2 py-0.5 rounded text-[10px] font-bold">{s.label}</span> : null;
                      })}
                    </div>
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1">Personnel</p>
                    <div className="flex -space-x-2">
                      {resp.assignedUserIds.map(uid => {
                        const u = users.find(usr => usr.id === uid);
                        return u ? (
                          <img 
                            key={uid} 
                            src={u.image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${u.username}`} 
                            title={u.username}
                            className="w-6 h-6 rounded-full border-2 border-white bg-slate-200"
                          />
                        ) : null;
                      })}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button 
                  onClick={() => startEdit(resp)}
                  className="p-2 text-slate-300 hover:text-indigo-600 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                </button>
                <button 
                  onClick={() => onDelete(resp.id)}
                  className="p-2 text-slate-300 hover:text-rose-600 transition-colors"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                </button>
              </div>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
};
