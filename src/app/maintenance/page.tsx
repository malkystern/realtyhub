"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogClose,
} from "@/components/ui/dialog";
import {
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem,
} from "@/components/ui/select";
import { Wrench, Plus, AlertTriangle, Clock, CheckCircle, XCircle } from "lucide-react";
import { formatDate } from "@/lib/utils";

type MaintenanceRequest = {
  id: string;
  title: string;
  description: string;
  priority: string;
  status: string;
  category: string;
  notes?: string;
  resolvedAt?: string;
  createdAt: string;
  unit: { unitNumber: string; property: { name: string } };
  tenant?: { firstName: string; lastName: string } | null;
};

type Unit = { id: string; unitNumber: string; property: { name: string } };

const priorityVariant = {
  LOW: "default",
  MEDIUM: "info",
  HIGH: "warning",
  EMERGENCY: "error",
} as const;

const statusVariant = {
  OPEN: "warning",
  IN_PROGRESS: "info",
  RESOLVED: "success",
  CLOSED: "default",
} as const;

const priorityOrder = { EMERGENCY: 0, HIGH: 1, MEDIUM: 2, LOW: 3 };

const statusIcon: Record<string, React.ReactNode> = {
  OPEN: <Clock className="h-4 w-4 text-amber-500" />,
  IN_PROGRESS: <Wrench className="h-4 w-4 text-blue-500" />,
  RESOLVED: <CheckCircle className="h-4 w-4 text-green-500" />,
  CLOSED: <XCircle className="h-4 w-4 text-gray-400" />,
};

const CATEGORIES = ["Plumbing", "Electrical", "HVAC", "Appliances", "Structural", "Pest Control", "Landscaping", "General", "Other"];

export default function MaintenancePage() {
  const [requests, setRequests] = useState<MaintenanceRequest[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [priorityFilter, setPriorityFilter] = useState("ALL");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [updateDialogId, setUpdateDialogId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    unitId: "", title: "", description: "", priority: "MEDIUM", category: "General", notes: "",
  });

  async function load() {
    setLoading(true);
    const [mRes, uRes] = await Promise.all([
      fetch("/api/maintenance"),
      fetch("/api/units"),
    ]);
    setRequests(await mRes.json());
    setUnits(await uRes.json());
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function createRequest(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await fetch("/api/maintenance", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setSaving(false);
    setDialogOpen(false);
    setForm({ unitId: "", title: "", description: "", priority: "MEDIUM", category: "General", notes: "" });
    load();
  }

  async function updateStatus(id: string, status: string) {
    setSaving(true);
    await fetch(`/api/maintenance/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    setSaving(false);
    setUpdateDialogId(null);
    load();
  }

  const filtered = requests
    .filter((r) => (statusFilter === "ALL" || r.status === statusFilter) && (priorityFilter === "ALL" || r.priority === priorityFilter))
    .sort((a, b) => (priorityOrder[a.priority as keyof typeof priorityOrder] ?? 9) - (priorityOrder[b.priority as keyof typeof priorityOrder] ?? 9));

  const selectedRequest = requests.find((r) => r.id === updateDialogId);

  const openCount = requests.filter((r) => r.status === "OPEN").length;
  const inProgressCount = requests.filter((r) => r.status === "IN_PROGRESS").length;
  const emergencyCount = requests.filter((r) => r.priority === "EMERGENCY" && r.status !== "CLOSED").length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Maintenance Requests"
        description="Track and manage property maintenance and repairs."
        action={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4" /> New Request
          </Button>
        }
      />

      {/* Summary chips */}
      <div className="flex flex-wrap gap-3">
        <SummaryChip label="Open" count={openCount} color="bg-amber-100 text-amber-800" />
        <SummaryChip label="In Progress" count={inProgressCount} color="bg-blue-100 text-blue-800" />
        {emergencyCount > 0 && (
          <SummaryChip label="Emergency" count={emergencyCount} color="bg-red-100 text-red-800" icon={<AlertTriangle className="h-3.5 w-3.5" />} />
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-4">
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-gray-600">Status:</p>
          <div className="flex flex-wrap gap-1.5">
            {["ALL", "OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((s) => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                  statusFilter === s ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {s.replace("_", " ")}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <p className="text-sm font-medium text-gray-600">Priority:</p>
          <div className="flex flex-wrap gap-1.5">
            {["ALL", "EMERGENCY", "HIGH", "MEDIUM", "LOW"].map((p) => (
              <button
                key={p}
                onClick={() => setPriorityFilter(p)}
                className={`rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                  priorityFilter === p ? "bg-blue-600 text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                {p}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(3)].map((_, i) => (
            <Card key={i}><CardContent className="p-5"><div className="h-20 animate-pulse rounded bg-gray-100" /></CardContent></Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Wrench className="mb-3 h-12 w-12" />
          <p className="text-lg font-medium">No requests match this filter</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((r) => (
            <Card
              key={r.id}
              className={`hover:shadow-md transition-shadow ${r.priority === "EMERGENCY" && r.status !== "RESOLVED" && r.status !== "CLOSED" ? "border-red-200 bg-red-50/30" : ""}`}
            >
              <CardContent className="p-5">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      {statusIcon[r.status]}
                      <h3 className="font-semibold text-gray-900">{r.title}</h3>
                      {r.priority === "EMERGENCY" && (
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                      )}
                    </div>
                    <p className="mt-1 text-sm text-gray-500 line-clamp-2">{r.description}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-gray-400">
                      <span>{r.unit.property.name} · Unit {r.unit.unitNumber}</span>
                      {r.tenant && <span>Reported by {r.tenant.firstName} {r.tenant.lastName}</span>}
                      <span>{r.category}</span>
                      <span>Opened {formatDate(r.createdAt)}</span>
                      {r.resolvedAt && <span>Resolved {formatDate(r.resolvedAt)}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <div className="flex flex-col items-end gap-1.5">
                      <Badge variant={priorityVariant[r.priority as keyof typeof priorityVariant] ?? "default"}>
                        {r.priority}
                      </Badge>
                      <Badge variant={statusVariant[r.status as keyof typeof statusVariant] ?? "default"}>
                        {r.status.replace("_", " ")}
                      </Badge>
                    </div>
                    {r.status !== "CLOSED" && (
                      <Button variant="outline" size="sm" onClick={() => setUpdateDialogId(r.id)}>
                        Update
                      </Button>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* New Request Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Maintenance Request</DialogTitle>
            <DialogDescription>Describe the issue and assign it to a unit.</DialogDescription>
          </DialogHeader>
          <form onSubmit={createRequest} className="space-y-4">
            <Field label="Unit">
              <Select value={form.unitId} onValueChange={(v) => setForm({ ...form, unitId: v })}>
                <SelectTrigger><SelectValue placeholder="Select a unit" /></SelectTrigger>
                <SelectContent>
                  {units.map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.property.name} · Unit {u.unitNumber}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <Field label="Title">
              <Input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Brief description of issue" required />
            </Field>
            <Field label="Description">
              <textarea
                className="flex min-h-[80px] w-full rounded-md border border-gray-300 bg-white px-3 py-2 text-sm placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Detailed description of the problem..."
                required
              />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Priority">
                <Select value={form.priority} onValueChange={(v) => setForm({ ...form, priority: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["LOW", "MEDIUM", "HIGH", "EMERGENCY"].map((p) => (
                      <SelectItem key={p} value={p}>{p}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Category">
                <Select value={form.category} onValueChange={(v) => setForm({ ...form, category: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <Field label="Notes (optional)">
              <Input value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-3 pt-2">
              <DialogClose asChild><Button variant="outline" type="button">Cancel</Button></DialogClose>
              <Button type="submit" disabled={saving || !form.unitId}>{saving ? "Saving..." : "Submit Request"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Update Status Dialog */}
      <Dialog open={!!updateDialogId} onOpenChange={() => setUpdateDialogId(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Update Status</DialogTitle>
            <DialogDescription className="font-medium text-gray-900">{selectedRequest?.title}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            {["OPEN", "IN_PROGRESS", "RESOLVED", "CLOSED"].map((s) => (
              <button
                key={s}
                onClick={() => selectedRequest && updateStatus(selectedRequest.id, s)}
                disabled={saving || selectedRequest?.status === s}
                className={`flex w-full items-center gap-3 rounded-lg border px-4 py-3 text-left text-sm font-medium transition-colors
                  ${selectedRequest?.status === s
                    ? "border-blue-200 bg-blue-50 text-blue-700"
                    : "border-gray-200 bg-white text-gray-700 hover:border-blue-200 hover:bg-blue-50"
                  } disabled:opacity-50`}
              >
                {statusIcon[s]}
                {s.replace("_", " ")}
                {selectedRequest?.status === s && <span className="ml-auto text-xs text-blue-500">Current</span>}
              </button>
            ))}
          </div>
          <div className="flex justify-end pt-2">
            <DialogClose asChild><Button variant="outline">Close</Button></DialogClose>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function SummaryChip({ label, count, color, icon }: { label: string; count: number; color: string; icon?: React.ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium ${color}`}>
      {icon}{count} {label}
    </span>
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
