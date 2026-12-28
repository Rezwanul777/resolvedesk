"use client";
import { useState, useEffect } from "react";
import { ArrowLeft, Sparkles, Paperclip } from "lucide-react";
import {
  useDesk,
  useData,
  rows,
  title,
  options,
  priorities,
  date,
  Tag,
  Form,
  FileInput,
  LocalAttachment,
  upload,
  Empty,
} from "./common";
const transition = {
  OPEN: ["IN_PROGRESS"],
  IN_PROGRESS: ["WAITING_FOR_CUSTOMER", "RESOLVED"],
  WAITING_FOR_CUSTOMER: ["IN_PROGRESS"],
  RESOLVED: ["IN_PROGRESS", "CLOSED"],
  CLOSED: [],
};
export function InboxView() {
  const { open, customer } = useDesk();
  const [q, search] = useState(""),
    [status, statusOf] = useState(""),
    [priority, priorityOf] = useState(""),
    [page, to] = useState(1);
  const [filter, apply] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => {
      apply(q);
      to(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [q]);
  const params = new URLSearchParams({
    view: customer ? "customer" : "staff",
    page,
    pageSize: 30,
    ...(filter ? { q: filter } : {}),
    ...(status ? { status } : {}),
    ...(priority ? { priority } : {}),
  });
  const data = rows(useData("tickets?" + params, [], 30000)).filter(
    (t) =>
      (!status || t.status === status) &&
      (!priority || t.priority === priority),
  );
  return (
    <div className="box">
      <div className="line">
        <input
          aria-label="Search tickets"
          placeholder="Search tickets…"
          value={q}
          onChange={(e) => search(e.target.value)}
        />
        <select
          aria-label="Status"
          onChange={(e) => {
            to(1);
            statusOf(e.target.value);
          }}
        >
          <option value="">All statuses</option>
          {options(Object.keys(transition))}
        </select>
        <select
          aria-label="Priority"
          onChange={(e) => {
            to(1);
            priorityOf(e.target.value);
          }}
        >
          <option value="">All priorities</option>
          {options(priorities)}
        </select>
      </div>
      {!data.length && <Empty text="No matching tickets." />}
      {data.map((t) => (
        <button key={t.id} className="ticket row" onClick={() => open(t.id)}>
          <div>
            <small>
              {t.ref} · {date(t.createdAt)}
            </small>
            <strong>{t.subject}</strong>
          </div>
          {!customer && <small>{t.owner?.name || "Unassigned"}</small>}
          <Tag v={t.priority} />
          <Tag v={t.status} />
        </button>
      ))}
      {(page > 1 || data.length === 30) && (
        <div className="line">
          <button disabled={page === 1} onClick={() => to(page - 1)}>
            Previous
          </button>
          Page {page}
          <button disabled={data.length < 30} onClick={() => to(page + 1)}>
            Next
          </button>
        </div>
      )}
    </div>
  );
}
export function NewTicket() {
  const { call, open, demo } = useDesk(),
    cats = rows(useData("categories"));
  return (
    <div className="box">
      <h2>How can we help?</h2>
      <Form
        cls="stack"
        button="Submit ticket"
        submit={async ({ file, ...body }) => {
          const r = await call("tickets", "POST", {
            ...body,
            ...(await upload(call, file, demo)),
          });
          open(r.id);
        }}
      >
        <label>
          Subject
          <input name="subject" minLength={3} maxLength={160} required />
        </label>
        <label>
          Category
          <select name="categoryId" required>
            <option value="">Choose category</option>
            {options(cats)}
          </select>
        </label>
        <label>
          Urgency
          <select name="requestedUrgency" defaultValue="MEDIUM">
            {options(priorities)}
          </select>
        </label>
        <label>
          Description
          <textarea
            name="description"
            minLength={10}
            maxLength={5000}
            required
            rows={6}
          />
        </label>
        <FileInput />
      </Form>
    </div>
  );
}
export function Ticket({ id }) {
  const { customer, manager, call, open, run, demo } = useDesk();
  const base = "tickets/" + id,
    view = "?view=" + (customer ? "customer" : "staff");
  const t = useData(base + view, null, 20000);
  const messages = rows(
    useData(base + "/messages" + view + "&limit=100", [], 15000),
  );
  const activity = rows(useData(base + "/activity" + view));
  const targets = rows(useData(!customer && base + "/sla-targets", [], 20000));
  const cats = rows(useData("categories"));
  const update = (body) =>
    call(base, "PATCH", { expectedVersion: t.version, ...body });
  return (
    <>
      <button onClick={() => open("")}>
        <ArrowLeft size={15} /> Back to tickets
      </button>
      {t && (
        <div className="columns">
          <div className="stack">
            <div className="box">
              <small>
                {t.ref} · {date(t.createdAt)} · {t.category?.name}
              </small>
              <h2>{t.subject}</h2>
              <div className="line">
                <Tag v={t.status} />
                <Tag v={t.priority} />
                {!customer && <span>{t.owner?.name || "Unassigned"}</span>}
              </div>
              {!customer && !t.owner && <p>Unassigned · A manager can assign this ticket under Ticket controls.</p>}
              {messages.map((m) => (
                <article key={m.id} className={"msg " + m.visibility}>
                  <b>{m.authorName}</b>{" "}
                  <small>
                    {date(m.createdAt)}{" "}
                    {m.visibility === "INTERNAL" ? " · Staff note" : ""}
                  </small>
                  <p>{m.body}</p>
                  {m.attachments?.map((a) => demo ? (
                    <LocalAttachment key={a.id} file={a.file} />
                  ) : (
                    <button
                      key={a.id}
                      onClick={() =>
                        run(async () => {
                          const { url } = await call(
                            "attachments/" + a.id + "/download",
                          );
                          if (new URL(url).protocol === "https:")
                            location.assign(url);
                        }, "")
                      }
                    >
                      <Paperclip size={13} />
                      {a.fileName}
                    </button>
                  ))}
                </article>
              ))}
              {t.status !== "CLOSED" && (
                <Reply t={t} path={base + "/messages" + view} />
              )}
            </div>
            {customer && ["RESOLVED", "CLOSED"].includes(t.status) && (
              <div className="box">
                <h3>Rate your support</h3>
                <Form
                  button="Send feedback"
                  submit={({ stars, comment }) =>
                    call(base + "/feedback", "POST", {
                      stars: +stars,
                      ...(comment ? { comment } : {}),
                    })
                  }
                >
                  <select name="stars">
                    {[5, 4, 3, 2, 1].map((i) => (
                      <option key={i} value={i}>
                        {"★".repeat(i)}
                      </option>
                    ))}
                  </select>
                  <input name="comment" placeholder="Optional comment" />
                </Form>
              </div>
            )}
            <details className="box">
              <summary>Activity · {activity.length}</summary>
              {activity.map((a) => (
                <div className="row" key={a.id}>
                  {title(a.action)}
                  <small>{date(a.createdAt)}</small>
                </div>
              ))}
            </details>
          </div>
          {!customer && (
            <div className="stack">
              <Assist t={t} base={base} cats={cats} />
              <div className="box">
                <h3>Service deadlines</h3>
                {targets.map((s) => (
                  <div className="row" key={s.kind}>
                    <span>
                      {title(s.kind)}
                      <small>{date(s.dueAt)}</small>
                    </span>
                    <Tag v={s.status} />
                  </div>
                ))}
              </div>
              <div className="box">
                <h3>Ticket controls</h3>
                <div className="line">
                  {transition[t.status]?.map((status) => (
                    <button
                      key={status}
                      onClick={() => run(() => update({ status }))}
                    >
                      {title(status)}
                    </button>
                  ))}
                </div>
                {manager && (
                  <Controls t={t} update={update} cats={cats} key={t.version} />
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </>
  );
}
function Reply({ t, path }) {
  const { customer, call, manager, demo } = useDesk(),
    replies = rows(useData(!customer && "saved-replies")),
    members = rows(useData(manager && !customer && "members?pageSize=100"));
  const [body, set] = useState(""),
    [note, toggle] = useState(false);
  return (
    <Form
      button={
        note
          ? "Add private note"
          : t.status === "RESOLVED" && customer
            ? "Reopen and reply"
            : "Send reply"
      }
      cls="stack"
      reset
      submit={async ({ file, mention }) => {
        await call(path, "POST", {
          body,
          clientMessageId: crypto.randomUUID(),
          visibility: note ? "INTERNAL" : "PUBLIC",
          requestReopen: customer && t.status === "RESOLVED",
          ...(note && mention ? { mentionMemberIds: [mention] } : {}),
          ...(await upload(call, file, demo)),
        });
        set("");
        toggle(false);
      }}
    >
      {!customer && (
        <div className="line">
          <select
            value={note ? "note" : "reply"}
            onChange={(e) => toggle(e.target.value === "note")}
          >
            <option value="reply">Public reply</option>
            <option value="note">Private note</option>
          </select>
          <select
            value=""
            onChange={(e) =>
              set(
                body +
                  (replies.find((r) => r.id === e.target.value)?.body || ""),
              )
            }
          >
            <option value="">Insert saved reply</option>
            {options(replies.map((r) => ({ id: r.id, name: r.title })))}
          </select>
        </div>
      )}
      {note &&
        (manager ? (
          <select name="mention">
            <option value="">Mention a member</option>
            {options(
              members
                .filter((m) => m.active)
                .map((m) => ({ id: m.id, name: m.user.name })),
            )}
          </select>
        ) : (
          <input name="mention" placeholder="Mention member ID (optional)" />
        ))}
      <textarea
        required
        rows={4}
        maxLength={5000}
        value={body}
        onChange={(e) => set(e.target.value)}
        placeholder={note ? "Visible only to staff" : "Write a reply…"}
      />
      <FileInput />
    </Form>
  );
}
function Controls({ t, update, cats }) {
  const teams = rows(useData("teams?pageSize=100")),
    [team, pick] = useState(t.teamId || "");
  const members = rows(useData(team && "teams/" + team + "/members"));
  return (
    <>
      <Form submit={update}>
        <select name="priority" defaultValue={t.priority}>
          {options(priorities)}
        </select>
      </Form>
      <Form submit={update}>
        <select name="categoryId" defaultValue={t.categoryId}>
          {options(cats)}
        </select>
      </Form>
      <Form
        button="Assign"
        submit={({ owner }) =>
          update({ assignment: { teamId: team, ownerId: owner || null } })
        }
      >
        <select required value={team} onChange={(e) => pick(e.target.value)}>
          <option value="">Team</option>
          {options(teams)}
        </select>
        <select
          name="owner"
          key={team + members.length}
          defaultValue={team === t.teamId ? t.owner?.id || "" : ""}
        >
          <option value="">Unassigned</option>
          {options(
            members
              .filter((m) => m.active)
              .map((m) => ({ id: m.id, name: m.member.user.name })),
          )}
        </select>
      </Form>
    </>
  );
}
function Assist({ base, t, cats }) {
  const { demo, call, run, open, busy, refresh, notice } = useDesk();
  const pending = rows(
    useData(base + "/suggestions?status=PENDING", [], 30000),
  );
  const links = rows(useData(base + "/duplicates"));
  const history = rows(useData(base + "/suggestions"));
  const [job, setJob] = useState(null),
    [waiting, wait] = useState(false);
  const active = ["OPEN", "IN_PROGRESS", "WAITING_FOR_CUSTOMER"].includes(
      t.status,
    ),
    other = t.category?.name === "Other";
  useEffect(() => {
    let gone = false,
      timer;
    if (!job) return;
    const poll = async () => {
      try {
        const next = await call(base + "/suggestion-jobs/" + job.jobId);
        if (gone) return;
        if (next.status === "SUCCEEDED" || next.status === "FAILED") {
          setJob(null);
          wait(false);
          notice(next.errorCode || "Review the suggestion below.");
          refresh();
          return;
        }
        if (Date.now() - job.start > 120000) {
          wait(false);
          notice("Still queued. Check the job again shortly.");
          return;
        }
        timer = setTimeout(poll, 3000);
      } catch (e) {
        if (!gone) {
          notice(e.message);
          wait(false);
        }
      }
    };
    timer = setTimeout(poll, 1200);
    return () => {
      gone = true;
      clearTimeout(timer);
    };
  }, [job, base, call]);
  function generate(type) {
    run(
      async () => {
        const r = await call(base + "/suggestions", "POST", { type });
        if (r.status !== "SUCCEEDED") {
          wait(true);
          setJob({ ...r, start: Date.now() });
        }
      },
      demo ? "Sample result ready" : "Checking ticket…",
    );
  }
  return (
    <div className="box assist">
      <h3>
        <Sparkles size={18} /> AI ticket assist
      </h3>
      <p>
        {demo
          ? "Demo suggestions use keywords and order numbers."
          : "Review suggestions before applying changes."}
      </p>
      {active && (
        <div className="line">
          <button
            disabled={!other || waiting || busy}
            onClick={() => generate("CATEGORY_CLASSIFICATION")}
          >
            Suggest category
          </button>
          <button
            disabled={waiting || busy}
            onClick={() => generate("DUPLICATE_DETECTION")}
          >
            Find duplicates
          </button>
        </div>
      )}
      {!other && active && (
        <small>Classification is available for Other tickets.</small>
      )}
      {waiting ? (
        <small>Analyzing ticket…</small>
      ) : (
        job && (
          <button
            onClick={() => {
              wait(true);
              setJob({ ...job, start: Date.now() });
            }}
          >
            Check job
          </button>
        )
      )}
      {pending.map((s) => {
        const review = (action, categoryId) =>
          call(base + "/suggestions/" + s.id, "PATCH", {
            expectedVersion: t.version,
            action,
            categoryId,
          });
        const r = s.result;
        return (
          <div className="suggestion" key={s.id}>
            <strong>{title(s.type)}</strong>
            <p>{r.reason || title(r.kind)}</p>
            {s.type === "CATEGORY_CLASSIFICATION" && (
              <>
                {r.categoryId && (
                  <button
                    className="primary"
                    onClick={() => run(() => review("accept"))}
                  >
                    Accept ·{" "}
                    {cats.find((c) => c.id === r.categoryId)?.name ||
                      "Category"}
                  </button>
                )}
                <Form
                  button="Override"
                  submit={(b) => review("override", b.categoryId)}
                >
                  <select required name="categoryId">
                    <option value="">Choose instead</option>
                    {options(cats.filter((c) => c.id !== t.categoryId))}
                  </select>
                </Form>
              </>
            )}
            {r.candidates?.map((c) => (
              <div key={c.ticketId}>
                <p>{c.reason}</p>
                <div className="line">
                  <button onClick={() => open(c.ticketId)}>
                    View {c.ticketId.slice(0, 8)} ↗
                  </button>
                  <button
                    className="primary"
                    onClick={() =>
                      run(() =>
                        call(base + "/duplicates", "POST", {
                          otherTicketId: c.ticketId,
                          suggestionId: s.id,
                        }),
                      )
                    }
                  >
                    Confirm link
                  </button>
                </div>
              </div>
            ))}
            <button onClick={() => run(() => review("dismiss"))}>
              Dismiss
            </button>
          </div>
        );
      })}
      {history.length > 0 && (
        <details>
          <summary>Review history</summary>
          {history.map((h) => (
            <div className="row" key={h.id}>
              <small>
                {title(h.type)} · {date(h.createdAt)}
              </small>
              <Tag v={h.status} />
            </div>
          ))}
        </details>
      )}
      {links.map((l) => (
        <div className="row" key={l.id}>
          <button onClick={() => open(l.ticketId)}>{l.ref} ↗</button>
          <button
            onClick={() =>
              run(() => call(base + "/duplicates/" + l.id, "DELETE"))
            }
          >
            Unlink
          </button>
        </div>
      ))}
    </div>
  );
}
