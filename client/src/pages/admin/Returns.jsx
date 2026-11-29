import { useEffect, useMemo, useState } from "react";
import { Check, ClipboardCheck, Clock3, PackageCheck, RefreshCw, RotateCcw, Search, X } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import Modal from "../../components/ui/Modal";
import PageHeader from "../../components/ui/PageHeader";
import { getErrorMessage } from "../../services/api";
import * as returns from "../../services/returnService";
import { formatCurrency, formatDate, shortOrderId } from "../../utils/format";

const statuses = ["All", "Requested", "Approved", "Receiving", "Received", "Completed", "Rejected"];
const tone = {
  Requested: "bg-amber-50 text-amber-700 ring-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:ring-amber-900",
  Approved: "bg-blue-50 text-blue-700 ring-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:ring-blue-900",
  Receiving: "bg-sky-50 text-sky-700 ring-sky-200 dark:bg-sky-950/50 dark:text-sky-300 dark:ring-sky-900",
  Received: "bg-violet-50 text-violet-700 ring-violet-200 dark:bg-violet-950/50 dark:text-violet-300 dark:ring-violet-900",
  Rejected: "bg-rose-50 text-rose-700 ring-rose-200 dark:bg-rose-950/50 dark:text-rose-300 dark:ring-rose-900",
  Completed: "bg-emerald-50 text-emerald-700 ring-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:ring-emerald-900",
};

function StatusPill({ status }) {
  return <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${tone[status] || "bg-slate-50 text-slate-700 ring-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:ring-slate-700"}`}>{status}</span>;
}

function FieldLabel({ children }) {
  return <span className="mb-1.5 block text-xs font-semibold text-slate-700">{children}</span>;
}

export default function Returns() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  const [dialog, setDialog] = useState(null);
  const [refundDialog, setRefundDialog] = useState(null);
  const [staffNote, setStaffNote] = useState("");
  const [inspectionLines, setInspectionLines] = useState([]);

  const load = async () => {
    setLoading(true);
    setError("");
    try {
      setRequests((await returns.getAllReturns()).returns);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const run = async (request, action) => {
    setBusyId(request._id);
    try {
      await action();
      setDialog(null);
      setRefundDialog(null);
      await load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBusyId(null);
    }
  };

  const openReview = (request, decision) => {
    setStaffNote("");
    setDialog({ type: "review", request, decision });
  };

  const openInspection = (request) => {
    setStaffNote("");
    setInspectionLines(request.items.map(() => ({ condition: "Sellable", restock: true, note: "" })));
    setDialog({ type: "inspection", request });
  };

  const submitDialog = (event) => {
    event.preventDefault();
    const request = dialog.request;
    if (dialog.type === "review") {
      if (dialog.decision === "Rejected" && !staffNote.trim()) {
        toast.error("Add a reason before rejecting the request");
        return;
      }
      return run(request, async () => {
        await returns.reviewReturn(request._id, { decision: dialog.decision, staffNote: staffNote.trim() });
        toast.success(`Request ${dialog.decision.toLowerCase()}`);
      });
    }
    return run(request, async () => {
      await returns.receiveReturn(request._id, {
        items: inspectionLines.map((line, lineIndex) => ({ ...line, lineIndex, restock: line.condition === "Sellable" && line.restock })),
        staffNote: staffNote.trim(),
      });
      toast.success("Return received and inventory updated");
    });
  };

  const filteredRequests = useMemo(() => requests.filter((request) => {
    const matchesStatus = filter === "All" || request.status === filter;
    const needle = query.trim().toLowerCase();
    const matchesQuery = !needle || [request.customer?.name, request.customer?.email, request.order?._id, request.reason, ...request.items.map((item) => item.productName)]
      .some((value) => String(value || "").toLowerCase().includes(needle));
    return matchesStatus && matchesQuery;
  }), [requests, filter, query]);

  const summary = {
    open: requests.filter((request) => ["Requested", "Approved", "Receiving"].includes(request.status)).length,
    requested: requests.filter((request) => request.status === "Requested").length,
    received: requests.filter((request) => request.status === "Received").length,
    completed: requests.filter((request) => request.status === "Completed").length,
  };

  const refund = async (request) => {
    setBusyId(request._id);
    try {
      const result = await returns.issueReturnRefund(request._id);
      if (result.returnRequest.refundStatus === "Failed") toast.error(result.returnRequest.refundFailureReason || "Refund failed");
      else if (result.returnRequest.refundStatus === "Refunded") toast.success("Refund completed");
      else toast.success("Refund submitted");
      await load();
    } catch (err) {
      const message = getErrorMessage(err);
      await load();
      if (message.includes("no online payment reference")) {
        toast.info("Razorpay is unavailable for this order. Use Record offline refund after issuing the refund.");
      } else {
        toast.error(message);
      }
    } finally {
      setBusyId(null);
    }
  };

  const manualRefund = (request) => setRefundDialog({ request, reference: "", note: "" });

  const submitManualRefund = (event) => {
    event.preventDefault();
    if (!refundDialog.reference.trim()) {
      toast.error("Add an offline refund reference");
      return;
    }
    const { request, reference, note } = refundDialog;
    return run(request, async () => {
      await returns.recordManualRefund(request._id, {
        reference: reference.trim(),
        staffNote: note.trim(),
      });
      toast.success("Manual refund recorded");
    });
  };

  const refreshRefund = (request) => run(request, async () => {
    const result = await returns.refreshReturnRefund(request._id);
    toast.success(`Refund status: ${result.returnRequest.refundStatus}`);
  });

  const completeExchange = (request) => run(request, async () => {
    await returns.completeExchange(request._id, {});
    toast.success("Exchange marked fulfilled");
  });

  if (loading && requests.length === 0) return <div className="card p-10 text-center text-sm text-slate-500">Loading return requests…</div>;
  if (error && requests.length === 0) return <ErrorState message={error} onRetry={load} />;

  return <div>
    <PageHeader
      title="Returns & exchanges"
      description="Review customer requests, inspect returned items, and complete refunds or exchanges."
      actions={<Button variant="outline" onClick={load} disabled={loading}><RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />Refresh</Button>}
    />

    {error && <div className="mb-4"><ErrorState message={error} onRetry={load} /></div>}

    <div className="mb-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {[
        { label: "Open requests", value: summary.open, icon: RotateCcw, color: "text-indigo-600 bg-indigo-50" },
        { label: "Awaiting review", value: summary.requested, icon: Clock3, color: "text-amber-600 bg-amber-50" },
        { label: "Awaiting completion", value: summary.received, icon: ClipboardCheck, color: "text-violet-600 bg-violet-50" },
        { label: "Completed", value: summary.completed, icon: PackageCheck, color: "text-emerald-600 bg-emerald-50" },
      ].map(({ label, value, icon: Icon, color }) => <Card key={label} className="flex items-center gap-3 p-4">
        <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${color}`}><Icon className="h-5 w-5" /></span>
        <div><p className="text-xs font-medium text-slate-500">{label}</p><p className="mt-0.5 text-xl font-bold text-slate-900">{value}</p></div>
      </Card>)}
    </div>

    <Card className="mb-4 p-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full md:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className="input pl-9" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search customer, order, or product" aria-label="Search return requests" />
        </div>
        <div className="flex gap-1 overflow-x-auto pb-1">
          {statuses.map((status) => <button key={status} type="button" onClick={() => setFilter(status)} className={`whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition ${filter === status ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"}`}>{status}</button>)}
        </div>
      </div>
    </Card>

    {filteredRequests.length === 0 ? <EmptyState icon={RotateCcw} title={requests.length ? "No matching requests" : "No return requests yet"} description={requests.length ? "Try a different search or status filter." : "Customer return and exchange requests will appear here."} /> : <div className="space-y-4">
      {filteredRequests.map((request) => <Card key={request._id} className="overflow-hidden">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
          <div className="flex min-w-0 items-start gap-3">
            <span className={`mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${request.type === "Exchange" ? "bg-blue-50 text-blue-600" : "bg-violet-50 text-violet-600"}`}><RotateCcw className="h-5 w-5" /></span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2"><h2 className="font-bold text-slate-900">{request.type} request</h2><StatusPill status={request.status} /></div>
              <p className="mt-1 text-xs text-slate-500">{request.customer?.name || "Customer"}{request.customer?.email ? ` · ${request.customer.email}` : ""} · {formatDate(request.createdAt)}</p>
            </div>
          </div>
          <Link to={`/admin/orders/${request.order?._id}`} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">Order {shortOrderId(request.order?._id || "")}</Link>
        </div>

        <div className="grid gap-5 p-5 lg:grid-cols-[1fr_1fr]">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Items returned</p>
            <div className="mt-2 space-y-2">
              {request.items.map((item) => <div key={`${item.sku}-${item.orderItemIndex}`} className="flex items-start justify-between gap-3 rounded-lg bg-slate-50 px-3 py-2.5">
                <div><p className="text-sm font-semibold text-slate-800">{item.quantity} × {item.productName}</p><p className="mt-0.5 text-xs text-slate-500">SKU {item.sku}</p></div>
                {item.condition !== "Uninspected" && <span className="text-right text-xs text-slate-600">{item.condition}<br />{item.restock ? "Restocked" : "Not restocked"}</span>}
              </div>)}
            </div>
            {request.type === "Exchange" && <div className="mt-4">
              <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Replacement items</p>
              <div className="mt-2 space-y-2">{request.exchangeItems.map((item) => <div key={item.sku} className="rounded-lg border border-blue-100 bg-blue-50/60 px-3 py-2.5"><p className="text-sm font-semibold text-slate-800">{item.quantity} × {item.productName}</p><p className="mt-0.5 text-xs text-slate-500">SKU {item.sku}</p></div>)}</div>
            </div>}
          </div>

          <div className="flex flex-col">
            <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Request details</p>
            <div className="mt-2 rounded-lg border border-slate-100 p-3">
              <p className="text-xs font-medium text-slate-500">Customer reason</p><p className="mt-1 text-sm leading-5 text-slate-700">{request.reason}</p>
            </div>
            {request.type === "Refund" && <div className="mt-2 rounded-lg bg-violet-50 p-3 text-sm">
              <p className="font-semibold text-violet-900">Refund {formatCurrency(request.refundAmount)}</p>
              <p className="mt-1 text-xs text-violet-800">Status: {request.refundStatus}{request.razorpayRefundId ? ` · ID ${request.razorpayRefundId}` : ""}{request.manualRefundReference ? ` · Ref ${request.manualRefundReference}` : ""}</p>
            </div>}
            {request.refundFailureReason && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs leading-5 text-amber-800">{request.refundFailureReason}</p>}
            {request.staffNote && <div className="mt-2 rounded-lg bg-slate-50 px-3 py-2"><p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">Staff note</p><p className="mt-1 text-xs text-slate-600">{request.staffNote}</p></div>}
            <div className="mt-auto flex flex-wrap gap-2 border-t border-slate-100 pt-4 lg:justify-end">
              {request.status === "Requested" && <>
                <Button size="sm" onClick={() => openReview(request, "Approved")} disabled={busyId === request._id}><Check className="h-4 w-4" />Approve request</Button>
                <Button size="sm" variant="danger-outline" onClick={() => openReview(request, "Rejected")} disabled={busyId === request._id}><X className="h-4 w-4" />Reject</Button>
              </>}
              {request.status === "Approved" && <Button size="sm" onClick={() => openInspection(request)} disabled={busyId === request._id}><ClipboardCheck className="h-4 w-4" />Receive & inspect</Button>}
              {request.status === "Received" && request.type === "Refund" && <>
                {["Pending", "Failed"].includes(request.refundStatus) && !request.razorpayRefundId && <Button size="sm" onClick={() => refund(request)} disabled={busyId === request._id}>Issue online refund</Button>}
                {request.refundStatus === "Processing" && <Button size="sm" variant="outline" onClick={() => refreshRefund(request)} disabled={busyId === request._id}>Refresh refund</Button>}
                {["Pending", "Failed"].includes(request.refundStatus) && <Button size="sm" variant="outline" onClick={() => manualRefund(request)} disabled={busyId === request._id}>Record offline refund</Button>}
              </>}
              {request.status === "Received" && request.type === "Exchange" && <Button size="sm" onClick={() => completeExchange(request)} disabled={busyId === request._id}><PackageCheck className="h-4 w-4" />Mark replacement fulfilled</Button>}
            </div>
          </div>
        </div>
      </Card>)}
    </div>}

    {dialog && <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-950/40 p-4 dark:bg-black/70" onMouseDown={(event) => { if (event.target === event.currentTarget) setDialog(null); }}>
      <form onSubmit={submitDialog} className="my-auto w-full max-w-xl rounded-2xl bg-white shadow-2xl ring-1 ring-slate-900/10 dark:bg-slate-900 dark:ring-slate-700">
        <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4 dark:border-slate-800">
          <div><h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">{dialog.type === "review" ? `${dialog.decision} request` : "Receive and inspect return"}</h2><p className="mt-1 text-xs text-slate-500 dark:text-slate-400">Order {shortOrderId(dialog.request.order?._id || "")} · {dialog.request.customer?.name || "Customer"}</p></div>
          <button type="button" onClick={() => setDialog(null)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-100" aria-label="Close dialog"><X className="h-5 w-5" /></button>
        </div>
        <div className="max-h-[65vh] space-y-4 overflow-y-auto p-5">
          {dialog.type === "review" ? <>
            <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-800"><p className="text-xs font-semibold text-slate-500">Customer request</p><p className="mt-1 text-sm text-slate-700">{dialog.request.reason}</p></div>
            <label className="block"><FieldLabel>{dialog.decision === "Rejected" ? "Reason for rejection (required)" : "Note for staff (optional)"}</FieldLabel><textarea className="input min-h-24 resize-y" value={staffNote} onChange={(event) => setStaffNote(event.target.value)} maxLength={500} required={dialog.decision === "Rejected"} placeholder={dialog.decision === "Rejected" ? "Explain why this request cannot be approved" : "Add an internal note"} /></label>
            <p className="text-right text-[11px] text-slate-400">{staffNote.length}/500</p>
          </> : <>
            <p className="text-sm text-slate-600">Record the condition of each returned line. Only sellable items can be added back to stock.</p>
            {dialog.request.items.map((item, index) => <div key={`${item.sku}-${item.orderItemIndex}`} className="rounded-xl border border-slate-200 p-4">
              <p className="text-sm font-semibold text-slate-900">{item.quantity} × {item.productName}</p><p className="mt-0.5 text-xs text-slate-500">SKU {item.sku}</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label><FieldLabel>Condition</FieldLabel><select className="input" value={inspectionLines[index]?.condition} onChange={(event) => setInspectionLines((lines) => lines.map((line, i) => i === index ? { ...line, condition: event.target.value, restock: event.target.value === "Sellable" && line.restock } : line))}><option value="Sellable">Sellable</option><option value="Damaged">Damaged</option></select></label>
                <label className="flex items-center gap-2 self-end rounded-lg bg-slate-50 px-3 py-2.5 text-sm text-slate-700"><input type="checkbox" checked={inspectionLines[index]?.restock || false} disabled={inspectionLines[index]?.condition === "Damaged"} onChange={(event) => setInspectionLines((lines) => lines.map((line, i) => i === index ? { ...line, restock: event.target.checked } : line))} />Add sellable item to stock</label>
              </div>
              <label className="mt-3 block"><FieldLabel>Inspection note (optional)</FieldLabel><input className="input" maxLength={250} value={inspectionLines[index]?.note || ""} onChange={(event) => setInspectionLines((lines) => lines.map((line, i) => i === index ? { ...line, note: event.target.value } : line))} placeholder="Condition details" /></label>
            </div>)}
            <label className="block"><FieldLabel>Staff note (optional)</FieldLabel><textarea className="input min-h-20 resize-y" value={staffNote} onChange={(event) => setStaffNote(event.target.value)} maxLength={500} placeholder="Add a note about this inspection" /></label>
          </>}
        </div>
        <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-4 dark:border-slate-800">
          <Button type="button" variant="outline" onClick={() => setDialog(null)}>Cancel</Button>
          <Button type="submit" variant={dialog.type === "review" && dialog.decision === "Rejected" ? "danger" : "primary"} loading={busyId === dialog.request._id}>
            {dialog.type === "review" ? (dialog.decision === "Approved" ? "Approve request" : "Reject request") : "Confirm receipt"}
          </Button>
        </div>
      </form>
    </div>}

    {refundDialog && (
      <form onSubmit={submitManualRefund}>
        <Modal
          open
          onClose={() => setRefundDialog(null)}
          size="sm"
          title="Record offline refund"
          description={`Order ${shortOrderId(refundDialog.request.order?._id || "")}`}
          footer={
            <>
              <Button type="button" variant="outline" onClick={() => setRefundDialog(null)} disabled={busyId === refundDialog.request._id}>
                Cancel
              </Button>
              <Button type="submit" loading={busyId === refundDialog.request._id}>
                Save refund
              </Button>
            </>
          }
        >
          <div className="space-y-4">
            <label className="block">
              <FieldLabel>Refund reference (required)</FieldLabel>
              <input
                autoFocus
                className="input"
                maxLength={120}
                value={refundDialog.reference}
                onChange={(event) =>
                  setRefundDialog((dialog) => ({ ...dialog, reference: event.target.value }))
                }
                placeholder="e.g. UPI reference or receipt number"
              />
            </label>
            <label className="block">
              <FieldLabel>Optional note</FieldLabel>
              <textarea
                className="input min-h-20 resize-y"
                maxLength={500}
                value={refundDialog.note}
                onChange={(event) =>
                  setRefundDialog((dialog) => ({ ...dialog, note: event.target.value }))
                }
                placeholder="Add context for the finance team"
              />
            </label>
          </div>
        </Modal>
      </form>
    )}
  </div>;
}
