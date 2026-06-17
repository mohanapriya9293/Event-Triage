import React, { useState } from 'react';
import { getBoothMetadata, getPreparationQuestions } from '../data/boothMetadata';

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:5178';

export default function StaffPreparation({ attendeeId, boothNumber, onNoteSaved }) {
    const [isExpanded, setIsExpanded] = useState(false);
    const [note, setNote] = useState('');
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState(null);

    const metadata = getBoothMetadata(boothNumber);
    const questions = getPreparationQuestions(boothNumber);

    const saveNote = async () => {
        if (!note.trim()) return;
        
        setIsSaving(true);
        setError(null);
        
        try {
            // Check which authentication mode we're in
            const adminSession = JSON.parse(localStorage.getItem('admin_session') || '{}');
            const boothToken = localStorage.getItem('boothToken');
            let token;
            let endpoint;

            // Determine the correct endpoint and token based on authentication mode
            if (adminSession.token) {
                token = adminSession.token;
                endpoint = `${API_BASE}/api/attendees/${attendeeId}/notes`;
            } else if (boothToken) {
                token = boothToken;
                endpoint = `${API_BASE}/api/secure/attendees/${attendeeId}/notes`;
            } else {
                throw new Error('No authentication token found');
            }
            
            const res = await fetch(endpoint, {
                method: 'POST',
                headers: { 
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    text: note.trim(),
                    type: boothNumber.toString(),
                    addedBy: adminSession.user?.username || localStorage.getItem('staffName')
                })
            });

            if (!res.ok) throw new Error('Failed to save note');
            
            onNoteSaved && onNoteSaved(note.trim());
            setNote('');
            setIsExpanded(false);
        } catch (err) {
            setError('Failed to save note. Please try again.');
        } finally {
            setIsSaving(false);
        }
    };

    if (!metadata) return null;

    return (
        <div className="mt-2 border rounded-lg p-2 bg-gray-50">
            <button 
                onClick={() => setIsExpanded(!isExpanded)}
                className="flex justify-between w-full items-center text-sm text-gray-700 hover:text-gray-900"
            >
                <span>Staff Preparation Notes</span>
                <span>{isExpanded ? '▼' : '▶'}</span>
            </button>

            {isExpanded && (
                <div className="mt-2 space-y-3">
                    {questions.map((q, i) => (
                        <div key={i} className="text-xs text-gray-600">• {q}</div>
                    ))}
                    
                    <textarea
                        className="w-full border rounded p-2 text-sm"
                        rows="3"
                        placeholder="Add preparation notes..."
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                    />
                    
                    {error && (
                        <div className="text-xs text-red-600">{error}</div>
                    )}
                    
                    <div className="flex justify-end space-x-2">
                        <button
                            onClick={() => setIsExpanded(false)}
                            className="px-3 py-1 text-sm text-gray-600 hover:text-gray-800"
                        >
                            Cancel
                        </button>
                        <button
                            onClick={saveNote}
                            disabled={isSaving || !note.trim()}
                            className={`px-3 py-1 text-sm text-white rounded ${
                                isSaving || !note.trim() 
                                    ? 'bg-gray-400' 
                                    : 'bg-[#0D3443] hover:bg-[#0D3443]/90'
                            }`}
                        >
                            {isSaving ? 'Saving...' : 'Save Note'}
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
}