"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose,
} from "@/components/ui/dialog";
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from "@/components/ui/select";
import { DollarSign, Plus, CheckCircle, AlertCircle, Clock, TrendingUp } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

type Lease = {
  id: string;
  tenant: { firstName: string; lastName: string };
  unit: { unitNumber: string; property: { name: string } };
};

type Payment = {
  id: string;
  amount: number;
  dueDate: string;
  paidDate?: string;
  status: string;
  paymentMethod?: string;
  notes?: string;
  lease: Lease;
};

const statusVariant = {
  PENDING: "warning",
  PAID: "success",
  LATE: "error",
  PARTIAL: "info",
  WAIVED: "default",
} as const;

const statusIcon = {
  PAID: <CheckCircle className="h-4 w-4 text-green-500" />,
  LATE: <AlertCircle className="h-4 w-4 text-red-500" />,
  PENDING: <Clock className="h-4 w-4 text-amber-500" />,
  PARTIAL: <TrendingUp className="h-4 w-4 text-blue-500" />,
  WAIVED: <CheckCircle className="h-4 w-4 text-gray-400" />,
};

export default function RentPage() {
  const [payments, setPayments] = useState<Payment[]>([]);
  const [leases, setLeases] = useState<Lease[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [markPaidId, setMarkPaidId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    leaseId: "", amount: "", dueDate: "", paymentMethod: "ACH", notes: "",
  });

  async function load() {
    setLoading(true);
    const [pRes, lRes] = await Promise.all([
      fetch("/api/payments"),
      fetch("/api/leases?status=ACTIVE"),
    ]);
    setPayments(await pRes.json());
    setLeases(await lRes.json());
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function createPayment(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await fetch("/api/payments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setSaving(false);
    setDialogOpen(false);
    setForm({ leaseId: "", amount: "", dueDate: "", paymentMethod: "ACH", notes: "" });
    load();
  }

  async function markPaid(paymentId: string) {
    setSaving(true);
    await fetch(`/api/payments/${paymentId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: "PAID", paidDate: new Date().toISOString() }),
    });
    setSaving(false);
    setMarkPaidId(null);
    load();
  }

  const filtered = payments.filter((p) => statusFilter === "ALL" || p.status === statusFilter);

  const summary = {
    collected: payments.filter((p) => p.status === "PAID").reduce((s, p) => s + p.amount, 0),
    pending: payments.filter((p) => p.status === "PENDING").reduce((s, p) => s + p.amount, 0),
    late: payments.filter((p) => p.status === "LATE").reduce((s, p) => s + p.amount, 0),
    total: payments.reduce((s, p) => s + p.amount, 0),
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Rent Collection"
        description="Track and manage rent payments across all units."
        action={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4" /> Record Payment
          </Button>
        }
      />

      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <SummaryCard label="Collected" amount={summary.collected} color="text-emerald-600" bg="bg-emerald-50" icon={<CheckCircle className="h-5 w-5 text-emerald-600" />} />
        <SummaryCard label="Pending" amount={summary.pending} color="text-amber-600" bg="bg-amber-50" icon={<Clock className="h-5 w-5 text-amber-600" />} />
        <SummaryCard label="Late" amount={summary.late} color="text-red-600" bg="bg-red-50" icon={<AlertCircle className="h-5 w-5 text-red-600" />} />
        <SummaryCard label="Total Tracked" amount={summary.total} color="text-blue-600" bg="bg-blue-50" icon={<DollarSign className="h-5 w-5 text-blue-600" />} />
      </div>

      {/* Filter */}
      <div className="flex items-center gap-3">
        <p className="text-sm font-medium text-gray-600">Filter:</p>
        <div className="flex flex-wrap gap-2">
          {["ALL", "PENDING", "PAID", "LATE", "PARTIAL", "WAIVED"].map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors ${
                statusFilter === s
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Payments table */}
      <Card>
        <CardHeader>
          <CardTitle>Payments ({filtered.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-6"><div className="h-40 animate-pulse rounded-lg bg-gray-100" /></div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-16 text-gray-400">
              <DollarSign className="mb-3 h-10 w-10" />
              <p className="text-sm">No payments match this filter.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-100 bg-gray-50 text-left text-xs font-medium uppercase tracking-wide text-gray-400">
                    <th className="px-6 py-3">Tenant</th>
                    <th className="px-6 py-3">Unit</th>
                    <th className="px-6 py-3">Amount</th>
                    <th className="px-6 py-3">Due</th>
                    <th className="px-6 py-3">Paid</th>
                    <th className="px-6 py-3">Method</th>
                    <th className="px-6 py-3">Status</th>
                    <th className="px-6 py-3"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {filtered.map((p) => (
                    <tr key={p.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 font-medium text-gray-900">
                        {p.lease.tenant.firstName} {p.lease.tenant.lastName}
                      </td>
                      <td className="px-6 py-4 text-gray-500">
                        {p.lease.unit.property.name} · {p.lease.unit.unitNumber}
                      </td>
                      <td className="px-6 py-4 font-semibold text-gray-900">{formatCurrency(p.amount)}</td>
                      <td className="px-6 py-4 text-gray-500">{formatDate(p.dueDate)}</td>
                      <td className="px-6 py-4 text-gray-500">{p.paidDate ? formatDate(p.paidDate) : "—"}</td>
                      <td className="px-6 py-4 text-gray-500">{p.paymentMethod ?? "—"}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-1.5">
                          {statusIcon[p.status as keyof typeof statusIcon]}
                          <Badge variant={statusVariant[p.status as keyof typeof statusVariant] ?? "default"}>
                            {p.status}
                          </Badge>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {(p.status === "PENDING" || p.status === "LATE") && (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setMarkPaidId(p.id)}
                          >
                            Mark Paid
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Record Payment Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>Log a rent payment for an active lease.</DialogDescription>
          </DialogHeader>
          <form onSubmit={createPayment} className="space-y-4">
            <Field label="Lease / Tenant">
              <Select value={form.leaseId} onValueChange={(v) => setForm({ ...form, leaseId: v })}>
                <SelectTrigger><SelectValue placeholder="Select a lease" /></SelectTrigger>
                <SelectContent>
                  {leases.map((l) => (
                    <SelectItem key={l.id} value={l.id}>
                      {l.tenant.firstName} {l.tenant.lastName} — {l.unit.property.name} Unit {l.unit.unitNumber}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Amount ($)">
                <Input type="number" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} required />
              </Field>
              <Field label="Due Date">
                <Input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} required />
              </Field>
            </div>
            <Field label="Payment Method">
              <Select value={form.paymentMethod} onValueChange={(v) => setForm({ ...form, paymentMethod: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["ACH", "Check", "Credit Card", "Wire", "Cash", "Other"].map((m) => (
                    <SelectItem key={m} value={m}>{m}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Notes (optional)">
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-3 pt-2">
              <DialogClose asChild><Button variant="outline" type="button">Cancel</Button></DialogClose>
              <Button type="submit" disabled={saving || !form.leaseId}>{saving ? "Saving..." : "Record Payment"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Mark Paid confirm dialog */}
      <Dialog open={!!markPaidId} onOpenChange={() => setMarkPaidId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Mark as Paid?</DialogTitle>
            <DialogDescription>This will record today as the payment date and mark it PAID.</DialogDescription>
          </DialogHeader>
          <div className="flex justify-end gap-3 pt-2">
            <DialogClose asChild><Button variant="outline">Cancel</Button></DialogClose>
            <Button onClick={() => markPaidId && markPaid(markPaidId)} disabled={saving}>
              {saving ? "Saving..." : "Confirm"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SummaryCard({ label, amount, color, bg, icon }: {
  label: string; amount: number; color: string; bg: string; icon: React.ReactNode;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className={`mb-3 inline-flex rounded-lg p-2 ${bg}`}>{icon}</div>
        <p className="text-xs font-medium text-gray-500">{label}</p>
        <p className={`mt-1 text-2xl font-bold ${color}`}>{formatCurrency(amount)}</p>
      </CardContent>
    </Card>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label className="text-sm font-medium text-gray-700">{label}</label>
      {children}
    </div>
  );
}
