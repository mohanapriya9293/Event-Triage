import React, { useState } from 'react';

// Storage keys
export const LS_ATTENDEE_KEY = 'jl_attendee';
export const LS_RECOMMENDATION_KEY = 'jl_recommendation';

const RecommendationModal = ({ booths, onClose, actions }) => {
  const [copySuccess, setCopySuccess] = useState(false);
  const copyToClipboard = () => {
    const boothText = "Your recommended booths for Grow With Joblogic 2025:\n\n" + [...booths]
      .sort((a, b) => {
        const idA = parseInt(a.id) || 0;
        const idB = parseInt(b.id) || 0;
        return idA - idB;
      })
      .map(booth => {
        if (booth.id && booth.name) {
          return `• Booth ${booth.id}: ${booth.name}`;
        }
        return `• ${booth.name || booth.id || 'Unknown booth'}`;
      })
      .join('\n');
    
    navigator.clipboard.writeText(boothText)
      .then(() => {
        setCopySuccess(true);
        setTimeout(() => setCopySuccess(false), 3000);
      })
      .catch(() => alert('Failed to copy to clipboard'));
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-lg w-full mx-4">
        <h2 className="text-xl font-semibold mb-4">Your Recommendations</h2>
        
        <p className="mb-4">
          Copy your recommendations and add to the invite in your calendar:
        </p>
        
        <div className="space-y-2 mb-6">
          {[...booths]
            .sort((a, b) => {
              // Convert booth IDs to numbers for proper numerical sorting
              const idA = parseInt(a.id) || 0;
              const idB = parseInt(b.id) || 0;
              return idA - idB;
            })
            .map(booth => (
              <div key={booth.id} className="flex items-center gap-2">
                <span className="w-6 h-6 flex items-center justify-center rounded-full bg-[#0D3443] text-white text-sm">
                  {booth.id}
                </span>
                <span>{booth.name}</span>
              </div>
            ))}
        </div>

        <div className="space-y-3">
          <button
            onClick={copyToClipboard}
            className="w-full py-2 bg-[#0D3443] text-white rounded hover:bg-[#0a2632] transition-colors"
          >
            {copySuccess ? 'Copied!' : 'Copy my booth recommendations'}
          </button>

          <button 
            onClick={onClose}
            className="w-full py-2 border border-gray-300 rounded hover:bg-gray-50"
          >
            Close
          </button>

          {/* Additional actions if provided */}
          {actions}
        </div>
      </div>
    </div>
  );
};

export default RecommendationModal;