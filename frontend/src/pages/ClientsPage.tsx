import { useState, useEffect } from 'react';
import { Pencil } from 'lucide-react';
import api from '../lib/api';
import { Client, PaymentStatus } from '../types';
import { PaymentBadge, StageBadge } from '../components/RiskBadge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '../components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { Progress } from '../components/ui/progress';
import { Alert, AlertDescription } from '../components/ui/alert';

function fmt(val: string | number) {
  return `£${Number(val).toLocaleString('en-GB', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

function pct(paid: string | number, total: string | number) {
  const t = Number(total);
  return t === 0 ? 0 : Math.round((Number(paid) / t) * 100);
}

interface EditModalProps {
  client: Client;
  onClose: () => void;
  onSaved: (updated: Client) => void;
}

function EditModal({ client, onClose, onSaved }: EditModalProps) {
  const [form, setForm] = useState({
    clientName: client.clientName,
    paymentStatus: client.paymentStatus,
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
      setError('Failed to save changes');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Edit Client</DialogTitle>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {error && <Alert variant="destructive"><AlertDescription>{error}</AlertDescription></Alert>}

          <div className="space-y-2">
            <Label>Client Name</Label>
            <Input value={form.clientName} onChange={(e) => setForm({ ...form, clientName: e.target.value })} />
          </div>

          <div className="space-y-2">
            <Label>Payment Status</Label>
            <Select value={form.paymentStatus} onValueChange={(v) => setForm({ ...form, paymentStatus: v as PaymentStatus })}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="PAID">Paid</SelectItem>
                <SelectItem value="PARTIALLY_PAID">Partially Paid</SelectItem>
                <SelectItem value="PENDING">Pending</SelectItem>
                <SelectItem value="OVERDUE">Overdue</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Amount Paid (£)</Label>
              <Input type="number" min="0" value={form.amountPaid} onChange={(e) => setForm({ ...form, amountPaid: e.target.value })} />
            </div>
            <div className="space-y-2">
              <Label>Contract Value (£)</Label>
              <Input type="number" min="0" value={form.totalContractValue} onChange={(e) => setForm({ ...form, totalContractValue: e.target.value })} />
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSave} disabled={saving}>{saving ? 'Saving…' : 'Save'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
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
    return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" /></div>;
  }

  return (
    <div className="space-y-6">
      {editing && <EditModal client={editing} onClose={() => setEditing(null)} onSaved={handleSaved} />}

      <div>
        <h1 className="text-2xl font-bold">Client Payment Tracking</h1>
        <p className="text-sm text-muted-foreground mt-1">Payment status across all clients</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Clients',    value: clients.length },
          { label: 'Total Received',   value: fmt(totalPaid) },
          { label: 'Outstanding',      value: fmt(totalContract - totalPaid) },
          { label: 'Overdue Accounts', value: overdueCount },
        ].map(({ label, value }) => (
          <Card key={label}>
            <CardContent className="p-5">
              <div className="text-2xl font-bold">{value}</div>
              <div className="text-sm text-muted-foreground mt-0.5">{label}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Table */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">All Clients</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Client</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Paid</TableHead>
                <TableHead className="text-right">Contract</TableHead>
                <TableHead className="text-right">Outstanding</TableHead>
                <TableHead className="min-w-[140px]">Paid %</TableHead>
                <TableHead>Projects</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {clients.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="h-32 text-center text-muted-foreground">No clients yet.</TableCell>
                </TableRow>
              ) : (
                clients.map((client) => {
                  const outstanding = Number(client.totalContractValue) - Number(client.amountPaid);
                  const paid = pct(client.amountPaid, client.totalContractValue);
                  return (
                    <TableRow key={client.id}>
                      <TableCell className="font-medium">{client.clientName}</TableCell>
                      <TableCell><PaymentBadge status={client.paymentStatus} /></TableCell>
                      <TableCell className="text-right">{fmt(client.amountPaid)}</TableCell>
                      <TableCell className="text-right text-muted-foreground">{fmt(client.totalContractValue)}</TableCell>
                      <TableCell className={`text-right font-medium ${outstanding > 0 ? 'text-amber-700' : 'text-green-700'}`}>
                        {fmt(outstanding)}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          <Progress value={paid} className="h-1.5" />
                          <span className="text-xs text-muted-foreground">{paid}%</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {client.projects?.map((p) => <StageBadge key={p.id} stage={p.stage} />)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Button variant="ghost" size="icon" onClick={() => setEditing(client)}>
                          <Pencil className="w-4 h-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
