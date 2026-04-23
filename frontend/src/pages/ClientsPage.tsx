import { useState, useEffect } from 'react';
import api from '../lib/api';
import { Client, PaymentStatus } from '../types';
import { PaymentBadge, StageBadge } from '../components/RiskBadge';

function fmt(val: string | number) {
  return `£${Number(val).toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function pct(paid: string | number, total: string | number) {
  const t = Number(total);
  if (t === 0) return 0;
  return Math.round((Number(paid) / t) * 100);
}

interface EditModalProps {
  client: Client;
  onClose: () => void;
  onSaved: (updated: Client) => void;
}

function EditModal({ client, onClose, onSaved }: EditModalProps) {
  const [form, setForm] = useState({
    clientName: client.clientName,
    paymentStatus: client.paymentStatus as PaymentStatus,
    amountPaid: String(client.amountPaid),
    totalContractValue: String(client.totalContractValue),
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      const res = await api.put<Client>(`/clients/${client.id}`, {
        clientName: form.clientName,
        paymentStatus: form.paymentStatus,
        amountPaid: parseFloat(form.amountPaid) || 0,
        totalContractValue: parseFloat(form.totalContractValue) || 0,
      });
      onSaved(res.data);
    } catch {
      setError('Failed to save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md p-6">
        <h2 className="text-lg font-semibold text-gray-900 mb-5">Edit Client</h2>

        {error && <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>}

        <div className="space-y-4">
          <div>
            <label className="label">Client Name</label>
            <input className="input" value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} />
          </div>
          <div>
            <label className="label">Payment Status</label>
            <select
              className="input"
              value={form.paymentStatus}
              onChange={(e) => setForm({ ...form, paymentStatus: e.target.value as PaymentStatus })}
            >
              <option value="PAID">Paid</option>
              <option value="PARTIALLY_PAID">Partially Paid</option>
              <option value="PENDING">Pending</option>
              <option value="OVERDUE">Overdue</option>
            </select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Amount Paid (£)</label>
              <input
                className="input"
                type="number"
                min="0"
                value={form.amountPaid}
                onChange={(e) => setForm({ ...form, amountPaid: e.target.value })}
              />
            </div>
            <div>
              <label className="label">Contract Value (£)</label>
              <input
                className="input"
                type="number"
                min="0"
                value={form.totalContractValue}
                onChange={(e) => setForm({ ...form, totalContractValue: e.target.value })}
              />
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-6">
          <button onClick={onClose} className="btn-secondary flex-1">Cancel</button>
          <button onClick={handleSave} disabled={saving} className="btn-primary flex-1">
            {saving ? 'Saving…' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ClientsPage() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Client | null>(null);

  useEffect(() => {
    api.get<Client[]>('/clients').then((r) => setClients(r.data)).finally(() => setLoading(false));
  }, []);

  const handleSaved = (updated: Client) => {
    setClients((prev) => prev.map((c) => (c.id === updated.id ? { ...c, ...updated } : c)));
    setEditing(null);
  };

  const totalPaid = clients.reduce((s, c) => s + Number(c.amountPaid), 0);
  const totalContract = clients.reduce((s, c) => s + Number(c.totalContractValue), 0);
  const overdueCount = clients.filter((c) => c.paymentStatus === 'OVERDUE').length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-700" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {editing && <EditModal client={editing} onClose={() => setEditing(null)} onSaved={handleSaved} />}

      <div>
        <h1 className="text-2xl font-bold text-gray-900">Client Payment Tracking</h1>
        <p className="text-sm text-gray-500 mt-1">Overview of all clients and their payment status</p>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="card p-5">
          <div className="text-2xl font-bold text-gray-900">{clients.length}</div>
          <div className="text-sm text-gray-600 mt-1">Total Clients</div>
        </div>
        <div className="card p-5">
          <div className="text-2xl font-bold text-green-700">{fmt(totalPaid)}</div>
          <div className="text-sm text-gray-600 mt-1">Total Received</div>
        </div>
        <div className="card p-5">
          <div className="text-2xl font-bold text-gray-500">{fmt(totalContract - totalPaid)}</div>
          <div className="text-sm text-gray-600 mt-1">Outstanding</div>
        </div>
        <div className="card p-5">
          <div className="text-2xl font-bold text-red-600">{overdueCount}</div>
          <div className="text-sm text-gray-600 mt-1">Overdue Accounts</div>
        </div>
      </div>

      {/* Client table */}
      <div className="card overflow-hidden">
        <div className="px-5 py-4 border-b border-gray-100">
          <h2 className="font-semibold text-gray-900">All Clients</h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-gray-50 text-left">
                <th className="px-5 py-3 font-medium text-gray-600">Client</th>
                <th className="px-5 py-3 font-medium text-gray-600">Status</th>
                <th className="px-5 py-3 font-medium text-gray-600 text-right">Paid</th>
                <th className="px-5 py-3 font-medium text-gray-600 text-right">Contract</th>
                <th className="px-5 py-3 font-medium text-gray-600 text-right">Outstanding</th>
                <th className="px-5 py-3 font-medium text-gray-600 min-w-[140px]">Paid %</th>
                <th className="px-5 py-3 font-medium text-gray-600">Projects</th>
                <th className="px-5 py-3 font-medium text-gray-600"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {clients.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-5 py-12 text-center text-gray-400">
                    No clients yet.
                  </td>
                </tr>
              ) : (
                clients.map((client) => {
                  const outstanding = Number(client.totalContractValue) - Number(client.amountPaid);
                  const paid = pct(client.amountPaid, client.totalContractValue);
                  return (
                    <tr
                      key={client.id}
                      className={`hover:bg-gray-50 ${client.paymentStatus === 'OVERDUE' ? 'bg-red-50/40' : ''}`}
                    >
                      <td className="px-5 py-3 font-medium text-gray-900">{client.clientName}</td>
                      <td className="px-5 py-3"><PaymentBadge status={client.paymentStatus} /></td>
                      <td className="px-5 py-3 text-right text-gray-700">{fmt(client.amountPaid)}</td>
                      <td className="px-5 py-3 text-right text-gray-500">{fmt(client.totalContractValue)}</td>
                      <td className={`px-5 py-3 text-right font-medium ${outstanding > 0 ? 'text-amber-700' : 'text-green-700'}`}>
                        {fmt(outstanding)}
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full ${paid === 100 ? 'bg-green-500' : paid >= 50 ? 'bg-amber-500' : 'bg-red-500'}`}
                              style={{ width: `${paid}%` }}
                            />
                          </div>
                          <span className="text-xs text-gray-500 w-7 text-right">{paid}%</span>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <div className="flex flex-wrap gap-1">
                          {client.projects?.map((p) => (
                            <StageBadge key={p.id} stage={p.stage} />
                          ))}
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <button onClick={() => setEditing(client)} className="btn-secondary text-xs px-3 py-1">
                          Edit
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
