import React, { useEffect, useState } from 'react';
import { 
  PlusIcon, 
  PencilIcon, 
  TrashIcon,
  BookOpenIcon,
  CheckIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { useAppStore } from '../store/useAppStore';
import { apiService } from '../services/api';
import LoadingSpinner from './ui/LoadingSpinner';

const Glossary: React.FC = () => {
  const { 
    glossaryEntries, 
    setGlossaryEntries, 
    setLoading, 
    setError 
  } = useAppStore();
  
  const [isLoading, setIsLoading] = useState(true);
  const [isAdding, setIsAdding] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    sign_name: '',
    mapped_text: '',
    description: ''
  });

  useEffect(() => {
    loadGlossaryEntries();
  }, []);

  const loadGlossaryEntries = async () => {
    setIsLoading(true);
    try {
      setError(null);
      const data = await apiService.getGlossaryEntries();
      setGlossaryEntries(data);
    } catch (error: any) {
      setError('Failed to load glossary entries');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (editingId) {
        // Update existing entry
        const updatedEntry = await apiService.updateGlossaryEntry(editingId, formData);
        setGlossaryEntries(glossaryEntries.map(entry => 
          entry.id === editingId ? updatedEntry : entry
        ));
        setEditingId(null);
      } else {
        // Create new entry
        const newEntry = await apiService.createGlossaryEntry(formData);
        setGlossaryEntries([...glossaryEntries, newEntry]);
        setIsAdding(false);
      }
      
      setFormData({ sign_name: '', mapped_text: '', description: '' });
    } catch (error: any) {
      setError('Failed to save glossary entry');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (entry: any) => {
    setEditingId(entry.id);
    setFormData({
      sign_name: entry.sign_name,
      mapped_text: entry.mapped_text,
      description: entry.description || ''
    });
  };

  const handleDelete = async (entryId: number) => {
    if (!confirm('Are you sure you want to delete this glossary entry?')) return;
    
    setLoading(true);
    try {
      await apiService.deleteGlossaryEntry(entryId);
      setGlossaryEntries(glossaryEntries.filter(entry => entry.id !== entryId));
    } catch (error: any) {
      setError('Failed to delete glossary entry');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setIsAdding(false);
    setEditingId(null);
    setFormData({ sign_name: '', mapped_text: '', description: '' });
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Glossary</h1>
          <p className="text-gray-600 mt-1">
            Manage your custom sign language mappings
          </p>
        </div>
        <button
          onClick={() => setIsAdding(true)}
          className="btn-primary flex items-center"
        >
          <PlusIcon className="w-5 h-5 mr-2" />
          Add Entry
        </button>
      </div>

      {/* Add/Edit Form */}
      {(isAdding || editingId) && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {editingId ? 'Edit Entry' : 'Add New Entry'}
          </h3>
          
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="label">Sign Name</label>
                <input
                  type="text"
                  value={formData.sign_name}
                  onChange={(e) => setFormData({ ...formData, sign_name: e.target.value })}
                  className="input-field"
                  placeholder="e.g., Custom Hello"
                  required
                />
              </div>
              
              <div>
                <label className="label">Mapped Text</label>
                <input
                  type="text"
                  value={formData.mapped_text}
                  onChange={(e) => setFormData({ ...formData, mapped_text: e.target.value })}
                  className="input-field"
                  placeholder="e.g., Hello there!"
                  required
                />
              </div>
            </div>
            
            <div>
              <label className="label">Description (Optional)</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="input-field"
                rows={3}
                placeholder="Describe this sign or provide context..."
              />
            </div>
            
            <div className="flex items-center space-x-3">
              <button
                type="submit"
                className="btn-primary flex items-center"
              >
                <CheckIcon className="w-4 h-4 mr-2" />
                {editingId ? 'Update' : 'Add'} Entry
              </button>
              <button
                type="button"
                onClick={handleCancel}
                className="btn-secondary flex items-center"
              >
                <XMarkIcon className="w-4 h-4 mr-2" />
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Glossary Entries */}
      {glossaryEntries.length === 0 ? (
        <div className="text-center py-12">
          <BookOpenIcon className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">No glossary entries</h3>
          <p className="mt-1 text-sm text-gray-500">
            Add custom sign mappings to personalize your experience.
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {glossaryEntries.map((entry) => (
            <div
              key={entry.id}
              className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow duration-200"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-2">
                    <h3 className="text-lg font-semibold text-gray-900">
                      {entry.sign_name}
                    </h3>
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-primary-100 text-primary-800">
                      {entry.mapped_text}
                    </span>
                  </div>
                  
                  {entry.description && (
                    <p className="text-gray-600 mb-3">{entry.description}</p>
                  )}
                  
                  <div className="flex items-center text-sm text-gray-500">
                    <span>Created {new Date(entry.created_at).toLocaleDateString()}</span>
                    {!entry.is_active && (
                      <span className="ml-3 inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-gray-100 text-gray-800">
                        Inactive
                      </span>
                    )}
                  </div>
                </div>
                
                <div className="flex items-center space-x-2 ml-4">
                  <button
                    onClick={() => handleEdit(entry)}
                    className="p-2 text-gray-400 hover:text-gray-600 transition-colors duration-200"
                    title="Edit entry"
                  >
                    <PencilIcon className="w-5 h-5" />
                  </button>
                  
                  <button
                    onClick={() => handleDelete(entry.id)}
                    className="p-2 text-gray-400 hover:text-red-600 transition-colors duration-200"
                    title="Delete entry"
                  >
                    <TrashIcon className="w-5 h-5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default Glossary;
