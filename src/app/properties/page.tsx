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
import { Building2, Plus, MapPin, Home, Search } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

type Unit = { id: string; unitNumber: string; status: string; rent: number };
type Property = {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  zip: string;
  type: string;
  description?: string;
  units: Unit[];
};

const typeColors: Record<string, "info" | "success" | "warning"> = {
  RESIDENTIAL: "info",
  COMMERCIAL: "success",
  MIXED_USE: "warning",
};

const typeLabel: Record<string, string> = {
  RESIDENTIAL: "Residential",
  COMMERCIAL: "Commercial",
  MIXED_USE: "Mixed Use",
};

export default function PropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [unitDialogOpen, setUnitDialogOpen] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  const [form, setForm] = useState({ name: "", address: "", city: "", state: "", zip: "", type: "RESIDENTIAL", description: "" });
  const [unitForm, setUnitForm] = useState({ unitNumber: "", bedrooms: "1", bathrooms: "1", sqft: "", rent: "" });
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    const res = await fetch("/api/properties");
    const data = await res.json();
    setProperties(data);
    setLoading(false);
  }

  useEffect(() => { load(); }, []);

  async function createProperty(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    await fetch("/api/properties", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
    setSaving(false);
    setDialogOpen(false);
    setForm({ name: "", address: "", city: "", state: "", zip: "", type: "RESIDENTIAL", description: "" });
    load();
  }

  async function createUnit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProperty) return;
    setSaving(true);
    await fetch("/api/units", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...unitForm, propertyId: selectedProperty.id }),
    });
    setSaving(false);
    setUnitDialogOpen(false);
    setUnitForm({ unitNumber: "", bedrooms: "1", bathrooms: "1", sqft: "", rent: "" });
    load();
  }

  const filtered = properties.filter((p) =>
    `${p.name} ${p.address} ${p.city}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Properties & Units"
        description="Manage your portfolio of properties and units."
        action={
          <Button onClick={() => setDialogOpen(true)}>
            <Plus className="h-4 w-4" /> Add Property
          </Button>
        }
      />

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
        <Input
          placeholder="Search properties..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="pl-9"
        />
      </div>

      {loading ? (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {[...Array(3)].map((_, i) => (
            <Card key={i}><CardContent className="p-6"><div className="h-32 animate-pulse rounded-lg bg-gray-100" /></CardContent></Card>
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-gray-400">
          <Building2 className="mb-3 h-12 w-12" />
          <p className="text-lg font-medium">No properties found</p>
          <p className="text-sm">Add your first property to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((p) => {
            const occupied = p.units.filter((u) => u.status === "OCCUPIED").length;
            const vacant = p.units.filter((u) => u.status === "VACANT").length;
            const monthlyRent = p.units
              .filter((u) => u.status === "OCCUPIED")
              .reduce((s, u) => s + u.rent, 0);

            return (
              <Card key={p.id} className="hover:shadow-md transition-shadow">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
                      <Building2 className="h-5 w-5 text-blue-600" />
                    </div>
                    <Badge variant={typeColors[p.type] ?? "default"}>{typeLabel[p.type] ?? p.type}</Badge>
                  </div>
                  <div className="mt-4">
                    <h3 className="font-semibold text-gray-900">{p.name}</h3>
                    <p className="mt-1 flex items-center gap-1 text-sm text-gray-500">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      {p.address}, {p.city}, {p.state} {p.zip}
                    </p>
                  </div>
                  <div className="mt-4 grid grid-cols-3 gap-3">
                    <Stat label="Units" value={String(p.units.length)} />
                    <Stat label="Occupied" value={String(occupied)} />
                    <Stat label="Vacant" value={String(vacant)} color={vacant > 0 ? "text-amber-600" : "text-gray-900"} />
                  </div>
                  <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-4">
                    <div>
                      <p className="text-xs text-gray-400">Monthly Income</p>
                      <p className="text-sm font-semibold text-gray-900">{formatCurrency(monthlyRent)}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => { setSelectedProperty(p); setUnitDialogOpen(true); }}
                    >
                      <Home className="h-3.5 w-3.5" /> Add Unit
                    </Button>
                  </div>

                  {/* Units list */}
                  {p.units.length > 0 && (
                    <div className="mt-4 space-y-2">
                      <p className="text-xs font-medium uppercase tracking-wide text-gray-400">Units</p>
                      <div className="divide-y divide-gray-50 rounded-lg border border-gray-100">
                        {p.units.slice(0, 4).map((u) => (
                          <div key={u.id} className="flex items-center justify-between px-3 py-2">
                            <span className="text-sm text-gray-700">Unit {u.unitNumber}</span>
                            <div className="flex items-center gap-2">
                              <span className="text-xs text-gray-500">{formatCurrency(u.rent)}/mo</span>
                              <Badge
                                variant={u.status === "OCCUPIED" ? "success" : u.status === "VACANT" ? "warning" : "error"}
                              >
                                {u.status}
                              </Badge>
                            </div>
                          </div>
                        ))}
                        {p.units.length > 4 && (
                          <div className="px-3 py-2 text-center text-xs text-gray-400">
                            +{p.units.length - 4} more units
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Add Property Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Property</DialogTitle>
            <DialogDescription>Enter the details for your new property.</DialogDescription>
          </DialogHeader>
          <form onSubmit={createProperty} className="space-y-4">
            <Field label="Property Name">
              <Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
            </Field>
            <Field label="Address">
              <Input value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} required />
            </Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="City">
                <Input value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} required />
              </Field>
              <Field label="State">
                <Input value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} maxLength={2} required />
              </Field>
              <Field label="ZIP">
                <Input value={form.zip} onChange={(e) => setForm({ ...form, zip: e.target.value })} required />
              </Field>
            </div>
            <Field label="Type">
              <Select value={form.type} onValueChange={(v) => setForm({ ...form, type: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="RESIDENTIAL">Residential</SelectItem>
                  <SelectItem value="COMMERCIAL">Commercial</SelectItem>
                  <SelectItem value="MIXED_USE">Mixed Use</SelectItem>
                </SelectContent>
              </Select>
            </Field>
            <Field label="Description (optional)">
              <Input value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            <div className="flex justify-end gap-3 pt-2">
              <DialogClose asChild><Button variant="outline" type="button">Cancel</Button></DialogClose>
              <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Add Property"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Add Unit Dialog */}
      <Dialog open={unitDialogOpen} onOpenChange={setUnitDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Unit to {selectedProperty?.name}</DialogTitle>
            <DialogDescription>Enter the unit details below.</DialogDescription>
          </DialogHeader>
          <form onSubmit={createUnit} className="space-y-4">
            <Field label="Unit Number">
              <Input value={unitForm.unitNumber} onChange={(e) => setUnitForm({ ...unitForm, unitNumber: e.target.value })} placeholder="e.g. 101, A, Suite 200" required />
            </Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Bedrooms">
                <Select value={unitForm.bedrooms} onValueChange={(v) => setUnitForm({ ...unitForm, bedrooms: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["0","1","2","3","4","5"].map((n) => <SelectItem key={n} value={n}>{n === "0" ? "Studio" : `${n} BR`}</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
              <Field label="Bathrooms">
                <Select value={unitForm.bathrooms} onValueChange={(v) => setUnitForm({ ...unitForm, bathrooms: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {["1","1.5","2","2.5","3"].map((n) => <SelectItem key={n} value={n}>{n} BA</SelectItem>)}
                  </SelectContent>
                </Select>
              </Field>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Square Feet">
                <Input type="number" value={unitForm.sqft} onChange={(e) => setUnitForm({ ...unitForm, sqft: e.target.value })} required />
              </Field>
              <Field label="Monthly Rent ($)">
                <Input type="number" value={unitForm.rent} onChange={(e) => setUnitForm({ ...unitForm, rent: e.target.value })} required />
              </Field>
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <DialogClose asChild><Button variant="outline" type="button">Cancel</Button></DialogClose>
              <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Add Unit"}</Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Stat({ label, value, color = "text-gray-900" }: { label: string; value: string; color?: string }) {
  return (
    <div className="rounded-lg bg-gray-50 px-3 py-2 text-center">
      <p className={`text-lg font-bold ${color}`}>{value}</p>
      <p className="text-xs text-gray-400">{label}</p>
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
