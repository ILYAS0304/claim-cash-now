import React, { useState, useEffect } from 'react';
import { X } from 'lucide-react';

interface LienModalProps {
  lien: any | null;
  onSave: (lienData: any) => void;
  onClose: () => void;
}

export const LienModal: React.FC<LienModalProps> = ({ lien, onSave, onClose }) => {
  const [formData, setFormData] = useState({
    lien_id: '',
    lien_type: 'medical',
    agreement_date: '',
    interest_starts: '',
    lien_amount: '',
    total_principal: '',
    current_balance: '',
    interest_rate: '',
    creditor_name: '',
    status: 'open',
    description: ''
  });

  useEffect(() => {
    if (lien) {
      setFormData({
        lien_id: lien.lien_id || '',
        lien_type: lien.lien_type || 'medical',
        agreement_date: lien.agreement_date || '',
        interest_starts: lien.interest_starts || '',
        lien_amount: lien.lien_amount || '',
        total_principal: lien.total_principal || '',
        current_balance: lien.current_balance || '',
        interest_rate: lien.interest_rate || '',
        creditor_name: lien.creditor_name || '',
        status: lien.status || 'open',
        description: lien.description || ''
      });
    }
  }, [lien]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      lien_amount: formData.lien_amount ? parseFloat(formData.lien_amount) : 0,
      total_principal: formData.total_principal ? parseFloat(formData.total_principal) : 0,
      current_balance: formData.current_balance ? parseFloat(formData.current_balance) : 0,
      interest_rate: formData.interest_rate ? parseFloat(formData.interest_rate) : 0
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h2 className="text-xl font-semibold">
            {lien ? 'Edit Lien' : 'New Medical Lien'}
          </h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Lien ID
              </label>
              <input
                type="text"
                value={formData.lien_id}
                onChange={(e) => setFormData({ ...formData, lien_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="e.g., 25-00118-01"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Lien Type
              </label>
              <select
                value={formData.lien_type}
                onChange={(e) => setFormData({ ...formData, lien_type: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                <option value="medical">Medical</option>
                <option value="attorney">Attorney</option>
                <option value="hospital">Hospital</option>
                <option value="other">Other</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Creditor Name
              </label>
              <input
                type="text"
                value={formData.creditor_name}
                onChange={(e) => setFormData({ ...formData, creditor_name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="Provider name"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Status
              </label>
              <select
                value={formData.status}
                onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                <option value="open">Open</option>
                <option value="paid">Paid</option>
                <option value="settled">Settled</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Agreement Date
              </label>
              <input
                type="date"
                value={formData.agreement_date}
                onChange={(e) => setFormData({ ...formData, agreement_date: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Interest Starts
              </label>
              <input
                type="date"
                value={formData.interest_starts}
                onChange={(e) => setFormData({ ...formData, interest_starts: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Lien Amount
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.lien_amount}
                onChange={(e) => setFormData({ ...formData, lien_amount: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="$0.00"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Total Principal
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.total_principal}
                onChange={(e) => setFormData({ ...formData, total_principal: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="$0.00"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Current Balance
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.current_balance}
                onChange={(e) => setFormData({ ...formData, current_balance: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="$0.00"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Interest Rate (%)
              </label>
              <input
                type="number"
                step="0.01"
                value={formData.interest_rate}
                onChange={(e) => setFormData({ ...formData, interest_rate: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500"
                placeholder="0.00"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Description / Notes
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 resize-none"
              rows={3}
              placeholder="Additional details..."
            />
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
            >
              Save Lien
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
