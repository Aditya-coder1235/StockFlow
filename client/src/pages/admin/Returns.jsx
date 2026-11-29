import { useEffect, useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import Button from "../../components/ui/Button";
import Card from "../../components/ui/Card";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import PageHeader from "../../components/ui/PageHeader";
import { getErrorMessage } from "../../services/api";
import * as returns from "../../services/returnService";
import { formatCurrency, shortOrderId } from "../../utils/format";

const tone = (status) => ({
  Requested: "bg-amber-100 text-amber-800",
  Approved: "bg-blue-100 text-blue-800",
  Receiving: "bg-blue-100 text-blue-800",
  Received: "bg-violet-100 text-violet-800",
  Rejected: "bg-red-100 text-red-800",
  Completed: "bg-emerald-100 text-emerald-800",
}[status] || "bg-slate-100 text-slate-700");

export default function Returns() {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyId, setBusyId] = useState(null);

  const load = async () => {
    setLoading(true); setError("");
    try { setRequests((await returns.getAllReturns()).returns); }
    catch (err) { setError(getErrorMessage(err)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const run = async (request, action) => {
    setBusyId(request._id);
    try { await action(); await load(); }
    catch (err) { toast.error(getErrorMessage(err)); }
    finally { setBusyId(null); }
  };

  const review = (request, decision) => {
    const staffNote = window.prompt(decision === "Rejected" ? "Reason for rejecting this request:" : "Optional review note:", "");
    if (staffNote === null) return;
    run(request, async () => {
      await returns.reviewReturn(request._id, { decision, staffNote });
      toast.success(`Request ${decision.toLowerCase()}`);
    });
  };

  const receive = (request) => {
    const items = [];
    for (let lineIndex = 0; lineIndex < request.items.length; lineIndex += 1) {
      const item = request.items[lineIndex];
      const answer = window.prompt(`Inspect ${item.quantity} × ${item.productName}:\n1 = sellable, return to stock\n2 = sellable, do not restock\n3 = damaged, do not restock`, "1");
      if (answer === null) return;
      const choice = answer.trim();
      if (!["1", "2", "3"].includes(choice)) { toast.error("Choose 1, 2, or 3 for each returned item"); return; }
      const note = window.prompt(`Optional inspection note for ${item.productName}:`, "");
      if (note === null) return;
      items.push({ lineIndex, condition: choice === "3" ? "Damaged" : "Sellable", restock: choice === "1", note });
    }
    const staffNote = window.prompt("Optional receiving note:", "");
    if (staffNote === null) return;
    run(request, async () => {
      await returns.receiveReturn(request._id, { items, staffNote });
      toast.success("Return received and inventory updated");
    });
  };

  const refund = (request) => run(request, async () => {
    const result = await returns.issueReturnRefund(request._id);
    if (result.returnRequest.refundStatus === "Failed") toast.error(result.returnRequest.refundFailureReason || "Razorpay could not process this refund");
    else if (result.returnRequest.refundStatus === "Refunded") toast.success("Refund completed");
    else toast.success("Refund submitted to Razorpay");
  });

  const manualRefund = (request) => {
    const reference = window.prompt("Record the offline refund reference (bank transaction ID, cash receipt, etc.):");
    if (!reference?.trim()) return;
    const staffNote = window.prompt("Optional note:", "") || "";
    run(request, async () => {
      await returns.recordManualRefund(request._id, { reference: reference.trim(), staffNote });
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

  if (loading) return <div className="card p-10 text-center text-sm text-slate-500">Loading return requests…</div>;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return <div>
    <PageHeader title="Returns & exchanges" description="Review requests, inspect returned goods, update sellable stock, and track refunds or replacement shipments." />
    {requests.length === 0 ? <EmptyState icon={RotateCcw} title="No return requests" description="Customer return and exchange requests will appear here." /> : <div className="space-y-4">
      {requests.map((request) => <Card key={request._id} className="p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2"><h2 className="font-bold text-slate-900">{request.type} · Order {shortOrderId(request.order?._id || "")}</h2><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${tone(request.status)}`}>{request.status}</span></div>
            <p className="mt-1 text-sm text-slate-500">{request.customer?.name || "Customer"} · {request.customer?.email || ""} · {new Date(request.createdAt).toLocaleDateString()}</p>
          </div>
          <Link to={`/admin/orders/${request.order?._id}`} className="text-sm font-semibold text-indigo-700 hover:underline">View order</Link>
        </div>
        <p className="mt-3 text-sm text-slate-700"><span className="font-semibold">Customer reason:</span> {request.reason}</p>
        <div className="mt-3 grid gap-4 md:grid-cols-2">
          <div><p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-500">Items returned</p>{request.items.map((item) => <p key={`${item.sku}-${item.orderItemIndex}`} className="text-sm text-slate-700">{item.quantity} × {item.productName} ({item.sku}){item.condition !== "Uninspected" ? ` · ${item.condition}${item.restock ? " · restocked" : " · not restocked"}` : ""}</p>)}</div>
          {request.type === "Exchange" && <div><p className="mb-1 text-xs font-bold uppercase tracking-wide text-slate-500">Replacement items</p>{request.exchangeItems.map((item) => <p key={item.sku} className="text-sm text-slate-700">{item.quantity} × {item.productName} ({item.sku})</p>)}</div>}
        </div>
        {request.type === "Refund" && <p className="mt-3 text-sm text-slate-700">Refund: <span className="font-semibold">{formatCurrency(request.refundAmount)}</span> · <span className="font-semibold">{request.refundStatus}</span>{request.razorpayRefundId && <span className="ml-2 text-xs text-slate-500">ID {request.razorpayRefundId}</span>}{request.manualRefundReference && <span className="ml-2 text-xs text-slate-500">Reference {request.manualRefundReference}</span>}</p>}
        {request.refundFailureReason && <p className="mt-2 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">{request.refundFailureReason}</p>}
        {request.staffNote && <p className="mt-2 text-xs text-slate-500">Staff note: {request.staffNote}</p>}
        <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
          {request.status === "Requested" && <><Button size="sm" onClick={() => review(request, "Approved")} loading={busyId === request._id}><Check className="h-4 w-4" />Approve</Button><Button size="sm" variant="danger-outline" onClick={() => review(request, "Rejected")} disabled={busyId === request._id}><X className="h-4 w-4" />Reject</Button></>}
          {request.status === "Approved" && <Button size="sm" onClick={() => receive(request)} disabled={busyId === request._id}><RotateCcw className="h-4 w-4" />Receive & inspect</Button>}
          {request.status === "Received" && request.type === "Refund" && <>{["Pending", "Failed"].includes(request.refundStatus) && !request.razorpayRefundId && <Button size="sm" onClick={() => refund(request)} disabled={busyId === request._id}>Issue online refund</Button>}{request.refundStatus === "Processing" && <Button size="sm" onClick={() => refreshRefund(request)} disabled={busyId === request._id}>Refresh refund status</Button>}{["Pending", "Failed"].includes(request.refundStatus) && <Button size="sm" variant="outline" onClick={() => manualRefund(request)} disabled={busyId === request._id}>Record manual refund</Button>}</>}
          {request.status === "Received" && request.type === "Exchange" && <Button size="sm" onClick={() => completeExchange(request)} disabled={busyId === request._id}>Mark exchange fulfilled</Button>}
        </div>
      </Card>)}
    </div>}
  </div>;
}
