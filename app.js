"use strict";

let records = [];
let nextId = 1;
let editingId = null;

const form = document.getElementById("payrollForm");
const empNameEl = document.getElementById("empName");
const hoursEl = document.getElementById("hours");
const rateEl = document.getElementById("rate");
const taxEl = document.getElementById("tax");
const otherDedEl = document.getElementById("otherDed");
const submitBtn = document.getElementById("submitBtn");
const resetBtn = document.getElementById("resetBtn");
const msgEl = document.getElementById("msg");
const tbody = document.getElementById("payrollTbody");
const clearAllBtn = document.getElementById("clearAllBtn");

const sumEmployees = document.getElementById("sumEmployees");
const sumGross = document.getElementById("sumGross");
const sumDed = document.getElementById("sumDed");
const sumNet = document.getElementById("sumNet");

function peso(n) {
  return "₱" + n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

function showMsg(text, type = "") {
  msgEl.textContent = text;
  msgEl.className = "msg " + type;
}

function resetForm() {
  form.reset();
  taxEl.value = "10";
  otherDedEl.value = "0";
  editingId = null;
  submitBtn.textContent = "Add Payroll";
  submitBtn.classList.remove("edit-mode");
  showMsg("");
  document.querySelectorAll("tbody tr.editing").forEach(r => r.classList.remove("editing"));
}

function computePayroll(hours, rate, taxPercent, otherDeductions) {
  const gross = hours * rate;
  const taxAmt = gross * (taxPercent / 100);
  const totalDed = taxAmt + otherDeductions;
  const net = gross - totalDed;
  return { gross, taxAmt, totalDed, net };
}

function updateSummary() {
  const count = records.length;
  const totGross = records.reduce((s, r) => s + r.gross, 0);
  const totDed = records.reduce((s, r) => s + r.taxAmt + r.otherDed, 0);
  const totNet = records.reduce((s, r) => s + r.net, 0);

  sumEmployees.textContent = count;
  sumGross.textContent = peso(totGross);
  sumDed.textContent = peso(totDed);
  sumNet.textContent = peso(totNet);
}

function renderTable() {
  tbody.innerHTML = "";

  records.forEach((rec, index) => {
    const tr = document.createElement("tr");
    if (editingId === rec.id) tr.classList.add("editing");

    const cells = [
      index + 1,
      rec.name,
      rec.hours.toFixed(2),
      peso(rec.rate),
      peso(rec.gross),
      peso(rec.taxAmt),
      peso(rec.otherDed),
      peso(rec.net)
    ];

    cells.forEach(val => {
      const td = document.createElement("td");
      td.textContent = val;
      tr.appendChild(td);
    });

    const actionTd = document.createElement("td");

    const editBtn = document.createElement("button");
    editBtn.textContent = "Edit";
    editBtn.className = "edit-btn";
    editBtn.dataset.id = rec.id;
    editBtn.addEventListener("click", () => handleEdit(rec.id));

    const delBtn = document.createElement("button");
    delBtn.textContent = "Delete";
    delBtn.className = "delete-btn";
    delBtn.dataset.id = rec.id;
    delBtn.addEventListener("click", () => handleDelete(rec.id));

    actionTd.appendChild(editBtn);
    actionTd.appendChild(document.createTextNode(" "));
    actionTd.appendChild(delBtn);
    tr.appendChild(actionTd);

    tbody.appendChild(tr);
  });

  updateSummary();
}

form.addEventListener("submit", function (e) {
  e.preventDefault();

  const name = empNameEl.value.trim();
  const hours = parseFloat(hoursEl.value);
  const rate = parseFloat(rateEl.value);
  const taxPct = parseFloat(taxEl.value);
  const otherDed = parseFloat(otherDedEl.value) || 0;

  if (!name) {
    showMsg("Please enter an employee name.", "error");
    empNameEl.focus();
    return;
  }
  if (isNaN(hours) || hours < 0) {
    showMsg("Hours worked must be a non-negative number.", "error");
    hoursEl.focus();
    return;
  }
  if (isNaN(rate) || rate < 0) {
    showMsg("Hourly rate must be a non-negative number.", "error");
    rateEl.focus();
    return;
  }
  if (isNaN(taxPct) || taxPct < 0 || taxPct > 100) {
    showMsg("Tax must be between 0 and 100.", "error");
    taxEl.focus();
    return;
  }

  const { gross, taxAmt, net } = computePayroll(hours, rate, taxPct, otherDed);

  if (editingId !== null) {
    const idx = records.findIndex(r => r.id === editingId);
    if (idx !== -1) {
      records[idx] = { id: editingId, name, hours, rate, tax: taxPct, otherDed, gross, taxAmt, net };
    }
    showMsg(`Updated: ${name}`, "success");
    editingId = null;
    submitBtn.textContent = "Add Payroll";
  } else {
    records.push({ id: nextId++, name, hours, rate, tax: taxPct, otherDed, gross, taxAmt, net });
    showMsg(`Added: ${name} — Net: ${peso(net)}`, "success");
  }

  renderTable();
  form.reset();
  taxEl.value = "10";
  otherDedEl.value = "0";
  empNameEl.focus();

  setTimeout(() => showMsg(""), 3000);
});

resetBtn.addEventListener("click", () => {
  resetForm();
  showMsg("Form cleared.", "");
});

function handleEdit(id) {
  const rec = records.find(r => r.id === id);
  if (!rec) return;

  empNameEl.value = rec.name;
  hoursEl.value = rec.hours;
  rateEl.value = rec.rate;
  taxEl.value = rec.tax;
  otherDedEl.value = rec.otherDed;

  editingId = id;
  submitBtn.textContent = "Save Changes";

  renderTable();
  showMsg(`Editing: ${rec.name}`, "");

  empNameEl.scrollIntoView({ behavior: "smooth", block: "center" });
  empNameEl.focus();
}

function handleDelete(id) {
  const rec = records.find(r => r.id === id);
  if (!rec) return;

  if (!confirm(`Delete record for "${rec.name}"?`)) return;

  records = records.filter(r => r.id !== id);

  if (editingId === id) {
    editingId = null;
    submitBtn.textContent = "Add Payroll";
    form.reset();
    taxEl.value = "10";
    otherDedEl.value = "0";
  }

  renderTable();
  showMsg(`Deleted: ${rec.name}`, "");
  setTimeout(() => showMsg(""), 3000);
}

clearAllBtn.addEventListener("click", () => {
  if (records.length === 0) {
    showMsg("No records to clear.", "");
    return;
  }
  if (!confirm("Clear ALL payroll records?")) return;

  records = [];
  editingId = null;
  renderTable();
  resetForm();
  showMsg("All records cleared.", "");
  setTimeout(() => showMsg(""), 3000);
});

renderTable();
