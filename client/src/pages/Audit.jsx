import { useState } from "react";
import { Search } from "lucide-react";
import { useList } from "../hooks.js";
import {
  Badge,
  Empty,
  ErrorBox,
  PageHeader,
  Pagination,
  Spinner,
} from "../components/ui.jsx";

const MODULES = [
  "users",
  "sales",
  "payments",
  "expenses",
  "products",
  "reports",
  "settings",
];

export default function Audit() {
  const [module, setModule] = useState("");
  const list = useList("/audit", { module: module || undefined });
  return (
    <>
      <PageHeader
        title="Activity log"
        subtitle="Read-only record of important activity. Entries cannot be edited or deleted."
      />
      <div className="card overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-sand p-4 sm:flex-row">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-3 text-mocha/60" />
            <input
              className="input pl-9"
              placeholder="Search action or user…"
              value={list.q}
              onChange={(e) => list.setQ(e.target.value)}
              aria-label="Search"
            />
          </div>
          <select
            className="input sm:w-48"
            aria-label="Module"
            value={module}
            onChange={(e) => setModule(e.target.value)}
          >
            <option value="">Module: All</option>
            {MODULES.map((m) => (
              <option key={m}>{m}</option>
            ))}
          </select>
        </div>
        {list.loading ? (
          <Spinner />
        ) : list.error ? (
          <ErrorBox message={list.error} onRetry={list.reload} />
        ) : list.items.length === 0 ? (
          <Empty text="No audit records" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-sand/40">
                <tr>
                  {["When", "User", "Action", "Module", "Details", "IP"].map(
                    (h) => (
                      <th key={h} className="th">
                        {h}
                      </th>
                    ),
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-sand/70">
                {list.items.map((a) => (
                  <tr key={a._id} className="hover:bg-cream/70">
                    <td className="td">
                      {new Date(a.createdAt).toLocaleString("en-IN")}
                    </td>
                    <td className="td">{a.userName || "-"}</td>
                    <td className="td font-medium">{a.action}</td>
                    <td className="td">
                      <Badge>{a.module || "-"}</Badge>
                    </td>
                    <td
                      className="td max-w-xs truncate text-xs text-mocha"
                      title={a.details ? JSON.stringify(a.details) : ""}
                    >
                      {a.details ? JSON.stringify(a.details) : "-"}
                    </td>
                    <td className="td text-xs">{a.ip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination {...list} />
      </div>
    </>
  );
}
