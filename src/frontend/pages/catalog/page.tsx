"use client";
import {useClientSession} from "@/lib/auth/client-session";

import React, { useMemo, useState } from "react";
import {
  FileText,
  Package,
  Plus,
  Printer,
  Search,
  Tag,
  Trash2,
} from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card, CardHeader, Modal } from "@/components/ui/primitives";
import { formatCurrency } from "@/lib/utils";

export default function CatalogAndQuotationsPage() {
  const manager=useClientSession()?.role==="manager";
  const {
    organization,
    products,
    productCategories,
    manufacturers,
    brands,
    quotationTemplates,
    contacts,
    addProduct,
    addProductCategory,
    addManufacturer,
    addBrand,
    addQuotationTemplate,
    addTimelineNote,
    showToast,
  } = useRevOSStore();

  const [tab, setTab] = useState<"products" | "quotations">("products");

  // Products filtering + add modal
  const [search, setSearch] = useState("");
  const [filterCat, setFilterCat] = useState("all");
  const [filterBrand, setFilterBrand] = useState("all");
  const [filterMfg, setFilterMfg] = useState("all");
  const [addOpen, setAddOpen] = useState(false);

  const [name, setName] = useState("");
  const [sku, setSku] = useState("");
  const [category, setCategory] = useState(productCategories[0]?.name || "Software");
  const [manufacturer, setManufacturer] = useState(
    manufacturers[0]?.name || "Acme Cloud Systems"
  );
  const [brand, setBrand] = useState(brands[0]?.name || "CallSync Core");
  const [price, setPrice] = useState("25000");
  const [description, setDescription] = useState("");

  // Quick inline tag creator (Category / Brand / Manufacturer)
  const [tagOpen, setTagOpen] = useState(false);
  const [tagKind, setTagKind] = useState<"category" | "brand" | "manufacturer">("category");
  const [tagName, setTagName] = useState("");

  // Quotations Builder + Header/Footer Customizer
  const [quoteContactId, setQuoteContactId] = useState(contacts[0]?.id || "");
  const [selectedTplId, setSelectedTplId] = useState(quotationTemplates[0]?.id || "");
  const selectedTpl =
    quotationTemplates.find((q) => q.id === selectedTplId) || quotationTemplates[0];
  const [quoteHeader, setQuoteHeader] = useState(
    selectedTpl?.header_text || "COMMERCIAL QUOTATION — CALLSYNC"
  );
  const [quoteFooter, setQuoteFooter] = useState(
    selectedTpl?.footer_text || "Valid for 14 days • 18% GST extra • Net 15 terms"
  );
  const [newTplName, setNewTplName] = useState("");
  const [quoteItems, setQuoteItems] = useState<Array<{ productId: string; qty: number }>>([
    { productId: products[0]?.id || "", qty: 1 },
  ]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return products.filter((p) => {
      if (filterCat !== "all" && p.category !== filterCat) return false;
      if (filterBrand !== "all" && p.brand !== filterBrand) return false;
      if (filterMfg !== "all" && p.manufacturer !== filterMfg) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.brand.toLowerCase().includes(q) ||
        p.manufacturer.toLowerCase().includes(q)
      );
    });
  }, [products, search, filterCat, filterBrand, filterMfg]);

  const quoteContact = contacts.find((c) => c.id === quoteContactId) ?? contacts[0];

  const quoteLines = useMemo(
    () =>
      quoteItems
        .map((qi) => {
          const prod = products.find((p) => p.id === (qi.productId || products[0]?.id));
          return prod ? { ...qi, prod, lineTotal: prod.price * qi.qty } : null;
        })
        .filter((x): x is NonNullable<typeof x> => Boolean(x)),
    [quoteItems, products]
  );

  const subtotal = quoteLines.reduce((s, l) => s + l.lineTotal, 0);
  const gst = Math.round(subtotal * 18) / 100;
  const grandTotal = subtotal + gst;

  const ready = Boolean(quoteContact && quoteLines.length && quoteLines.length === quoteItems.length);
  const [exporting, setExporting] = useState(false);

  async function downloadQuote() {
    if (!ready || !quoteContact || exporting) return;
    setExporting(true);
    try {
      const { buildQuotePdf } = await import("./quote-pdf");
      const response = await fetch("/callsync.png");
      if (!response.ok) throw new Error("Logo unavailable");
      const pdf = buildQuotePdf({
        organization: organization.name,
        header: quoteHeader,
        customer: quoteContact.full_name,
        details: [quoteContact.company, quoteContact.phone].filter(Boolean).join(" | "),
        lines: quoteLines,
        subtotal, gst, grandTotal, footer: quoteFooter,
      }, new Uint8Array(await response.arrayBuffer()));
      pdf.save("CallSync-quotation.pdf");
    } catch {
      showToast("Could not export the quote. Please try again or use Print.");
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Product Catalog &amp; Quotations
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            One unified catalog with Category, Brand &amp; Manufacturer filters plus interactive Quotations &amp; Header/Footer templates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-zinc-200/80 bg-white p-1 dark:border-zinc-800 dark:bg-[#111215]">
            <button
              onClick={() => setTab("products")}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                tab === "products"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-600 dark:text-zinc-300"
              }`}
            >
              <Package className="h-3.5 w-3.5" />
              Products ({products.length})
            </button>
            <button
              onClick={() => setTab("quotations")}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                tab === "quotations"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-600 dark:text-zinc-300"
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              Quotations &amp; Letterheads
            </button>
          </div>

          {!manager && <><Button size="sm" variant="outline" onClick={() => setTagOpen(true)}>
            <Tag className="h-3.5 w-3.5" />
            Manage Tags
          </Button>
          <Button size="sm" onClick={() => setAddOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Add Product
          </Button></>}
        </div>
      </div>

      {/* TAB 1: PRODUCTS WITH CATEGORY / BRAND / MANUFACTURER TAGS & FILTERS */}
      {tab === "products" && (
        <div className="space-y-4">
          <Card className="p-4 flex flex-wrap items-center gap-3">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search products, SKU, brand, manufacturer..."
                className="w-full rounded-lg border border-zinc-200/80 bg-white pl-8 pr-3 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>

            <select
              value={filterCat}
              onChange={(e) => setFilterCat(e.target.value)}
              className="rounded-lg border border-zinc-200/80 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
            >
              <option value="all">All Categories ({productCategories.length})</option>
              {productCategories.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>

            <select
              value={filterBrand}
              onChange={(e) => setFilterBrand(e.target.value)}
              className="rounded-lg border border-zinc-200/80 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
            >
              <option value="all">All Brands ({brands.length})</option>
              {brands.map((b) => (
                <option key={b.id} value={b.name}>
                  {b.name}
                </option>
              ))}
            </select>

            <select
              value={filterMfg}
              onChange={(e) => setFilterMfg(e.target.value)}
              className="rounded-lg border border-zinc-200/80 bg-white px-2.5 py-1.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
            >
              <option value="all">All Manufacturers ({manufacturers.length})</option>
              {manufacturers.map((m) => (
                <option key={m.id} value={m.name}>
                  {m.name}
                </option>
              ))}
            </select>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader
              title={`Catalog Items (${filteredProducts.length})`}
              subtitle="Filterable by Category, Brand, and Manufacturer"
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500 dark:bg-zinc-900">
                  <tr>
                    <th className="px-4 py-2.5">Product / SKU</th>
                    <th className="px-4 py-2.5">Category</th>
                    <th className="px-4 py-2.5">Brand</th>
                    <th className="px-4 py-2.5">Manufacturer</th>
                    <th className="px-4 py-2.5">Description</th>
                    <th className="px-4 py-2.5 text-right">Unit Price</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {filteredProducts.map((p) => (
                    <tr key={p.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{p.name}</p>
                        <p className="font-mono text-[11px] text-zinc-400">{p.sku}</p>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone="indigo">{p.category}</Badge>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone="emerald">{p.brand}</Badge>
                      </td>
                      <td className="px-4 py-3 text-zinc-600 dark:text-zinc-300">
                        {p.manufacturer}
                      </td>
                      <td className="px-4 py-3 text-zinc-500 max-w-xs truncate">
                        {p.description}
                      </td>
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

      {/* TAB 2: QUOTATIONS + HEADER/FOOTER SETTINGS */}
      {tab === "quotations" && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <Card className="no-print lg:col-span-5 p-5 space-y-4">
            <h3 className="text-sm font-semibold">Quotation Header, Footer &amp; Line Items</h3>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium mb-1">Preset Letterhead</label>
                <select
                  value={selectedTplId}
                  onChange={(e) => {
                    setSelectedTplId(e.target.value);
                    const found = quotationTemplates.find((q) => q.id === e.target.value);
                    if (found) {
                      setQuoteHeader(found.header_text);
                      setQuoteFooter(found.footer_text);
                    }
                  }}
                  className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  {quotationTemplates.map((qt) => (
                    <option key={qt.id} value={qt.id}>
                      {qt.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-medium mb-1">Custom Header Text</label>
                <input
                  value={quoteHeader}
                  onChange={(e) => setQuoteHeader(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
                />
              </div>

              <div>
                <label className="block font-medium mb-1">Custom Footer &amp; Terms</label>
                <textarea
                  rows={2}
                  value={quoteFooter}
                  onChange={(e) => setQuoteFooter(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
                />
              </div>

              <div className="flex gap-2">
                <input
                  value={newTplName}
                  onChange={(e) => setNewTplName(e.target.value)}
                  placeholder="Save as template name..."
                  className="flex-1 rounded-lg border border-zinc-200/80 px-3 py-1.5 dark:border-zinc-800 dark:bg-zinc-900"
                />
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    if (!newTplName.trim()) return;
                    addQuotationTemplate({
                      name: newTplName.trim(),
                      header_text: quoteHeader,
                      footer_text: quoteFooter,
                      accent_color: "#4F46E5",
                      is_default: false,
                    });
                    setNewTplName("");
                    showToast("Saved letterhead template");
                  }}
                >
                  Save Template
                </Button>
              </div>

              <div className="border-t border-zinc-100 pt-3 dark:border-zinc-800">
                <label className="block font-medium mb-1">Customer</label>
                <select
                  value={quoteContact?.id ?? ""}
                  onChange={(e) => setQuoteContactId(e.target.value)}
                  className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  {contacts.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.full_name} ({c.company || c.phone})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium">Line Items</span>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      setQuoteItems((prev) => [
                        ...prev,
                        { productId: products[0]?.id || "", qty: 1 },
                      ])
                    }
                  >
                    + Add Line
                  </Button>
                </div>
                {quoteItems.map((qi, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <select
                      value={qi.productId || products[0]?.id || ""}
                      onChange={(e) =>
                        setQuoteItems((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, productId: e.target.value } : item
                          )
                        )
                      }
                      className="flex-1 rounded-lg border border-zinc-200/80 px-2 py-1.5 dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      {products.map((p) => (
                        <option key={p.id} value={p.id}>
                          {p.name} ({formatCurrency(p.price)})
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      min={1}
                      value={qi.qty}
                      onChange={(e) =>
                        setQuoteItems((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, qty: Math.max(1, Number(e.target.value)) } : item
                          )
                        )
                      }
                      className="w-16 rounded-lg border border-zinc-200/80 px-2 py-1.5 font-mono dark:border-zinc-800 dark:bg-zinc-900"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setQuoteItems((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="rounded p-1 text-zinc-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </Card>

          {/* Live Quotation Document Preview */}
          <Card className="lg:col-span-7 p-6 space-y-5">
            <div className="border-b-2 border-indigo-600 pb-4 flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                  <img src="/callsync.png" alt="" className="mr-2 inline-block h-8 w-8" />
                  CallSync &middot; {organization.name}
                  <span className="mt-2 block">{quoteHeader}</span>
                </p>
                <h2 className="text-lg font-bold mt-1">
                  Quotation for {quoteContact?.full_name || "Customer"}
                </h2>
                <p className="text-xs text-zinc-500">
                  {quoteContact?.company} • {quoteContact?.phone}
                </p>
              </div>
              <div className="no-print flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={!ready}
                  onClick={() => {
                    if (quoteContact) {
                      addTimelineNote(
                        quoteContact.id,
                        "quote",
                        `Prepared quotation (${quoteLines.length} items) — ${formatCurrency(grandTotal)}`
                      );
                      showToast("Quotation saved to Customer 360° timeline");
                    }
                  }}
                >
                  Save to Timeline
                </Button>
                <Button size="sm" disabled={!ready || exporting} onClick={downloadQuote}>
                  {exporting ? "Exporting..." : "Download PDF"}
                </Button>
                <Button size="sm" variant="outline" disabled={!ready} onClick={() => window.print()}>
                  <Printer className="h-3.5 w-3.5" />
                  Print
                </Button>
              </div>
            </div>

            <table className="w-full text-left text-xs">
              <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500 dark:bg-zinc-900">
                <tr>
                  <th className="px-3 py-2">Item</th>
                  <th className="px-3 py-2">Qty</th>
                  <th className="px-3 py-2 text-right">Unit</th>
                  <th className="px-3 py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {quoteLines.map((l, idx) => (
                  <tr key={idx}>
                    <td className="px-3 py-2.5 font-medium">{l.prod.name}</td>
                    <td className="px-3 py-2.5 font-mono">{l.qty}</td>
                    <td className="px-3 py-2.5 text-right font-mono">
                      {formatCurrency(l.prod.price)}
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono font-semibold">
                      {formatCurrency(l.lineTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            <div className="flex flex-col items-end space-y-1 text-xs border-t border-zinc-100 pt-3 dark:border-zinc-800">
              <p>Subtotal: <strong className="font-mono">{formatCurrency(subtotal)}</strong></p>
              <p>GST (18%): <strong className="font-mono">{formatCurrency(gst)}</strong></p>
              <p className="text-sm font-bold text-indigo-600">
                Grand Total: <span className="font-mono">{formatCurrency(grandTotal)}</span>
              </p>
            </div>

            <div className="rounded-lg bg-zinc-50 p-3 text-[11px] text-zinc-500 dark:bg-zinc-900">
              {quoteFooter}
            </div>
          </Card>
        </div>
      )}

      {/* Add Product Modal */}
      <Modal open={addOpen} onClose={() => setAddOpen(false)} title="Add Catalog Product">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim()) return;
            addProduct({
              name: name.trim(),
              sku: sku.trim() || `CS-${Date.now().toString(36).toUpperCase()}`,
              category,
              manufacturer,
              brand,
              price: Number(price) || 0,
              description: description.trim() || `${brand} • ${category}`,
              is_active: true,
            });
            setName("");
            setSku("");
            setDescription("");
            setAddOpen(false);
            showToast("Product added to catalog");
          }}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Product Name</label>
              <input
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">SKU</label>
              <input
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                placeholder="CS-ENT-01"
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 font-mono dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2">
            <div>
              <label className="block font-medium mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-2 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              >
                {productCategories.map((c) => (
                  <option key={c.id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Brand</label>
              <select
                value={brand}
                onChange={(e) => setBrand(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-2 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              >
                {brands.map((b) => (
                  <option key={b.id} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Manufacturer</label>
              <select
                value={manufacturer}
                onChange={(e) => setManufacturer(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-2 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              >
                {manufacturers.map((m) => (
                  <option key={m.id} value={m.name}>
                    {m.name}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Price (INR)</label>
              <input
                type="number"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 font-mono dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Description</label>
              <input
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setAddOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Product</Button>
          </div>
        </form>
      </Modal>

      {/* Inline Category / Brand / Manufacturer Tag Manager Modal */}
      <Modal
        open={tagOpen}
        onClose={() => setTagOpen(false)}
        title="Add Category, Brand, or Manufacturer Tag"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!tagName.trim()) return;
            if (tagKind === "category") {
              addProductCategory({ name: tagName.trim(), description: "Catalog category" });
            } else if (tagKind === "brand") {
              addBrand({ name: tagName.trim(), loyalty_score: 90, lead_count: 0 });
            } else {
              addManufacturer({
                name: tagName.trim(),
                contact_email: "supply@partner.io",
                country: "India",
                website: "https://partner.io",
              });
            }
            setTagName("");
            setTagOpen(false);
            showToast(`Added ${tagKind}: ${tagName.trim()}`);
          }}
          className="space-y-3 text-xs"
        >
          <div>
            <label className="block font-medium mb-1">Tag Type</label>
            <select
              value={tagKind}
              onChange={(e) => setTagKind(e.target.value as typeof tagKind)}
              className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <option value="category">Product Category</option>
              <option value="brand">Brand</option>
              <option value="manufacturer">Manufacturer / Vendor</option>
            </select>
          </div>
          <div>
            <label className="block font-medium mb-1">Name</label>
            <input
              required
              value={tagName}
              onChange={(e) => setTagName(e.target.value)}
              className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setTagOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Add Tag</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
