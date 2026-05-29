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
import { Users, Plus, Search, Mail, Phone, MapPin, FileText } from "lucide-react";
import { formatCurrency, formatDate } from "@/lib/utils";

type Lease = {
  id: string;
  status: string;
  rentAmount: number;
  startDate: string;
  endDate: string;
  unit: {
    unitNumber: string;
    property: { name: string; city: string };
  };
};

type Tenant = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateOfBirth?: string;
  leases: Lease[];
};

type Unit = { id: string; unitNumber: string; property: { name: string } };

const leaseStatusVariant = {
  ACTIVE: "success",
  EXPIRED: "default",
  TERMINATED: "error",
  PENDING: "warning",
} as const;

export default function TenantsPage() {
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [units, setUnits] = useState<Unit[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [tenantDialog, setTenantDialog] = useState(false);
  const [leaseDialog, setLeaseDialog] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [saving, setSaving] = useState(false);

  const [tenantForm, setTenantForm] = useState({
    firstName: "", lastName: "", email: "", phone: "", dateOfBirth: "",
  });
  const [leaseForm, setLeaseForm] = useState({
    unitId: "", startDate: "", endDate: "", rentAmount: "", depositAmount: "", notes: "",
  });

  async function load() {
    setLoading(true);
    const [tRes, uRes] = await Promise.all([
      fetch("/api/tenants"),
      fetch("/api/units"),
    ]);
    setTenants(await tRes.json());
    setUnits(await uRes.json());
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function createTenant(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await fetch("/api/tenants", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(tenantForm) });
    setSaving(false);
    setTenantDialog(false);
    setTenantForm({ firstName: "", lastName: "", email: "", phone: "", dateOfBirth: "" });
    load();
  }

  async function createLease(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedTenant) return;
    setSaving(true);
    await fetch("/api/leases", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...leaseForm, tenantId: selectedTenant.id }),
    });
    setSaving(false);
    setLeaseDialog(false);
    setLeaseForm({ unitId: "", startDate: "", endDate: "", rentAmount: "", depositAmount: "", notes: "" });
    load();
  }

  const filtered = tenants.filter((t) =>
    `${t.firstName} ${t.lastName} ${t.email}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tenants & Leases"
        description="Manage tenants and their lease agreements."
        action={
          <Button onClick={() => setTenantDialog(true)}>
            <Plus className="h-4 w-4" /> Add Tenant
          </Button>
        }
      />

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input
          placeholder="Search tenants..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {[...Array(4)].map((_, i) => (
            <Card key={i}><CardContent className="p-5"><div className="h-20 animate-pulse rounded bg-gray-100" /></CardContent></Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Users className="mb-3 h-12 w-12" />
          <p className="text-lg font-medium">No tenants found</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => {
            const activeLease = t.leases.find((l) => l.status === "ACTIVE");
            return (
              <Card key={t.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-5">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="flex items-start gap-4">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-100 text-sm font-semibold text-violet-700">
                        {t.firstName[0]}{t.lastName[0]}
                      </div>
                      <div>
                        <h3 className="font-semibold text-gray-900">{t.firstName} {t.lastName}</h3>
                        <div className="mt-1 flex flex-wrap gap-3 text-sm text-gray-500">
                          <span className="flex items-center gap-1"><Mail className="h-3.5 w-3.5" />{t.email}</span>
                          <span className="flex items-center gap-1"><Phone className="h-3.5 w-3.5" />{t.phone}</span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => { setSelectedTenant(t); setLeaseDialog(true); }}
                      >
                        <FileText className="h-3.5 w-3.5" /> New Lease
                      </Button>
                    </div>
                  </div>

                  {t.leases.length > 0 && (
                    <div className="mt-4 space-y-2">
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Leases</p>
                      <div className="divide-y divide-gray-50 rounded-lg border border-gray-100">
                        {t.leases.map((l) => (
                          <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5">
                            <div className="flex items-center gap-2">
                              <MapPin className="h-3.5 w-3.5 text-gray-400" />
                              <span className="text-sm text-gray-700">
                                {l.unit.property.name} · Unit {l.unit.unitNumber}
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="text-sm font-medium text-gray-900">{formatCurrency(l.rentAmount)}/mo</span>
                              <span className="text-xs text-gray-400">
                                {formatDate(l.startDate)} – {formatDate(l.endDate)}
                              </span>
                              <Badge variant={leaseStatusVariant[l.status as keyof typeof leaseStatusVariant] ?? "default"}>
                                {l.status}
                              </Badge>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {!activeLease && t.leases.length === 0 && (
                    <p className="mt-3 text-xs text-gray-400">No leases — click New Lease to assign a unit.</p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Tenant Dialog */}
      <Dialog open={tenantDialog} onOpenChange={setTenantDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Tenant</DialogTitle>
            <DialogDescription>Enter the tenant's contact information.</DialogDescription>
          </DialogHeader>
          <form onSubmit={createTenant} className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="First Name">
                <Input value={tenantForm.firstName} onChange={(e) => setTenantForm({ ...tenantForm, firstName: e.target.value })} required />
              </Field>
              <Field label="Last Name">
                <Input value={tenantForm.lastName} onChange={(e) => setTenantForm({ ...tenantForm, lastName: e.target.value })} required />
              </Field>
            </div>
            <Field label="Email">
              <Input type="email" value={tenantForm.email} onChange={(e) => setTenantForm({ ...tenantForm, email: e.target.value })} required />
            </Field>
            <Field label="Phone">
              <Input value={tenantForm.phone} onChange={(e) => setTenantForm({ ...tenantForm, phone: e.target.value })} required />
            </Field>
            <Field label="Date of Birth (optional)">
              <Input type="date" value={tenantForm.dateOfBirth} onChange={(e) => setTenantForm({ ...tenantForm, dateOfBirth: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-3 pt-2">
              <DialogClose asChild><Button variant="outline" type="button">Cancel</Button></DialogClose>
              <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Add Tenant"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* New Lease Dialog */}
      <Dialog open={leaseDialog} onOpenChange={setLeaseDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New Lease for {selectedTenant?.firstName} {selectedTenant?.lastName}</DialogTitle>
            <DialogDescription>Assign a unit and set lease terms.</DialogDescription>
          </DialogHeader>
          <form onSubmit={createLease} className="space-y-4">
            <Field label="Unit">
              <Select value={leaseForm.unitId} onValueChange={(v) => setLeaseForm({ ...leaseForm, unitId: v })}>
                <SelectTrigger><SelectValue placeholder="Select a unit" /></SelectTrigger>
                <SelectContent>
                  {units.filter((u) => (u as unknown as { status: string }).status === "VACANT").map((u) => (
                    <SelectItem key={u.id} value={u.id}>
                      {u.property.name} · Unit {u.unitNumber}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Start Date">
                <Input type="date" value={leaseForm.startDate} onChange={(e) => setLeaseForm({ ...leaseForm, startDate: e.target.value })} required />
              </Field>
              <Field label="End Date">
                <Input type="date" value={leaseForm.endDate} onChange={(e) => setLeaseForm({ ...leaseForm, endDate: e.target.value })} required />
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Monthly Rent ($)">
                <Input type="number" value={leaseForm.rentAmount} onChange={(e) => setLeaseForm({ ...leaseForm, rentAmount: e.target.value })} required />
              </Field>
              <Field label="Security Deposit ($)">
                <Input type="number" value={leaseForm.depositAmount} onChange={(e) => setLeaseForm({ ...leaseForm, depositAmount: e.target.value })} required />
              </Field>
            </div>
            <Field label="Notes (optional)">
              <Input value={leaseForm.notes} onChange={(e) => setLeaseForm({ ...leaseForm, notes: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-3 pt-2">
              <DialogClose asChild><Button variant="outline" type="button">Cancel</Button></DialogClose>
              <Button type="submit" disabled={saving || !leaseForm.unitId}>{saving ? "Saving..." : "Create Lease"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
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
