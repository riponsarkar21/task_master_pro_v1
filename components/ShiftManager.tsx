
import React, { useState } from 'react';
import { Shift, ShiftType } from '../types';
import { GlassCard } from './common/GlassCard';
import { SHIFT_DETAILS } from '../constants';

interface ShiftManagerProps {
  shifts: Shift[];
  onSave: (shift: Shift) => void;
  onDelete: (id: string) => void;
}

export const ShiftManager: React.FC<ShiftManagerProps> = ({ shifts, onSave, onDelete }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [newShift, setNewShift] = useState<Partial<Shift>>({
    label: '',
    type: ShiftType.A,
    startTime: '08:00',
    endTime: '16:00',
  });

  const handleSave = () => {
    if (!newShift.label) return;
    onSave({
      id: Math.random().toString(36).substr(2, 9),
      label: newShift.label!,
      type: newShift.type || ShiftType.CUSTOM,
      startTime: newShift.startTime!,
      endTime: newShift.endTime!,
    });
    setIsAdding(false);
    setNewShift({ label: '', type: ShiftType.A, startTime: '08:00', endTime: '16:00' });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-slate-800">Shift Patterns</h2>
          <p className="text-sm text-slate-500">Define working hours and shift identifiers.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2.5 rounded-xl transition-all font-bold shadow-lg shadow-indigo-100"
        >
          + New Shift
        </button>
      </div>

      {isAdding && (
        <GlassCard className="border-2 border-indigo-100 animate-in slide-in-from-top-4">
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Shift Label</label>
                <input 
                  type="text" 
                  value={newShift.label} 
                  onChange={e => setNewShift({...newShift, label: e.target.value})}
                  className="w-full p-2.5 bg-white border border-slate-200 rounded-lg outline-none focus:ring-2 focus:ring-indigo-500" 
                  placeholder="e.g. Shift W-A, Night-1"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Category (Iconography)</label>
                <select 
                  value={newShift.type} 
                  onChange={e => setNewShift({...newShift, type: e.target.value as ShiftType})}
                  className="w-full p-2.5 bg-white border border-slate-200 rounded-lg outline-none"
                >
                  {Object.keys(SHIFT_DETAILS).map(k => <option key={k} value={k}>{k}</option>)}
                  <option value={ShiftType.CUSTOM}>Custom</option>
                </select>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Start Time</label>
                <input type="time" value={newShift.startTime} onChange={e => setNewShift({...newShift, startTime: e.target.value})} className="w-full p-2.5 border border-slate-200 rounded-lg outline-none" />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">End Time</label>
                <input type="time" value={newShift.endTime} onChange={e => setNewShift({...newShift, endTime: e.target.value})} className="w-full p-2.5 border border-slate-200 rounded-lg outline-none" />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-4 border-t border-slate-100">
              <button onClick={() => setIsAdding(false)} className="text-slate-500 px-4 font-bold">Cancel</button>
              <button onClick={handleSave} className="bg-indigo-600 text-white px-8 py-2.5 rounded-xl font-bold shadow-md shadow-indigo-100">Create Pattern</button>
            </div>
          </div>
        </GlassCard>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {shifts.map(shift => (
          <GlassCard key={shift.id} className="relative group overflow-hidden border-l-4 border-l-indigo-500">
            <div className="flex justify-between items-start">
              <div className="flex items-center gap-3">
                <span className="text-2xl">{(SHIFT_DETAILS as any)[shift.type]?.icon || '🕒'}</span>
                <div>
                  <h3 className="text-lg font-black text-slate-800 uppercase">{shift.label}</h3>
                  <p className="text-xs text-slate-500 font-medium">{shift.startTime} - {shift.endTime}</p>
                </div>
              </div>
              <button onClick={() => onDelete(shift.id)} className="text-slate-200 hover:text-rose-400 p-2">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              </button>
            </div>
          </GlassCard>
        ))}
        {shifts.length === 0 && (
          <div className="col-span-full py-12 text-center text-slate-400 bg-white/50 rounded-2xl border-2 border-dashed border-slate-200">
            No shifts defined. Start by adding patterns.
          </div>
        )}
      </div>
    </div>
  );
};
