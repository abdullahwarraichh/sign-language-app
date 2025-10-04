import React from 'react';
import { useAppStore } from '../../store/useAppStore';

interface TokenSuggestionsProps {
  onTokenSelect: (token: string) => void;
}

const TokenSuggestions: React.FC<TokenSuggestionsProps> = ({ onTokenSelect }) => {
  const { glossaryEntries } = useAppStore();

  // Common sign language tokens for demo
  const commonTokens = [
    'HELLO',
    'THANK YOU',
    'YES',
    'NO',
    'PLEASE',
    'SORRY',
    'GOOD',
    'BAD',
    'HAPPY',
    'SAD',
    'LOVE',
    'FAMILY',
    'FRIEND',
    'HELP',
    'WATER',
    'FOOD',
    'HOME',
    'WORK',
    'SCHOOL',
    'TIME'
  ];

  // Combine common tokens with glossary entries
  const allTokens = [
    ...commonTokens,
    ...glossaryEntries
      .filter(entry => entry.is_active)
      .map(entry => entry.mapped_text)
  ];

  // Remove duplicates and limit to 20 tokens
  const uniqueTokens = [...new Set(allTokens)].slice(0, 20);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-medium text-gray-700">
          Quick Add Tokens
        </h4>
        <span className="text-xs text-gray-500">
          Click to add to transcript
        </span>
      </div>
      
      <div className="flex flex-wrap gap-2">
        {uniqueTokens.map((token, index) => (
          <button
            key={index}
            onClick={() => onTokenSelect(token)}
            className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-gray-100 text-gray-700 hover:bg-primary-100 hover:text-primary-700 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
          >
            {token}
          </button>
        ))}
      </div>
      
      {glossaryEntries.length > 0 && (
        <div className="pt-4 border-t border-gray-200">
          <div className="flex items-center justify-between mb-2">
            <h4 className="text-sm font-medium text-gray-700">
              Custom Glossary
            </h4>
            <span className="text-xs text-gray-500">
              {glossaryEntries.filter(e => e.is_active).length} entries
            </span>
          </div>
          <div className="flex flex-wrap gap-2">
            {glossaryEntries
              .filter(entry => entry.is_active)
              .slice(0, 10)
              .map((entry) => (
                <button
                  key={entry.id}
                  onClick={() => onTokenSelect(entry.mapped_text)}
                  className="inline-flex items-center px-3 py-1.5 rounded-full text-sm font-medium bg-primary-50 text-primary-700 hover:bg-primary-100 transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-primary-500 focus:ring-offset-2"
                  title={entry.description || entry.sign_name}
                >
                  {entry.mapped_text}
                </button>
              ))}
          </div>
        </div>
      )}
      
      {uniqueTokens.length === 0 && (
        <div className="text-center py-8 text-gray-500">
          <p className="text-sm">No tokens available</p>
          <p className="text-xs mt-1">Add custom signs to your glossary</p>
        </div>
      )}
    </div>
  );
};

export default TokenSuggestions;
