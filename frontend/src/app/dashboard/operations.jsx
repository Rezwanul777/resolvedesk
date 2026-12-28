"use client";
import { useState } from "react";
import {
  useDesk,
  useData,
  options,
  rows,
  title,
  date,
  Tag,
  Form,
  Metrics,
  Empty,
  roles,
  priorities,
} from "./common";
export function Library({ articles }) {
  const { call, manager, customer, demo } = useDesk(),
    [q, search] = useState("");
  const path = articles ? "articles" : "saved-replies",
    cats = rows(useData(articles && "categories"));
  const data = rows(
    useData(
      path + (articles ? "?view=" + (customer ? "customer" : "staff") : ""),
    ),
  ).filter(
    (x) =>
      (!customer || !demo || x.publicationState === "PUBLISHED") &&
      (x.currentVersion?.title || x.title || "")
        .toLowerCase()
        .includes(q.toLowerCase()),
  );
  return (
    <div className="stack">
      {!customer && (
        <details className="box">
          <summary>
            + {articles ? "Draft an article" : "Create saved reply"}
          </summary>
          <Form
            cls="stack"
            reset
            button="Create"
            submit={(b) => call(path, "POST", b)}
          >
            <input name="title" placeholder="Title" required />
            {articles ? (
              <select required name="categoryId">
                <option value="">Choose category</option>
                {options(cats)}
              </select>
            ) : (
              <select name="scope">
                <option value="personal">Personal</option>
                {manager && <option value="shared">Shared</option>}
              </select>
            )}
            <textarea
              required
              name="body"
              placeholder="Write the content…"
              rows={5}
            />
          </Form>
        </details>
      )}
      <input
        placeholder="Search by title"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      {data.map((x) => (
        <Entry
          key={x.id}
          item={x}
          articles={articles}
          path={path + "/" + x.id}
        />
      ))}
      {!data.length && <Empty />}
    </div>
  );
}
function Entry({ item, articles, path }) {
  const { call, manager, customer, run } = useDesk(),
    [show, set] = useState(false);
  const detail = useData(
    articles && show && path + "?view=" + (customer ? "customer" : "staff"),
    {},
  );
  const v = articles
    ? detail.versions?.[0] || detail.publishedVersion || item.currentVersion
    : item;
  return (
    <details className="box" onToggle={(e) => set(e.currentTarget.open)}>
      <summary>
        {v?.title} <Tag v={item.publicationState || item.scope} />
      </summary>
      <p>{v?.body}</p>
      {!customer &&
        (articles || manager || item.scope === "personal") &&
        v?.body && (
          <Form
            key={v.id}
            cls="stack"
            button={articles ? "Save new version" : "Update reply"}
            submit={(b) =>
              call(
                path + (articles ? "/versions" : ""),
                articles ? "POST" : "PATCH",
                b,
              )
            }
          >
            <input name="title" defaultValue={v.title} required />
            <textarea rows={4} name="body" defaultValue={v.body} required />
          </Form>
        )}
      {articles && manager && (
        <div className="line">
          <button
            onClick={() =>
              run(() =>
                call(path + "/publication", "PUT", {
                  action: "publish",
                  versionId: v.id,
                }),
              )
            }
          >
            Publish current version
          </button>
          {item.publicationState === "PUBLISHED" && (
            <button
              onClick={() =>
                confirm("Withdraw this article?") &&
                run(() =>
                  call(path + "/publication", "PUT", { action: "withdraw" }),
                )
              }
            >
              Withdraw
            </button>
          )}
        </div>
      )}
      {articles &&
        detail.versions?.slice(1).map((ver) => (
          <details key={ver.id}>
            <summary>
              Version {ver.versionNumber} · {ver.title}
            </summary>
            <p>{ver.body}</p>
          </details>
        ))}
      {!articles && (manager || item.scope === "personal") && (
        <button
          onClick={() =>
            confirm("Delete this reply?") && run(() => call(path, "DELETE"))
          }
        >
          Delete
        </button>
      )}
    </details>
  );
}
export function Platform() {
  const { call } = useDesk(),
    [page, next] = useState(1);
  const stats = useData("/admin/dashboard-stats", {}),
    users = rows(useData("/admin/users?page=" + page + "&limit=20")),
    logs = rows(useData("/admin/audit-logs?page=1&limit=40"));
  return (
    <div className="stack">
      <Metrics data={stats.users || {}} />
      <div className="box">
        <h2>Platform users</h2>
        <p>Platform roles are separate from workspace permissions.</p>
        {users.map((x) => (
          <div key={x.id} className="row">
            <span>
              <b>{x.name}</b>
              <small>
                {x.email} · {title(x.status)}
              </small>
            </span>
            <Form
              submit={(b) => {
                if (!confirm("Change platform access for " + x.name + "?"))
                  throw Error("Cancelled");
                return call("/admin/users/" + x.id + "/role", "PATCH", b);
              }}
            >
              <select name="role" defaultValue={x.role}>
                {options(["ADMIN", ...roles])}
              </select>
            </Form>
          </div>
        ))}
        {(page > 1 || users.length === 20) && (
          <div className="line">
            <button disabled={page === 1} onClick={() => next(page - 1)}>
              Previous
            </button>
            {page}
            <button disabled={users.length < 20} onClick={() => next(page + 1)}>
              Next
            </button>
          </div>
        )}
      </div>
      <div className="box">
        <h2>Recent audit log</h2>
        {logs.map((x) => (
          <div key={x.id} className="row">
            <span>
              {title(x.action)} · {title(x.entity)}
            </span>
            <small>{date(x.createdAt)}</small>
          </div>
        ))}
        {!logs.length && <Empty />}
      </div>
    </div>
  );
}
function RoleSelect({ values = [] }) {
  return (
    <div className="line">
      {roles.map((r) => (
        <label key={r}>
          <input
            type="checkbox"
            name="roles"
            value={r}
            defaultChecked={values.includes(r)}
          />
          {title(r)}
        </label>
      ))}
    </div>
  );
}
export function Management({ page }) {
  const { demo, call, run, admin, manager } = useDesk();
  const members = rows(
    useData(
      ["Members", "Teams", "SLA policies"].includes(page) &&
        "members?pageSize=100",
    ),
  );
  const teams = rows(
    useData(
      ["Teams", "Categories", "Settings"].includes(page) &&
        "teams?pageSize=100",
    ),
  );
  const settings = useData(
    ["Settings", "SLA policies"].includes(page) && "settings",
    {},
  );
  const cats = rows(useData(page === "Categories" && "categories"));
  const policies = rows(useData(page === "SLA policies" && "sla/policies"));
  const reports = useData(page === "Reports" && "reports/summary", {});
  if (page === "Reports")
    return (
      <>
        <h2>Service overview</h2>
        <Metrics data={reports} />
        <div className="box">
          <h3>SLA compliance</h3>
          <progress value={reports.slaCompliancePct || 0} max="100" />
          <p>
            {reports.slaMet ?? 0} of {reports.slaEligible ?? 0} eligible targets
            met. Times are in minutes.
          </p>
        </div>
      </>
    );
  if (page === "Settings")
    return (
      <div className="stack">
        {settings.name && (
          <div className="box">
            <h2>{settings.name}</h2>
            <p>Workspace ID · {demo ? "Sample" : settings.id}</p>
            <p>
              {settings.timeZone} · Customer portal{" "}
              {settings.portalEnabled ? "open" : "closed"}
            </p>
            {admin && (
              <Form
                cls="stack"
                submit={(b) =>
                  call("settings", "PATCH", {
                    ...b,
                    portalEnabled: b.portalEnabled === "on",
                  })
                }
              >
                <label>
                  Workspace name
                  <input name="name" required defaultValue={settings.name} />
                </label>
                <label>
                  Time zone
                  <input
                    required
                    name="timeZone"
                    defaultValue={settings.timeZone}
                  />
                </label>
                <label>
                  <input
                    type="checkbox"
                    name="portalEnabled"
                    defaultChecked={settings.portalEnabled}
                  />{" "}
                  Allow customer joins
                </label>
              </Form>
            )}
            {manager && (
              <Form
                button="Set default queue"
                submit={(b) => call("routing/default", "PUT", b)}
              >
                <select
                  key={teams.length}
                  name="teamId"
                  defaultValue={settings.defaultTeamId}
                >
                  {options(teams)}
                </select>
              </Form>
            )}
          </div>
        )}
        {admin && (
          <div className="box">
            <h2>AI suggestions</h2>
            <p>
              Enable classification and duplicate detection for this workspace.
              Disabling AI invalidates pending jobs and reviews.
            </p>
            <div className="line">
              {[true, false].map((enabled) => (
                <button
                  key={String(enabled)}
                  onClick={() => {
                    if (enabled || confirm("Invalidate pending AI work?"))
                      run(
                        () => call("settings/ai", "PATCH", { enabled }),
                        enabled ? "AI enabled" : "AI disabled",
                      );
                  }}
                >
                  {enabled ? "Enable" : "Disable"} AI
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  if (page === "Members")
    return (
      <div className="stack">
        {admin && !demo && (
          <details className="box">
            <summary>Invite a teammate</summary>
            <Form
              cls="stack"
              button="Send invitation"
              submit={({ email }, fd) =>
                call("invitations", "POST", {
                  email,
                  roles: fd.getAll("roles"),
                })
              }
            >
              <input
                name="email"
                required
                type="email"
                placeholder="Email address"
              />
              <RoleSelect />
            </Form>
          </details>
        )}
        {members.map((x) => (
          <div className="box" key={x.id}>
            <div className="row">
              <span>
                <b>{x.user.name}</b>
                <small>{x.user.email}</small>
              </span>
              {x.roles.map((r) => (
                <Tag key={r} v={r} />
              ))}
              <Tag v={x.active ? "ACTIVE" : "INACTIVE"} />
            </div>
            {admin && (
              <details>
                <summary>Manage access</summary>
                <Form
                  cls="stack"
                  button="Update roles"
                  submit={(_, fd) => {
                    const roles = fd.getAll("roles");
                    if (!roles.length) throw Error("Select at least one role");
                    return call("members/" + x.id + "/roles", "PUT", { roles });
                  }}
                >
                  <RoleSelect values={x.roles} />
                </Form>
                <button
                  onClick={() =>
                    confirm("Change this membership?") &&
                    run(() =>
                      call("members/" + x.id, "PATCH", { active: !x.active }),
                    )
                  }
                >
                  {x.active ? "Deactivate" : "Activate"}
                </button>
              </details>
            )}
          </div>
        ))}
      </div>
    );
  if (page === "SLA policies")
    return (
      <div className="stack">
        <div className="box">
          <h2>Deadlines in minutes</h2>
          <p>
            Set a warning shorter than both deadlines. Changes apply to new
            tickets.
          </p>
          {priorities.map((priority) => {
            const p = policies.find((x) => x.priority === priority);
            return (
              <Form
                key={priority + !!p}
                cls="row"
                submit={(b) => {
                  const v = Object.fromEntries(
                    Object.entries(b).map(([k, x]) => [k, +x]),
                  );
                  if (
                    v.warnBeforeMinutes >=
                    Math.min(v.replyMinutes, v.resolveMinutes)
                  )
                    throw Error("Warning must precede both deadlines.");
                  return call("sla/policies/" + priority, "PUT", v);
                }}
              >
                <Tag v={priority} />
                {["replyMinutes", "resolveMinutes", "warnBeforeMinutes"].map(
                  (k) => (
                    <label key={k}>
                      {title(k).replace(" minutes", "")}
                      <input
                        name={k}
                        type="number"
                        min="1"
                        required
                        defaultValue={p?.[k]}
                      />
                    </label>
                  ),
                )}
              </Form>
            );
          })}
        </div>
        <div className="box">
          <h3>Escalation recipients</h3>
          {settings.escalationMemberIds && (
            <Form
              cls="stack"
              submit={(_, fd) => {
                const ids = fd.getAll("id");
                if (!ids.length) throw Error("Select at least one manager.");
                return call("sla/escalation", "PUT", {
                  escalationMemberIds: ids,
                });
              }}
            >
              {members
                .filter((x) => x.active && x.roles.includes("MANAGER"))
                .map((m) => (
                  <label key={m.id}>
                    <input
                      type="checkbox"
                      name="id"
                      value={m.id}
                      defaultChecked={settings.escalationMemberIds.includes(
                        m.id,
                      )}
                    />
                    {m.user.name}
                  </label>
                ))}
            </Form>
          )}
        </div>
      </div>
    );
  const team = page === "Teams",
    path = team ? "teams" : "categories",
    edit = team ? admin : manager;
  return (
    <div className="stack">
      {edit && (
        <div className="box">
          <Form
            reset
            button={team ? "Add team" : "Add category"}
            submit={(b) => call(path, "POST", b)}
          >
            <input name="name" placeholder="Name" required />
          </Form>
        </div>
      )}
      {(team ? teams : cats).map((x) => (
        <details className="box" key={x.id}>
          <summary>{x.name}</summary>
          {edit && (
            <Form
              button="Rename"
              submit={(b) => call(path + "/" + x.id, "PATCH", b)}
            >
              <input required name="name" defaultValue={x.name} />
            </Form>
          )}
          {team ? (
            <Team x={x} members={members} />
          ) : (
            <>
              <Form
                button="Route tickets"
                submit={(b) =>
                  call("categories/" + x.id + "/routing", "PUT", {
                    teamId: b.teamId || null,
                  })
                }
              >
                <select
                  key={teams.length}
                  name="teamId"
                  defaultValue={x.routeTeamId || ""}
                >
                  <option value="">Default team</option>
                  {options(teams)}
                </select>
              </Form>
              {x.name !== "Other" && (
                <button
                  onClick={() =>
                    confirm("Deactivate this category?") &&
                    run(() =>
                      call("categories/" + x.id, "PATCH", { active: false }),
                    )
                  }
                >
                  Deactivate category
                </button>
              )}
            </>
          )}
        </details>
      ))}
    </div>
  );
}
function Team({ x, members }) {
  const { admin, run, call } = useDesk(),
    path = "teams/" + x.id + "/members",
    group = rows(useData(path)).filter((a) => a.active);
  return (
    <>
      {group.map((m) => (
        <div className="row" key={m.id}>
          {m.member.user.name}
          {admin && (
            <button
              onClick={() =>
                confirm("Remove this member from the team?") &&
                run(() => call(path + "/" + m.memberId, "DELETE"))
              }
            >
              Remove
            </button>
          )}
        </div>
      ))}
      {admin && (
        <Form
          button="Add member"
          submit={(b) => call(path + "/" + b.id, "PUT", {})}
        >
          <select name="id" required>
            <option value="">Choose member</option>
            {options(
              members
                .filter(
                  (m) => m.active && !group.some((g) => g.memberId === m.id),
                )
                .map((m) => ({ id: m.id, name: m.user.name })),
            )}
          </select>
        </Form>
      )}
    </>
  );
}
export function Profile() {
  const { user, w, demo, call } = useDesk();
  const reload = async (p) => {
    await p;
    location.reload();
  };
  return (
    <div className="stack">
      <div className="box">
        <h2>{user.name}</h2>
        <p>{user.email}</p>
        <p>
          {w?.name} · {w?.roles.map(title).join(", ")}
        </p>
        {!demo && (
          <Form
            button="Update photo"
            submit={(_, fd) => call("/user/profile-image", "PATCH", fd)}
          >
            <input
              name="profileImage"
              type="file"
              accept="image/jpeg,image/png"
              required
            />
          </Form>
        )}
      </div>
      {!demo && (
        <>
          <div className="box">
            <h3>Join a customer portal</h3>
            <p>Ask the support team for its workspace ID.</p>
            <Form
              button="Join"
              submit={({ id }) =>
                reload(
                  call(
                    "/workspaces/" + encodeURIComponent(id.trim()) + "/join",
                    "POST",
                    {},
                  ),
                )
              }
            >
              <input
                name="id"
                required
                placeholder="Workspace UUID"
                pattern="[a-fA-F0-9-]{36}"
              />
            </Form>
          </div>
          <div className="box">
            <h3>Accept an invitation</h3>
            <Form
              button="Accept"
              submit={(b) =>
                reload(
                  call("/invitations/accept", "POST", b).then(() =>
                    sessionStorage.removeItem("invitation"),
                  ),
                )
              }
            >
              <input
                name="token"
                required
                defaultValue={sessionStorage.getItem("invitation") || ""}
                placeholder="Invitation token"
              />
            </Form>
          </div>
          <div className="box">
            <h3>Create workspace</h3>
            <Form
              button="Create"
              submit={(b) => reload(call("/workspaces", "POST", b))}
            >
              <input name="name" required placeholder="Workspace name" />
              <input name="slug" required placeholder="workspace-slug" />
              <input name="timeZone" required defaultValue="Asia/Dhaka" />
            </Form>
          </div>
        </>
      )}
    </div>
  );
}
