
import React, { useState } from 'react';
import { Document } from '../types';
import { GlassCard } from './common/GlassCard';

interface DocumentLibraryProps {
  documents: Document[];
  onSave: (doc: Document) => void;
  onDelete: (id: string) => void;
  onStartStudy: (doc: Document) => void;
}

export const DocumentLibrary: React.FC<DocumentLibraryProps> = ({ documents, onSave, onDelete, onStartStudy }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [filter, setFilter] = useState('');
  const [newDoc, setNewDoc] = useState<Partial<Document>>({
    title: '',
    content: '',
    tags: []
  });
  const [tagInput, setTagInput] = useState('');

  const filteredDocs = documents.filter(doc => 
    doc.title.toLowerCase().includes(filter.toLowerCase()) || 
    doc.tags.some(t => t.toLowerCase().includes(filter.toLowerCase()))
  );

  const handleAddTag = () => {
    if (!tagInput.trim()) return;
    setNewDoc(prev => ({ ...prev, tags: [...new Set([...(prev.tags || []), tagInput.trim()])] }));
    setTagInput('');
  };

  const handleSave = () => {
    if (!newDoc.title || !newDoc.content) return;
    onSave({
      id: Math.random().toString(36).substr(2, 9),
      title: newDoc.title!,
      content: newDoc.content!,
      tags: newDoc.tags || [],
      createdAt: Date.now()
    });
    setIsAdding(false);
    setNewDoc({ title: '', content: '', tags: [] });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h2 className="text-2xl font-bold text-slate-800">Knowledge Base</h2>
        <div className="flex w-full md:w-auto gap-2">
          <div className="relative flex-1">
            <input 
              type="text" 
              placeholder="Search documents or tags..." 
              value={filter}
              onChange={e => setFilter(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2 pl-10 outline-none focus:border-indigo-500 shadow-sm"
            />
            <svg className="w-5 h-5 absolute left-3 top-2.5 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" /></svg>
          </div>
          <button 
            onClick={() => setIsAdding(true)}
            className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-xl whitespace-nowrap"
          >
            Add Doc
          </button>
        </div>
      </div>

      {isAdding && (
        <GlassCard className="border-2 border-indigo-100">
           <div className="space-y-4">
             <div>
               <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Title</label>
               <input 
                 type="text" 
                 value={newDoc.title}
                 onChange={e => setNewDoc({...newDoc, title: e.target.value})}
                 className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none"
                 placeholder="Document title"
               />
             </div>
             <div>
               <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Content / Key Information</label>
               <textarea 
                 rows={4}
                 value={newDoc.content}
                 onChange={e => setNewDoc({...newDoc, content: e.target.value})}
                 className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-lg outline-none resize-none"
                 placeholder="Paste important notes, SOPs, or study material here..."
               />
             </div>
             <div>
               <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Tags</label>
               <div className="flex gap-2 mb-2">
                 <input 
                   type="text"
                   value={tagInput}
                   onChange={e => setTagInput(e.target.value)}
                   onKeyPress={e => e.key === 'Enter' && handleAddTag()}
                   className="flex-1 p-2 bg-slate-50 border border-slate-200 rounded-lg outline-none text-sm"
                   placeholder="Add tag..."
                 />
                 <button onClick={handleAddTag} className="bg-slate-200 px-3 rounded-lg text-slate-600 font-bold">+</button>
               </div>
               <div className="flex flex-wrap gap-1">
                 {newDoc.tags?.map((tag, i) => (
                   <span key={i} className="bg-indigo-50 text-indigo-600 px-2 py-0.5 rounded-md text-[10px] font-bold uppercase">{tag}</span>
                 ))}
               </div>
             </div>
             <div className="flex justify-end gap-3 pt-2">
               <button onClick={() => setIsAdding(false)} className="text-slate-500 font-medium">Cancel</button>
               <button onClick={handleSave} className="bg-indigo-600 text-white px-6 py-2 rounded-xl font-bold">Save Document</button>
             </div>
           </div>
        </GlassCard>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDocs.map(doc => (
          <GlassCard key={doc.id} className="flex flex-col h-full group">
            <div className="flex justify-between items-start mb-2">
              <h3 className="font-bold text-slate-800 leading-tight group-hover:text-indigo-600 transition-colors">{doc.title}</h3>
              <button onClick={() => onDelete(doc.id)} className="text-slate-200 hover:text-red-400">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
              </button>
            </div>
            <p className="text-xs text-slate-500 line-clamp-3 mb-4 flex-grow">{doc.content}</p>
            <div className="flex flex-wrap gap-1 mb-4">
              {doc.tags.map(tag => (
                <span key={tag} className="bg-slate-100 text-slate-500 px-2 py-0.5 rounded text-[10px] font-medium">{tag}</span>
              ))}
            </div>
            <button 
              onClick={() => onStartStudy(doc)}
              className="w-full bg-slate-50 group-hover:bg-indigo-600 group-hover:text-white text-slate-600 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
              Study with Quiz
            </button>
          </GlassCard>
        ))}
      </div>
    </div>
  );
};
