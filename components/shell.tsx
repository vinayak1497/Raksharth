"use client";
import Link from "next/link";
import { useState } from "react";
import {
  Activity,
  ArrowLeftRight,
  Boxes,
  BriefcaseBusiness,
  CalendarDays,
  ChartColumnIncreasing,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  FileChartColumn,
  FlaskConical,
  Inbox,
  LayoutDashboard,
  Menu,
  MessagesSquare,
  PanelLeftClose,
  Plus,
  Receipt,
  Search,
  Settings,
  SlidersHorizontal,
  Users,
  Wallet,
  Workflow,
  X,
  type LucideIcon,
} from "lucide-react";
import { Brand } from "./brand";
import { Form } from "./form";
import type { Workspace } from "@/lib/types";
const groups: [string, [string, string, LucideIcon][]][] = [
  ["Workspace", [["Overview", "/dashboard", LayoutDashboard]]],
  [
    "Growth",
    [
      ["Opportunities", "/opportunities", BriefcaseBusiness],
      ["Sales pipeline", "/pipeline", Workflow],
    ],
  ],
  [
    "Finance",
    [
      ["Financial overview", "/finance", Wallet],
      ["Transactions", "/finance/transactions", ArrowLeftRight],
      ["Cash flow", "/finance/cash-flow", CalendarDays],
      ["Profitability", "/finance/profitability", ChartColumnIncreasing],
      ["Simulator", "/finance/simulator", FlaskConical],
      ["Invoices & payments", "/finance/invoices", Receipt],
    ],
  ],
  [
    "Operations",
    [
      ["Orders", "/orders", ClipboardList],
      ["Inventory", "/inventory", Boxes],
      ["Customers", "/customers", Users],
      ["Communication", "/inbox", Inbox],
    ],
  ],
  [
    "Intelligence",
    [
      ["Financial companion", "/assistant", MessagesSquare],
      ["Approvals", "/approvals", CheckCheck],
      ["Automations", "/automations", SlidersHorizontal],
    ],
  ],
  [
    "Workspace management",
    [
      ["Reports", "/reports", FileChartColumn],
      ["Settings", "/settings", Settings],
    ],
  ],
];
export function Shell({
  w,
  path,
  email,
  children,
}: {
  w: Workspace;
  path: string;
  email: string;
  children: React.ReactNode;
}) {
  const [drawer, setDrawer] = useState(false);
  const [compact, setCompact] = useState(false);
  const [search, setSearch] = useState("");
  const [profile, setProfile] = useState(false);
  const index = [
    ...groups.flatMap(([, g]) => g.map(([name, url]) => ({ name, url }))),
    ...w.opportunities.map((o) => ({
      name: o.name,
      url: "/opportunities/" + o.id,
    })),
    ...w.customers.map((o) => ({ name: o.name, url: "/customers/" + o.id })),
  ];
  return (
    <div
      className={
        "workspace " +
        (compact ? "compact " : "") +
        (drawer ? "drawer-open" : "")
      }
    >
      <a className="skip" href="#content">
        Skip to content
      </a>
      <aside className="side">
        <div className="side-head">
          <Brand />
          <button
            className="icon mobile"
            aria-label="Close navigation"
            onClick={() => setDrawer(false)}
          >
            <X />
          </button>
        </div>
        <nav>
          {groups.map(([g, items]) => (
            <section key={g}>
              <strong>{g}</strong>
              {items.map(([name, url, Icon]) => (
                <Link
                  href={url}
                  key={url}
                  title={name}
                  aria-current={path === url ? "page" : undefined}
                  onClick={() => setDrawer(false)}
                >
                  <Icon size={18} />
                  <span>{name}</span>
                </Link>
              ))}
            </section>
          ))}
        </nav>
        <button
          className="icon collapse"
          onClick={() => setCompact(!compact)}
          aria-label="Toggle sidebar"
        >
          {compact ? <ChevronRight /> : <PanelLeftClose />}
        </button>
      </aside>
      {drawer && (
        <button
          aria-label="Close menu"
          className="scrim"
          onClick={() => setDrawer(false)}
        />
      )}
      <div className="workspace-main">
        <header className="topbar">
          <button
            className="icon mobile"
            aria-label="Open navigation"
            onClick={() => setDrawer(true)}
          >
            <Menu />
          </button>
          <strong>{w.business?.name}</strong>
          <div className="tools">
            <div className="searchbox">
              <Search size={16} />
              <input
                type="search"
                aria-label="Search workspace"
                placeholder="Search workspace"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              {search && (
                <div className="popover">
                  {index
                    .filter((i) =>
                      i.name.toLowerCase().includes(search.toLowerCase()),
                    )
                    .slice(0, 10)
                    .map((i) => (
                      <Link
                        key={i.url}
                        href={i.url}
                        onClick={() => setSearch("")}
                      >
                        {i.name}
                      </Link>
                    ))}
                  {!index.some((i) =>
                    i.name.toLowerCase().includes(search.toLowerCase()),
                  ) && <small>No matches</small>}
                </div>
              )}
            </div>
            <Link
              className="icon"
              href="/opportunities/new"
              aria-label="Create opportunity"
            >
              <Plus size={19} />
            </Link>
            <Link
              className="icon"
              href="/approvals"
              aria-label="View decisions"
            >
              <Activity size={18} />
            </Link>
            <div className="relative">
              <button
                className="avatar"
                aria-label="Account menu"
                aria-expanded={profile}
                onClick={() => setProfile(!profile)}
              >
                {email[0]?.toUpperCase()}
              </button>
              {profile && (
                <div className="popover account">
                  <small>{email}</small>
                  <Link href="/settings">Business settings</Link>
                  <Form action="logout" label="Sign out" secondary inline />
                </div>
              )}
            </div>
          </div>
        </header>
        <main id="content" className="content">
          {w.business?.demo && (
            <div className="demo-indicator">
              <span className="dot" />
              Fictional bakery workspace
            </div>
          )}
          {path.split("/").length > 2 && (
            <Link className="back" href={"/" + path.split("/")[1]}>
              <ChevronLeft size={14} /> Back to {path.split("/")[1]}
            </Link>
          )}
          {children}
        </main>
      </div>
    </div>
  );
}
