"use client";
import React, { useState, useRef } from "react";

interface Policy {
  id?: string | number;
  name?: string;
  attribute?: string;
  [key: string]: any;
}

interface User {
  id?: string | number;
  username?: string;
  [key: string]: any;
}

interface Result {
  policy_id: string | number;
  user_id: string | number;
  passed: string;
  [key: string]: any;
}

function DragDropFile({ label, onFile, accept }: { label: string; onFile: (file: File) => void; accept?: string }) {
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  return (
    <div
      onDragOver={e => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={e => {
        e.preventDefault();
        setOver(false);
        const file = e.dataTransfer.files[0];
        if (file) onFile(file);
      }}
      style={{
        border: `2px dashed ${over ? "black" : "#bbb"}`,
        padding: "1rem",
        textAlign: "center",
        marginBottom: "0.5rem",
        background: over ? "#f4f4f4" : "white",
        cursor: "pointer"
      }}
      onClick={() => inputRef.current?.click()}
    >
      <span>{label}</span>
      <input
        type="file"
        accept={accept}
        style={{ display: "none" }}
        ref={inputRef}
        onChange={e => e.target.files?.[0] && onFile(e.target.files[0])}
      />
      <div style={{ color: "#888", fontSize: "0.95em", marginTop: "0.5em" }}>
        Drag & drop or click to upload
      </div>
    </div>
  );
}

export default function Page() {
  const [policiesFile, setPoliciesFile] = useState<File | null>(null);
  const [usersFile, setUsersFile] = useState<File | null>(null);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [results, setResults] = useState<Result[]>([]);
  const [error, setError] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [sortByCompliance, setSortByCompliance] = useState<"" | "most" | "least">(""); // most/least

  async function handleFileUpload(type: "policies" | "users", file: File | null): Promise<void> {
    if (!file) return;
    const text = await file.text();
    try {
      let data: any[] = [];
      if (file.name.endsWith(".csv")) {
        const lines = text.trim().split("\n");
        const headers = lines[0].split(",").map(h => h.trim());
        data = lines.slice(1).map((line, i) => {
          const values = line.split(",").map(v => v.trim());
          const obj = Object.fromEntries(headers.map((h, j) => [h, values[j]]));
          obj.id = String(obj.id || (i + 1));
          return obj;
        });
      } else {
        const json = JSON.parse(text);
        data = Array.isArray(json)
          ? json
          : type === "policies"
          ? json.policies || []
          : json.users || [];
      }
      if (type === "policies") {
        setPolicies(data.map((p: any, i: number) => ({ ...p, id: p.id ?? (i + 1) })));
        setPoliciesFile(file);
      } else if (type === "users") {
        setUsers(data.map((u: any, i: number) => ({ ...u, id: u.id ?? (i + 1) })));
        setUsersFile(file);
      }
    } catch {
      setError(`Invalid ${file.name.endsWith(".csv") ? "CSV" : "JSON"} in ${type} file.`);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setResults([]);
    setLoading(true);
    try {
      const resp = await fetch("http://localhost:8000/evaluate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ policies, users })
      });
      if (!resp.ok) throw new Error("Backend error");
      const data = await resp.json();
      setResults(data.results || []);
    } catch {
      setError("Error posting or receiving data. Check backend.");
    }
    setLoading(false);
  }

  // Compliance matrix: policy per row, user per column
  const matrix = policies.map(policy => ({
    policyName: policy.name || policy.id,
    attribute: policy.attribute,
    row: users.map(user => {
      const cell = results.find(
        r => Number(r.policy_id) === Number(policy.id) && Number(r.user_id) === Number(user.id)
      );
      return cell ? cell.passed : "";
    })
  }));

  // Sort users by compliance count if needed
  let sortedUsers = [...users];
  if (sortByCompliance) {
    const score = (userId: string | number) => matrix.reduce(
      (acc, policyRow) =>
        acc + (policyRow.row[users.findIndex(u => u.id === userId)] === "yes" ? 1 : 0), 0
    );
    sortedUsers.sort((a, b) =>
      sortByCompliance === "most"
        ? score(b.id!) - score(a.id!)
        : score(a.id!) - score(b.id!)
    );
  }

  return (
    <div style={{
      maxWidth: 800, margin: "2rem auto", background: "white", color: "black", padding: "2rem",
      fontFamily: "sans-serif", borderRadius: "1rem", boxShadow: "0 0 16px #0001"
    }}>
      <h2 style={{
        borderBottom: "2px solid black", marginBottom: "2rem", fontWeight: "bold"
      }}>Policy Compliance Checker</h2>
      <form style={{ marginBottom: "1rem" }} onSubmit={handleSubmit} autoComplete="off">
        <DragDropFile label={policiesFile?.name ? `Uploaded: ${policiesFile.name}` : "Upload policies JSON"} accept=".json" onFile={file => handleFileUpload("policies", file)} />
        <DragDropFile label={usersFile?.name ? `Uploaded: ${usersFile.name}` : "Upload users JSON/CSV"} accept=".json,.csv" onFile={file => handleFileUpload("users", file)} />
        <button type="submit" style={{
          marginTop: "1rem", background: "black", color: "white", padding: "0.65rem 1.4rem",
          border: "none", borderRadius: "0.4em", cursor: "pointer", fontWeight: "bold"
        }} disabled={loading || !(policies.length && users.length)}>
          {loading ? "Checking..." : "Check Compliance"}
        </button>
      </form>
      {error && <div style={{ color: "red", marginBottom: "1rem" }}>{error}</div>}
      {/* Sorting dropdown shown if users loaded */}
      {users.length > 0 && (
        <div style={{ margin: "1rem 0" }}>
          <label>
            Sort:
            <select
              value={sortByCompliance}
              onChange={e => setSortByCompliance(e.target.value as "" | "most" | "least")}
              style={{ marginLeft: "0.5em" }}
            >
              <option value="">None</option>
              <option value="most">Most compliant first</option>
              <option value="least">Least compliant first</option>
            </select>
          </label>
        </div>
      )}
      {matrix.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Policy</th>
              {sortedUsers.map(u => <th key={u.id as React.Key}>{u.username}</th>)}
            </tr>
          </thead>
          <tbody>
            {matrix.map((policyRow, i) => (
              <tr key={policyRow.policyName + "_" + i}>
                <td>
                  {policyRow.policyName}
                  <br />
                  <span style={{ fontSize: "0.9em", color: "#666" }}>{policyRow.attribute}</span>
                </td>
                {sortedUsers.map((user, j) => {
                  const idx = users.findIndex(u => u.id === user.id);
                  const passed = policyRow.row[idx];
                  return (
                    <td key={user.id as React.Key} style={{ textAlign: "center", fontSize: "1.5em" }}>
                      {passed === "yes" ? (
                        <span style={{ color: "green", fontWeight: "bold" }}>✓</span>
                      ) : passed === "no" ? (
                        <span style={{ color: "red", fontWeight: "bold" }}>✗</span>
                      ) : (
                        <span style={{ color: "#bbb" }}>–</span>
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
