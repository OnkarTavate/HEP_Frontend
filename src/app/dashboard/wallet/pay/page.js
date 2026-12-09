"use client";

import { Suspense, useMemo, useState, useEffect, useCallback, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import axios from "axios";
import { QRCodeSVG } from "qrcode.react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Check,
  Wallet,
  CreditCard,
  Lock,
  Truck,
  User,
  Loader2,
  AlertTriangle,
  QrCode,
  Download,
  Copy,
  CheckCheck,
  PartyPopper,
  ChevronRight,
  CalendarDays,
  Clock,
  Send,
  MessageSquare,
  FileText,
} from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import {
  useWallet,
  simulatePassPayment,
  priceBreakup,
  sumBreakup,
  maskMobile,
  round2,
  formatINR,
  formatDateTime,
} from "@/lib/walletMock";
import { downloadTaxInvoice, downloadQrSheet } from "@/lib/walletDocs";
import { CARD, GatewayMethodPicker, validityLabel, urgency } from "@/components/wallet/WalletUI";
import {
  submitHostedCheckout,
  parseHostedCheckoutParams,
  cleanHostedCheckoutUrl,
  getWalletApiUrl,
  resolveAbsoluteApiUrl,
} from "@/lib/hostedCheckout";

function affordableIds(passes, availableMinor) {
  if (availableMinor == null) return passes.slice(0, 1).map((p) => p.id);
  let left = BigInt(availableMinor);
  const ids = [];
  for (const p of passes) {
    const tMinor = priceBreakup(p.baseAmount).totalPayableMinor;
    if (tMinor <= left) {
      ids.push(p.id);
      left -= tMinor;
    }
  }
  return ids.length ? ids : passes.slice(0, 1).map((p) => p.id);
}

export default function PayApprovedPassesPage() {
  return (
    <Suspense fallback={<div className="max-w-6xl mx-auto py-12 text-center text-stone-400">Loading approved passes...</div>}>
      <PayApprovedPassesContent />
    </Suspense>
  );
}

function PayApprovedPassesContent() {
  const wallet = useWallet();
  const searchParams = useSearchParams();
  const targetPassRequestId = searchParams?.get("passRequestId");
  const targetEntityType = searchParams?.get("entityType");
  const targetEntityId = searchParams?.get("entityId");

  const WALLET_API = getWalletApiUrl();
  const [balanceStatus, setBalanceStatus] = useState("loading"); // "loading" | "success" | "error"
  const [liveBalanceMinor, setLiveBalanceMinor] = useState(null);
  const [liveBalance, setLiveBalance] = useState(null);
  const balanceSeqRef = useRef(0);

  const [parentRequest, setParentRequest] = useState(null);
  const [isPartialMode, setIsPartialMode] = useState(false);
  const [livePasses, setLivePasses] = useState(null);
  const [loadingLivePasses, setLoadingLivePasses] = useState(true);

  const fetchLiveBalance = useCallback(async () => {
    const seq = ++balanceSeqRef.current;
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
      if (!token) {
        if (seq === balanceSeqRef.current) setBalanceStatus("error");
        return;
      }
      const res = await axios.get(`${WALLET_API}/wallet/balance`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (seq !== balanceSeqRef.current) return;
      const data = res.data?.data ?? res.data;
      if (data?.availableBalanceMinor != null) {
        setLiveBalanceMinor(String(data.availableBalanceMinor));
        setLiveBalance(Number(data.availableBalanceMinor) / 100);
        setBalanceStatus("success");
      } else if (data?.availableBalance != null) {
        const [iStr = "0", dStr = ""] = String(data.availableBalance).split(".");
        const pMinor = BigInt(iStr) * 100n + BigInt(dStr.slice(0, 2).padEnd(2, "0"));
        setLiveBalance(Number(pMinor) / 100);
        setLiveBalanceMinor(pMinor.toString());
        setBalanceStatus("success");
      } else {
        setBalanceStatus("error");
      }
    } catch (e) {
      if (seq === balanceSeqRef.current) {
        console.warn("Could not fetch live balance in pay page:", e.message);
        setBalanceStatus("error");
      }
    }
  }, [WALLET_API]);

  const fetchEligiblePasses = useCallback(async () => {
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
      if (!token) return;
      const url = targetPassRequestId
        ? `${WALLET_API}/pass-payments/request/${targetPassRequestId}`
        : `${WALLET_API}/pass-payments/eligible-entities`;
      const res = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.data?.success && res.data?.data) {
        if (res.data.data.parentRequest) {
          setParentRequest(res.data.data.parentRequest);
        }
        const items = res.data.data.items || [];
        const formatted = items.map((item) => {
          const fromStr = item.validFrom ? new Date(item.validFrom).toISOString().split("T")[0] : "";
          const toStr = item.validTo ? new Date(item.validTo).toISOString().split("T")[0] : "";
          return {
            ...item,
            id: `${(item.entityType || "").toLowerCase()}_${item.entityId || item.id}`,
            entityType: item.entityType,
            entityId: item.entityId || item.id,
            passNo: item.passNo || item.passReference || item.id,
            parentReference: item.parentReference || item.referenceNo,
            type: (item.entityType || "").toLowerCase(),
            title: item.secondaryInfo || `${item.passType || ""} ${item.entityType === "PERSON" ? "Person" : "Vehicle"} Pass`,
            subject: item.displayName || (item.entityType === "PERSON" ? "Person" : "Vehicle"),
            referenceNo: item.passNo || item.passReference || item.referenceNo,
            validFrom: fromStr,
            validTo: toStr,
            validityStatus: item.validityStatus || "ACTIVE",
            validityLabel: item.validityLabel || "ACTIVE",
            baseAmount: item.baseAmountRupees,
            cgstMinor: item.cgstMinor || 0,
            sgstMinor: item.sgstMinor || 0,
            totalPayableMinor: item.totalPayableMinor || Math.round((item.baseAmountRupees || 0) * 100),
            paymentPending: item.paymentPending,
            isProcessing: item.isProcessing,
            holder: {
              name: item.displayName || "Pass Holder",
              mobile: item.mobile || "N/A",
            },
            contact: {
              name: item.displayName || "Pass Holder",
              mobile: item.mobile || "N/A",
            },
          };
        });
        setLivePasses(formatted);
      }
    } catch (e) {
      console.warn("Could not fetch eligible entities, using wallet store", e.message);
    } finally {
      setLoadingLivePasses(false);
    }
  }, [WALLET_API, targetPassRequestId]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      if (!cancelled) {
        fetchLiveBalance();
        fetchEligiblePasses();
      }
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [fetchLiveBalance, fetchEligiblePasses]);

  useEffect(() => {
    if (!searchParams) return;
    const { status, hint, referenceNo, error } = parseHostedCheckoutParams(searchParams);
    if (!referenceNo && !status && !hint) return;

    // Clean URL immediately
    cleanHostedCheckoutUrl();

    if (hint === "CHECKOUT_CANCEL" || status === "CANCELLED") {
      toast.info("Pass payment session cancelled", {
        description: "Payment was cancelled. No funds were debited.",
      });
      return;
    }

    if (referenceNo) {
      // Authoritatively verify against database via authenticated backend endpoint
      const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
      if (!token) {
        toast.error("Authentication required to verify pass payment status.");
        return;
      }

      axios
        .get(`${WALLET_API}/pass-payments/status-by-ref/${encodeURIComponent(referenceNo)}`, {
          headers: { Authorization: `Bearer ${token}` },
        })
        .then((res) => {
          const data = res.data?.data || res.data;
          if (data?.status === "PAID" && data?.isCommitted) {
            toast.success("Pass payment confirmed!", {
              description: `Reference: ${referenceNo} · ${data.allocationsCount || ""} pass(es) confirmed and QR authorization active.`,
            });
            fetchLiveBalance();
            fetchEligiblePasses();
          } else if (data?.status === "FAILED") {
            toast.error("Pass payment failed", {
              description: "Transaction could not be completed at gateway.",
            });
          } else {
            toast.info("Pass payment verification pending", {
              description: "Your pass payment is being confirmed by the bank.",
            });
          }
        })
        .catch((err) => {
          console.warn("Error verifying pass payment status:", err.message);
          toast.error("Could not verify payment status with server.");
        });
    } else if (status === "FAILURE" || error) {
      toast.error("Pass payment failed", {
        description: error || "Transaction could not be completed at gateway.",
      });
    }
  }, [searchParams, fetchLiveBalance, fetchEligiblePasses, WALLET_API]);

  const [selected, setSelected] = useState(null); // null = all selected default
  const [method, setMethod] = useState("wallet"); // wallet | ecash only
  const [gatewayChoice, setGatewayChoice] = useState(null); // null = last used method
  const [processing, setProcessing] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const sourcePasses = livePasses !== null ? livePasses : wallet.approvedPasses;
  const passes = useMemo(
    () => [...sourcePasses].sort((a, b) => (a.validFrom || "").localeCompare(b.validFrom || "")),
    [sourcePasses],
  );
  const payable = useMemo(() => passes.filter((p) => !p.paymentPending), [passes]);
  const lockedCount = passes.length - payable.length;

  const personPasses = useMemo(
    () => passes.filter((p) => (p.entityType || "").toUpperCase() === "PERSON" || (p.type || "").toLowerCase() === "person"),
    [passes]
  );
  const vehiclePasses = useMemo(
    () => passes.filter((p) => (p.entityType || "").toUpperCase() === "VEHICLE" || (p.type || "").toLowerCase() === "vehicle"),
    [passes]
  );

  // Default: All eligible items in the parent application are pre-selected
  const defaultIds = useMemo(() => {
    return payable.map((p) => p.id);
  }, [payable]);

  const selectedIds = selected ?? defaultIds;
  const selectedPasses = payable.filter((p) => selectedIds.includes(p.id));

  // Compute exact totals preserving parent application GST snapshot
  const totals = useMemo(() => {
    let base = 0;
    let cgstMinor = 0n;
    let sgstMinor = 0n;
    let totalPayableMinor = 0n;

    for (const p of selectedPasses) {
      base += Number(p.baseAmount || 0);
      cgstMinor += BigInt(p.cgstMinor || 0);
      sgstMinor += BigInt(p.sgstMinor || 0);
      totalPayableMinor += BigInt(p.totalPayableMinor || Math.round((p.baseAmount || 0) * 100));
    }
    const cgst = Number(cgstMinor) / 100;
    const sgst = Number(sgstMinor) / 100;
    const total = Number(totalPayableMinor) / 100;

    return {
      base,
      cgst,
      sgst,
      total,
      totalPayableMinor,
    };
  }, [selectedPasses]);

  // Minor units BigInt calculation for financial precision
  const totalPayableMinor = useMemo(
    () => totals.totalPayableMinor,
    [totals],
  );
  const availableMinor = useMemo(
    () => (balanceStatus === "success" && liveBalanceMinor != null ? BigInt(liveBalanceMinor) : null),
    [balanceStatus, liveBalanceMinor],
  );
  const isWalletSufficient = useMemo(
    () => (availableMinor != null ? availableMinor >= totalPayableMinor : false),
    [availableMinor, totalPayableMinor],
  );
  const shortfallMinor = useMemo(
    () => (availableMinor != null && availableMinor < totalPayableMinor ? totalPayableMinor - availableMinor : BigInt(0)),
    [availableMinor, totalPayableMinor],
  );
  const shortfall = useMemo(() => Number(shortfallMinor) / 100, [shortfallMinor]);

  const gatewayMethod = gatewayChoice ?? wallet.lastGatewayMethod;
  const walletShort = method === "wallet" && balanceStatus === "success" && !isWalletSufficient;
  const isBalanceLoading = balanceStatus === "loading";
  const isBalanceError = balanceStatus === "error";

  const canPay =
    selectedPasses.length > 0 &&
    !processing &&
    (method === "wallet" ? balanceStatus === "success" && isWalletSufficient : true);
  const allChecked = payable.length > 0 && selectedPasses.length === payable.length;

  const toggle = (id) =>
    setSelected((prev) => {
      const cur = prev ?? defaultIds;
      return cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id];
    });

  const toggleAll = () => setSelected(allChecked ? [] : payable.map((p) => p.id));

  const pay = async () => {
    if (!canPay) return;
    setProcessing(true);
    try {
      const token = typeof window !== "undefined" ? localStorage.getItem("accessToken") : null;
      const isLiveBatch = livePasses !== null && selectedPasses.some((p) => p.entityType && p.entityId);

      if (isLiveBatch && token) {
        const itemsToPay = selectedPasses.map((p) => ({
          entityType: p.entityType,
          entityId: p.entityId,
        }));
        const idempotencyKey = typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : `IDEM_${Date.now()}_${Math.random()}`;

        if (method === "wallet") {
          const res = await axios.post(
            `${WALLET_API}/pass-payments/batch`,
            {
              items: itemsToPay,
              paymentMode: "WALLET",
              idempotencyKey,
            },
            { headers: { Authorization: `Bearer ${token}` } }
          );

          if (res.data?.success) {
            toast.success("Pass payment successful via APACS Wallet!");
            const receiptData = {
              txnId: res.data.data.referenceNo || `PMT-${Date.now()}`,
              methodLabel: "APACS Wallet",
              amount: totals.total,
              totals,
              walletPaid: totals.total,
              gatewayPaid: 0,
              gatewayMethod: null,
              passes: selectedPasses,
              invoiceNo: `APX/2026-27/${String(res.data.data.paymentId || "000001").padStart(6, "0")}`,
              timestamp: new Date().toISOString(),
            };
            setReceipt(receiptData);
            setSelected(null);
            await fetchLiveBalance();
            await fetchEligiblePasses();
            document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
          }
        } else {
          const res = await axios.post(
            `${WALLET_API}/pass-payments/batch`,
            {
              items: itemsToPay,
              paymentMode: "ECASH",
              idempotencyKey,
            },
            { headers: { Authorization: `Bearer ${token}` } }
          );

          if (res.data?.success && res.data?.data) {
            const { razorpayOrderId, keyId, amountMinor, hostedCheckout } = res.data.data;
            toast.loading("Redirecting to HDFC CollectNow Hosted Checkout...", { id: "ecash-batch" });
            if (hostedCheckout) {
              submitHostedCheckout(hostedCheckout);
            } else {
              submitHostedCheckout({
                fields: {
                  key_id: keyId,
                  order_id: razorpayOrderId,
                  name: "APACS Port Access Payment",
                  description: `Pass payment for ${selectedPasses.length} pass(es)`,
                  callback_url: `${resolveAbsoluteApiUrl(WALLET_API)}/hosted-checkout/callback`,
                  cancel_url: `${resolveAbsoluteApiUrl(WALLET_API)}/hosted-checkout/cancel?order_id=${encodeURIComponent(razorpayOrderId)}`,
                  "notes[order_type]": "PASS_PAYMENT",
                },
              });
            }
          } else {
            throw new Error(res.data?.message || "Failed to initiate pass payment order");
          }
        }
      } else {
        const r = await simulatePassPayment(selectedIds, method, gatewayMethod);
        setReceipt(r);
        setSelected(null);
        await fetchLiveBalance();
        document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
      }
    } catch (e) {
      toast.error(e.response?.data?.message || e.message);
    } finally {
      setProcessing(false);
    }
  };

  if (receipt) {
    return <Confirmation receipt={receipt} remaining={payable.length} onPayMore={() => setReceipt(null)} />;
  }

  const payLabel =
    method === "wallet"
      ? `Pay ${formatINR(totals.total)} with Wallet`
      : `Pay ${formatINR(totals.total)} via ${gatewayMethod}`;

  return (
    <div className="max-w-6xl mx-auto py-2 pb-32 space-y-5">
      <Breadcrumb current="Pay for Pass Request" />

      <div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[#1f1f1f] dark:text-white">
          PAY FOR PASS REQUEST — {parentRequest?.referenceNo || passes[0]?.parentReference || "APPROVED PASSES"}
        </h1>
        <p className="text-sm sm:text-base text-stone-500 dark:text-stone-400 mt-1">
          Traffic review completed · Select passes to complete payment
        </p>
      </div>

      {payable.length === 0 && lockedCount === 0 ? (
        <EmptyState />
      ) : (
        <>
          {payable.length > 0 && (
            <div className="flex items-center gap-3 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 ring-1 ring-emerald-200 dark:ring-emerald-500/20 px-5 py-4">
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-600" />
              <p className="text-sm sm:text-base font-semibold text-emerald-800 dark:text-emerald-300">
                Your pass request is approved. Complete payment to receive your pass QR code.
              </p>
            </div>
          )}

          {/* Partial payment toggle control */}
          <div className="flex flex-wrap items-center justify-between gap-3 bg-stone-50 dark:bg-white/5 rounded-2xl p-4 ring-1 ring-stone-200 dark:ring-white/10">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-[#1f1f1f] dark:text-white">
                {!isPartialMode || selectedPasses.length === payable.length
                  ? `All ${payable.length} passes selected for payment`
                  : `${selectedPasses.length} of ${payable.length} passes selected`}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {!isPartialMode ? (
                <button
                  type="button"
                  onClick={() => setIsPartialMode(true)}
                  className="text-xs font-bold text-orange-600 hover:text-orange-700 px-3 py-1.5 rounded-xl border border-orange-200 hover:bg-orange-50 transition-colors"
                >
                  MAKE PARTIAL PAYMENT
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSelected(payable.map((p) => p.id));
                    setIsPartialMode(false);
                  }}
                  className="text-xs font-bold text-stone-700 dark:text-stone-200 hover:text-black px-3 py-1.5 rounded-xl border border-stone-300 dark:border-white/20 hover:bg-stone-100 dark:hover:bg-white/5 transition-colors"
                >
                  SELECT ALL PASSES
                </button>
              )}
            </div>
          </div>

          {/* Person Passes Table */}
          {personPasses.length > 0 && (
            <section className={cn(CARD, "p-5 sm:p-6")}>
              <div className="flex items-center gap-2 mb-4">
                <User className="h-5 w-5 text-orange-500" />
                <h2 className="text-lg font-extrabold text-[#1f1f1f] dark:text-white">Approved Person Passes</h2>
                <span className="ml-auto text-xs font-bold text-stone-500 bg-stone-100 dark:bg-white/10 px-2 py-0.5 rounded-full">
                  {personPasses.filter((p) => selectedIds.includes(p.id)).length} of {personPasses.length} selected
                </span>
              </div>
              <div className="overflow-x-auto rounded-2xl ring-1 ring-stone-100 dark:ring-white/5">
                <table className="w-full text-left text-sm">
                  <thead className="bg-stone-50 dark:bg-white/5 text-xs font-bold uppercase tracking-wider text-stone-500 border-b border-stone-100 dark:border-white/5">
                    <tr>
                      <th className="p-3 w-10 text-center">
                        <Checkbox
                          checked={personPasses.every((p) => selectedIds.includes(p.id))}
                          onChange={() => {
                            const allSelected = personPasses.every((p) => selectedIds.includes(p.id));
                            if (!isPartialMode) setIsPartialMode(true);
                            if (allSelected) {
                              setSelected((prev) => (prev ?? defaultIds).filter((id) => !personPasses.some((p) => p.id === id)));
                            } else {
                              setSelected((prev) => Array.from(new Set([...(prev ?? defaultIds), ...personPasses.map((p) => p.id)])));
                            }
                          }}
                          label="Select all person passes"
                        />
                      </th>
                      <th className="p-3">Official Pass No</th>
                      <th className="p-3">Person Name</th>
                      <th className="p-3">Pass Type</th>
                      <th className="p-3">Validity</th>
                      <th className="p-3 text-center">Approval</th>
                      <th className="p-3 text-center">Payment</th>
                      <th className="p-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-white/5">
                    {personPasses.map((p) => {
                      const locked = Boolean(p.paymentPending);
                      const checked = !locked && selectedIds.includes(p.id);
                      return (
                        <tr
                          key={p.id}
                          className={cn(
                            "transition-colors",
                            locked ? "bg-stone-50/70 opacity-60 cursor-not-allowed" : checked ? "bg-amber-50/40 dark:bg-amber-500/[0.03]" : "hover:bg-stone-50/50"
                          )}
                        >
                          <td className="p-3 text-center">
                            {locked ? (
                              <Clock className="h-4 w-4 text-amber-600 mx-auto" />
                            ) : (
                              <Checkbox
                                checked={checked}
                                onChange={() => {
                                  if (!isPartialMode) setIsPartialMode(true);
                                  toggle(p.id);
                                }}
                                label={`Select ${p.passNo}`}
                              />
                            )}
                          </td>
                          <td className="p-3 font-mono font-bold text-xs text-stone-800 dark:text-stone-200">
                            {p.passNo}
                          </td>
                          <td className="p-3 font-bold text-stone-900 dark:text-white">
                            {p.displayName || p.subject}
                          </td>
                          <td className="p-3 text-stone-600 dark:text-stone-300">
                            {p.passType}
                          </td>
                          <td className="p-3">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1",
                                p.validityStatus === "FUTURE"
                                  ? "bg-blue-50 text-blue-700 ring-blue-200"
                                  : "bg-emerald-50 text-emerald-700 ring-emerald-200"
                              )}
                            >
                              {p.validityLabel}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <span className="inline-flex rounded-full bg-emerald-100 dark:bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black uppercase text-emerald-800 dark:text-emerald-300">
                              APPROVED
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <span className="inline-flex rounded-full bg-amber-100 dark:bg-amber-500/15 px-2 py-0.5 text-[10px] font-black uppercase text-amber-800 dark:text-amber-300">
                              PAYMENT DUE
                            </span>
                          </td>
                          <td className="p-3 text-right font-extrabold tabular-nums text-stone-900 dark:text-white">
                            {formatINR(Number(p.totalPayableMinor) / 100)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Vehicle Passes Table */}
          {vehiclePasses.length > 0 && (
            <section className={cn(CARD, "p-5 sm:p-6")}>
              <div className="flex items-center gap-2 mb-4">
                <Truck className="h-5 w-5 text-orange-500" />
                <h2 className="text-lg font-extrabold text-[#1f1f1f] dark:text-white">Approved Vehicle Passes</h2>
                <span className="ml-auto text-xs font-bold text-stone-500 bg-stone-100 dark:bg-white/10 px-2 py-0.5 rounded-full">
                  {vehiclePasses.filter((p) => selectedIds.includes(p.id)).length} of {vehiclePasses.length} selected
                </span>
              </div>
              <div className="overflow-x-auto rounded-2xl ring-1 ring-stone-100 dark:ring-white/5">
                <table className="w-full text-left text-sm">
                  <thead className="bg-stone-50 dark:bg-white/5 text-xs font-bold uppercase tracking-wider text-stone-500 border-b border-stone-100 dark:border-white/5">
                    <tr>
                      <th className="p-3 w-10 text-center">
                        <Checkbox
                          checked={vehiclePasses.every((p) => selectedIds.includes(p.id))}
                          onChange={() => {
                            const allSelected = vehiclePasses.every((p) => selectedIds.includes(p.id));
                            if (!isPartialMode) setIsPartialMode(true);
                            if (allSelected) {
                              setSelected((prev) => (prev ?? defaultIds).filter((id) => !vehiclePasses.some((p) => p.id === id)));
                            } else {
                              setSelected((prev) => Array.from(new Set([...(prev ?? defaultIds), ...vehiclePasses.map((p) => p.id)])));
                            }
                          }}
                          label="Select all vehicle passes"
                        />
                      </th>
                      <th className="p-3">Official Pass No</th>
                      <th className="p-3">Registration No</th>
                      <th className="p-3">Pass Type</th>
                      <th className="p-3">Validity</th>
                      <th className="p-3 text-center">Approval</th>
                      <th className="p-3 text-center">Payment</th>
                      <th className="p-3 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 dark:divide-white/5">
                    {vehiclePasses.map((p) => {
                      const locked = Boolean(p.paymentPending);
                      const checked = !locked && selectedIds.includes(p.id);
                      return (
                        <tr
                          key={p.id}
                          className={cn(
                            "transition-colors",
                            locked ? "bg-stone-50/70 opacity-60 cursor-not-allowed" : checked ? "bg-amber-50/40 dark:bg-amber-500/[0.03]" : "hover:bg-stone-50/50"
                          )}
                        >
                          <td className="p-3 text-center">
                            {locked ? (
                              <Clock className="h-4 w-4 text-amber-600 mx-auto" />
                            ) : (
                              <Checkbox
                                checked={checked}
                                onChange={() => {
                                  if (!isPartialMode) setIsPartialMode(true);
                                  toggle(p.id);
                                }}
                                label={`Select ${p.passNo}`}
                              />
                            )}
                          </td>
                          <td className="p-3 font-mono font-bold text-xs text-stone-800 dark:text-stone-200">
                            {p.passNo}
                          </td>
                          <td className="p-3 font-bold text-stone-900 dark:text-white">
                            {p.displayName || p.subject}
                          </td>
                          <td className="p-3 text-stone-600 dark:text-stone-300">
                            {p.passType}
                          </td>
                          <td className="p-3">
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ring-1",
                                p.validityStatus === "FUTURE"
                                  ? "bg-blue-50 text-blue-700 ring-blue-200"
                                  : "bg-emerald-50 text-emerald-700 ring-emerald-200"
                              )}
                            >
                              {p.validityLabel}
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <span className="inline-flex rounded-full bg-emerald-100 dark:bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black uppercase text-emerald-800 dark:text-emerald-300">
                              APPROVED
                            </span>
                          </td>
                          <td className="p-3 text-center">
                            <span className="inline-flex rounded-full bg-amber-100 dark:bg-amber-500/15 px-2 py-0.5 text-[10px] font-black uppercase text-amber-800 dark:text-amber-300">
                              PAYMENT DUE
                            </span>
                          </td>
                          <td className="p-3 text-right font-extrabold tabular-nums text-stone-900 dark:text-white">
                            {formatINR(Number(p.totalPayableMinor) / 100)}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {payable.length > 0 && (
            <div className="grid gap-5 lg:grid-cols-[1fr_1.25fr]">
              {/* Summary */}
              <section className={cn(CARD, "p-5 sm:p-6 h-fit")}>
                <h2 className="text-xl font-extrabold text-[#1f1f1f] dark:text-white">Payment Summary</h2>
                {selectedPasses.length === 0 ? (
                  <p className="mt-6 rounded-2xl bg-stone-50 dark:bg-white/5 p-5 text-sm text-stone-500 text-center">Select at least one pass to see the amount payable.</p>
                ) : (
                  <dl className="mt-4 divide-y divide-stone-100 dark:divide-white/5 text-sm sm:text-base">
                    <Row label={`Pass amount${selectedPasses.length > 1 ? ` (${selectedPasses.length} passes)` : ""}`} value={formatINR(totals.base)} />
                    {totals.cgst > 0 && <Row label="CGST" value={formatINR(totals.cgst)} />}
                    {totals.sgst > 0 && <Row label="SGST" value={formatINR(totals.sgst)} />}
                    <div className="flex items-center justify-between py-4">
                      <dt className="font-extrabold text-[#1f1f1f] dark:text-white">Total payable</dt>
                      <dd className="text-2xl font-extrabold tabular-nums text-[#1f1f1f] dark:text-white">{formatINR(totals.total)}</dd>
                    </div>
                  </dl>
                )}
                <p className="mt-4 flex items-center gap-1.5 text-xs text-stone-500">
                  <FileText className="h-3.5 w-3.5" /> A GST tax invoice is generated for every payment.
                </p>
              </section>

              {/* Method */}
              <section className={cn(CARD, "p-5 sm:p-6")}>
                <h2 className="text-xl font-extrabold text-[#1f1f1f] dark:text-white">Payment Method</h2>
                <p className="text-sm text-stone-500 dark:text-stone-400 mt-1">Choose how you want to pay.</p>

                <div className="mt-4 grid gap-3 sm:grid-cols-2" role="radiogroup" aria-label="Payment method">
                  <MethodCard active={method === "wallet"} onSelect={() => setMethod("wallet")} icon={Wallet} title="Wallet">
                    <p className="text-xs text-stone-600 dark:text-stone-300">Available balance</p>
                    {isBalanceLoading ? (
                      <span className="inline-block h-6 w-24 animate-pulse rounded bg-stone-200 dark:bg-stone-700 mt-1" />
                    ) : isBalanceError ? (
                      <div className="mt-1 flex items-center gap-2">
                        <span className="text-sm font-semibold text-red-600 dark:text-red-400">Balance unavailable</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            fetchLiveBalance();
                          }}
                          className="text-xs font-bold text-amber-600 hover:underline"
                        >
                          Retry
                        </button>
                      </div>
                    ) : (
                      <p className={cn("text-xl font-extrabold tabular-nums", shortfall > 0 ? "text-red-600 dark:text-red-400" : "text-emerald-700 dark:text-emerald-400")}>
                        {formatINR(liveBalance ?? 0)}
                      </p>
                    )}
                    {balanceStatus === "success" && selectedPasses.length > 0 &&
                      (shortfall > 0 ? (
                        <p className="mt-1 flex items-center gap-1 text-xs font-bold text-red-600 dark:text-red-400">
                          <AlertTriangle className="h-3.5 w-3.5" /> Short by {formatINR(shortfall)}
                        </p>
                      ) : (
                        <p className="mt-1 flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-3.5 w-3.5" /> Sufficient balance
                        </p>
                      ))}
                  </MethodCard>

                  <MethodCard active={method === "ecash"} onSelect={() => setMethod("ecash")} icon={CreditCard} title="E-Cash">
                    <p className="text-xs text-stone-600 dark:text-stone-300">Pay the full amount using UPI, Net Banking or Debit/Credit Card.</p>
                  </MethodCard>
                </div>

                {walletShort && (
                  <div className="mt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl bg-red-50 dark:bg-red-500/10 ring-1 ring-red-200 dark:ring-red-500/20 p-4">
                    <p className="text-sm text-red-800 dark:text-red-300">
                      Your wallet is short by <strong className="tabular-nums">{formatINR(shortfall)}</strong>.
                    </p>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <Link
                        href={`/dashboard/wallet?amount=${Math.max(100, Math.ceil(shortfall))}`}
                        className="rounded-xl px-3 py-2 text-sm font-bold text-red-700 dark:text-red-300 ring-1 ring-red-300 dark:ring-red-500/30 hover:bg-red-100 dark:hover:bg-red-500/10"
                      >
                        Top up wallet
                      </Link>
                    </div>
                  </div>
                )}

                {method === "ecash" && (
                  <div className="mt-5">
                    <p className="mb-2 text-sm font-bold text-stone-600 dark:text-stone-300">
                      Pay {formatINR(totals.total)} using
                    </p>
                    <GatewayMethodPicker value={gatewayMethod} onChange={setGatewayChoice} compact />
                  </div>
                )}
              </section>
            </div>
          )}
        </>
      )}

      {/* Sticky action bar */}
      {payable.length > 0 && (
        <div className="sticky bottom-0 z-20 -mx-4 sm:-mx-6 lg:-mx-8 border-t border-stone-200 dark:border-white/10 bg-white/90 dark:bg-[#1a1d27]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 py-4">
          <div className="max-w-6xl mx-auto flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            <Link
              href="/dashboard/wallet"
              className="inline-flex items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold ring-1 ring-stone-300 dark:ring-white/15 text-[#1f1f1f] dark:text-white hover:bg-stone-50 dark:hover:bg-white/5"
            >
              <ArrowLeft className="h-4 w-4" /> Back to wallet
            </Link>
            <div className="flex flex-col items-stretch sm:items-end gap-1.5">
              <button
                onClick={method === "wallet" && isBalanceError ? fetchLiveBalance : pay}
                disabled={!canPay && !(method === "wallet" && isBalanceError)}
                className="inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-500 px-7 py-3.5 text-base font-bold text-white shadow-lg shadow-orange-500/25 hover:bg-orange-600 active:scale-[0.99] transition-all disabled:cursor-not-allowed disabled:bg-stone-300 disabled:shadow-none dark:disabled:bg-white/10"
              >
                {processing ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" /> Processing payment…
                  </>
                ) : isBalanceLoading ? (
                  <>
                    <Loader2 className="h-5 w-5 animate-spin" /> Loading balance…
                  </>
                ) : method === "wallet" && isBalanceError ? (
                  "Balance unavailable — Retry"
                ) : selectedPasses.length === 0 ? (
                  "Select a pass to pay"
                ) : walletShort ? (
                  "Insufficient wallet balance"
                ) : (
                  <>
                    {!isPartialMode || selectedPasses.length === payable.length
                      ? `PAY FULL REQUEST (${formatINR(totals.total)})`
                      : `PAY SELECTED PASSES (${selectedPasses.length}) · ${formatINR(totals.total)}`}{" "}
                    <ArrowRight className="h-5 w-5" />
                  </>
                )}
              </button>
              <p className="flex items-center justify-center gap-1.5 text-xs text-stone-500">
                <Lock className="h-3 w-3" /> Secured by APACS · All payments are processed securely.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ── Confirmation (slide 6) ────────────────────────────────────────────────

function Confirmation({ receipt, remaining, onPayMore }) {
  const [copied, setCopied] = useState(false);
  const [sendingFor, setSendingFor] = useState(null);
  const [sent, setSent] = useState({}); // passId -> channel
  const { totals, passes } = receipt;
  const usedWallet = receipt.walletPaid > 0;
  const isSplit = usedWallet && receipt.gatewayPaid > 0;

  const markSent = (ids, channel) => {
    setSent((s) => ({ ...s, ...Object.fromEntries(ids.map((id) => [id, channel])) }));
  };

  const sendAll = () => {
    const ids = passes.map((p) => p.id);
    markSent(ids, "SMS");
    toast.success(`Pass QR sent to ${ids.length} driver${ids.length > 1 ? "s" : ""}/holder${ids.length > 1 ? "s" : ""} by SMS`);
  };

  const downloadQrs = () => {
    const svgs = Object.fromEntries(passes.map((p) => [p.id, document.getElementById(`qr-${p.id}`)?.outerHTML || ""]));
    downloadQrSheet(passes, svgs, receipt.txnId);
    toast.success("Pass QR codes downloaded", { description: "Open the file and print, or share it with your drivers." });
  };

  return (
    <div className="max-w-3xl mx-auto py-2 space-y-5">
      <Breadcrumb current="Payment Confirmation" />

      <section className={cn(CARD, "p-6 sm:p-8")}>
        <div className="flex flex-col items-center text-center" aria-live="polite">
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-500/15 animate-in zoom-in-50 duration-300">
            <Check className="h-11 w-11 text-emerald-600" strokeWidth={3} />
          </span>
          <h1 className="mt-4 text-2xl sm:text-3xl font-extrabold text-emerald-800 dark:text-emerald-400">Payment Successful</h1>
          <p className="mt-1 text-stone-600 dark:text-stone-300">
            Your payment is complete and your pass{passes.length > 1 ? "es are" : " is"} ready. Share the QR with your driver{passes.length > 1 ? "s" : ""} below.
          </p>
        </div>

        <div className="mt-6 grid gap-6 border-t border-stone-100 dark:border-white/5 pt-6 sm:grid-cols-2 sm:divide-x sm:divide-stone-100 dark:sm:divide-white/5">
          <div className="space-y-4">
            <Field label="Amount Paid">
              <span className="text-3xl font-extrabold tabular-nums text-[#1f1f1f] dark:text-white">{formatINR(totals.total)}</span>
            </Field>
            <Field label="Payment Method">
              {receipt.methodLabel}
              {isSplit && (
                <span className="mt-0.5 block text-xs font-medium text-stone-500 tabular-nums">
                  {formatINR(receipt.walletPaid)} wallet + {formatINR(receipt.gatewayPaid)} {receipt.gatewayMethod}
                </span>
              )}
            </Field>
            <Field label="GST Invoice No.">
              <span className="font-mono text-sm">{receipt.invoiceNo}</span>
            </Field>
          </div>
          <div className="space-y-4 sm:pl-6">
            <Field label="Transaction ID">
              <button
                onClick={() => {
                  navigator.clipboard?.writeText(receipt.txnId);
                  setCopied(true);
                  setTimeout(() => setCopied(false), 1500);
                }}
                className="group inline-flex items-center gap-2 font-mono hover:text-orange-600"
                title="Copy transaction ID"
              >
                {receipt.txnId}
                {copied ? <CheckCheck className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4 opacity-40 group-hover:opacity-100" />}
              </button>
            </Field>
            <Field label="Date & Time">{formatDateTime(receipt.at)}</Field>
            <Field label="Status">
              <span className="inline-flex rounded-full bg-emerald-100 dark:bg-emerald-500/15 px-3 py-1 text-xs font-extrabold tracking-wide text-emerald-800 dark:text-emerald-300">SUCCESS</span>
            </Field>
          </div>
        </div>

        <div className="mt-6 flex flex-col sm:flex-row gap-3 border-t border-stone-100 dark:border-white/5 pt-5">
          <button
            onClick={() => {
              downloadTaxInvoice(receipt);
              toast.success("GST invoice downloaded");
            }}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold ring-1 ring-stone-300 dark:ring-white/15 text-[#1f1f1f] dark:text-white hover:bg-stone-50 dark:hover:bg-white/5"
          >
            <FileText className="h-4 w-4" /> Download GST invoice
          </button>
          <button
            onClick={downloadQrs}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold ring-1 ring-stone-300 dark:ring-white/15 text-[#1f1f1f] dark:text-white hover:bg-stone-50 dark:hover:bg-white/5"
          >
            <Download className="h-4 w-4" /> Download QR passes
          </button>
        </div>
      </section>

      {usedWallet && (
        <section className={cn(CARD, "flex flex-wrap items-center justify-between gap-4 p-5 sm:px-8")}>
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-orange-50 dark:bg-orange-500/10">
              <Wallet className="h-7 w-7 text-orange-500" />
            </span>
            <div>
              <p className="text-sm text-stone-500 dark:text-stone-400">Updated wallet balance</p>
              <p className="text-2xl font-extrabold tabular-nums text-[#1f1f1f] dark:text-white">{formatINR(receipt.balanceAfter)}</p>
            </div>
          </div>
          <Link href="/dashboard/wallet" className="inline-flex items-center gap-1.5 text-sm font-bold text-orange-600 dark:text-orange-400 hover:underline">
            View transactions <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      )}

      <section className={cn(CARD, "p-5 sm:p-6")}>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-extrabold text-[#1f1f1f] dark:text-white">Your pass{passes.length > 1 ? "es" : ""}</h2>
          {passes.length > 1 && (
            <button onClick={sendAll} className="inline-flex items-center gap-1.5 text-sm font-bold text-orange-600 dark:text-orange-400 hover:underline">
              <Send className="h-4 w-4" /> Send all by SMS
            </button>
          )}
        </div>
        <ul className="divide-y divide-stone-100 dark:divide-white/5">
          {passes.map((p) => {
            const Icon = p.kind === "vehicle" ? Truck : User;
            const sentVia = sent[p.id];
            return (
              <li key={p.id} className="py-4 first:pt-1">
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="shrink-0 self-center sm:self-start rounded-2xl bg-white p-2.5 ring-1 ring-stone-200">
                    <QRCodeSVG id={`qr-${p.id}`} value={`APACS|${p.passNo || p.id}|${receipt.txnId}`} size={112} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Icon className="h-4 w-4 text-stone-500" />
                      <p className="text-lg font-extrabold text-[#1f1f1f] dark:text-white">{p.passType}</p>
                      <span className="rounded-full bg-emerald-100 dark:bg-emerald-500/15 px-2.5 py-0.5 text-xs font-extrabold text-emerald-800 dark:text-emerald-300">PAID</span>
                    </div>
                    <p className="text-sm font-semibold text-stone-600 dark:text-stone-300">
                      {p.subject} · <span className="font-mono font-bold">{p.passNo || p.id}</span>
                    </p>
                    <p className="text-sm text-stone-500 flex items-center gap-1.5">
                      <CalendarDays className="h-3.5 w-3.5" /> {p.validityLabel || validityLabel(p)}
                    </p>

                    {sendingFor === p.id ? (
                      <SendPanel
                        pass={p}
                        onCancel={() => setSendingFor(null)}
                        onSend={(channel) => {
                          markSent([p.id], channel);
                          setSendingFor(null);
                          toast.success(`QR sent to ${p.contact.name} via ${channel}`, { description: maskMobile(p.contact.mobile) });
                        }}
                      />
                    ) : (
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <button
                          onClick={() => setSendingFor(p.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#1f1f1f] dark:bg-amber-400 px-3.5 py-2 text-sm font-bold text-white dark:text-black hover:opacity-90"
                        >
                          <Send className="h-4 w-4" /> {sentVia ? "Send again" : `Send to ${p.kind === "vehicle" ? "driver" : "pass holder"}`}
                        </button>
                        {sentVia && (
                          <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                            <CheckCheck className="h-4 w-4" /> Sent via {sentVia} to {p.contact.name}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  <span className="hidden sm:block font-bold tabular-nums text-[#1f1f1f] dark:text-white">{formatINR(priceBreakup(p.baseAmount).total)}</span>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="mt-2 flex justify-end border-t border-stone-100 dark:border-white/5 pt-5">
          <Link
            href="/dashboard/pass_request"
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-orange-500 px-5 py-3 text-sm font-bold text-white hover:bg-orange-600"
          >
            <QrCode className="h-4 w-4" /> View My Passes
          </Link>
        </div>
      </section>

      {remaining > 0 && (
        <button
          onClick={onPayMore}
          className="flex w-full items-center justify-between rounded-2xl bg-amber-50 dark:bg-amber-500/10 ring-1 ring-amber-200 dark:ring-amber-500/20 px-5 py-4 text-left hover:bg-amber-100/70 dark:hover:bg-amber-500/15"
        >
          <span className="text-sm font-semibold text-amber-900 dark:text-amber-200">
            {remaining} more approved pass{remaining > 1 ? "es" : ""} awaiting payment
          </span>
          <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-900 dark:text-amber-200">
            Pay now <ChevronRight className="h-4 w-4" />
          </span>
        </button>
      )}
    </div>
  );
}

function SendPanel({ pass, onSend, onCancel }) {
  const [channel, setChannel] = useState("WhatsApp");
  return (
    <div className="mt-3 rounded-2xl bg-stone-50 dark:bg-white/5 p-4">
      <p className="text-sm text-stone-600 dark:text-stone-300">
        Send QR to <span className="font-bold text-[#1f1f1f] dark:text-white">{pass.contact.name}</span>{" "}
        <span className="font-mono text-xs">{maskMobile(pass.contact.mobile)}</span>
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2" role="radiogroup" aria-label="Send via">
        {[
          { key: "WhatsApp", icon: MessageSquare },
          { key: "SMS", icon: Send },
        ].map((c) => (
          <button
            key={c.key}
            role="radio"
            aria-checked={channel === c.key}
            onClick={() => setChannel(c.key)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-sm font-bold ring-1",
              channel === c.key ? "bg-orange-500 text-white ring-orange-500" : "bg-white dark:bg-transparent text-stone-700 dark:text-stone-200 ring-stone-200 dark:ring-white/10",
            )}
          >
            <c.icon className="h-4 w-4" /> {c.key}
          </button>
        ))}
        <span className="flex-1" />
        <button onClick={onCancel} className="rounded-xl px-3 py-1.5 text-sm font-bold text-stone-600 dark:text-stone-300 hover:bg-stone-100 dark:hover:bg-white/5">
          Cancel
        </button>
        <button onClick={() => onSend(channel)} className="rounded-xl bg-[#1f1f1f] dark:bg-amber-400 px-4 py-1.5 text-sm font-bold text-white dark:text-black">
          Send
        </button>
      </div>
    </div>
  );
}

// ── Pieces ─────────────────────────────────────────────────────────────────

function Breadcrumb({ current }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-sm text-stone-500">
      <Link href="/dashboard" className="hover:text-orange-600">Dashboard</Link>
      <ChevronRight className="h-3.5 w-3.5" />
      <Link href="/dashboard/wallet" className="hover:text-orange-600">Wallet</Link>
      <ChevronRight className="h-3.5 w-3.5" />
      <span className="font-semibold text-[#1f1f1f] dark:text-stone-200">{current}</span>
    </nav>
  );
}

function Checkbox({ checked, indeterminate, onChange, label, asSpan, disabled }) {
  const box = (
    <span
      className={cn(
        "flex h-5 w-5 items-center justify-center rounded-md ring-2 transition-colors",
        checked || indeterminate ? "bg-amber-400 ring-amber-400" : "bg-white dark:bg-transparent ring-stone-300 dark:ring-white/20",
      )}
    >
      {checked ? <Check className="h-3.5 w-3.5 text-black" strokeWidth={3.5} /> : indeterminate ? <span className="h-0.5 w-2.5 rounded bg-black" /> : null}
    </span>
  );
  if (asSpan) return box;
  return (
    <span className="relative flex items-center">
      <input type="checkbox" checked={checked} onChange={onChange} disabled={disabled} aria-label={label} className="peer absolute inset-0 h-5 w-5 cursor-pointer opacity-0" />
      <span className="rounded-md peer-focus-visible:ring-2 peer-focus-visible:ring-orange-500 peer-focus-visible:ring-offset-2">{box}</span>
    </span>
  );
}

function MethodCard({ active, onSelect, icon: Icon, title, badge, children }) {
  return (
    <div
      role="radio"
      aria-checked={active}
      tabIndex={0}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelect();
        }
      }}
      className={cn(
        "relative cursor-pointer rounded-2xl p-4 text-left ring-1 transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500",
        active ? "ring-2 ring-amber-400 bg-amber-50/70 dark:bg-amber-500/[0.06]" : "ring-stone-200 dark:ring-white/10 hover:ring-stone-300",
      )}
    >
      <span className={cn("absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full ring-2", active ? "ring-amber-500" : "ring-stone-300")}>
        {active && <span className="h-2.5 w-2.5 rounded-full bg-amber-500" />}
      </span>
      <span className="flex items-center gap-2.5 mb-2.5 pr-6">
        <span className={cn("flex h-10 w-10 shrink-0 items-center justify-center rounded-xl", active ? "bg-amber-100 dark:bg-amber-500/15" : "bg-stone-100 dark:bg-white/5")}>
          <Icon className={cn("h-5 w-5", active ? "text-orange-600" : "text-stone-700 dark:text-stone-200")} />
        </span>
        <span className="font-extrabold leading-tight text-[#1f1f1f] dark:text-white">{title}</span>
      </span>
      {badge && (
        <span className="mb-2 inline-block rounded-full bg-emerald-100 dark:bg-emerald-500/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
          {badge}
        </span>
      )}
      {children}
    </div>
  );
}

function Row({ label, value }) {
  return (
    <div className="flex items-center justify-between py-3.5">
      <dt className="text-stone-600 dark:text-stone-300">{label}</dt>
      <dd className="font-semibold tabular-nums text-[#1f1f1f] dark:text-white">{value}</dd>
    </div>
  );
}

function Field({ label, children }) {
  return (
    <div>
      <p className="text-sm text-stone-500 dark:text-stone-400">{label}</p>
      <div className="mt-0.5 font-bold text-[#1f1f1f] dark:text-white">{children}</div>
    </div>
  );
}

function EmptyState() {
  return (
    <section className={cn(CARD, "flex flex-col items-center px-6 py-14 text-center")}>
      <span className="flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50 dark:bg-emerald-500/10">
        <PartyPopper className="h-8 w-8 text-emerald-600" />
      </span>
      <h2 className="mt-4 text-xl font-extrabold text-[#1f1f1f] dark:text-white">You&apos;re all caught up</h2>
      <p className="mt-1 max-w-sm text-sm text-stone-500">No approved passes are waiting for payment. New approvals will appear here.</p>
      <div className="mt-6 flex gap-3">
        <Link href="/dashboard/wallet" className="rounded-2xl px-5 py-3 text-sm font-bold ring-1 ring-stone-300 dark:ring-white/15 dark:text-white hover:bg-stone-50 dark:hover:bg-white/5">
          Go to wallet
        </Link>
        <Link href="/dashboard/pass_request" className="rounded-2xl bg-orange-500 px-5 py-3 text-sm font-bold text-white hover:bg-orange-600">
          Apply for a pass
        </Link>
      </div>
    </section>
  );
}
