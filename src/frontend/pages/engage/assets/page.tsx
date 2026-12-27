"use client";

import React, { useState } from "react";
import { Link } from "react-router-dom";
import { ExternalLink, Globe, Image as ImageIcon, Plus, Share2, Sparkles } from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { Badge, Button, Card, Modal } from "@/components/ui/primitives";

export default function DigitalAssetsPage() {
  const { digitalAssets, addDigitalAsset, showToast } = useRevOSStore();
  const [lpOpen, setLpOpen] = useState(false);
  const [socialOpen, setSocialOpen] = useState(false);

  const [lpName, setLpName] = useState("");
  const [lpSlug, setLpSlug] = useState("");
  const [lpHeadline, setLpHeadline] = useState("");

  const [postName, setPostName] = useState("");
  const [postCaption, setPostCaption] = useState("");
  const [postSchedule, setPostSchedule] = useState("2026-12-08T10:00");

  const landingPages = digitalAssets.filter((a) => a.asset_type === "landing_page");
  const socialAndMedia = digitalAssets.filter((a) => a.asset_type !== "landing_page");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900">
            Social Publisher & Digital Assets
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Schedule Facebook & Instagram posts, manage creatives, and publish live Lead Capture Landing Pages.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" onClick={() => setSocialOpen(true)}>
            <Share2 className="h-4 w-4" />
            Schedule Social Post
          </Button>
          <Button onClick={() => setLpOpen(true)}>
            <Plus className="h-4 w-4" />
            Build Landing Page
          </Button>
        </div>
      </div>

      {/* Published Landing Pages */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
          No-Code Lead Capture Landing Pages (/p/[slug])
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {landingPages.map((lp) => (
            <Card key={lp.id} className="p-5 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-indigo-50 p-2 text-indigo-600">
                    <Globe className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">{lp.name}</h3>
                    <p className="font-mono text-[11px] text-indigo-600">/p/{lp.slug}</p>
                  </div>
                </div>
                <Badge tone="emerald">Published</Badge>
              </div>
              <p className="text-xs text-slate-600">{lp.page_schema_json?.headline}</p>
              <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                <span className="text-xs text-slate-500">
                  Submissions: <strong>{lp.page_schema_json?.submissions || 0}</strong>
                </span>
                <Link
                  to={`/p/${lp.slug}`}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Open Live Page
                  <ExternalLink className="h-3 w-3" />
                </Link>
              </div>
            </Card>
          ))}
        </div>
      </div>

      {/* Social Posts & Media Library */}
      <div>
        <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
          Social Schedule & Creative Library
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {socialAndMedia.map((asset) => (
            <Card key={asset.id} className="p-4 space-y-2.5">
              <div className="flex items-center justify-between">
                <Badge tone={asset.asset_type === "ad_creative" ? "violet" : "sky"}>
                  {asset.asset_type === "ad_creative" ? "Social Post" : "Media Asset"}
                </Badge>
                {asset.page_schema_json?.platform && (
                  <span className="text-[11px] text-slate-500">{asset.page_schema_json.platform}</span>
                )}
              </div>
              <h4 className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
                {asset.asset_type === "ad_creative" ? (
                  <Sparkles className="h-3.5 w-3.5 text-violet-600" />
                ) : (
                  <ImageIcon className="h-3.5 w-3.5 text-sky-600" />
                )}
                {asset.name}
              </h4>
              <p className="text-xs text-slate-600">
                {asset.page_schema_json?.caption || asset.file_url}
              </p>
            </Card>
          ))}
        </div>
      </div>

      {/* Landing Page Builder Modal */}
      <Modal open={lpOpen} onClose={() => setLpOpen(false)} title="Publish Lead Capture Landing Page">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!lpName.trim() || !lpSlug.trim()) return;
            addDigitalAsset({
              asset_type: "landing_page",
              name: lpName.trim(),
              slug: lpSlug.trim().toLowerCase().replace(/[^a-z0-9-]/g, "-"),
              page_schema_json: {
                headline: lpHeadline.trim() || lpName.trim(),
                subheadline: "Submit your details and our advisor will connect in under 30 seconds.",
                ctaText: "Request Callback",
                accentColor: "#4F46E5",
                fields: ["full_name", "phone", "email", "company"],
                submissions: 0,
              },
            });
            setLpName("");
            setLpSlug("");
            setLpHeadline("");
            setLpOpen(false);
            showToast("Landing page published!");
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Page Title</label>
            <input
              required
              value={lpName}
              onChange={(e) => setLpName(e.target.value)}
              placeholder="Q1 Webinar Registration"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">URL Slug (/p/[slug])</label>
            <input
              required
              value={lpSlug}
              onChange={(e) => setLpSlug(e.target.value)}
              placeholder="webinar-2027"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Hero Headline</label>
            <input
              value={lpHeadline}
              onChange={(e) => setLpHeadline(e.target.value)}
              placeholder="Scale Your Revenue Team 3x Faster"
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setLpOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Publish Page</Button>
          </div>
        </form>
      </Modal>

      {/* Social Post Scheduler Modal */}
      <Modal open={socialOpen} onClose={() => setSocialOpen(false)} title="Schedule Facebook & Instagram Post">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!postName.trim()) return;
            addDigitalAsset({
              asset_type: "ad_creative",
              name: postName.trim(),
              page_schema_json: {
                platform: "Facebook & Instagram",
                scheduledFor: postSchedule,
                caption: postCaption,
              },
            });
            setPostName("");
            setPostCaption("");
            setSocialOpen(false);
            showToast("Social post scheduled");
          }}
          className="space-y-3"
        >
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Post Title</label>
            <input
              required
              value={postName}
              onChange={(e) => setPostName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Caption</label>
            <textarea
              rows={3}
              value={postCaption}
              onChange={(e) => setPostCaption(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">Publish At</label>
            <input
              type="datetime-local"
              value={postSchedule}
              onChange={(e) => setPostSchedule(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setSocialOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Schedule Post</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
