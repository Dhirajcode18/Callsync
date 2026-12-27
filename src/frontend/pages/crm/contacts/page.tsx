"use client";

import React, { useMemo, useState } from "react";
import {useClientSession} from "@/lib/auth/client-session";
import {
  CheckCircle2,
  FileSpreadsheet,
  Phone,
  Plus,
  Search,
  Upload,
} from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card, CardHeader, Modal } from "@/components/ui/primitives";
import { formatRelativeTime } from "@/lib/utils";

const SAMPLE_CSV = `Name,Mobile,EmailAddress,Organization
Devika Bose,+919820099001,devika@lumos.in,Lumos Cloud
Pranav Shetty,+919820099002,pranav@krypton.io,Krypton Pay
Aarav Sharma,+919820010001,aarav.sharma@example.com,Apex FinTech`;

export default function ContactsPage() {
  const manager=useClientSession()?.role==="manager";
  const {
    contacts,
    agents,
    segments,
    importLogs,
    addContact,
    bulkImportContacts,
    openCustomer360,
    startSoftphoneCall,
    showToast,
  } = useRevOSStore();

  const [search, setSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [csvOpen, setCsvOpen] = useState(false);

  // Add Contact state
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");

  // 3-Step CSV Importer state
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [fileName, setFileName] = useState("sample_contacts.csv");
  const [csvHeaders, setCsvHeaders] = useState<string[]>([]);
  const [csvRows, setCsvRows] = useState<string[][]>([]);
  const [colMap, setColMap] = useState({ full_name: 0, phone: 1, email: 2, company: 3 });
  const [duplicateMode, setDuplicateMode] = useState<"skip" | "update">("skip");
  const [importSummary, setImportSummary] = useState<{
    inserted: number;
    updated: number;
    skipped: number;
  } | null>(null);

  const filteredContacts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return contacts;
    return contacts.filter(
      (c) =>
        c.full_name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        (c.company || "").toLowerCase().includes(q) ||
        (c.email || "").toLowerCase().includes(q)
    );
  }, [contacts, search]);

  const parseCsvText = (text: string, name: string) => {
    const lines = text
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return;
    const headers = lines[0].split(",").map((h) => h.trim());
    const rows = lines.slice(1).map((line) => line.split(",").map((c) => c.trim()));
    setFileName(name);
    setCsvHeaders(headers);
    setCsvRows(rows);
    setColMap({
      full_name: 0,
      phone: Math.min(1, headers.length - 1),
      email: Math.min(2, headers.length - 1),
      company: Math.min(3, headers.length - 1),
    });
    setImportSummary(null);
    setStep(2);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => parseCsvText(String(reader.result || ""), file.name);
    reader.readAsText(file);
  };

  const handleExecuteImport = () => {
    const mapped = csvRows.map((row) => ({
      full_name: row[colMap.full_name] || "",
      phone: row[colMap.phone] || "",
      email: row[colMap.email] || "",
      company: row[colMap.company] || "",
    }));
    const res = bulkImportContacts(mapped, duplicateMode, fileName);
    setImportSummary(res);
    setStep(3);
    showToast(`Imported ${res.inserted} new, ${res.updated} updated contacts`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            {manager ? "Team contacts" : "Contacts & Bulk CSV Importer"}
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            {manager ? "Contacts owned by your team or linked to team activity." : "Search contacts or import a CSV file."}
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {!manager && <Button
            variant="outline"
            onClick={() => {
              setStep(1);
              setImportSummary(null);
              setCsvOpen(true);
            }}
          >
            <Upload className="h-4 w-4" />
            Bulk CSV Import
          </Button>}
          <Button onClick={() => setAddOpen(true)}>
            <Plus className="h-4 w-4" />
            Add Contact
          </Button>
        </div>
      </div>

      {/* Contact Directory */}
      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-5 py-3.5">
          <div className="relative w-full max-w-sm">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter by name, phone, company, or email..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 py-1.5 text-xs focus:bg-white focus:outline-none"
            />
          </div>
          <Badge tone="indigo">{filteredContacts.length} Contacts</Badge>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
              <tr>
                <th className="px-4 py-2.5">Contact</th>
                <th className="px-4 py-2.5">Phone</th>
                <th className="px-4 py-2.5">Company</th>
                <th className="px-4 py-2.5">Segment</th>
                <th className="px-4 py-2.5">Owner</th>
                <th className="px-4 py-2.5">Type</th>
                <th className="px-4 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredContacts.map((c) => {
                const seg = segments.find((s) => s.id === c.segment_id);
                const owner = agents.find((a) => a.id === c.owner_id);
                return (
                  <tr key={c.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <button
                        onClick={() => openCustomer360(c.id)}
                        className="font-semibold text-indigo-600 hover:underline cursor-pointer"
                      >
                        {c.full_name}
                      </button>
                      <p className="text-[11px] text-slate-400">{c.email || "—"}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">{c.phone}</td>
                    <td className="px-4 py-3 text-slate-700">{c.company || "—"}</td>
                    <td className="px-4 py-3">
                      {seg ? <Badge tone="slate">{seg.name}</Badge> : "—"}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{owner?.full_name || "Unassigned"}</td>
                    <td className="px-4 py-3">
                      <Badge tone={c.is_customer ? "emerald" : "sky"}>
                        {c.is_customer ? "Customer" : "Prospect"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => startSoftphoneCall(c.phone, c.id, c.full_name)}
                        >
                          <Phone className="h-3 w-3" />
                          Call
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => openCustomer360(c.id)}>
                          360°
                        </Button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Import History Audit Log */}
      {!manager && <Card className="overflow-hidden">
        <CardHeader
          title="CSV Import History Audit Log"
          subtitle="Tracks uploaded filenames, inserted/updated rows, and skipped duplicates"
        />
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-[11px] uppercase text-slate-500">
            <tr>
              <th className="px-4 py-2.5">File Name</th>
              <th className="px-4 py-2.5">Uploaded By</th>
              <th className="px-4 py-2.5">Total Rows</th>
              <th className="px-4 py-2.5">Success</th>
              <th className="px-4 py-2.5">Failed / Skipped</th>
              <th className="px-4 py-2.5">Timestamp</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {importLogs.map((log) => {
              const uploader = agents.find((a) => a.id === log.uploaded_by);
              return (
                <tr key={log.id}>
                  <td className="px-4 py-3 font-medium flex items-center gap-2">
                    <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
                    {log.file_name}
                  </td>
                  <td className="px-4 py-3 text-slate-600">{uploader?.full_name || "Admin"}</td>
                  <td className="px-4 py-3">{log.total_rows}</td>
                  <td className="px-4 py-3 text-emerald-700 font-semibold">{log.success_rows}</td>
                  <td className="px-4 py-3 text-amber-700">{log.failed_rows}</td>
                  <td className="px-4 py-3 text-slate-500">{formatRelativeTime(log.created_at)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Card>}

      {/* Add Single Contact Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add New Contact">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!fullName.trim() || !phone.trim()) return;
            addContact({
              segment_id: segments[0]?.id || null,
              owner_id: agents[0]?.id || null,
              full_name: fullName.trim(),
              phone: phone.trim(),
              email: email.trim() || null,
              company: company.trim() || null,
              is_customer: false,
              tags: ["manual"],
              custom_fields: {},
            });
            setFullName("");
            setPhone("");
            setEmail("");
            setCompany("");
            setAddOpen(false);
            showToast("Contact added");
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Full Name</label>
            <input
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Phone (with Country Code)</label>
            <input
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+919820012345"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">Company</label>
              <input
                value={company}
                onChange={(e) => setCompany(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Contact</Button>
          </div>
        </form>
      </Modal>

      {/* 3-Step Bulk CSV Importer Modal */}
      <Modal
        open={csvOpen}
        onClose={() => setCsvOpen(false)}
        title="3-Step Bulk CSV Contact Importer"
        subtitle={`Step ${step} of 3: ${step === 1 ? "Upload CSV" : step === 2 ? "Map Columns & Duplicate Rule" : "Import Complete"}`}
        maxWidth="max-w-xl"
      >
        {step === 1 && (
          <div className="space-y-4">
            <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-8 text-center cursor-pointer hover:border-indigo-400">
              <Upload className="h-7 w-7 text-indigo-600 mb-2" />
              <p className="text-xs font-semibold text-slate-800">
                Click to choose a .CSV file from your computer
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                First row should contain column headers
              </p>
              <input type="file" accept=".csv,text/csv" onChange={handleFileChange} className="hidden" />
            </label>
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-3">
              <div className="text-xs text-slate-600">
                Don&apos;t have a CSV handy? Load a 3-row demo CSV with 1 duplicate phone.
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => parseCsvText(SAMPLE_CSV, "demo_saas_leads.csv")}
              >
                Load Sample CSV
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="rounded-lg bg-indigo-50 px-3 py-2 text-xs text-indigo-800">
              Loaded <strong>{fileName}</strong> ({csvRows.length} rows detected)
            </div>

            <div className="grid grid-cols-2 gap-3">
              {(["full_name", "phone", "email", "company"] as const).map((field) => (
                <div key={field}>
                  <label className="block text-xs font-medium text-slate-700 mb-1 capitalize">
                    Map {field.replace("_", " ")}
                  </label>
                  <select
                    value={colMap[field]}
                    onChange={(e) => setColMap({ ...colMap, [field]: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                  >
                    {csvHeaders.map((h, idx) => (
                      <option key={h + idx} value={idx}>
                        Col {idx + 1}: {h}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Duplicate Detection Rule (by Phone)
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setDuplicateMode("skip")}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                    duplicateMode === "skip"
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  Skip Duplicate Rows
                </button>
                <button
                  type="button"
                  onClick={() => setDuplicateMode("update")}
                  className={`rounded-lg border px-3 py-2 text-xs font-medium cursor-pointer ${
                    duplicateMode === "update"
                      ? "border-indigo-600 bg-indigo-50 text-indigo-700"
                      : "border-slate-200 text-slate-600"
                  }`}
                >
                  Update Existing Contacts
                </button>
              </div>
            </div>

            <div className="flex justify-between pt-2">
              <Button variant="outline" onClick={() => setStep(1)}>
                Back
              </Button>
              <Button onClick={handleExecuteImport}>Run Import ({csvRows.length} rows)</Button>
            </div>
          </div>
        )}

        {step === 3 && importSummary && (
          <div className="space-y-4 text-center py-4">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-600" />
            <h4 className="text-base font-semibold text-slate-900">Import Completed</h4>
            <div className="grid grid-cols-3 gap-3 text-xs">
              <div className="rounded-lg bg-emerald-50 p-3">
                <p className="text-lg font-bold text-emerald-700">{importSummary.inserted}</p>
                <p className="text-emerald-700">Inserted</p>
              </div>
              <div className="rounded-lg bg-sky-50 p-3">
                <p className="text-lg font-bold text-sky-700">{importSummary.updated}</p>
                <p className="text-sky-700">Updated</p>
              </div>
              <div className="rounded-lg bg-amber-50 p-3">
                <p className="text-lg font-bold text-amber-700">{importSummary.skipped}</p>
                <p className="text-amber-700">Skipped</p>
              </div>
            </div>
            <Button className="w-full" onClick={() => setCsvOpen(false)}>
              Done
            </Button>
          </div>
        )}
      </Modal>
    </div>
  );
}
