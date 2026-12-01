"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BriefcaseBusiness,
  Download,
  LoaderCircle,
  LogOut,
  MessageSquareText,
  RefreshCw,
  Search,
  Users,
} from "lucide-react";
import { SUBMISSION_STATUSES } from "@/lib/submissions";

type Tab = "applications" | "inquiries" | "leads";

type Summary = {
  applications: number;
  inquiries: number;
  leads: number;
  newApplications: number;
  newInquiries: number;
  newLeads: number;
};

type CareerRow = {
  id: string;
  roleSlug: string;
  roleTitle: string;
  name: string;
  phone: string;
  email: string;
  location: string;
  experience: string;
  notice: string | null;
  currentCtc: string | null;
  expectedCtc: string | null;
  message: string | null;
  resumeName: string;
  status: string;
  notes: string | null;
  createdAt: string;
};

type InquiryRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  company: string | null;
  service: string;
  state: string;
  message: string | null;
  status: string;
  notes: string | null;
  createdAt: string;
};

type LeadRow = {
  id: string;
  name: string;
  phone: string;
  email: string;
  industry: string;
  state: string;
  source: string;
  status: string;
  notes: string | null;
  createdAt: string;
};

const fieldClass =
  "h-10 w-full rounded-[10px] border border-[#d8d2c4] bg-white px-3 text-sm text-ink outline-none focus:border-indigo";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function AdminConsole({
  initiallyAuthed,
}: {
  initiallyAuthed: boolean;
}) {
  const [authed, setAuthed] = useState(initiallyAuthed);
  const [password, setPassword] = useState("");
  const [loginError, setLoginError] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);

  const [tab, setTab] = useState<Tab>("applications");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [applications, setApplications] = useState<CareerRow[]>([]);
  const [inquiries, setInquiries] = useState<InquiryRow[]>([]);
  const [leads, setLeads] = useState<LeadRow[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [notesDraft, setNotesDraft] = useState("");
  const [saving, setSaving] = useState(false);

  const selected = useMemo(() => {
    if (!selectedId) return null;
    if (tab === "applications") {
      return applications.find((row) => row.id === selectedId) ?? null;
    }
    if (tab === "inquiries") {
      return inquiries.find((row) => row.id === selectedId) ?? null;
    }
    return leads.find((row) => row.id === selectedId) ?? null;
  }, [applications, inquiries, leads, selectedId, tab]);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.set("q", query.trim());
      if (status) params.set("status", status);
      const qs = params.toString();
      const suffix = qs ? `?${qs}` : "";

      const [summaryRes, appsRes, inquiriesRes, leadsRes] = await Promise.all([
        fetch("/api/admin/summary"),
        fetch(`/api/admin/applications${suffix}`),
        fetch(`/api/admin/inquiries${suffix}`),
        fetch(`/api/admin/leads${suffix}`),
      ]);

      if (
        summaryRes.status === 401 ||
        appsRes.status === 401 ||
        inquiriesRes.status === 401 ||
        leadsRes.status === 401
      ) {
        setAuthed(false);
        return;
      }

      if (!summaryRes.ok || !appsRes.ok || !inquiriesRes.ok || !leadsRes.ok) {
        throw new Error("Unable to load submissions.");
      }

      const summaryJson = (await summaryRes.json()) as Summary;
      const appsJson = (await appsRes.json()) as { items: CareerRow[] };
      const inquiriesJson = (await inquiriesRes.json()) as {
        items: InquiryRow[];
      };
      const leadsJson = (await leadsRes.json()) as { items: LeadRow[] };

      setSummary(summaryJson);
      setApplications(appsJson.items);
      setInquiries(inquiriesJson.items);
      setLeads(leadsJson.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data.");
    } finally {
      setLoading(false);
    }
  }, [query, status]);

  useEffect(() => {
    if (!authed) return;
    // Initial + filter-driven refresh for the admin inbox.
    // eslint-disable-next-line react-hooks/set-state-in-effect -- remote fetch after auth/filter changes
    void loadAll();
  }, [authed, loadAll]);

  function selectTab(next: Tab) {
    setTab(next);
    setSelectedId(null);
    setNotesDraft("");
  }

  function selectRow(id: string, notes: string | null) {
    setSelectedId(id);
    setNotesDraft(notes ?? "");
  }

  async function handleLogin(event: React.FormEvent) {
    event.preventDefault();
    setLoggingIn(true);
    setLoginError("");
    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as {
          error?: string;
        } | null;
        throw new Error(payload?.error || "Login failed.");
      }
      setPassword("");
      setAuthed(true);
    } catch (err) {
      setLoginError(err instanceof Error ? err.message : "Login failed.");
    } finally {
      setLoggingIn(false);
    }
  }

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthed(false);
    setSummary(null);
    setApplications([]);
    setInquiries([]);
    setLeads([]);
  }

  async function updateSelected(nextStatus?: string) {
    if (!selected) return;
    setSaving(true);
    setError("");
    try {
      const endpoint =
        tab === "applications"
          ? `/api/admin/applications/${selected.id}`
          : tab === "inquiries"
            ? `/api/admin/inquiries/${selected.id}`
            : `/api/admin/leads/${selected.id}`;

      const response = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: nextStatus || selected.status,
          notes: notesDraft,
        }),
      });
      if (!response.ok) {
        throw new Error("Unable to update record.");
      }
      await loadAll();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Update failed.");
    } finally {
      setSaving(false);
    }
  }

  async function downloadResume(id: string) {
    setError("");
    try {
      const response = await fetch(`/api/admin/applications/${id}/resume`);
      if (!response.ok) {
        throw new Error("Unable to create resume download link.");
      }
      const payload = (await response.json()) as { url: string };
      window.open(payload.url, "_blank", "noopener,noreferrer");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Download failed.");
    }
  }

  if (!authed) {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-md items-center px-4 py-16">
        <form
          onSubmit={handleLogin}
          className="w-full rounded-[20px] border border-[#ebe4d6] bg-white p-7 shadow-[0_16px_40px_rgba(18,41,77,0.08)]"
        >
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-marigold-dark">
            Vikas Bharat
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold text-ink">
            Admin sign-in
          </h1>
          <p className="mt-2 text-sm text-slate">
            Manage career applications, contact enquiries, and marketing leads.
          </p>
          <label className="mt-6 block">
            <span className="mb-1.5 block text-sm font-semibold">Password</span>
            <input
              type="password"
              className={fieldClass}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              autoFocus
            />
          </label>
          {loginError ? (
            <p className="mt-3 text-sm font-semibold text-error">{loginError}</p>
          ) : null}
          <button
            type="submit"
            disabled={loggingIn}
            className="mt-5 inline-flex h-11 w-full items-center justify-center rounded-[12px] bg-ink text-sm font-bold text-white disabled:opacity-70"
          >
            {loggingIn ? "Signing in…" : "Sign in"}
          </button>
        </form>
      </main>
    );
  }

  const rows =
    tab === "applications"
      ? applications
      : tab === "inquiries"
        ? inquiries
        : leads;

  return (
    <main className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-marigold-dark">
            Submissions
          </p>
          <h1 className="mt-1 font-display text-3xl font-semibold text-ink">
            Admin console
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAll()}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-[#d8d2c4] bg-white px-3 text-sm font-semibold"
          >
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex h-10 items-center gap-2 rounded-[10px] bg-ink px-3 text-sm font-semibold text-white"
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </button>
        </div>
      </div>

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        {[
          {
            label: "Career applications",
            total: summary?.applications ?? 0,
            fresh: summary?.newApplications ?? 0,
            icon: BriefcaseBusiness,
          },
          {
            label: "Contact enquiries",
            total: summary?.inquiries ?? 0,
            fresh: summary?.newInquiries ?? 0,
            icon: MessageSquareText,
          },
          {
            label: "Marketing leads",
            total: summary?.leads ?? 0,
            fresh: summary?.newLeads ?? 0,
            icon: Users,
          },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-[16px] border border-[#ebe4d6] bg-white/90 p-4"
          >
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate">{card.label}</p>
              <card.icon className="h-4 w-4 text-indigo" />
            </div>
            <p className="mt-2 font-display text-3xl font-semibold text-ink">
              {card.total}
            </p>
            <p className="mt-1 text-xs text-slate">{card.fresh} new</p>
          </div>
        ))}
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {(
          [
            ["applications", "Applications"],
            ["inquiries", "Enquiries"],
            ["leads", "Leads"],
          ] as const
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => selectTab(id)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition ${
              tab === id
                ? "bg-ink text-white"
                : "border border-[#d8d2c4] bg-white text-ink"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_180px_auto]">
        <label className="relative block">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9aa3af]" />
          <input
            className={`${fieldClass} pl-9`}
            placeholder="Search name, email, phone…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <select
          className={fieldClass}
          value={status}
          onChange={(event) => setStatus(event.target.value)}
        >
          <option value="">All statuses</option>
          {SUBMISSION_STATUSES.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => void loadAll()}
          className="inline-flex h-10 items-center justify-center rounded-[10px] bg-indigo px-4 text-sm font-bold text-white"
        >
          Apply
        </button>
      </div>

      {error ? (
        <p className="mt-4 text-sm font-semibold text-error">{error}</p>
      ) : null}

      <div className="mt-5 grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="overflow-hidden rounded-[16px] border border-[#ebe4d6] bg-white">
          <div className="flex items-center justify-between border-b border-[#ebe4d6] px-4 py-3">
            <p className="text-sm font-semibold text-ink">
              {rows.length} record{rows.length === 1 ? "" : "s"}
            </p>
            {loading ? (
              <LoaderCircle className="h-4 w-4 animate-spin text-slate" />
            ) : null}
          </div>
          <div className="max-h-[70vh] overflow-auto">
            {rows.length === 0 ? (
              <p className="px-4 py-10 text-center text-sm text-slate">
                No submissions match these filters.
              </p>
            ) : (
              <ul className="divide-y divide-[#f0eadc]">
                {rows.map((row) => (
                  <li key={row.id}>
                    <button
                      type="button"
                      onClick={() => selectRow(row.id, row.notes)}
                      className={`flex w-full flex-col gap-1 px-4 py-3 text-left transition hover:bg-[#faf7f0] ${
                        selectedId === row.id ? "bg-[#f7f3ea]" : ""
                      }`}
                    >
                      <div className="flex items-center justify-between gap-3">
                        <p className="font-semibold text-ink">{row.name}</p>
                        <span className="rounded-full bg-[#efe8da] px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-ink">
                          {row.status}
                        </span>
                      </div>
                      <p className="text-sm text-slate">
                        {"roleTitle" in row
                          ? row.roleTitle
                          : "service" in row
                            ? row.service
                            : row.industry}
                        {" · "}
                        {row.email}
                      </p>
                      <p className="text-xs text-slate">
                        {formatDate(row.createdAt)}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <div className="rounded-[16px] border border-[#ebe4d6] bg-white p-4">
          {!selected ? (
            <p className="py-16 text-center text-sm text-slate">
              Select a record to review details, update status, and add notes.
            </p>
          ) : (
            <div className="space-y-4">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-marigold-dark">
                  Detail
                </p>
                <h2 className="mt-1 font-display text-2xl font-semibold text-ink">
                  {selected.name}
                </h2>
                <p className="mt-1 text-sm text-slate">
                  {formatDate(selected.createdAt)}
                </p>
              </div>

              <dl className="grid gap-2 text-sm">
                <div>
                  <dt className="font-semibold text-ink">Email</dt>
                  <dd className="text-slate">{selected.email}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-ink">Phone</dt>
                  <dd className="text-slate">{selected.phone}</dd>
                </div>
                {"roleTitle" in selected ? (
                  <>
                    <div>
                      <dt className="font-semibold text-ink">Role</dt>
                      <dd className="text-slate">{selected.roleTitle}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink">Location</dt>
                      <dd className="text-slate">{selected.location}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink">Experience</dt>
                      <dd className="text-slate">{selected.experience}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink">CTC / notice</dt>
                      <dd className="text-slate">
                        {[
                          selected.currentCtc,
                          selected.expectedCtc,
                          selected.notice,
                        ]
                          .filter(Boolean)
                          .join(" · ") || "—"}
                      </dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink">Resume</dt>
                      <dd className="text-slate">{selected.resumeName}</dd>
                    </div>
                  </>
                ) : null}
                {"service" in selected ? (
                  <>
                    <div>
                      <dt className="font-semibold text-ink">Service</dt>
                      <dd className="text-slate">{selected.service}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink">State</dt>
                      <dd className="text-slate">{selected.state}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink">Company</dt>
                      <dd className="text-slate">{selected.company || "—"}</dd>
                    </div>
                  </>
                ) : null}
                {"industry" in selected ? (
                  <>
                    <div>
                      <dt className="font-semibold text-ink">Industry</dt>
                      <dd className="text-slate">{selected.industry}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink">State</dt>
                      <dd className="text-slate">{selected.state}</dd>
                    </div>
                    <div>
                      <dt className="font-semibold text-ink">Source</dt>
                      <dd className="text-slate">{selected.source}</dd>
                    </div>
                  </>
                ) : null}
                {"message" in selected && selected.message ? (
                  <div>
                    <dt className="font-semibold text-ink">Message</dt>
                    <dd className="whitespace-pre-wrap text-slate">
                      {selected.message}
                    </dd>
                  </div>
                ) : null}
              </dl>

              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold">Status</span>
                <select
                  className={fieldClass}
                  value={selected.status}
                  onChange={(event) => void updateSelected(event.target.value)}
                >
                  {SUBMISSION_STATUSES.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </label>

              <label className="block">
                <span className="mb-1.5 block text-sm font-semibold">
                  Internal notes
                </span>
                <textarea
                  className="min-h-28 w-full rounded-[10px] border border-[#d8d2c4] bg-white px-3 py-2 text-sm text-ink outline-none focus:border-indigo"
                  value={notesDraft}
                  onChange={(event) => setNotesDraft(event.target.value)}
                  placeholder="Call notes, next steps…"
                />
              </label>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void updateSelected()}
                  className="inline-flex h-10 items-center justify-center rounded-[10px] bg-ink px-4 text-sm font-bold text-white disabled:opacity-70"
                >
                  {saving ? "Saving…" : "Save notes"}
                </button>
                {"resumeName" in selected ? (
                  <button
                    type="button"
                    onClick={() => void downloadResume(selected.id)}
                    className="inline-flex h-10 items-center gap-2 rounded-[10px] border border-[#d8d2c4] bg-white px-4 text-sm font-semibold"
                  >
                    <Download className="h-4 w-4" />
                    Download resume
                  </button>
                ) : null}
              </div>
            </div>
          )}
        </div>
      </div>
    </main>
  );
}
