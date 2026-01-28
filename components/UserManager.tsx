
import React, { useState } from 'react';
import { User, AppPermission } from '../types';
import { GlassCard } from './common/GlassCard';

interface UserManagerProps {
  users: User[];
  onSave: (user: User) => void;
  onUpdate: (user: User) => void;
  onDelete: (id: string) => void;
}

export const UserManager: React.FC<UserManagerProps> = ({ users, onSave, onUpdate, onDelete }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<Partial<User>>({
    userId: '',
    username: '',
    mobile: '',
    email: '',
    designation: '',
    section: '',
    department: '',
    image: '',
    isActive: true,
    permissions: [AppPermission.DASHBOARD, AppPermission.TRACKER]
  });

  const handleTogglePermission = (perm: AppPermission) => {
    setFormData(prev => {
      const current = prev.permissions || [];
      return {
        ...prev,
        permissions: current.includes(perm) 
          ? current.filter(p => p !== perm) 
          : [...current, perm]
      };
    });
  };

  const handleSave = () => {
    if (!formData.username?.trim() || !formData.userId?.trim()) {
      alert("User ID and Full Name are mandatory.");
      return;
    }

    if (editingId) {
      const existing = users.find(u => u.id === editingId);
      onUpdate({
        ...existing,
        ...formData,
        id: editingId
      } as User);
    } else {
      onSave({
        id: Math.random().toString(36).substr(2, 9),
        password: '123', // Mandatory initial password
        isActive: true,
        ...formData as User
      });
    }
    resetForm();
  };

  const resetForm = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData({ 
      userId: '', username: '', mobile: '', email: '', designation: '', 
      section: '', department: '', image: '', isActive: true,
      permissions: [AppPermission.DASHBOARD, AppPermission.TRACKER] 
    });
  };

  const startEdit = (user: User) => {
    setEditingId(user.id);
    setFormData({ ...user });
    setIsAdding(true);
  };

  const handleResetPassword = (user: User) => {
    if (window.confirm(`Reset password for ${user.username} to "123"?`)) {
      onUpdate({ ...user, password: '123' });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">User Management</h2>
          <p className="text-sm text-slate-500">Manage office personnel, modules, and security.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="bg-indigo-600 text-white px-5 py-2.5 rounded-xl font-bold shadow-lg shadow-indigo-100 transition-transform active:scale-95"
        >
          + Add User
        </button>
      </div>

      {isAdding && (
        <GlassCard className="border-2 border-indigo-100 animate-in slide-in-from-top-4 duration-300">
          <h3 className="text-lg font-bold text-slate-800 mb-6">{editingId ? 'Edit Profile' : 'New User Registration'}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">User ID <span className="text-rose-500">*</span></label>
                <input type="text" value={formData.userId} onChange={e => setFormData({...formData, userId: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" placeholder="EMP-001" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Full Name <span className="text-rose-500">*</span></label>
                <input type="text" value={formData.username} onChange={e => setFormData({...formData, username: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-indigo-500" placeholder="John Doe" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Designation</label>
                <input type="text" value={formData.designation} onChange={e => setFormData({...formData, designation: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none" placeholder="Manager" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Section</label>
                  <input type="text" value={formData.section} onChange={e => setFormData({...formData, section: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none" />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Dept</label>
                  <input type="text" value={formData.department} onChange={e => setFormData({...formData, department: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none" />
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              <label className="block text-xs font-bold text-indigo-600 mb-1 uppercase tracking-widest">Responsibility Modules (Access)</label>
              <div className="grid grid-cols-2 gap-2">
                {Object.values(AppPermission).map(perm => (
                  <button
                    key={perm}
                    onClick={() => handleTogglePermission(perm)}
                    className={`p-2 rounded-xl text-[10px] font-bold border transition-all ${
                      formData.permissions?.includes(perm)
                        ? 'bg-indigo-600 text-white border-indigo-600 shadow-md'
                        : 'bg-white text-slate-400 border-slate-100 hover:border-indigo-200'
                    }`}
                  >
                    {perm}
                  </button>
                ))}
              </div>
              <div className="pt-2">
                <label className="block text-xs font-bold text-slate-500 mb-1 uppercase">Avatar Image URL</label>
                <input type="text" value={formData.image} onChange={e => setFormData({...formData, image: e.target.value})} className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl outline-none text-xs" placeholder="https://..." />
              </div>
              <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl">
                <div className="flex-1">
                  <p className="text-sm font-bold text-slate-700">Account Status</p>
                  <p className="text-xs text-slate-400">Deactivated users cannot log in.</p>
                </div>
                <button 
                  onClick={() => setFormData({ ...formData, isActive: !formData.isActive })}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${formData.isActive ? 'bg-indigo-600' : 'bg-slate-300'}`}
                >
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${formData.isActive ? 'translate-x-6' : 'translate-x-1'}`} />
                </button>
              </div>
            </div>
          </div>
          <div className="flex justify-between items-center pt-6 mt-6 border-t border-slate-100">
            <button onClick={resetForm} className="text-slate-500 px-4 font-bold hover:text-slate-700">Cancel</button>
            <button onClick={handleSave} className="bg-indigo-600 text-white px-10 py-3 rounded-2xl font-black shadow-xl shadow-indigo-100 transition-all hover:bg-indigo-700">
              {editingId ? 'Update User' : 'Register User'}
            </button>
          </div>
        </GlassCard>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {users.map(user => (
          <GlassCard key={user.id} className={`group relative transition-all ${!user.isActive ? 'opacity-50 saturate-50 grayscale' : ''}`}>
            <div className="flex items-center gap-4 mb-4">
              <div className="relative">
                <img src={user.image || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user.username}`} className="w-16 h-16 rounded-2xl bg-slate-100 object-cover" />
                <span className={`absolute -bottom-1 -right-1 w-4 h-4 border-2 border-white rounded-full ${user.isActive ? 'bg-emerald-500' : 'bg-rose-500'}`} />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-bold text-slate-800 truncate">{user.username}</h3>
                <p className="text-[10px] text-indigo-600 font-black uppercase tracking-tight">{user.designation || 'Staff Member'}</p>
                <p className="text-[10px] text-slate-400 font-medium">UID: {user.userId}</p>
              </div>
            </div>
            
            <div className="space-y-3">
              <div className="flex flex-wrap gap-1">
                {user.permissions.slice(0, 4).map(p => (
                  <span key={p} className="bg-indigo-50 text-indigo-600 px-1.5 py-0.5 rounded-lg text-[8px] font-bold uppercase">{p}</span>
                ))}
                {user.permissions.length > 4 && <span className="text-[8px] text-slate-400">+{user.permissions.length - 4} more</span>}
              </div>

              <div className="flex items-center justify-between pt-4 border-t border-slate-50">
                <div className="flex gap-2">
                  <button onClick={() => startEdit(user)} className="p-2 bg-indigo-50 text-indigo-600 rounded-lg hover:bg-indigo-100 transition-colors" title="Edit Profile">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>
                  </button>
                  <button onClick={() => handleResetPassword(user)} className="p-2 bg-amber-50 text-amber-600 rounded-lg hover:bg-amber-100 transition-colors" title="Reset Password to 123">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m4 0a6 6 0 01-7.743 5.743L11 17H9v2H7v2H4a1 1 0 01-1-1v-2.586a1 1 0 01.293-.707l5.964-5.964A6 6 0 1121 9z" /></svg>
                  </button>
                </div>
                {user.userId !== 'admin' && (
                  <button onClick={() => onDelete(user.id)} className="p-2 text-slate-300 hover:text-rose-500 transition-colors">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                  </button>
                )}
              </div>
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
};
