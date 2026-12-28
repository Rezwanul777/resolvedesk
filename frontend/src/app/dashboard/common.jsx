"use client";
import { useQuery } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useRef, useState } from "react";
export const Context = createContext(null),
  useDesk = () => useContext(Context);
export const title = (s) =>
  String(s ?? "")
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/^./, (c) => c.toUpperCase());
export const date = (d) =>
  d
    ? new Date(d).toLocaleString(undefined, {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : "";
export const priorities = ["LOW", "MEDIUM", "HIGH", "URGENT"];
export const roles = ["WORKSPACE_ADMIN", "MANAGER", "AGENT", "CUSTOMER"];
export const rows = (x) => (Array.isArray(x) ? x : (x?.items ?? x?.data ?? []));
export const options = (a) =>
  a.map((x) => (
    <option key={x.id ?? x} value={x.id ?? x}>
      {x.name ?? title(x)}
    </option>
  ));
export function Tag({ v }) {
  return <span className={"chip " + v}>{title(v)}</span>;
}
let refreshing;
export async function api(p, m = "GET", b, again = true) {
  const multi = b instanceof FormData;
  const r = await fetch("/api/v1" + p, {
    method: m,
    cache: "no-store",
    credentials: "include",
    headers: {
      ...(!multi && b ? { "Content-Type": "application/json" } : {}),
      ...(m === "POST" ? { "Idempotency-Key": crypto.randomUUID() } : {}),
    },
    body: multi ? b : JSON.stringify(b),
  });
  if (r.status === 401 && again && !p.startsWith("/auth/")) {
    refreshing ??= api("/auth/refresh-token", "POST", {}, false).finally(() => {
      refreshing = null;
    });
    await refreshing;
    return api(p, m, b, false);
  }
  if (r.status === 204) return {};
  const j = await r.json().catch(() => null);
  if (!r.ok || !j)
    throw Error(
      [
        j?.error?.code,
        j?.error?.message || j?.message || "Request failed (" + r.status + ")",
        ...Object.values(j?.error?.fields || {}).flat(),
      ]
        .filter(Boolean)
        .join(" · "),
    );
  return j.data ?? {};
}
export function useData(path, initial = [], interval = false) {
  const { call, scope, notice } = useDesk();
  const q = useQuery({
    queryKey: ["desk", scope, path],
    queryFn: async () => {
      try {
        return await call(path);
      } catch (e) {
        notice(e.message);
        throw e;
      }
    },
    enabled: !!path,
    retry: false,
    refetchInterval: interval,
    staleTime: 6000,
  });
  return q.data ?? initial;
}
export function Form({
  children,
  submit,
  button = "Save",
  reset = false,
  cls = "line",
}) {
  const { run, busy } = useDesk();
  return (
    <form
      className={cls}
      onSubmit={(e) => {
        e.preventDefault();
        const el = e.currentTarget,
          fd = new FormData(el);
        run(async () => {
          await submit(Object.fromEntries(fd), fd);
          if (reset) el.reset();
        });
      }}
    >
      {children}
      <button className="primary" disabled={busy}>
        {button}
      </button>
    </form>
  );
}
export function Metrics({ data }) {
  return (
    <div className="metrics">
      {Object.entries(data).map(([k, v]) => (
        <div className="box" key={k}>
          <small>{title(k)}</small>
          <h2>
            {v ?? "—"}
            {k.toLowerCase().includes("pct") && v != null ? "%" : ""}
          </h2>
        </div>
      ))}
    </div>
  );
}
export function Empty({ text = "Nothing to show yet." }) {
  return <p className="empty">{text}</p>;
}
const demoTypes = ["image/png", "image/jpeg", "application/pdf"];

async function checkDemoFile(file) {
  if (!file.size) throw Error("Choose a non-empty file.");
  if (file.size > 4000000) throw Error("Choose a file up to 4 MB.");
  const signatures = {
    "image/png": [137, 80, 78, 71, 13, 10, 26, 10],
    "image/jpeg": [255, 216, 255],
    "application/pdf": [37, 80, 68, 70, 45],
  };
  const head = new Uint8Array(await file.slice(0, 8).arrayBuffer());
  if (!demoTypes.includes(file.type) || !signatures[file.type].every((v, i) => head[i] === v))
    throw Error("Choose a valid PNG, JPG or PDF file.");
}

export function LocalAttachment({ file, remove }) {
  const [url, setUrl] = useState("");
  const pdf = file.type === "application/pdf";
  useEffect(() => {
    const src = URL.createObjectURL(file);
    setUrl(src);
    return () => URL.revokeObjectURL(src);
  }, [file]);
  return (
    <div className="demo-attachment">
      <div className="line">
        <b>{file.name}</b>
        <small>{Math.ceil(file.size / 1000)} KB</small>
        {url && <a download={file.name} href={url}>Download</a>}
        {remove && <button type="button" onClick={remove}>Remove</button>}
      </div>
      {url && (pdf ? (
        <object data={url} type="application/pdf" aria-label={"PDF preview: " + file.name}>
          PDF preview unavailable. Use Download to view the file.
        </object>
      ) : (
        <img src={url} alt={"Preview: " + file.name} />
      ))}
    </div>
  );
}

function DemoFileInput() {
  const input = useRef(null);
  const [selected, select] = useState(null);
  const [error, report] = useState("");
  function clear() {
    select(null);
    report("");
    input.current.value = "";
    input.current.setCustomValidity("");
  }
  useEffect(() => {
    const form = input.current.form;
    form.addEventListener("reset", clear);
    return () => form.removeEventListener("reset", clear);
  }, []);
  async function choose(e) {
    const field = e.currentTarget;
    const file = field.files[0];
    if (!file) return clear();
    select(null);
    report("");
    field.setCustomValidity("Checking file…");
    try {
      await checkDemoFile(file);
      if (field.files[0] !== file) return;
      field.setCustomValidity("");
      select(file);
    } catch (err) {
      if (field.files[0] !== file) return;
      field.setCustomValidity(err.message);
      report(err.message);
    }
  }
  return (
    <div className="demo-picker">
      <label>
        Attach a file · PNG, JPG or PDF · up to 4 MB
        <input type="file" name="file" ref={input} accept={demoTypes.join(",")} onChange={choose} />
      </label>
      <small>Demo files stay in this browser across roles. Use sample files only. Reset demo to clear.</small>
      {error && <div role="alert" className="line">{error}<button type="button" onClick={clear}>Remove</button></div>}
      {selected && <LocalAttachment file={selected} remove={clear} />}
    </div>
  );
}

export function FileInput() {
  const { demo } = useDesk();
  return demo ? (
    <DemoFileInput />
  ) : (
    <label>
      Attach a file · up to 4 MB
      <input
        name="file"
        type="file"
        accept="image/png,image/jpeg,application/pdf"
      />
    </label>
  );
}
export async function upload(call, file, demo) {
  if (demo) {
    if (!file?.name) return {};
    await checkDemoFile(file);
    return { attachments: [{ id: crypto.randomUUID(), file }] };
  }
  if (!file?.size) return {};
  if (file.size > 4000000) throw Error("Choose a file smaller than 4 MB.");
  const fd = new FormData();
  fd.set("file", file);
  const { uploadId } = await call("uploads/file", "POST", fd);
  return { attachmentUploadIds: [uploadId] };
}
