"use client";

import React, { useMemo, useState } from "react";
import {
  Download,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
  UserCog,
  Users,
} from "lucide-react";
import { useRevOSStore } from "@/store/revos-store";
import { AgentStatusPill, Badge, Button, Card, CardHeader, Modal } from "@/components/ui/primitives";
import { downloadCsv } from "@/lib/utils";
import type { AgentRole, AgentUser, RoutingStrategy, StickyMode, UserGroup } from "@/types/revos";

const HOLD_MUSIC_OPTIONS = [
  "Calm Ambient Synth",
  "Corporate Acoustic Loop",
  "Classical Piano Waiting",
  "Bilingual Welcome + Soft Jazz",
];

export default function TeamAndRolesPage() {
  const {
    agents,
    userGroups,
    dids,
    inviteAgent,
    updateAgentProfile,
    updateAgentRole,
    toggleAgentActive,
    softDeleteAgent,
    restoreAgent,
    updateAgentDid,
    addUserGroup,
    updateUserGroupSettings,
    showToast,
  } = useRevOSStore();

  const [section, setSection] = useState<"users" | "groups">("users");
  const [stateTab, setStateTab] = useState<"active" | "inactive" | "deleted">("active");
  const [search, setSearch] = useState("");

  // Add / Edit User Modal state
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingAgentId, setEditingAgentId] = useState<string | null>(null);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [email, setEmail] = useState("");
  const [mobile, setMobile] = useState("+919810011099");
  const [role, setRole] = useState<AgentRole>("agent");
  const [did, setDid] = useState(dids[0]?.phone_number || "+918045681000");
  const [vpaSupported, setVpaSupported] = useState(true);
  const [vpaAutoAnswer, setVpaAutoAnswer] = useState(false);
  const [isActive, setIsActive] = useState(true);

  // Add / Edit User Group Modal state
  const [groupModalOpen, setGroupModalOpen] = useState(false);
  const [editingGroupId, setEditingGroupId] = useState<string | null>(null);
  const [grpName, setGrpName] = useState("");
  const [grpExt, setGrpExt] = useState("103");
  const [grpStrategy, setGrpStrategy] = useState<RoutingStrategy>("round_robin");
  const [grpSticky, setGrpSticky] = useState<StickyMode>("loosely_bind");
  const [grpRingTimeout, setGrpRingTimeout] = useState(25);
  const [grpAcwTimeout, setGrpAcwTimeout] = useState(30);
  const [grpWrapAround, setGrpWrapAround] = useState(15);
  const [grpMaxLen, setGrpMaxLen] = useState(25);
  const [grpHoldMusic, setGrpHoldMusic] = useState(HOLD_MUSIC_OPTIONS[0]);
  const [grpQueueSound, setGrpQueueSound] = useState(true);
  const [grpQueueNumberSound, setGrpQueueNumberSound] = useState(true);
  const [grpHoldTimeAnnounce, setGrpHoldTimeAnnounce] = useState(true);
  const [grpMemberIds, setGrpMemberIds] = useState<string[]>(agents.slice(0, 3).map((a) => a.id));


  const filteredAgents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return agents
      .filter((a) => {
        if (stateTab === "deleted") return Boolean(a.deleted_at);
        if (stateTab === "inactive") return !a.deleted_at && !a.is_active;
        return !a.deleted_at && a.is_active;
      })
      .filter((a) => {
        if (!q) return true;
        return (
          a.full_name.toLowerCase().includes(q) ||
          (a.username || "").toLowerCase().includes(q) ||
          a.email.toLowerCase().includes(q) ||
          (a.phone || "").toLowerCase().includes(q) ||
          (a.assigned_did || "").toLowerCase().includes(q)
        );
      });
  }, [agents, stateTab, search]);

  const openAddUserModal = () => {
    setEditingAgentId(null);
    setFullName("");
    setUsername("");
    setPassword("");
    setEmail("");
    setMobile("+919810011099");
    setRole("agent");
    setDid(dids[0]?.phone_number || "+918045681000");
    setVpaSupported(true);
    setVpaAutoAnswer(false);
    setIsActive(true);
    setUserModalOpen(true);
  };

  const openEditUserModal = (a: AgentUser) => {
    setEditingAgentId(a.id);
    setFullName(a.full_name);
    setUsername(a.username || a.email.split("@")[0]);
    setPassword("");
    setEmail(a.email);
    setMobile(a.phone || "");
    setRole(a.role);
    setDid(a.assigned_did || "");
    setVpaSupported(a.vpa_supported ?? true);
    setVpaAutoAnswer(Boolean(a.vpa_auto_answer));
    setIsActive(a.is_active);
    setUserModalOpen(true);
  };

  const openGroupModal = (grp?: UserGroup) => {
    if (grp) {
      setEditingGroupId(grp.id);
      setGrpName(grp.name);
      setGrpExt(grp.extension_number);
      setGrpStrategy(grp.routing_strategy);
      setGrpSticky(grp.sticky_mode);
      setGrpRingTimeout(grp.ring_timeout_sec);
      setGrpAcwTimeout(grp.acw_timeout_sec);
      setGrpWrapAround(grp.wrap_around_sec ?? 15);
      setGrpMaxLen(grp.max_queue_length ?? 25);
      setGrpHoldMusic(grp.hold_music_name || HOLD_MUSIC_OPTIONS[0]);
      setGrpQueueSound(grp.queue_number_sound ?? true);
      setGrpQueueNumberSound(grp.call_waiting_sound ?? true);
      setGrpHoldTimeAnnounce(grp.estimated_hold_time_announce ?? true);
      setGrpMemberIds(grp.member_ids);
    } else {
      setEditingGroupId(null);
      setGrpName("Account Managers");
      setGrpExt("103");
      setGrpStrategy("round_robin");
      setGrpSticky("strictly_bind");
      setGrpRingTimeout(25);
      setGrpAcwTimeout(30);
      setGrpWrapAround(15);
      setGrpMaxLen(25);
      setGrpHoldMusic(HOLD_MUSIC_OPTIONS[0]);
      setGrpQueueSound(true);
      setGrpQueueNumberSound(true);
      setGrpHoldTimeAnnounce(true);
      setGrpMemberIds(agents.slice(0, 3).map((a) => a.id));
    }
    setGroupModalOpen(true);
  };

  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim() || !email.trim()) return;
    const cleanUsername = (username.trim() || email.split("@")[0]).toLowerCase();
    const duplicateUsername = agents.find(
      (a) => a.id !== editingAgentId && (a.username || "").toLowerCase() === cleanUsername
    );
    if (duplicateUsername) {
      showToast(`Username "${cleanUsername}" is already in use`);
      return;
    }
    if (!editingAgentId && password.length < 8) {
      showToast("Strong password required (minimum 8 characters)");
      return;
    }

    if (editingAgentId) {
      updateAgentProfile(editingAgentId, {
        full_name: fullName.trim(),
        username: cleanUsername,
        email: email.trim(),
        phone: mobile.trim(),
        role,
        assigned_did: did.trim(),
        vpa_supported: vpaSupported,
        vpa_auto_answer: vpaAutoAnswer,
        is_active: isActive,
      });
      showToast(`Updated user profile for ${fullName.trim()}`);
    } else {
      inviteAgent({
        full_name: fullName.trim(),
        username: cleanUsername,
        email: email.trim(),
        phone: mobile.trim(),
        role,
        assigned_did: did.trim(),
        vpa_supported: vpaSupported,
        vpa_auto_answer: vpaAutoAnswer,
        is_active: isActive,
      });
      showToast(`Added team user ${fullName.trim()} (@${cleanUsername})`);
    }
    setUserModalOpen(false);
  };

  const handleExportUsers = () => {
    downloadCsv(
      "callsync_users_export.csv",
      agents.map((a) => ({
        full_name: a.full_name,
        username: a.username || "",
        email: a.email,
        mobile: a.phone || "",
        role: a.role,
        status: a.status,
        assigned_did: a.assigned_did || "",
        vpa_supported: a.vpa_supported ? "Yes" : "No",
        vpa_auto_answer: a.vpa_auto_answer ? "Yes" : "No",
        hybrid_vpn_mobile: a.hybrid_vpn_mobile ? "Yes" : "No",
        state: a.deleted_at ? "Deleted" : a.is_active ? "Active" : "Inactive",
      }))
    );
    showToast("Exported users list to CSV/Excel");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Users, Roles &amp; User Groups (RBAC)
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Manage workspace users, unique usernames, VPA &amp; DID assignments, Active/Inactive/Deleted rosters, and ACD User Groups &amp; Queues.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-zinc-200/80 bg-white p-1 dark:border-zinc-800 dark:bg-[#111215]">
            <button
              onClick={() => setSection("users")}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                section === "users"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-600 dark:text-zinc-300"
              }`}
            >
              <UserCog className="h-3.5 w-3.5" />
              Users ({agents.length})
            </button>
            <button
              onClick={() => setSection("groups")}
              className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                section === "groups"
                  ? "bg-indigo-600 text-white"
                  : "text-zinc-600 dark:text-zinc-300"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              User Groups &amp; Queues ({userGroups.length})
            </button>
          </div>

          <Button variant="outline" onClick={handleExportUsers}>
            <Download className="h-4 w-4" />
            Export Excel/CSV
          </Button>
          {section === "users" ? (
            <Button onClick={openAddUserModal}>
              <Plus className="h-4 w-4" />
              Add User
            </Button>
          ) : (
            <Button onClick={() => openGroupModal()}>
              <Plus className="h-4 w-4" />
              New User Group
            </Button>
          )}
        </div>
      </div>

      {section === "users" && (
        <>
          {/* Filter Tabs + Search Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-1.5">
              {(["active", "inactive", "deleted"] as const).map((t) => {
                const count =
                  t === "deleted"
                    ? agents.filter((a) => Boolean(a.deleted_at)).length
                    : t === "inactive"
                      ? agents.filter((a) => !a.deleted_at && !a.is_active).length
                      : agents.filter((a) => !a.deleted_at && a.is_active).length;
                return (
                  <button
                    key={t}
                    onClick={() => setStateTab(t)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold capitalize cursor-pointer ${
                      stateTab === t
                        ? "border-indigo-600 bg-indigo-600 text-white"
                        : "border-zinc-200/80 bg-white text-zinc-600 dark:border-zinc-800 dark:bg-[#111215] dark:text-zinc-300"
                    }`}
                  >
                    {t} ({count})
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-zinc-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, username, email, mobile, DID..."
                className="w-full rounded-lg border border-zinc-200/80 bg-white pl-8 pr-3 py-1.5 text-xs dark:border-zinc-800 dark:bg-[#111215]"
              />
            </div>
          </div>

          <Card className="overflow-hidden">
            <CardHeader
              title={`Workspace Members — ${stateTab.toUpperCase()} (${filteredAgents.length})`}
              action={<UserCog className="h-4 w-4 text-indigo-600" />}
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-zinc-50 text-[11px] uppercase text-zinc-500 dark:bg-zinc-900">
                  <tr>
                    <th className="px-4 py-2.5">Member &amp; Username</th>
                    <th className="px-4 py-2.5">Mobile / VPA</th>
                    <th className="px-4 py-2.5">Role</th>
                    <th className="px-4 py-2.5">Assigned DID</th>
                    <th className="px-4 py-2.5">Live Status</th>
                    <th className="px-4 py-2.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                  {filteredAgents.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold">{a.full_name}</p>
                        <p className="text-[11px] text-zinc-400">
                          @{a.username || a.email.split("@")[0]} • {a.email}
                        </p>
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-mono text-[11px]">{a.phone || "—"}</p>
                        <Badge tone={a.vpa_supported !== false ? "emerald" : "slate"}>
                          {a.vpa_supported !== false ? "VPA Enabled" : "No VPA"}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <select
                          value={a.role}
                          onChange={(e) => {
                            updateAgentRole(a.id, e.target.value as AgentRole);
                            showToast(`Updated ${a.full_name}'s role`);
                          }}
                          className="rounded-lg border border-zinc-200/80 bg-white px-2.5 py-1 text-xs font-medium dark:border-zinc-700 dark:bg-zinc-900"
                        >
                          <option value="super_admin">super_admin</option>
                          <option value="manager">manager</option>
                          <option value="agent">agent</option>
                        </select>
                      </td>
                      <td className="px-4 py-3">
                        <input
                          value={a.assigned_did || ""}
                          onChange={(e) => updateAgentDid(a.id, e.target.value)}
                          className="w-36 rounded-lg border border-zinc-200/80 px-2 py-1 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-900"
                        />
                      </td>
                      <td className="px-4 py-3">
                        <AgentStatusPill status={a.status} breakReason={a.break_reason} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => openEditUserModal(a)}
                          >
                            <Pencil className="h-3 w-3" /> Edit
                          </Button>
                          {a.deleted_at ? (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => {
                                restoreAgent(a.id);
                                showToast(`Restored ${a.full_name}`);
                              }}
                            >
                              <RotateCcw className="h-3.5 w-3.5" /> Restore
                            </Button>
                          ) : (
                            <>
                              <Button
                                size="sm"
                                variant={a.is_active ? "outline" : "primary"}
                                onClick={() => {
                                  toggleAgentActive(a.id);
                                  showToast(`${a.full_name} marked ${a.is_active ? "inactive" : "active"}`);
                                }}
                              >
                                <UserCheck className="h-3.5 w-3.5" />
                                {a.is_active ? "Deactivate" : "Activate"}
                              </Button>
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => {
                                  softDeleteAgent(a.id);
                                  showToast(`Moved ${a.full_name} to Deleted`);
                                }}
                              >
                                <Trash2 className="h-3.5 w-3.5 text-rose-500" />
                              </Button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      {section === "groups" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {userGroups.map((grp) => (
            <Card key={grp.id} className="p-5 space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold">{grp.name}</h3>
                  <p className="text-xs text-zinc-500">
                    Ext #{grp.extension_number} • Sticky: <strong>{grp.sticky_mode}</strong> • Hold Music:{" "}
                    <strong>{grp.hold_music_name || "Calm Ambient Synth"}</strong>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone="indigo">{grp.routing_strategy}</Badge>
                  <Button size="sm" variant="outline" onClick={() => openGroupModal(grp)}>
                    <Pencil className="h-3 w-3" /> Edit
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-2 rounded-lg bg-zinc-50 p-3 text-xs dark:bg-zinc-900">
                <div>
                  <p className="text-zinc-400 text-[10px] uppercase">Ring Timeout</p>
                  <p className="font-mono font-semibold">{grp.ring_timeout_sec}s</p>
                </div>
                <div>
                  <p className="text-zinc-400 text-[10px] uppercase">ACW</p>
                  <p className="font-mono font-semibold">{grp.acw_timeout_sec}s</p>
                </div>
                <div>
                  <p className="text-zinc-400 text-[10px] uppercase">Wrap-Around</p>
                  <p className="font-mono font-semibold">{grp.wrap_around_sec ?? 15}s</p>
                </div>
                <div>
                  <p className="text-zinc-400 text-[10px] uppercase">Queue Len</p>
                  <p className="font-mono font-semibold">{grp.max_queue_length ?? 25}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5 text-[11px]">
                <Badge tone={grp.queue_number_sound ? "emerald" : "slate"}>
                  Queue Number Sound: {grp.queue_number_sound ? "ON" : "OFF"}
                </Badge>
                <Badge tone={grp.call_waiting_sound ? "emerald" : "slate"}>
                  Call Waiting Sound: {grp.call_waiting_sound ? "ON" : "OFF"}
                </Badge>
                <Badge tone={grp.estimated_hold_time_announce ? "emerald" : "slate"}>
                  Estimated Hold Time: {grp.estimated_hold_time_announce ? "ON" : "OFF"}
                </Badge>
              </div>

              <div className="text-xs text-zinc-500">
                Members ({grp.member_ids.length}):{" "}
                {grp.member_ids
                  .map((id) => agents.find((a) => a.id === id)?.full_name)
                  .filter(Boolean)
                  .join(", ") || "None"}
              </div>
            </Card>
          ))}
        </div>
      )}

      {/* Add / Edit User Modal */}
      <Modal
        open={userModalOpen}
        onClose={() => setUserModalOpen(false)}
        title={editingAgentId ? "Edit User Profile" : "Add New Team User"}
      >
        <form onSubmit={handleSaveUser} className="space-y-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Full Name</label>
              <input
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Unique Username</label>
              <input
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g., ananya.sales"
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 font-mono dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Work Email</label>
              <input
                required
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Mobile Number</label>
              <input
                value={mobile}
                onChange={(e) => setMobile(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 font-mono dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
          </div>

          {!editingAgentId && (
            <div>
              <label className="block font-medium mb-1">
                Password (min 8 chars, mixed characters recommended)
              </label>
              <input
                required
                type="password"
                minLength={8}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Role</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value as AgentRole)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <option value="super_admin">super_admin</option>
                <option value="manager">manager</option>
                <option value="agent">agent</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Assigned DID</label>
              <input
                value={did}
                onChange={(e) => setDid(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 font-mono dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 pt-1">
            <label className="flex items-center gap-2 rounded-lg border border-zinc-200/80 px-2.5 py-2 dark:border-zinc-800">
              <input
                type="checkbox"
                checked={vpaSupported}
                onChange={(e) => setVpaSupported(e.target.checked)}
              />
              <span>VPA Support</span>
            </label>
            <label className="flex items-center gap-2 rounded-lg border border-zinc-200/80 px-2.5 py-2 dark:border-zinc-800">
              <input
                type="checkbox"
                checked={vpaAutoAnswer}
                onChange={(e) => setVpaAutoAnswer(e.target.checked)}
              />
              <span>VPA Auto-Answer</span>
            </label>
            <label className="flex items-center gap-2 rounded-lg border border-zinc-200/80 px-2.5 py-2 dark:border-zinc-800">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              <span>Active User</span>
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setUserModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingAgentId ? "Save Changes" : "Create User"}</Button>
          </div>
        </form>
      </Modal>

      {/* Add / Edit User Group & Queue Modal */}
      <Modal
        open={groupModalOpen}
        onClose={() => setGroupModalOpen(false)}
        title={editingGroupId ? "Edit User Group & Queue" : "Create User Group & Queue"}
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!grpName.trim()) return;
            const payload = {
              name: grpName.trim(),
              extension_number: grpExt.trim(),
              routing_strategy: grpStrategy,
              sticky_mode: grpSticky,
              ring_timeout_sec: Number(grpRingTimeout) || 25,
              acw_timeout_sec: Number(grpAcwTimeout) || 30,
              wrap_around_sec: Number(grpWrapAround) || 15,
              max_queue_length: Number(grpMaxLen) || 25,
              hold_music_name: grpHoldMusic,
              queue_number_sound: grpQueueSound,
              call_waiting_sound: grpQueueNumberSound,
              estimated_hold_time_announce: grpHoldTimeAnnounce,
              feedback_ivr_enabled: true,
              member_ids: grpMemberIds,
            };
            if (editingGroupId) {
              updateUserGroupSettings(editingGroupId, payload);
              showToast(`Updated group ${payload.name}`);
            } else {
              addUserGroup(payload);
              showToast(`Created user group ${payload.name}`);
            }
            setGroupModalOpen(false);
          }}
          className="space-y-3 text-xs"
        >
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="block font-medium mb-1">Group / Pod Name</label>
              <input
                required
                value={grpName}
                onChange={(e) => setGrpName(e.target.value)}
                placeholder="e.g., Account Managers"
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Transfer Ext #</label>
              <input
                value={grpExt}
                onChange={(e) => setGrpExt(e.target.value)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 font-mono dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium mb-1">Call Ring Strategy</label>
              <select
                value={grpStrategy}
                onChange={(e) => setGrpStrategy(e.target.value as RoutingStrategy)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <option value="parallel">Parallel (Ring All)</option>
                <option value="sequential">Sequential</option>
                <option value="round_robin">Round Robin</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Sticky Agent Mode</label>
              <select
                value={grpSticky}
                onChange={(e) => setGrpSticky(e.target.value as StickyMode)}
                className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <option value="loosely_bind">loosely_bind</option>
                <option value="strictly_bind">strictly_bind</option>
                <option value="fully_bind">fully_bind</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <div>
              <label className="block font-medium mb-1">Ring (sec)</label>
              <input
                type="number"
                value={grpRingTimeout}
                onChange={(e) => setGrpRingTimeout(Number(e.target.value))}
                className="w-full rounded-lg border border-zinc-200/80 px-2 py-1.5 font-mono dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">ACW (sec)</label>
              <input
                type="number"
                value={grpAcwTimeout}
                onChange={(e) => setGrpAcwTimeout(Number(e.target.value))}
                className="w-full rounded-lg border border-zinc-200/80 px-2 py-1.5 font-mono dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Wrap (sec)</label>
              <input
                type="number"
                value={grpWrapAround}
                onChange={(e) => setGrpWrapAround(Number(e.target.value))}
                className="w-full rounded-lg border border-zinc-200/80 px-2 py-1.5 font-mono dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
            <div>
              <label className="block font-medium mb-1">Max Queue</label>
              <input
                type="number"
                value={grpMaxLen}
                onChange={(e) => setGrpMaxLen(Number(e.target.value))}
                className="w-full rounded-lg border border-zinc-200/80 px-2 py-1.5 font-mono dark:border-zinc-800 dark:bg-zinc-900"
              />
            </div>
          </div>

          <div>
            <label className="block font-medium mb-1">Hold Music Selection</label>
            <select
              value={grpHoldMusic}
              onChange={(e) => setGrpHoldMusic(e.target.value)}
              className="w-full rounded-lg border border-zinc-200/80 px-3 py-2 dark:border-zinc-800 dark:bg-zinc-900"
            >
              {HOLD_MUSIC_OPTIONS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-3 gap-2">
            <label className="flex items-center gap-1.5 rounded-lg border border-zinc-200/80 px-2 py-1.5 dark:border-zinc-800">
              <input
                type="checkbox"
                checked={grpQueueSound}
                onChange={(e) => setGrpQueueSound(e.target.checked)}
              />
              <span>Queue Sound</span>
            </label>
            <label className="flex items-center gap-1.5 rounded-lg border border-zinc-200/80 px-2 py-1.5 dark:border-zinc-800">
              <input
                type="checkbox"
                checked={grpQueueNumberSound}
                onChange={(e) => setGrpQueueNumberSound(e.target.checked)}
              />
              <span>Call Waiting</span>
            </label>
            <label className="flex items-center gap-1.5 rounded-lg border border-zinc-200/80 px-2 py-1.5 dark:border-zinc-800">
              <input
                type="checkbox"
                checked={grpHoldTimeAnnounce}
                onChange={(e) => setGrpHoldTimeAnnounce(e.target.checked)}
              />
              <span>Hold Time Est</span>
            </label>
          </div>

          <div>
            <label className="block font-medium mb-1">Pod Members</label>
            <div className="flex flex-wrap gap-2">
              {agents.filter((a) => !a.deleted_at).map((a) => {
                const checked = grpMemberIds.includes(a.id);
                return (
                  <label
                    key={a.id}
                    className={`flex items-center gap-1.5 rounded-lg border px-2 py-1 cursor-pointer ${
                      checked
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                        : "border-zinc-200 text-zinc-600"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setGrpMemberIds((prev) =>
                          checked ? prev.filter((id) => id !== a.id) : [...prev, a.id]
                        )
                      }
                    />
                    <span>{a.full_name}</span>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setGroupModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">{editingGroupId ? "Save Group" : "Create Group"}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
