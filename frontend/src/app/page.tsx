"use client";
import { useState, useEffect } from "react";
import { Logo } from "@/components/logo";
import { chooseDemo, currentDemo, dashboardLabel } from "@/lib/dashboard-session";
import { api } from "./dashboard/common";
import {
  LogOut,
  ArrowUpRight,
  ArrowRight,
  ArrowDown,
  Inbox,
  Clock3,
  Sparkles,
  Check,
  PanelLeft,
  Search,
  ChartNoAxesColumn,
  BookOpen,
  Settings2,
  ShieldCheck,
  Bell,
  Users,
  MessageSquare,
  Plus,
  CheckCheck,
} from "lucide-react";
import "./landing.css";

const roles = [
  [
    "Manager",
    "Track deadlines, assign owners and review team performance.",
    ChartNoAxesColumn,
  ],
  [
    "Agent",
    "Reply to tickets, compare duplicates and leave private notes.",
    Inbox,
  ],
  [
    "Customer",
    "Report an issue, follow the conversation and rate the outcome.",
    MessageSquare,
  ],
  ["Admin", "Inspect platform activity and manage access.", ShieldCheck],
] as const;
const tickets = [
  [
    "MR",
    "Missing parcel",
    "Delivery",
    "Order #1042 shows delivered, but I haven’t received my parcel. Could you check?",
    "Matching order number in RD-1037",
    "Mira Rahman",
  ],
  [
    "SK",
    "Charged twice",
    "Billing",
    "My card shows two charges for order #1041. Can you check the second one?",
    "Payment issue detected",
    "Sam Karim",
  ],
  [
    "AN",
    "Reset my password",
    "Accounts",
    "The reset link expired. How do I get a new one?",
    "Account access issue detected",
    "Ari Noor",
  ],
];
function Preview() {
  const [active, set] = useState(0),
    [initial, subject, category, message, reason, name] = tickets[active];
  return (
    <div className="stage">
      <div className="preview">
        <div className="bar">
          <i />
          <i />
          <i />
          <span>ResolveDesk / Inbox</span>
          <Search size={14} />
        </div>
        <div className="window">
          <div className="rail">
            {[
              PanelLeft,
              Inbox,
              Bell,
              BookOpen,
              ChartNoAxesColumn,
              Settings2,
            ].map((Icon, i) => (
              <Icon size={17} key={i} />
            ))}
          </div>
          <div className="pane">
            <div className="split">
              <strong>Team inbox</strong>
              <small>3 open</small>
            </div>
            <div className="subjects">
              {tickets.map(([a, b], i) => (
                <button
                  className={i === active ? "sel" : ""}
                  key={a}
                  onClick={() => set(i)}
                >
                  {b}
                </button>
              ))}
            </div>
            <div key={initial} className="conversation">
              <div className="split">
                <small>
                  RD-{1042 - active} · {category}
                </small>
                <small className="due">
                  <Clock3 size={12} /> 14 min left
                </small>
              </div>
              <h3>{subject}</h3>
              <div className="sender">
                <b>{initial}</b> {name} <small>Just now</small>
              </div>
              <p>{message}</p>
              <div className="aiNote">
                <Sparkles size={17} />{" "}
                <div>
                  <strong>Ticket assist</strong>
                  <br />
                  {reason}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="floatTag">
        <span>
          <CheckCheck />
        </span>
        <div>
          <b>Assigned to Nova</b>
          <small>Support team</small>
        </div>
      </div>
    </div>
  );
}
const topics = [
  [
    "01",
    "Shared inbox",
    "One thread for every handoff.",
    "See who owns the ticket, what the customer asked and which reply is still due. Add an internal note without sharing it with the customer.",
    Inbox,
    ["Open request", "Team assignment", "Public reply"],
  ],
  [
    "02",
    "AI ticket assist",
    "Review a match before linking it.",
    "Ask for a category on an Other ticket or check for duplicates. Accept, override or dismiss the suggestion. You decide what changes.",
    Sparkles,
    ["Category suggestion", "Duplicate check", "Human review"],
  ],
  [
    "03",
    "Service levels",
    "Give each ticket two deadlines.",
    "Configure first reply and resolution targets by priority. The team gets a warning before the deadline and an alert if it passes.",
    Clock3,
    ["First reply", "Resolution", "Escalation"],
  ],
  [
    "04",
    "Knowledge base",
    "Turn a good answer into a guide.",
    "Save reusable replies and write articles. Review a new version before publishing it for customers.",
    BookOpen,
    ["Draft", "Review", "Publish"],
  ],
  [
    "05",
    "Notifications",
    "Know when it’s your turn.",
    "Catch new assignments and follow up on time-sensitive requests. Mark notifications as read as you go.",
    Bell,
    ["Assigned", "Due soon", "Read"],
  ],
  [
    "06",
    "Reports",
    "See where customers wait.",
    "Review backlog, first reply time, resolution time and customer feedback together. Check which deadlines your team met.",
    ChartNoAxesColumn,
    ["Response time", "SLA compliance", "Satisfaction"],
  ],
  [
    "07",
    "Workspace controls",
    "Give each team its own queue.",
    "Invite colleagues, assign roles and route requests by category. Each workspace keeps its own members, teams and settings.",
    Users,
    ["Members", "Roles", "Routing"],
  ],
] as const;
function Illustration({
  index,
  Icon,
  tags,
}: {
  index: number;
  Icon: typeof Inbox;
  tags: readonly string[];
}) {
  const [picked, pick] = useState(0);
  const [mins, time] = useState(20);
  return (
    <div className="diagram">
      <Icon size={36} />
      <div className="mini">
        {index === 0 ? (
          tickets.map(([initial, subject], i) => (
            <button
              key={initial}
              onClick={() => pick(i)}
              aria-pressed={picked === i}
            >
              {subject}
              <span>{picked === i ? "Selected" : "RD-" + (1042 - i)}</span>
            </button>
          ))
        ) : index === 1 ? (
          <>
            <div>Missing parcel #1042</div>
            <div>
              <Sparkles size={15} />
              {picked === 1
                ? "Delivery selected"
                : picked === 2
                  ? "Suggestion dismissed"
                  : "Suggested · Delivery"}
            </div>
            <div>
              {["Accept", "Dismiss"].map((s, i) => (
                <button
                  aria-pressed={picked === i + 1}
                  key={s}
                  onClick={() => pick(picked === i + 1 ? 0 : i + 1)}
                >
                  {s}
                </button>
              ))}
            </div>
          </>
        ) : index === 2 ? (
          <>
            <div>
              First reply<span>30 min target</span>
            </div>
            <input
              aria-label="Minutes elapsed"
              type="range"
              min="0"
              max="40"
              value={mins}
              onChange={(e) => time(+e.target.value)}
            />
            <div>
              <Clock3 size={17} />
              {mins >= 30
                ? "Escalated"
                : mins >= 25
                  ? "Warning sent"
                  : "On track"}
              <span>{mins} min elapsed</span>
            </div>
          </>
        ) : index === 3 ? (
          <>
            <div>How to track your parcel</div>
            {tags.map((tag, i) => (
              <button
                key={tag}
                onClick={() => pick(i)}
                aria-pressed={picked === i}
              >
                {tag}
                <span>{picked === i ? "Current stage" : ""}</span>
              </button>
            ))}
          </>
        ) : index === 4 ? (
          <>
            <div>
              Inbox<span>{2 - picked} unread</span>
            </div>
            {["Assigned to you", "Reply due soon"].map((s, i) => (
              <button key={s} onClick={() => pick(Math.max(picked, i + 1))}>
                {s}
                <span>{picked > i ? "Read" : "Mark read"}</span>
              </button>
            ))}
            <button onClick={() => pick(0)}>Reset example</button>
          </>
        ) : index === 5 ? (
          <>
            <div>
              Sample report<span>{picked ? "Replies" : "Tickets"}</span>
            </div>
            <div className="bars" key={picked}>
              {(picked
                ? [40, 70, 60, 85, 50, 90, 68]
                : [26, 40, 69, 51, 84, 45, 75]
              ).map((h, i) => (
                <i
                  key={i}
                  style={{ height: h + "%", animationDelay: i * 0.06 + "s" }}
                />
              ))}
            </div>
            <button onClick={() => pick(1 - picked)}>
              Show {picked ? "tickets" : "replies"} <ArrowRight size={15} />
            </button>
          </>
        ) : (
          ["Delivery", "Billing", "Account"].map((team, i) => (
            <button
              aria-pressed={picked === i}
              key={team}
              onClick={() => pick(i)}
            >
              {team}
              <span>{i === picked ? "Default queue" : "Set default"}</span>
            </button>
          ))
        )}
      </div>
    </div>
  );
}

export default function Home() {
  const [session, setSession] = useState<{
    role: string;
    demo: boolean;
  } | null>(null);
  useEffect(() => {
    let generation = 0;
    const sync = async () => {
      const version = ++generation;
      const demo = currentDemo();
      if (demo) {
        setSession({ role: demo, demo: true });
        return;
      }
      try {
        const user = await api("/auth/me");
        const spaces = await api("/my-workspaces").catch(() => []);
        if (version === generation)
          setSession({ role: dashboardLabel(user, spaces), demo: false });
      } catch {
        if (version === generation) setSession(null);
      }
    };
    const restore = (e: PageTransitionEvent) => {
      if (e.persisted) void sync();
    };
    void sync();
    window.addEventListener("pageshow", restore);
    return () => {
      generation++;
      window.removeEventListener("pageshow", restore);
    };
  }, []);
  const [leaving, setLeaving] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  async function leave() {
    if (!session || leaving) return;
    setLeaving(true);
    setLogoutError("");
    try {
      if (!session.demo) await api("/auth/logout", "POST", {});
      chooseDemo(null);
      setSession(null);
      window.location.replace("/");
    } catch {
      setLogoutError("Could not sign out. Check your connection and try again.");
      setLeaving(false);
    }
  }
  const dashboard = session?.demo
    ? "/dashboard?demo=" + session.role
    : "/dashboard";
  const label = session?.role ? session.role + " Dashboard" : "Dashboard";
  const [step, setStep] = useState(0);
  useEffect(() => {
    const obs = new IntersectionObserver((items) =>
      items.forEach((i) => {
        if (i.isIntersecting) i.target.classList.add("seen");
      }),
    );
    document.querySelectorAll(".appear").forEach((el) => obs.observe(el));
    return () => obs.disconnect();
  }, []);
  return (
    <main className="landing" id="top">
      <header>
        <div className="wrap split">
          <Logo />
          <nav>
            <a href="#product">Features</a>
            <a href="#ai">AI assist</a>
            <a href="#workflow">How it works</a>
            <a href="#questions">FAQ</a>
          </nav>
          <div className="actions">
            {session ? (
              <>
                <a className="cta role-link" href={dashboard}>
                  {session.demo && <small>Demo</small>}
                  {label}
                  <ArrowUpRight size={17} />
                </a>
                <button type="button" className="home-logout" disabled={leaving} onClick={leave}>
                  <LogOut size={16} aria-hidden="true" />
                  {leaving ? "Leaving…" : session.demo ? "Exit demo" : "Sign out"}
                </button>
              </>
            ) : (
              <>
                <a href="/sign-in">Sign in</a>
                <a className="cta" href="/sign-up">
                  Get started <ArrowUpRight size={17} />
                </a>
              </>
            )}
          </div>
        </div>
        {logoutError && <p role="alert" className="logout-error">{logoutError}</p>}
      </header>
      <section className="hero wrap">
        <div className="copy">
          <div className="kicker">
            <i /> Support for every team
          </div>
          <h1>
            Every ticket
            <br />
            has a <em>next step.</em>
          </h1>
          <p>
            Bring conversations, deadlines and AI suggestions into one shared
            inbox. Give customers a clear answer, even when the team changes.
          </p>
          <div className="actions">
            <a href={session ? dashboard : "/sign-in"} className="cta">
              {session ? label : "Sign in"} <ArrowRight size={17} />
            </a>
            <a href="#product" className="secondary">
              Explore features <ArrowDown size={16} />
            </a>
          </div>
        </div>
        <Preview />
      </section>
      <section id="team">
        <div className="wrap">
          <div className="kicker">Team roles</div>
          <h2>One request, four perspectives.</h2>
          <div className="choices">
            {roles.map(([role, copy, Icon]) => (
              <article className="role" key={role}>
                <div className="split">
                  <Icon />
                </div>
                <h3>{role}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="wrap process appear" id="workflow">
        <div className="kicker">How it works</div>
        <h2>From request to resolution.</h2>
        <div className="steps">
          {["Report", "Assign", "Respond", "Resolve"].map((s, i) => (
            <button
              key={s}
              aria-pressed={step === i}
              onClick={() => setStep(i)}
            >
              0{i + 1} &nbsp; {s}
            </button>
          ))}
        </div>
        <div className="scene" key={step}>
          <MessageSquare />{" "}
          {
            [
              "Mira reports a missing parcel and gets ticket RD-1042.",
              "The Delivery queue receives the ticket. Nova takes ownership.",
              "Nova checks a possible duplicate and shares the courier update.",
              "Mira confirms delivery and rates the support she received.",
            ][step]
          }
        </div>
      </section>
      {topics.map(([no, label, title, copy, Icon, tags], i) => (
        <section
          className="wrap topic appear"
          key={no}
          id={i === 0 ? "product" : i === 1 ? "ai" : "feature" + no}
        >
          <div>
            <div className="kicker">
              {no} / {label}
            </div>
            <h2>{title}</h2>
            <p>{copy}</p>
          </div>
          <Illustration index={i} Icon={Icon} tags={tags} />
        </section>
      ))}
      <section className="wrap faq appear" id="questions">
        <div className="kicker">Frequently asked questions</div>
        <h2>Before you start</h2>
        {[
          [
            "Can I try ResolveDesk without signing up?",
            "Yes. Open Sign in and choose a sample workspace for your role.",
          ],
          [
            "What can AI change?",
            "AI suggests a category or possible duplicates. A staff member reviews the result before a change is applied.",
          ],
          [
            "How do I open a real ticket?",
            "Sign in with email or Google, join an enabled workspace and select New ticket.",
          ],
          [
            "Who sees internal notes?",
            "Only staff with access to the ticket can see internal notes. Customers see public messages.",
          ],
        ].map(([q, a]) => (
          <details key={q}>
            <summary>
              {q}
              <Plus size={18} />
            </summary>
            <p>{a}</p>
          </details>
        ))}
      </section>
      <section className="closing">
        <h2>
          {session
            ? "Ready to get back to work?"
            : "Ready for your first ticket?"}
        </h2>
        <a href={session ? dashboard : "/sign-up"} className="cta">
          {session ? "Open workspace" : "Create an account"}{" "}
          <ArrowRight size={18} />
        </a>
      </section>
      <footer className="wrap split">
        <Logo />
        <span>ResolveDesk · Dev-Force</span>
        <a href="#top">Back to top ↑</a>
      </footer>
    </main>
  );
}
