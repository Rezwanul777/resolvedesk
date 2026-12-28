  const now = () => new Date().toISOString(),
    ago = (n) => new Date(Date.now() - n * 60000).toISOString(),
    uid = () => crypto.randomUUID();
function initial() {
  const members = ["Admin", "Manager", "Agent", "Customer"].map((r, i) => ({
    id: String(i),
    user: { name: ["Alex Lee", "Salma Khan", "Nova Roy", "Mira Rahman"][i] },
    active: true,
    roles: [i ? r.toUpperCase() : "WORKSPACE_ADMIN"],
  }));

  const names = ["Other", "Delivery", "Billing", "Account"];
  const categories = names.map((name, i) => ({
    name,
    id: "cat" + i,
    active: true,
  }));
  const tickets = [
    "Missing parcel for order #1042",
    "Delivery marked complete #1042",
    "Invoice amount is incorrect",
    "Unable to update my password",
    "Refund received",
  ].map((subject, i) => ({
    id: "t" + i,
    subject,
    ref: "RD-" + (1042 - i),
    status: [
      "OPEN",
      "IN_PROGRESS",
      "WAITING_FOR_CUSTOMER",
      "RESOLVED",
      "CLOSED",
    ][i],
    priority: ["HIGH", "MEDIUM", "LOW", "HIGH", "MEDIUM"][i],
    categoryId: "cat" + [0, 1, 2, 3, 2][i],
    version: 1,
    teamId: "a",
    createdAt: ago(8 + i * 54),
    owner: { id: "nova", name: "Nova Roy" },
  }));
  const store = {
    tickets: tickets,
    members: members,
    categories: categories,
    teams: [{ id: "a", name: "Support" }],
    "teams/a/members": [
      { id: "nova", memberId: "2", member: members[2], active: true },
    ],
    "admin/users": members.map((m, i) => ({
      id: m.id,
      name: m.user.name,
      role: i ? m.roles[0] : "ADMIN",
      status: "ACTIVE",
    })),
    "admin/audit-logs": [
      { id: "log", action: "WORKSPACE_CREATED", createdAt: ago(180) },
    ],
    "admin/dashboard-stats": {
      users: { total: 4, customers: 1, agents: 1, managers: 1, admins: 1 },
    },
    settings: {
      name: "Northstar",
      slug: "northstar",
      timeZone: "Asia/Dhaka",
      portalEnabled: true,
      defaultTeamId: "a",
      escalationMemberIds: ["1"],
    },
    "reports/summary": {
      volume: 5,
      backlog: 3,
      avgFirstReplyMinutes: 8.4,
      avgResolutionMinutes: 42,
      slaMet: 8,
      slaEligible: 10,
      slaCompliancePct: 80,
      csatAverage: 4.5,
      csatCount: 2,
    },
    notifications: [
      {
        id: "n",
        ticketId: "t0",
        type: "SLA_WARNING", recipients: ["Agent","Manager"],
        createdAt: ago(3),
      },
    ],
    "sla/policies": ["URGENT", "HIGH", "MEDIUM", "LOW"].map((priority, i) => ({
      priority,
      replyMinutes: 15 * (i + 1),
      resolveMinutes: 120 * (i + 1),
      warnBeforeMinutes: 5,
    })),
    "saved-replies": [
      {
        id: "r",
        title: "Delivery follow-up",
        scope: "shared",
        body: "Thanks for letting us know. I’ll check with the courier and update you here.",
      },
    ],
    articles: [
      {
        id: "a",
        publicationState: "PUBLISHED",
        currentVersion: {
          id: "v1",
          title: "How to track your order",
          body: "Open Orders, select the parcel and choose Track shipment. If it looks wrong, send us the order number.",
        },
      },
    ],
  };
  store.notifications.push({id:uid(),ticketId:"t0",type:"STAFF_REPLY",recipients:["Customer"],createdAt:ago(4)});
  store.settings.aiEnabled = true;
  tickets.forEach((t, i) => seed(store,t, [
        "The tracking page says delivered, but my parcel never arrived. Can you help?",
        "My order #1042 still hasn't arrived. Please check delivery.",
        "I see a second charge on my bill.",
        "I need a new reset link.",
        "My refund has arrived. Thank you!",
      ][i]));
  return store;
}
function seed(store,t, body, attachments = []) {
    const p = "tickets/" + t.id + "/";
    store[p + "messages"] = [
      {
        id: uid(),
        authorName: "Mira Rahman",
        body,
        attachments,
        createdAt: t.createdAt,
        visibility: "PUBLIC",
      },
    ];
    store[p + "activity"] = [
      { id: uid(), action: "TICKET_CREATED", createdAt: t.createdAt },
    ];
    store[p + "sla-targets"] = ["FIRST_REPLY", "RESOLUTION"].map((kind, i) => ({
      kind,
      status: ["CLOSED", "RESOLVED"].includes(t.status) ? "MET" : "PENDING",
      dueAt: ago(-15 - 90 * i),
    }));
    store[p + "suggestions"] = [];
    store[p + "duplicates"] = [];
  }

function notify(store,t,type,recipients) {
  store.notifications.unshift({id:uid(),type,ticketId:t.id,createdAt:now(),recipients});
}
function tick(store) {
  let dirty=false;
  for(const t of store.tickets) {
    if(!t.liveDemo) continue;
    for(const goal of store["tickets/"+t.id+"/sla-targets"]) {
      if(goal.completedAt || goal.status==="BREACHED") continue;
      const status=Date.now()>=Date.parse(goal.dueAt)?"BREACHED":Date.now()>=Date.parse(goal.warnAt)?"WARNING":"RUNNING";
      if(status===goal.status) continue;
      dirty=true;
      goal.status=status;
      const type=status==="WARNING"?"SLA_WARNING":"SLA_BREACH";
      notify(store,t,type,["Manager",...(t.owner?["Agent"]:[])]);
      store["tickets/"+t.id+"/activity"].unshift({id:uid(),action:type+"_"+goal.kind,createdAt:now(),internal:true});
      if(status==="BREACHED") {
        t.priority=({LOW:"MEDIUM",MEDIUM:"HIGH",HIGH:"URGENT",URGENT:"URGENT"})[t.priority];
        t.version++;
      }
    }
  }
  return dirty;
}
function finish(store,t,kind) {
  const goal=store["tickets/"+t.id+"/sla-targets"].find(x=>x.kind===kind);
  if(goal && !goal.completedAt && goal.status!=="MET"){
    goal.completedAt=now();
    goal.status=Date.parse(goal.completedAt)<=Date.parse(goal.dueAt)?"MET":"BREACHED";
  }
}
function report(store){
  const data={...store["reports/summary"]};
  data.volume=store.tickets.length;
  data.backlog=store.tickets.filter(t=>!["CLOSED","RESOLVED"].includes(t.status)).length;
  for(const t of store.tickets){
    const base="tickets/"+t.id+"/";
    const rating=store[base+"feedback"];
    if(rating) data.csatAverage=(data.csatAverage*data.csatCount+rating.stars)/++data.csatCount;
    for(const g of store[base+"sla-targets"]){
      if(!t.liveDemo&&!g.completedAt)continue;
      if(["MET","BREACHED"].includes(g.status))data.slaEligible++;
      if(g.status==="MET")data.slaMet++;
    }
  }
  for(const [kind,key,n] of [["FIRST_REPLY","avgFirstReplyMinutes",5],["RESOLUTION","avgResolutionMinutes",2]]){
    const times=store.tickets.flatMap(t=>store["tickets/"+t.id+"/sla-targets"].filter(g=>g.kind===kind&&g.completedAt).map(g=>(Date.parse(g.completedAt)-Date.parse(t.createdAt))/60000));
    data[key]=+((data[key]*n+times.reduce((a,b)=>a+b,0))/(n+times.length)).toFixed(2);
  }
  data.csatAverage=+data.csatAverage.toFixed(2);
  data.slaCompliancePct=+(data.slaMet*100/data.slaEligible).toFixed(2);
  return data;
}
function request(store,role,url,method,body) {
    const {tickets,members,categories}=store;
    const user=members[["Admin","Manager","Agent","Customer"].indexOf(role)];
    const customer=role==="Customer";
    const visible=t=>role!=="Agent"||store["teams/"+t.teamId+"/members"]?.some(m=>m.active&&m.memberId==="2"&&m.member.active);
    const inbox=store.notifications.filter(n=>n.recipients.includes(role)&&tickets.some(t=>t.id===n.ticketId&&visible(t)))
      .map(n=>({...n,readAt:n.readBy?.[role],ref:tickets.find(t=>t.id===n.ticketId)?.ref}));
    const path = url.split("?")[0].replace(/^\/workspaces\/demo\/|^\//, "");
    const [root, id, part, key] = path.split("/"),
      t = tickets.find((x) => x.id === id),
      base = root + "/" + id + "/";
    const list = store[path] || [],
      parent = store[path.slice(0, path.lastIndexOf("/"))],
      item = Array.isArray(parent)
        ? parent.find((x) => x.id === path.split("/").pop())
        : null;
    if(root==="tickets"&&id&&(!t||!visible(t))) throw Error("Ticket unavailable. Return to the inbox.");
    if (method === "GET") {
      if(path==="reports/summary")return report(store);
      if(path==="notifications")return inbox;
      if(path==="saved-replies")return list.filter(x=>x.scope==="shared"||x.author===role);
      if(customer&&part==="messages")return list.filter(x=>x.visibility==="PUBLIC");
      if(customer&&part==="activity")return list.filter(x=>!x.internal);

      if (path === "notifications/unread-count")
        return { count: inbox.filter((n) => !n.readAt).length };
      if (t && !part)
        return {
          ...t,
          category: categories.find((c) => c.id === t.categoryId),
        };
      if (root === "articles" && id)
        return { versions: [item.currentVersion], ...item.currentVersion };
      if (part === "suggestions")
        return structuredClone(
          url.includes("status=PENDING")
            ? list.filter(
                (a) =>
                  a.status === "PENDING" && a.sourceTicketVersion === t.version,
              )
            : list,
        );
      if (root === "tickets" && !id) {
        const q = new URLSearchParams(url.split("?")[1]);
        return tickets.filter(visible).filter(x=>(!q.get("priority")||x.priority===q.get("priority"))&&(!q.get("status")||x.status===q.get("status"))).filter(
          (x) =>
            !q.get("q") ||
            (x.subject + " " + x.ref)
              .toLowerCase()
              .includes(q.get("q").toLowerCase()),
        ).slice((Number(q.get("page")||1)-1)*30,Number(q.get("page")||1)*30);
      }
      return structuredClone(list);
    }
    if (root === "tickets" && !id) {
      const { attachments, ...fields } = body;
      const x = {
        ...fields, liveDemo:true,
        teamId:categories.find(c=>c.id===fields.categoryId)?.routeTeamId || store.settings.defaultTeamId || "a",
        id: uid(),
        ref: "RD-" + (1038 + tickets.length),
        createdAt: now(),
        status: "OPEN",
        priority: body.requestedUrgency || "MEDIUM",
        version: 1,
      };
      tickets.unshift(x);
      seed(store,x, body.description, attachments);
      const policy=store["sla/policies"].find(p=>p.priority===x.priority);
      for(const goal of store["tickets/"+x.id+"/sla-targets"]) {
        const mins=goal.kind==="FIRST_REPLY"?policy.replyMinutes:policy.resolveMinutes;
        goal.dueAt=ago(-mins);
        goal.warnAt=ago(policy.warnBeforeMinutes-mins);
        goal.status="RUNNING";
      }
      notify(store,x,"NEW_TICKET",["Manager","Agent"]);
      return x;
    }
    if (t) {
      if(body.expectedVersion!=null&&body.expectedVersion!==t.version)throw Error("CONFLICT · Ticket changed. Please retry.");
      if((part==="messages"||!part)&&role==="Agent"&&t.owner?.id!=="nova"&&!store["teams/"+t.teamId+"/members"]?.some(m=>m.id===t.owner?.id&&m.memberId==="2"))
        throw Error("Ask the Manager to assign this ticket to Nova Roy first.");
      if(part==="suggestions"&&!store.settings.aiEnabled)throw Error("AI disabled. Enable it in Admin settings.");
      if(body.status){
        if(body.status==="RESOLVED")finish(store,t,"RESOLUTION");
        notify(store,t,"TICKET_"+body.status,["Customer"]);
      }
      if (!part) {
        Object.assign(t, body);
        if (body.assignment) {
          t.teamId = body.assignment.teamId;
          const m = store["teams/" + t.teamId + "/members"]?.find(
            (x) => x.id === body.assignment.ownerId,
          );
          if(m)notify(store,t,"ASSIGNED",["Agent"]);
          t.owner = m ? { id: m.id, name: m.member.user.name } : null;
        }
        t.version++;
        store[base + "activity"].unshift({
          id: uid(),
          action: "TICKET_UPDATED",
          createdAt: now(),
        });
        return t;
      }
      if (part === "messages") {
        list.push({
          ...body,
          id: uid(),
          createdAt: now(),
          authorName: user.user.name,
        });
        if (body.requestReopen || (customer&&t.status==="WAITING_FOR_CUSTOMER")) t.status = "IN_PROGRESS";
        if(body.visibility==="PUBLIC"){
          if(!customer)finish(store,t,"FIRST_REPLY");
          notify(store,t,customer?"CUSTOMER_REPLY":"STAFF_REPLY",customer?["Agent","Manager"]:["Customer"]);
        }
        t.version++;
        return {};
      }
      if (part === "feedback") {
        if (store[path]) throw Error("Already rated");
        store[path] = body;
        return {};
      }
      if (part === "suggestions" && !key) {
        const text = t.subject + " " + store[base + "messages"][0].body;
        const suggestionId = uid(),
          jobId = uid();
        const cat = /delivery|parcel|shipment|order/i.test(text)
          ? 1
          : /bill|invoice|refund|payment/i.test(text)
            ? 2
            : /password|account/i.test(text)
              ? 3
              : 0;
        const candidates = tickets
          .filter(visible).filter(o=>!["RESOLVED","CLOSED"].includes(o.status)).filter(
            (o) =>
              o.id !== id &&
              text.match(/#\d+/)?.[0] &&
              (o.subject+" "+store["tickets/"+o.id+"/messages"][0].body).match(/#\d+/)?.[0]===text.match(/#\d+/)[0],
          )
          .map((o) => ({ ticketId: o.id, reason: "Same order number" }));
        list.unshift({
          id: suggestionId,
          type: body.type,
          status: "PENDING",
          createdAt:now(), sourceTicketVersion: t.version,
          result:
            body.type === "CATEGORY_CLASSIFICATION"
              ? {
                  kind: cat ? "SUGGESTED" : "NEEDS_REVIEW",
                  categoryId: cat ? "cat" + cat : null,
                  reason: cat
                    ? "The request contains " +
                      categories[cat].name.toLowerCase() +
                      " terms."
                    : "Choose a category manually.",
                }
              : {
                  kind: candidates.length ? "MATCHES" : "NO_MATCH",
                  candidates,
                },
        });
        return { jobId, status: "SUCCEEDED", suggestionId };
      }
      if (part === "suggestions") {
        item.status = ({dismiss:"DISMISSED",accept:"ACCEPTED",override:"OVERRIDDEN"})[body.action];
        if (body.action !== "dismiss") {
          t.categoryId = body.categoryId || item.result.categoryId;
          t.version++;
        }
        return {};
      }
      if(part==="duplicates"&&key&&method==="DELETE"&&item){
        const back="tickets/"+item.ticketId+"/duplicates";
        store[back]=store[back].filter(x=>x.id!==key);
      }
      if (part === "duplicates" && !key) {
        const other = tickets.find((x) => x.id === body.otherTicketId);
        if (!other) throw Error("Ticket not found");
        if (!list.some((x) => x.ticketId === other.id)) {
          const linkId=uid();
          list.push({ id: linkId, ref: other.ref, ticketId: other.id });
          store["tickets/"+other.id+"/duplicates"].push({id:linkId,ref:t.ref,ticketId:t.id});
        }
        const s = store[base + "suggestions"].find(
          (x) => x.id === body.suggestionId,
        );
        if (s) s.status = "ACCEPTED";
        return {};
      }
    }
    if (root === "notifications") {
      const n=store.notifications.find(n=>n.id===id);
      n.readBy??={}; n.readBy[role]??=now();
      return {};
    }
    if (root === "sla" && id === "policies") {
      Object.assign(
        store["sla/policies"].find((x) => x.priority === part),
        body,
      );
      return {};
    }
    if ((root === "sla" && id === "escalation") || path === "settings") {
      Object.assign(store.settings, body);
      return {};
    }
    if (path === "routing/default") {
      store.settings.defaultTeamId = body.teamId;
      return {};
    }
    if (path === "settings/ai") {
      store.settings.aiEnabled = body.enabled;
      if(!body.enabled)for(const ticket of tickets)for(const s of store["tickets/"+ticket.id+"/suggestions"])if(s.status==="PENDING")s.status="STALE";
      return {};
    }
    if (root === "articles") {
      const article = store.articles.find((x) => x.id === id);
      if (!id)
        store.articles.push({
          id: uid(),
          currentVersion: { ...body, id: uid() },
          publicationState: "DRAFT",
        });
      else if (part === "versions")
        article.currentVersion = { ...body, id: uid() };
      else
        article.publicationState =
          body.action === "publish" ? "PUBLISHED" : "WITHDRAWN";
      return {};
    }
    if (root === "admin" && key === "role") {
      store["admin/users"].find((x) => x.id === part).role = body.role;
      return {};
    }
    if (root === "members" && part === "roles") {
      members.find((x) => x.id === id).roles = body.roles;
      return {};
    }
    if (root === "teams" && part === "members" && key) {
      const a = (store[base + "members"] ??= []);
      const i = a.findIndex((x) => x.memberId === key);
      if (method === "DELETE") {
        if (i >= 0) a.splice(i, 1);
      } else if (i < 0)
        a.push({
          id: uid(),
          memberId: key,
          member: members.find((x) => x.id === key),
          active: true,
        });
      return {};
    }
    if (root === "categories" && part === "routing") {
      categories.find((c) => c.id === id).routeTeamId = body.teamId;
      return {};
    }
    if (method === "DELETE" && item) {
      parent.splice(parent.indexOf(item), 1);
      return {};
    }
    if (item) {
      Object.assign(item, body);
      return {};
    }
    if (method === "POST" && Array.isArray(store[path])) {
      const row = { ...body, id: uid(), active: true, author:role };
      list.push(row);
      return row;
    }
    throw Error("Sign in to a live account for this action.");
}

// One transactional workspace per browser profile. IndexedDB keeps File objects intact.
let database;
function openDB(){
  if(!database)database=new Promise((resolve,reject)=>{
    const op=indexedDB.open("rd-shared-demo-v1",1);
    op.onupgradeneeded=()=>op.result.createObjectStore("workspace");
    op.onsuccess=()=>resolve(op.result);
    op.onerror=()=>reject(Error("Allow browser storage to use this demo."));
  });
  return database;
}
export function sample(role){
  return async(url,method="GET",body={})=>{
    const db=await openDB();
    return new Promise((resolve,reject)=>{
      const tx=db.transaction("workspace","readwrite");
      const table=tx.objectStore("workspace");
      const op=table.get("northstar");
      let result,changed=false;
      tx.onabort=()=>reject(Error("Demo storage failed. Check available browser space."));
      tx.oncomplete=()=>{
        if(changed && typeof BroadcastChannel!=="undefined"){
          const bus=new BroadcastChannel("rd-demo");
          bus.postMessage(url==="/reset"?"reset":"refresh");
          bus.close();
        }
        resolve(result);
      };
      op.onsuccess=()=>{
        try{
          if(url==="/reset"){
            table.delete("northstar");
            changed=true;
            return;
          }
          const state=op.result||initial();
          const elapsed=tick(state);
          result=request(state,role,url,method,body);
          changed=elapsed||method!=="GET";
          if(!op.result||changed)table.put(state,"northstar");
        }catch(e){reject(e);tx.abort();}
      };
    });
  };
}
