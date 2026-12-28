"use client";
import { useState, useEffect, useMemo, useCallback } from "react";
import { useQueryClient, useIsFetching } from "@tanstack/react-query";
import {
  Inbox,
  BookOpen,
  MessageSquare,
  Users,
  Layers,
  Settings2,
  Bell,
  Clock3,
  ChartNoAxesColumn,
  LogOut,
  RefreshCw,
  Plus,
  ShieldCheck,
  Menu,
  User,
  Building2,
} from "lucide-react";
import { Logo } from "@/components/logo";
import {
  api,
  Context,
  Form,
  useData,
  useDesk,
  title,
  rows,
  Empty,
} from "./common";
import { sample } from "./sample";
import { InboxView, Ticket, NewTicket } from "./tickets";
import { Library, Management, Platform, Profile } from "./operations";
import "./desk.css";
import {
  demoRoles as demos,
  chooseDemo,
  isDemoRole,
  activeIndex,
  isCustomerView,
  rememberWorkspace,
} from "@/lib/dashboard-session";
export default function Dashboard() {
  const [session, set] = useState(null),
    [error, fail] = useState("");
  useEffect(() => {
    const q = new URLSearchParams(location.search),
      demo = q.get("demo");
    chooseDemo(isDemoRole(demo) ? demo : null);
    if (isDemoRole(demo)) {
      const role = demo === "Admin" ? "WORKSPACE_ADMIN" : demo.toUpperCase();
      set({
        demo,
        user: { name: demo + " demo", role: demo.toUpperCase() },
        spaces: [{ id: "demo", name: "Northstar", roles: [role] }],
      });
      return;
    }
    (async () => {
      const spaces = await api("/my-workspaces");
      const user = await api("/auth/me");
      set({ spaces, user });
    })().catch((e) => fail(e.message));
  }, []);
  if (!session)
    return (
      <main className="mx-auto my-32 max-w-lg p-5">
        <Logo />
        <p className="my-5">{error || "Opening your workspace…"}</p>
        {error && (
          <a className="font-bold text-primary" href="/sign-in">
            Sign in again →
          </a>
        )}
      </main>
    );
  return <Workspace {...session} />;
}
function Workspace({ user, demo, spaces }) {
  const [index, pick] = useState(() =>
      demo ? 0 : activeIndex(user.id, spaces),
    ),
    [page, setPage] = useState(() =>
      !demo && sessionStorage.getItem("invitation") ? "Account" : "",
    ),
    [ticket, select] = useState(""),
    [alert, notice] = useState(""),
    [busy, lock] = useState(false),
    [mobile, menu] = useState(false),
    [asCustomer, switchRole] = useState(
      () => !demo && isCustomerView(user.id, spaces[index]?.id),
    );
  const w = spaces[index],
    rights = w?.roles ?? [],
    admin = rights.includes("WORKSPACE_ADMIN"),
    manager = rights.includes("MANAGER"),
    staff = manager || rights.includes("AGENT"),
    customer = rights.includes("CUSTOMER") && (!staff || asCustomer),
    platform = user.role === "ADMIN";
  useEffect(() => {
    if (!demo && w) rememberWorkspace(user.id, w.id, asCustomer);
  }, [demo, w, user.id, asCustomer]);
  const links = [
    ...(staff || customer
      ? [
          [customer ? "My tickets" : "Team inbox", Inbox],
          ["Notifications", Bell],
          ["Knowledge base", BookOpen],
        ]
      : []),
    ...(staff && !customer ? [["Saved replies", MessageSquare]] : []),
    ...(manager
      ? [
          ["Reports", ChartNoAxesColumn],
          ["SLA policies", Clock3],
          ["Categories", Layers],
        ]
      : []),
    ...(admin || manager
      ? [
          ["Members", Users],
          ["Teams", Building2],
          ["Settings", Settings2],
        ]
      : []),
    ...(platform ? [["Platform", ShieldCheck]] : []),
    ["Account", User],
  ];
  const current = page || (platform ? "Platform" : links[0][0]),
    qc = useQueryClient(),
    loading = useIsFetching({ queryKey: ["desk"] });
  const request = useMemo(() => (demo ? sample(demo) : api), [demo]);
  const call = useCallback(
    (p, m, b) =>
      request(p.startsWith("/") ? p : "/workspaces/" + w.id + "/" + p, m, b),
    [request, w],
  );
  const refresh = () => qc.invalidateQueries({ queryKey: ["desk"] });
  useEffect(()=>{
    if(!demo)return;
    const sync=()=>qc.invalidateQueries({queryKey:["desk"]});
    const timer=setInterval(sync,10000);
    const bus=typeof BroadcastChannel!=="undefined"?new BroadcastChannel("rd-demo"):null;
    if(bus)bus.onmessage=e=>e.data==="reset"?location.reload():sync();
    window.addEventListener("pageshow",sync);
    return ()=>{clearInterval(timer);bus?.close();window.removeEventListener("pageshow",sync);};
  },[demo,qc]);
  function go(name, id = "") {
    setPage(name);
    select(id);
    notice("");
    menu(false);
    window.scrollTo(0, 0);
  }
  const open = (id) => go(customer ? "My tickets" : "Team inbox", id);
  async function run(fn, msg = "Saved") {
    if (busy) return;
    lock(true);
    notice("");
    try {
      await fn();
      await refresh();
      if (msg) notice(msg);
    } catch (e) {
      notice(e.message);
      if (e.message.includes("CONFLICT")) refresh();
    } finally {
      lock(false);
    }
  }
  const value = {
    user,
    demo,
    w,
    customer,
    manager,
    admin,
    staff,
    platform,
    scope: [demo || user.id, w?.id, customer].join(":"),
    call,
    run,
    busy,
    go,
    open,
    notice,
    refresh,
  };
  return (
    <Context.Provider value={value}>
      <main className="desk">
        <aside className={mobile ? "show" : ""}>
          <Logo dark />
          <a href="/" className="return-home">
            ← Home
          </a>
          {spaces.length > 0 && (
            <select
              aria-label="Workspace"
              value={index}
              onChange={(e) => {
                pick(+e.target.value);
                switchRole(false);
                go("");
              }}
            >
              {spaces.map((s, i) => (
                <option key={s.id} value={i}>
                  {s.name}
                </option>
              ))}
            </select>
          )}
          <small>{rights.map(title).join(" · ") || "Personal"}</small>
          {staff && rights.includes("CUSTOMER") && (
            <button
              onClick={() => {
                switchRole(!asCustomer);
                go("");
              }}
            >
              Switch to {customer ? "staff" : "customer"}
            </button>
          )}
          <nav>
            {links.map(([name, Icon]) => (
              <button
                key={name}
                className={name === current ? "active" : ""}
                onClick={() => go(name)}
              >
                <Icon size={17} />
                {name}
                {name === "Notifications" && <Unread />}
              </button>
            ))}
          </nav>
          <div className="user">
            <strong>{user.name}</strong>
            <button
              onClick={() =>
                run(async () => {
                  if (!demo) await api("/auth/logout", "POST", {});
                  chooseDemo(null);
                  location.replace("/");
                }, "")
              }
            >
              <LogOut size={16} />
              {demo ? "Exit demo" : "Sign out"}
            </button>
          </div>
        </aside>
        <div className="content">
          {demo && (
            <div className="demo strip">
              <span>Shared demo · Saved in this browser</span>
              <button type="button" disabled={busy} onClick={()=>{
                if(confirm("Reset the demo for all roles and tabs in this browser? All demo changes and files will be deleted."))
                  run(async()=>{await request("/reset","POST");location.reload();},"");
              }}>Reset demo</button>
              <select
                aria-label="Demo role"
                value={demo}
                onChange={(e) =>
                  location.assign("/dashboard?demo=" + e.target.value)
                }
              >
                {demos.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
              <a href="/" className="home-link">
                Home
              </a>
              <a href="/sign-in" onClick={() => chooseDemo(null)}>
                Sign in
              </a>
            </div>
          )}
          <header className="strip">
            <button
              className="toggle"
              aria-label="Menu"
              onClick={() => menu(!mobile)}
            >
              <Menu />
            </button>
            <h1>{current}</h1>
            <button
              aria-label="Refresh"
              onClick={() => {
                notice("");
                refresh();
              }}
            >
              <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            </button>
            {customer && (
              <button className="primary" onClick={() => go("New ticket")}>
                <Plus size={16} /> New ticket
              </button>
            )}
          </header>
          {mobile && (
            <button
              aria-label="Close"
              className="shade"
              onClick={() => menu(false)}
            />
          )}
          <div className="inside" key={value.scope + current + ticket}>
            {alert && (
              <div role="status" className="notice strip">
                {alert}
                <button aria-label="Dismiss" onClick={() => notice("")}>
                  ×
                </button>
              </div>
            )}
            {busy && <small role="status">Working…</small>}
            {ticket ? (
              <Ticket id={ticket} />
            ) : current === "New ticket" ? (
              <NewTicket />
            ) : current === "My tickets" || current === "Team inbox" ? (
              <InboxView />
            ) : current === "Notifications" ? (
              <Notifications />
            ) : current === "Platform" ? (
              <Platform />
            ) : current === "Account" ? (
              <Profile />
            ) : ["Knowledge base", "Saved replies"].includes(current) ? (
              <Library articles={current === "Knowledge base"} />
            ) : (
              <Management page={current} />
            )}
          </div>
        </div>
      </main>
    </Context.Provider>
  );
}
function Unread() {
  const n = useData("notifications/unread-count", {}, 30000);
  return n.count ? <b>{n.count}</b> : null;
}
function Notifications() {
  const { call, open, run } = useDesk();
  const items = rows(useData("notifications?limit=100", [], 20000));
  return (
    <div className="box">
      {!items.length && <Empty text="No notifications yet." />}
      {items.map((n) => (
        <div className="row" key={n.id}>
          <button onClick={() => open(n.ticketId)}>{n.ref ? n.ref+" · " : ""}{title(n.type)} ↗</button>
          <small>{new Date(n.createdAt).toLocaleString()}</small>
          {!n.readAt ? (
            <button
              onClick={() =>
                run(
                  () => call("notifications/" + n.id + "/read", "PATCH", {}),
                  "Marked as read",
                )
              }
            >
              Mark read
            </button>
          ) : (
            <small>Read</small>
          )}
        </div>
      ))}
    </div>
  );
}
