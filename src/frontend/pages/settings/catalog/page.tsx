"use client";

import React, { useState } from "react";
import { Link } from "react-router-dom";
import {
  ArrowDown,
  ArrowUp,
  Award,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  FileText,
  GitMerge,
  Globe2,
  Layers,
  Package,
  Plus,
  Trash2,
} from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card, CardHeader, Modal } from "@/components/ui/primitives";
import { formatCurrency, formatRelativeTime } from "@/lib/utils";
import type { MasterListType } from "@/types/revos";

type CatalogTab =
  | "stages"
  | "sources"
  | "catalog"
  | "letterheads"
  | "master_lists"
  | "imports";

const LIST_LABELS: Array<{ type: MasterListType; title: string }> = [
  { type: "tags", title: "1. Custom Tags" },
  { type: "call_dispositions", title: "2. Call Dispositions" },
  { type: "break_hold_reasons", title: "3. Agent Break / Hold Reasons" },
  { type: "issue_types", title: "4. Ticket Issue Types" },
  { type: "customer_statuses", title: "5. Customer Statuses" },
  { type: "task_types", title: "6. Task Types" },
  { type: "quotation_statuses", title: "7. Quotation Statuses" },
];

export default function PipelineCatalogMasterListsPage() {
  const {
    leadStages,
    userGroups,
    leadSources,
    products,
    productCategories,
    manufacturers,
    brands,
    quotationTemplates,
    masterLists,
    importLogs,
    addLeadStage,
    updateLeadStageConfig,
    reorderLeadStages,
    addLeadSource,
    toggleLeadSource,
    addProduct,
    addProductCategory,
    addManufacturer,
    addBrand,
    addQuotationTemplate,
    addMasterListItem,
    deleteMasterListItem,
    bulkImportContacts,
    showToast,
  } = useRevOSStore();

  const [tab, setTab] = useState<CatalogTab>("stages");

  // Stage form
  const [stageOpen, setStageOpen] = useState(false);
  const [stgName, setStgName] = useState("");
  const [stgColor, setStgColor] = useState("#4F46E5");
  const [stgStatusType, setStgStatusType] = useState<"open" | "won" | "lost">("open");
  const [stgGroupId, setStgGroupId] = useState(userGroups[0]?.id || "");
  const [stgTags, setStgTags] = useState("priority, outbound");

  // Source form
  const [srcName, setSrcName] = useState("");
  const [srcType, setSrcType] = useState("organic");
  const [srcRoi, setSrcRoi] = useState("300000");
  const [srcRule, setSrcRule] = useState("Assign to available SDR & send WhatsApp welcome");

  // Product / Catalog quick forms
  const [prodName, setProdName] = useState("");
  const [prodPrice, setProdPrice] = useState("45000");
  const [prodCat, setProdCat] = useState("Software");
  const [prodBrand, setProdBrand] = useState(brands[0]?.name || "CallSync Core");
  const [prodMfg, setProdMfg] = useState(manufacturers[0]?.name || "Acme Cloud Systems");
  const [prodFeatures, setProdFeatures] = useState("Cloud Telephony, WhatsApp API, AI Insights");
  const [catName, setCatName] = useState("");
  const [mfgName, setMfgName] = useState("");
  const [brandName, setBrandName] = useState("");

  // Letterhead form
  const [qtName, setQtName] = useState("");
  const [qtHeader, setQtHeader] = useState("PROPOSAL & QUOTATION — CALLSYNC ENTERPRISE");
  const [qtFooter, setQtFooter] = useState("Valid 14 days • 18% GST extra • Net 15 payment terms");

  // Master list quick add
  const [activeList, setActiveList] = useState<MasterListType>("tags");
  const [mlLabel, setMlLabel] = useState("");
  const [mlColor, setMlColor] = useState("#4F46E5");

  // Quick CSV paste import
  const [csvText, setCsvText] = useState(
    "Name,Phone,Email,Company\nRiya Sharma,+919820055111,riya@northstar.in,Northstar Tech\nKabir Jain,+919820055112,kabir@aurum.io,Aurum Logistics"
  );

  const sortedStages = leadStages.slice().sort((a, b) => a.sort_order - b.sort_order);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Pipeline, Catalog, Master Lists &amp; Imports
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Unified admin hub for Lead Stages, Lead Sources, 4-level Product Catalog, Quotation Letterheads, 7 Master Lists, and Import History.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl border border-zinc-200/80 bg-white p-1 dark:border-zinc-800 dark:bg-[#111215]">
          {(
            [
              { id: "stages", label: "Lead Stages", icon: GitMerge },
              { id: "sources", label: "Lead Sources", icon: Globe2 },
              { id: "catalog", label: "Products & Brands", icon: Package },
              { id: "letterheads", label: "Quote Letterheads", icon: FileText },
              { id: "master_lists", label: "7 Master Lists", icon: Layers },
              { id: "imports", label: "Imports & History", icon: FileSpreadsheet },
            ] as const
          ).map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                onClick={() => setTab(t.id)}
                className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold cursor-pointer ${
                  tab === t.id
                    ? "bg-indigo-600 text-white"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 1. LEAD STAGES */}
      {tab === "stages" && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <Button onClick={() => setStageOpen(true)}>
              <Plus className="h-4 w-4" />
              Add Lead Stage
            </Button>
          </div>
          <Card className="overflow-hidden">
            <CardHeader
              title="Pipeline Stages (Order, Color, Status Type, User Groups & Tags)"
              subtitle="Reorder stages to control Kanban columns and webhook initial assignment"
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500 dark:bg-zinc-900">
                  <tr>
                    <th className="px-4 py-2.5">Order</th>
                    <th className="px-4 py-2.5">Stage Name &amp; Color</th>
                    <th className="px-4 py-2.5">Status Type</th>
                    <th className="px-4 py-2.5">Assigned User Group</th>
                    <th className="px-4 py-2.5">Tags</th>
                    <th className="px-4 py-2.5 text-right">Reorder</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {sortedStages.map((st, idx) => (
                    <tr key={st.id}>
                      <td className="px-4 py-3 font-mono font-semibold">#{st.sort_order}</td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <input
                            type="color"
                            value={st.color}
                            onChange={(e) => {
                              updateLeadStageConfig(st.id, { color: e.target.value });
                              showToast(`Updated color for ${st.name}`);
                            }}
                            className="h-6 w-6 rounded border-0 bg-transparent cursor-pointer"
                          />
                          <span className="font-semibold">{st.name}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={st.status_type || (st.is_closed_won ? "won" : "open")}
                          onChange={(e) => {
                            const val = e.target.value as "open" | "won" | "lost";
                            updateLeadStageConfig(st.id, {
                              status_type: val,
                              is_closed_won: val === "won",
                            });
                            showToast(`Updated status type for ${st.name}`);
                          }}
                          className="rounded-lg border border-zinc-200/80 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                        >
                          <option value="open">Open Pipeline</option>
                          <option value="won">Closed Won</option>
                          <option value="lost">Closed Lost</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={st.assigned_group_ids?.[0] || ""}
                          onChange={(e) => {
                            updateLeadStageConfig(st.id, {
                              assigned_group_ids: e.target.value ? [e.target.value] : [],
                            });
                            showToast(`Assigned group for ${st.name}`);
                          }}
                          className="rounded-lg border border-zinc-200/80 bg-white px-2 py-1 text-xs dark:border-zinc-700 dark:bg-zinc-900"
                        >
                          <option value="">All Teams</option>
                          {userGroups.map((g) => (
                            <option key={g.id} value={g.id}>
                              {g.name}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-1">
                          {(st.tags || []).map((tag) => (
                            <Badge key={tag} tone="slate">
                              {tag}
                            </Badge>
                          ))}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex gap-1">
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={idx === 0}
                            onClick={() => reorderLeadStages(st.id, "up")}
                          >
                            <ArrowUp className="h-3 w-3" />
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={idx === sortedStages.length - 1}
                            onClick={() => reorderLeadStages(st.id, "down")}
                          >
                            <ArrowDown className="h-3 w-3" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* 2. LEAD SOURCES */}
      {tab === "sources" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-semibold">Add Lead Source</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!srcName.trim()) return;
                addLeadSource({
                  name: srcName.trim(),
                  channel_type: srcType,
                  roi_target: Number(srcRoi) || 0,
                  followup_rule: srcRule.trim(),
                  is_active: true,
                });
                setSrcName("");
                showToast("Lead source added");
              }}
              className="space-y-2.5 text-xs"
            >
              <input
                required
                value={srcName}
                onChange={(e) => setSrcName(e.target.value)}
                placeholder="Source name (e.g., Partner Webinar)"
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              />
              <select
                value={srcType}
                onChange={(e) => setSrcType(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <option value="organic">Organic / Website</option>
                <option value="paid_social">Social Media</option>
                <option value="email">Email Campaign</option>
                <option value="partner">Referrals</option>
                <option value="paid_ads">Paid Ads</option>
                <option value="marketplace">Marketplace</option>
              </select>
              <input
                type="number"
                value={srcRoi}
                onChange={(e) => setSrcRoi(e.target.value)}
                placeholder="Monthly ROI Target (INR)"
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 font-mono dark:border-zinc-800 dark:bg-zinc-900"
              />
              <textarea
                rows={2}
                value={srcRule}
                onChange={(e) => setSrcRule(e.target.value)}
                placeholder="Custom follow-up rule"
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              />
              <Button type="submit" className="w-full">
                Add Lead Source
              </Button>
            </form>
          </Card>

          <Card className="lg:col-span-2 overflow-hidden">
            <CardHeader
              title={`Configured Lead Sources (${leadSources.length})`}
              subtitle="Track ROI targets and automated follow-up SLA rules per source"
            />
            <div className="divide-y divide-zinc-100 text-xs dark:divide-zinc-800">
              {leadSources.map((src) => (
                <div key={src.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{src.name}</span>
                      <Badge tone="indigo">{src.channel_type}</Badge>
                      <Badge tone={src.is_active ? "emerald" : "slate"}>
                        {src.is_active ? "Active" : "Paused"}
                      </Badge>
                    </div>
                    <p className="text-[11px] text-zinc-500">
                      ROI Target: <strong>{formatCurrency(src.roi_target)}</strong> • Rule:{" "}
                      {src.followup_rule}
                    </p>
                  </div>
                  <Button size="sm" variant="outline" onClick={() => toggleLeadSource(src.id)}>
                    {src.is_active ? "Pause" : "Activate"}
                  </Button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* 3. PRODUCTS, CATEGORIES, MANUFACTURERS & BRANDS */}
      {tab === "catalog" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="p-4 space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Quick Add Product (With Features)
              </h3>
              <input
                value={prodName}
                onChange={(e) => setProdName(e.target.value)}
                placeholder="Product Name"
                className="w-full rounded-lg border border-zinc-200/80 px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  value={prodPrice}
                  onChange={(e) => setProdPrice(e.target.value)}
                  placeholder="Price"
                  className="rounded-lg border border-zinc-200/80 px-2.5 py-1.5 font-mono text-xs dark:border-zinc-800 dark:bg-zinc-900"
                />
                <select
                  value={prodCat}
                  onChange={(e) => setProdCat(e.target.value)}
                  className="rounded-lg border border-zinc-200/80 px-2 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                >
                  {productCategories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={prodMfg}
                  onChange={(e) => setProdMfg(e.target.value)}
                  className="rounded-lg border border-zinc-200/80 px-2 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                >
                  {manufacturers.map((m) => (
                    <option key={m.id} value={m.name}>
                      {m.name}
                    </option>
                  ))}
                </select>
                <select
                  value={prodBrand}
                  onChange={(e) => setProdBrand(e.target.value)}
                  className="rounded-lg border border-zinc-200/80 px-2 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                >
                  {brands.map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </div>
              <input
                value={prodFeatures}
                onChange={(e) => setProdFeatures(e.target.value)}
                placeholder="Features (comma-separated)"
                className="w-full rounded-lg border border-zinc-200/80 px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
              />
              <Button
                size="sm"
                className="w-full"
                onClick={() => {
                  if (!prodName.trim()) return;
                  addProduct({
                    name: prodName.trim(),
                    sku: `BX-${Date.now().toString(36).toUpperCase()}`,
                    category: prodCat,
                    manufacturer: prodMfg,
                    brand: prodBrand,
                    price: Number(prodPrice) || 0,
                    description: prodFeatures,
                    features: prodFeatures.split(",").map((f) => f.trim()).filter(Boolean),
                    loyalty_points: 100,
                    is_active: true,
                  });
                  setProdName("");
                  showToast("Product added to catalog");
                }}
              >
                Add Product
              </Button>
            </Card>

            <Card className="p-4 space-y-2.5">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                Categories &amp; Manufacturers ({productCategories.length} / {manufacturers.length})
              </h3>
              <div className="flex gap-1.5">
                <input
                  value={catName}
                  onChange={(e) => setCatName(e.target.value)}
                  placeholder="New Category"
                  className="flex-1 rounded-lg border border-zinc-200/80 px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                />
                <Button
                  size="sm"
                  onClick={() => {
                    if (!catName.trim()) return;
                    addProductCategory({ name: catName.trim(), description: "Custom category" });
                    setCatName("");
                    showToast("Category added");
                  }}
                >
                  + Cat
                </Button>
              </div>
              <div className="flex gap-1.5">
                <input
                  value={mfgName}
                  onChange={(e) => setMfgName(e.target.value)}
                  placeholder="New Manufacturer"
                  className="flex-1 rounded-lg border border-zinc-200/80 px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (!mfgName.trim()) return;
                    addManufacturer({
                      name: mfgName.trim(),
                      contact_email: "vendor@partner.io",
                      country: "India",
                      website: "https://partner.io",
                    });
                    setMfgName("");
                    showToast("Manufacturer added");
                  }}
                >
                  + Mfg
                </Button>
              </div>
              <div className="flex flex-wrap gap-1 pt-1">
                {productCategories.map((c) => (
                  <Badge key={c.id} tone="indigo">
                    {c.name}
                  </Badge>
                ))}
                {manufacturers.map((m) => (
                  <Badge key={m.id} tone="slate">
                    {m.name}
                  </Badge>
                ))}
              </div>
            </Card>

            <Card className="p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
                  Brands &amp; Loyalty Tracking ({brands.length})
                </h3>
                <Award className="h-4 w-4 text-amber-500" />
              </div>
              <div className="flex gap-1.5">
                <input
                  value={brandName}
                  onChange={(e) => setBrandName(e.target.value)}
                  placeholder="New Brand Name"
                  className="flex-1 rounded-lg border border-zinc-200/80 px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
                />
                <Button
                  size="sm"
                  onClick={() => {
                    if (!brandName.trim()) return;
                    addBrand({ name: brandName.trim(), loyalty_score: 90, lead_count: 1 });
                    setBrandName("");
                    showToast("Brand added");
                  }}
                >
                  + Brand
                </Button>
              </div>
              <div className="space-y-1.5 pt-1 text-xs">
                {brands.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between rounded-lg bg-zinc-50 px-2.5 py-1.5 dark:bg-zinc-900"
                  >
                    <span className="font-medium">{b.name}</span>
                    <span className="text-[11px] text-zinc-500">
                      Loyalty: <strong>{b.loyalty_score}</strong> • {b.lead_count} leads
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>

          <Card className="overflow-hidden">
            <CardHeader
              title={`Active Products (${products.length})`}
              action={
                <Link to="/catalog">
                  <Button size="sm" variant="outline">
                    Open Catalog &amp; Quote Builder
                  </Button>
                </Link>
              }
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500 dark:bg-zinc-900">
                  <tr>
                    <th className="px-4 py-2.5">Product / SKU</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5">Manufacturer / Brand</th>
                    <th className="px-4 py-2.5">Features / Description</th>
                    <th className="px-4 py-2.5 text-right">Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {products.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{p.name}</p>
                        <p className="font-mono text-[11px] text-zinc-400">{p.sku}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone="indigo">{p.category}</Badge>
                      </td>
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">
                        {p.manufacturer} / {p.brand}
                      </td>
                      <td className="px-4 py-3 text-zinc-500">{p.description}</td>
                      <td className="px-4 py-3 text-right font-mono font-semibold">
                        {formatCurrency(p.price)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}

      {/* 4. QUOTATION HEADER & FOOTER */}
      {tab === "letterheads" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="p-5 space-y-3">
            <h3 className="text-sm font-semibold">Create Quotation Header &amp; Footer Template</h3>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!qtName.trim()) return;
                addQuotationTemplate({
                  name: qtName.trim(),
                  header_text: qtHeader.trim(),
                  footer_text: qtFooter.trim(),
                  accent_color: "#4F46E5",
                  is_default: false,
                });
                setQtName("");
                showToast("Quotation letterhead saved");
              }}
              className="space-y-3 text-xs"
            >
              <input
                required
                value={qtName}
                onChange={(e) => setQtName(e.target.value)}
                placeholder="Template Name (e.g., GST Tax Invoice Header)"
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              />
              <textarea
                rows={2}
                value={qtHeader}
                onChange={(e) => setQtHeader(e.target.value)}
                placeholder="Header text"
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              />
              <textarea
                rows={2}
                value={qtFooter}
                onChange={(e) => setQtFooter(e.target.value)}
                placeholder="Footer terms & GSTIN"
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              />
              <Button type="submit">Save Letterhead Template</Button>
            </form>
          </Card>

          <div className="space-y-3">
            {quotationTemplates.map((qt) => (
              <Card key={qt.id} className="overflow-hidden">
                <div className="border-l-4 p-4 space-y-2" style={{ borderLeftColor: qt.accent_color }}>
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold">{qt.name}</span>
                    {qt.is_default && <Badge tone="emerald">Default</Badge>}
                  </div>
                  <div className="rounded-lg bg-zinc-50 p-2.5 text-[11px] dark:bg-zinc-900">
                    <p className="font-semibold text-zinc-700 dark:text-zinc-200">HEADER: {qt.header_text}</p>
                    <p className="text-zinc-500 mt-1">FOOTER: {qt.footer_text}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </div>
      )}

      {/* 5. 7 MASTER LISTS */}
      {tab === "master_lists" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <Card className="p-4 space-y-1.5">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 mb-2">
              7 Master Dropdown Lists
            </h3>
            {LIST_LABELS.map((l) => {
              const count = masterLists.filter((m) => m.list_type === l.type).length;
              return (
                <button
                  key={l.type}
                  onClick={() => setActiveList(l.type)}
                  className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-xs font-medium cursor-pointer ${
                    activeList === l.type
                      ? "bg-indigo-600 text-white"
                      : "hover:bg-zinc-100 text-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  }`}
                >
                  <span>{l.title}</span>
                  <span className="font-mono text-[11px]">{count}</span>
                </button>
              );
            })}
          </Card>

          <Card className="lg:col-span-2 p-5 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-indigo-600" />
                <h3 className="text-sm font-semibold">
                  {LIST_LABELS.find((l) => l.type === activeList)?.title}
                </h3>
              </div>
              <Link to="/settings/master-lists">
                <Button size="sm" variant="outline">
                  Open Dedicated Editor
                </Button>
              </Link>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!mlLabel.trim()) return;
                addMasterListItem(activeList, mlLabel.trim(), mlColor);
                setMlLabel("");
                showToast("Added master list option");
              }}
              className="flex gap-2"
            >
              <input
                value={mlLabel}
                onChange={(e) => setMlLabel(e.target.value)}
                placeholder="New dropdown option..."
                className="flex-1 rounded-lg border border-zinc-200/80 px-3 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
              />
              <input
                type="color"
                value={mlColor}
                onChange={(e) => setMlColor(e.target.value)}
                className="h-8 w-10 rounded border border-zinc-200 cursor-pointer"
              />
              <Button size="sm" type="submit">
                <Plus className="h-3.5 w-3.5" /> Add
              </Button>
            </form>

            <div className="divide-y divide-zinc-100 text-xs dark:divide-zinc-800">
              {masterLists
                .filter((m) => m.list_type === activeList)
                .map((item) => (
                  <div key={item.id} className="flex items-center justify-between py-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="h-3 w-3 rounded-full" style={{ background: item.color }} />
                      <span className="font-medium">{item.label}</span>
                    </div>
                    <button
                      onClick={() => deleteMasterListItem(item.id)}
                      className="rounded p-1 text-zinc-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
            </div>
          </Card>
        </div>
      )}

      {/* 6. CONTACT IMPORT & IMPORT HISTORY */}
      {tab === "imports" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <Card className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Quick CSV / Excel Bulk Importer</h3>
              <Link to="/crm/contacts">
                <Button size="sm" variant="outline">
                  Full 3-Step Mapper
                </Button>
              </Link>
            </div>
            <textarea
              rows={5}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              className="w-full rounded-lg border border-zinc-200/80 p-3 font-mono text-[11px] dark:border-zinc-800 dark:bg-zinc-900"
            />
            <Button
              size="sm"
              onClick={() => {
                const lines = csvText.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
                if (lines.length < 2) return;
                const parsedRows = lines.slice(1).map((line) => {
                  const [full_name = "", phone = "", email = "", company = ""] = line.split(",");
                  return { full_name: full_name.trim(), phone: phone.trim(), email: email.trim(), company: company.trim() };
                });
                const res = bulkImportContacts(parsedRows, "update", `admin_import_${Date.now()}.csv`);
                showToast(`Imported ${res.inserted} new, ${res.updated} updated`);
              }}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              Run Import &amp; Log Audit Entry
            </Button>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader
              title="Import History Audit Log"
              subtitle="Timestamp, file name, total rows, succeeded, failed & error details"
            />
            <div className="divide-y divide-zinc-100 text-xs dark:divide-zinc-800">
              {importLogs.map((log) => (
                <div key={log.id} className="p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="font-semibold">{log.file_name}</p>
                    <p className="text-[11px] text-zinc-500">
                      {formatRelativeTime(log.created_at)} • {log.total_rows} total rows
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone="emerald">{log.success_rows} succeeded</Badge>
                    <Badge tone={log.failed_rows > 0 ? "rose" : "slate"}>
                      {log.failed_rows} failed
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}

      {/* Add Lead Stage Modal */}
      <Modal open={stageOpen} onClose={() => setStageOpen(false)} title="Create Pipeline Lead Stage">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!stgName.trim()) return;
            addLeadStage({
              name: stgName.trim(),
              color: stgColor,
              sort_order: leadStages.length + 1,
              is_closed_won: stgStatusType === "won",
              status_type: stgStatusType,
              assigned_group_ids: stgGroupId ? [stgGroupId] : [],
              tags: stgTags.split(",").map((t) => t.trim()).filter(Boolean),
            });
            setStgName("");
            setStageOpen(false);
            showToast("Lead stage added to pipeline");
          }}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block font-medium mb-1">Stage Name</label>
              <input
                required
                value={stgName}
                onChange={(e) => setStgName(e.target.value)}
                placeholder="e.g., Proposal Review"
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Badge Color</label>
              <input
                type="color"
                value={stgColor}
                onChange={(e) => setStgColor(e.target.value)}
                className="h-9 w-full rounded-lg border border-zinc-200 cursor-pointer"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Status Type</label>
              <select
                value={stgStatusType}
                onChange={(e) => setStgStatusType(e.target.value as "open" | "won" | "lost")}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <option value="open">Open Pipeline</option>
                <option value="won">Closed Won</option>
                <option value="lost">Closed Lost</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Assigned User Group</label>
              <select
                value={stgGroupId}
                onChange={(e) => setStgGroupId(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <option value="">All Teams</option>
                {userGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="block font-medium mb-1">Default Tags (comma-separated)</label>
            <input
              value={stgTags}
              onChange={(e) => setStgTags(e.target.value)}
              className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setStageOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Stage</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
