"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import axios from "axios";
import { toast } from "sonner";
import {
  Search,
  LogIn,
  LogOut,
  AlertCircle,
  Loader2,
  X,
  PackageCheck,
  ShieldCheck,
  Flame,
  CheckCircle2,
  XCircle,
  Clock,
  Building2,
  Truck,
  User,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Recycle,
  Package,
  FileText,
  AlertTriangle,
  History,
} from "lucide-react";
import MaterialMovementHistoryModal from "../material-pass/MaterialMovementHistoryModal";

const AGENT_API =
  process.env.NEXT_PUBLIC_AGENT_API || "http://localhost:5001/api";
const ADMIN_API =
  process.env.NEXT_PUBLIC_ADMIN_API || "http://localhost:5005/api";

function formatDateTime(dateStr) {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return dateStr;
  }
}

export default function MaterialInOut({ portalType = "admin" }) {
  const [activeTab, setActiveTab] = useState("entry"); // "entry" | "exit"
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [selectedPass, setSelectedPass] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [activeMaterialTab, setActiveMaterialTab] = useState("returnable"); // "returnable" | "nonReturnable"
  const [allowedQuantities, setAllowedQuantities] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [selectedGateId, setSelectedGateId] = useState("");
  const [masterGates, setMasterGates] = useState([]);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [selectedItems, setSelectedItems] = useState({});

  useEffect(() => {
    const fetchMasterGates = async () => {
      try {
        let token =
          typeof window !== "undefined"
            ? localStorage.getItem("accessToken")
            : null;
        if (token) token = token.replace(/^["']|["']$/g, "");
        const headers = { Authorization: token ? `Bearer ${token}` : undefined };
        let res;
        try {
          res = await axios.get(`${AGENT_API}/vendor-material-pass/link-masters`, { headers });
        } catch {
          res = await axios.get(`${ADMIN_API}/vendor-material-pass/link-masters`, { headers });
        }
        const rawGates =
          res?.data?.data?.gates ||
          res?.data?.gates ||
          (Array.isArray(res?.data?.data) ? res.data.data : []);
        if (Array.isArray(rawGates) && rawGates.length > 0) {
          setMasterGates(rawGates);
        }
      } catch (err) {
        console.error("Failed to load gates list:", err);
      }
    };
    fetchMasterGates();
  }, []);

  useEffect(() => {
    if (!selectedPass) {
      setSelectedGateId("");
      return;
    }
    const permGates = Array.isArray(selectedPass.permittedGates) ? selectedPass.permittedGates : [];
    if (permGates.length > 0) {
      setSelectedGateId(String(permGates[0].id));
    } else if (Array.isArray(selectedPass.permittedGateIds) && selectedPass.permittedGateIds.length > 0) {
      setSelectedGateId(String(selectedPass.permittedGateIds[0]));
    } else if (masterGates.length > 0) {
      setSelectedGateId(String(masterGates[0].id));
    }
  }, [selectedPass, masterGates]);

  const availableGateOptions = useMemo(() => {
    const permGates = Array.isArray(selectedPass?.permittedGates) ? selectedPass.permittedGates : [];
    if (permGates.length > 0) {
      return permGates.map((g) => ({
        id: g.id,
        name: g.name || `Gate ${g.id}`,
        code: g.code || "",
        isPermitted: true,
      }));
    }
    return masterGates.map((g) => ({
      id: g.id,
      name: g.name || g.gateName || `Gate ${g.id}`,
      code: g.code || g.gateCode || "",
      isPermitted: false,
    }));
  }, [selectedPass, masterGates]);

  const getItemKey = (item, idx) => (item?.id != null ? String(item.id) : `item-${idx}`);

  const isExcludedItem = (m) =>
    Boolean(
      m &&
        (m.isExcluded === true ||
          m.approved === false ||
          m.departmentDecision === "REJECTED" ||
          (m.approvedQty !== null &&
            m.approvedQty !== undefined &&
            m.approvedQty !== "" &&
            !isNaN(Number(m.approvedQty)) &&
            Number(m.approvedQty) === 0))
    );

  const isNonReturnableUnspecified = useCallback(
    (item) => {
      if (!item) return false;
      const isNonRet =
        String(item.materialType || "").toUpperCase() === "NON_RETURNABLE" ||
        Number(item.materialPassTypeId) === 2 ||
        (Array.isArray(selectedPass?.nonReturnablePass?.materials) &&
          selectedPass.nonReturnablePass.materials.some((m) => m?.id === item.id));
      if (!isNonRet) return false;

      const rawUnit = String(item.unit || item.unitName || "").trim().toUpperCase();
      const isUnitNA =
        !item.unitId &&
        (!rawUnit || rawUnit === "NA" || rawUnit === "N/A" || rawUnit === "-" || rawUnit === "NONE");

      const rawApproved = item.approvedQty;
      const isApprovedNA =
        rawApproved === null ||
        rawApproved === undefined ||
        rawApproved === "" ||
        rawApproved === "NA" ||
        rawApproved === "N/A" ||
        rawApproved === "-";

      const rawReq = item.requestedQty ?? item.quantity;
      const isReqNA =
        rawReq === null ||
        rawReq === undefined ||
        rawReq === "" ||
        rawReq === "NA" ||
        rawReq === "N/A" ||
        rawReq === "-";

      return (
        isNonRet &&
        isUnitNA &&
        (item.quantityMode === "UNSPECIFIED" || (isApprovedNA && isReqNA))
      );
    },
    [selectedPass]
  );

  const isItemEligible = useCallback(
    (item) => {
      if (!item || isExcludedItem(item)) return false;
      if (activeTab === "entry") {
        if (isNonReturnableUnspecified(item)) {
          // Unspecified non-returnable items can be included/excluded as many times as desired!
          return true;
        }
        const approved =
          item.approvedQty !== null &&
          item.approvedQty !== undefined &&
          item.approvedQty !== "" &&
          !isNaN(Number(item.approvedQty))
            ? Number(item.approvedQty)
            : null;
        const totalEntered = Number(item.totalEnteredQty || 0);
        return approved !== null ? approved - totalEntered > 0 : true;
      } else {
        // Exit tab
        const isNonRet =
          String(item.materialType || "").toUpperCase() === "NON_RETURNABLE" ||
          Number(item.materialPassTypeId) === 2 ||
          (Array.isArray(selectedPass?.nonReturnablePass?.materials) &&
            selectedPass.nonReturnablePass.materials.some((m) => m?.id === item.id));
        if (isNonRet) return false;

        const insidePort = Number(item.insidePortQty || 0);
        return insidePort > 0;
      }
    },
    [activeTab, selectedPass, isNonReturnableUnspecified]
  );

  const handleAllowedQtyChange = (key, val, maxAllowed = null) => {
    if (val === "") {
      setAllowedQuantities((prev) => ({
        ...prev,
        [key]: "",
      }));
      return;
    }
    let num = Number(val);
    if (isNaN(num)) return;
    if (num < 1) {
      num = 1;
    }
    if (maxAllowed !== null && !isNaN(Number(maxAllowed)) && num > Number(maxAllowed)) {
      num = Number(maxAllowed);
    }
    setAllowedQuantities((prev) => ({
      ...prev,
      [key]: num,
    }));
  };

  const handleAllowedQtyBlur = (key, maxAllowed = null) => {
    setAllowedQuantities((prev) => {
      const current = prev[key];
      let num =
        current === "" || current === undefined || isNaN(Number(current))
          ? 1
          : Number(current);
      if (num < 1) num = 1;
      if (maxAllowed !== null && !isNaN(Number(maxAllowed)) && num > Number(maxAllowed)) {
        num = Number(maxAllowed);
      }
      return {
        ...prev,
        [key]: num,
      };
    });
  };

  const stepAllowedQty = (key, delta, maxAllowed = null) => {
    setAllowedQuantities((prev) => {
      const current =
        prev[key] === "" || prev[key] === undefined ? 1 : Number(prev[key]);
      let next = Math.max(1, (isNaN(current) ? 1 : current) + delta);
      if (maxAllowed !== null && !isNaN(Number(maxAllowed))) {
        next = Math.min(Number(maxAllowed), next);
      }
      return {
        ...prev,
        [key]: next,
      };
    });
  };

  // Initialize Allowed Qty and Selection when pass is loaded or tab changed (strictly ignoring excluded items)
  useEffect(() => {
    if (!selectedPass) {
      setAllowedQuantities({});
      setSelectedItems({});
      return;
    }
    const initialAllowed = {};
    const initialSelected = {};
    const retItems = selectedPass?.returnablePass?.materials || [];
    const nonRetItems = selectedPass?.nonReturnablePass?.materials || [];
    const fallbackItems = selectedPass?.materials || [];
    const all = [...retItems, ...nonRetItems, ...fallbackItems];

    all.forEach((m, idx) => {
      if (m && !isExcludedItem(m)) {
        const key = getItemKey(m, idx);
        const totalEntered = Number(m.totalEnteredQty || 0);
        const insidePort = Number(m.insidePortQty || 0);
        const approved =
          m.approvedQty !== null &&
          m.approvedQty !== undefined &&
          m.approvedQty !== "" &&
          !isNaN(Number(m.approvedQty))
            ? Number(m.approvedQty)
            : null;

        const isUnspecified = isNonReturnableUnspecified(m);
        const eligible = isItemEligible(m);

        // Pre-select all eligible items
        initialSelected[key] = eligible;

        if (activeTab === "entry") {
          if (isUnspecified) {
            initialAllowed[key] = 1;
          } else {
            const remaining = approved !== null ? Math.max(0, approved - totalEntered) : 1;
            initialAllowed[key] = remaining > 0 ? remaining : 0;
          }
        } else {
          // Exit tab
          initialAllowed[key] = insidePort > 0 ? insidePort : 0;
        }
      }
    });

    setAllowedQuantities(initialAllowed);
    setSelectedItems(initialSelected);
  }, [selectedPass, activeTab, isItemEligible, isNonReturnableUnspecified]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    if (tab === "exit") {
      setActiveMaterialTab("returnable");
    }
    setErrorMsg("");
  };

  const handleSearch = async (e) => {
    if (e) e.preventDefault();
    const query = searchQuery.trim();

    if (!query) {
      toast.error("Please enter a material pass request ID.");
      setErrorMsg("Please enter a material pass request ID.");
      return;
    }

    setLoading(true);
    setErrorMsg("");

    try {
      let token =
        typeof window !== "undefined"
          ? localStorage.getItem("accessToken")
          : null;
      if (token) token = token.replace(/^["']|["']$/g, "");

      const headers = {
        Authorization: token ? `Bearer ${token}` : undefined,
      };

      const primaryUrl = `${AGENT_API}/material-pass/gate-search?query=${encodeURIComponent(
        query
      )}&tab=${activeTab}&movementType=${activeTab.toUpperCase()}`;

      let response;
      try {
        response = await axios.get(primaryUrl, { headers });
      } catch (agentErr) {
        // Do not fallback on client errors (400, 403, 404, etc.) - rethrow business logic errors immediately
        if (
          agentErr.response?.status &&
          agentErr.response.status >= 400 &&
          agentErr.response.status < 500
        ) {
          throw agentErr;
        }
        const fallbackUrl = `${ADMIN_API}/material-pass/gate-search?query=${encodeURIComponent(
          query
        )}&tab=${activeTab}&movementType=${activeTab.toUpperCase()}`;
        response = await axios.get(fallbackUrl, { headers });
      }

      if (response.data && response.data.success && response.data.data) {
        const pass = response.data.data;
        const isExtended = Boolean(pass.isExtended || pass.is_extended);
        const approvedExts = Array.isArray(pass.extensionHistory)
          ? pass.extensionHistory.filter(
              (e) => (e.approvalStatus || "").toLowerCase() === "approved"
            )
          : [];
        const latestApprovedExtType = approvedExts.length > 0
          ? String(approvedExts[0].type || "").toLowerCase().trim()
          : "";
        const extType = latestApprovedExtType || String(pass.extensionType || "").toLowerCase().trim();
        const isExitOnly = extType === "exit only" || extType === "exit";

        if (activeTab === "entry" && isExtended && isExitOnly) {
          const msg = "This material pass has been extended for EXIT ONLY. Entry into port is not permitted.";
          setErrorMsg(msg);
          toast.error(msg);
          return;
        }

        setSelectedPass(pass);
        if (activeTab === "exit") {
          setActiveMaterialTab("returnable");
        }
        setIsModalOpen(true);
        toast.success("Material pass request found!");
      } else {
        const msg =
          response.data?.message ||
          "The searched material pass request does not exist or has expired.";
        setErrorMsg(msg);
        toast.error(msg);
      }
    } catch (err) {
      console.error("Search gate pass error:", err);
      const msg =
        err.response?.data?.message ||
        "The searched material pass request does not exist or has expired.";
      setErrorMsg(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const closeModal = () => {
    setIsModalOpen(false);
  };

  // Safe materials helper (strictly excluding items that were excluded during review)
  const returnableMaterials = useMemo(() => {
    return (
      selectedPass?.returnablePass?.materials ||
      selectedPass?.materials?.filter(
        (m) =>
          String(m.materialType || "").toUpperCase() === "RETURNABLE" ||
          m.materialPassTypeId === 1
      ) ||
      []
    ).filter((m) => !isExcludedItem(m));
  }, [selectedPass]);

  // Non-returnable items cannot be exited out of the port; hide entirely under Exit tab
  const nonReturnableMaterials = useMemo(() => {
    if (activeTab === "exit") return [];
    return (
      selectedPass?.nonReturnablePass?.materials ||
      selectedPass?.materials?.filter(
        (m) =>
          String(m.materialType || "").toUpperCase() === "NON_RETURNABLE" ||
          m.materialPassTypeId === 2
      ) ||
      []
    ).filter((m) => !isExcludedItem(m));
  }, [selectedPass, activeTab]);

  // Request-level collection of all candidate materials for current movement (ENTRY: returnable + non-returnable, EXIT: returnable)
  const allPassMaterials = useMemo(() => {
    if (!selectedPass) return [];
    if (activeTab === "exit") {
      return returnableMaterials;
    }
    return [...returnableMaterials, ...nonReturnableMaterials];
  }, [selectedPass, activeTab, returnableMaterials, nonReturnableMaterials]);

  // Active view materials (currently displayed in the table under active sub-tab)
  const activeMaterials = useMemo(() => {
    return activeTab === "exit" || activeMaterialTab === "returnable"
      ? returnableMaterials
      : nonReturnableMaterials;
  }, [activeTab, activeMaterialTab, returnableMaterials, nonReturnableMaterials]);

  // Items eligible in current sub-tab
  const eligibleItemsInCurrentTab = useMemo(() => {
    return activeMaterials.filter((item) => isItemEligible(item));
  }, [activeMaterials, isItemEligible]);

  const allEligibleInCurrentTabSelected = useMemo(() => {
    if (eligibleItemsInCurrentTab.length === 0) return false;
    return eligibleItemsInCurrentTab.every((item, idx) => {
      const key = getItemKey(item, idx);
      return Boolean(selectedItems[key]);
    });
  }, [eligibleItemsInCurrentTab, selectedItems]);

  // Request-level eligible items and selection count (across ALL categories)
  const eligibleItemsAcrossRequest = useMemo(() => {
    return allPassMaterials.filter((item) => isItemEligible(item));
  }, [allPassMaterials, isItemEligible]);

  const totalSelectedCount = useMemo(() => {
    return eligibleItemsAcrossRequest.filter((item, idx) => {
      const key = getItemKey(item, idx);
      return Boolean(selectedItems[key]);
    }).length;
  }, [eligibleItemsAcrossRequest, selectedItems]);

  const allRequestItemsExhausted = useMemo(() => {
    if (!allPassMaterials.length) return false;
    return eligibleItemsAcrossRequest.length === 0;
  }, [allPassMaterials, eligibleItemsAcrossRequest]);

  const toggleSelectAll = () => {
    if (allEligibleInCurrentTabSelected) {
      // Deselect all eligible in current sub-tab
      setSelectedItems((prev) => {
        const next = { ...prev };
        eligibleItemsInCurrentTab.forEach((item, idx) => {
          const key = getItemKey(item, idx);
          next[key] = false;
        });
        return next;
      });
    } else {
      // Select all eligible in current sub-tab
      setSelectedItems((prev) => {
        const next = { ...prev };
        setAllowedQuantities((qPrev) => {
          const qNext = { ...qPrev };
          eligibleItemsInCurrentTab.forEach((item, idx) => {
            const key = getItemKey(item, idx);
            next[key] = true;
            const currentVal = Number(qNext[key]);
            if (!currentVal || currentVal < 1) {
              const totalEntered = Number(item.totalEnteredQty || 0);
              const insidePort = Number(item.insidePortQty || 0);
              const approved =
                item.approvedQty !== null &&
                item.approvedQty !== undefined &&
                item.approvedQty !== "" &&
                !isNaN(Number(item.approvedQty))
                  ? Number(item.approvedQty)
                  : null;
              const maxAllowed =
                activeTab === "entry"
                  ? approved !== null
                    ? Math.max(1, approved - totalEntered)
                    : 1
                  : Math.max(1, insidePort);
              qNext[key] = maxAllowed;
            }
          });
          return qNext;
        });
        return next;
      });
    }
  };

  const toggleItemSelection = (key, item) => {
    setSelectedItems((prev) => {
      const willBeSelected = !prev[key];
      if (willBeSelected) {
        setAllowedQuantities((qPrev) => {
          const currentVal = Number(qPrev[key]);
          if (!currentVal || currentVal < 1) {
            const totalEntered = Number(item.totalEnteredQty || 0);
            const insidePort = Number(item.insidePortQty || 0);
            const approved =
              item.approvedQty !== null &&
              item.approvedQty !== undefined &&
              item.approvedQty !== "" &&
              !isNaN(Number(item.approvedQty))
                ? Number(item.approvedQty)
                : null;
            const maxAllowed =
              activeTab === "entry"
                ? approved !== null
                  ? Math.max(1, approved - totalEntered)
                  : 1
                : Math.max(1, insidePort);
            return {
              ...qPrev,
              [key]: maxAllowed,
            };
          }
          return qPrev;
        });
      }
      return {
        ...prev,
        [key]: willBeSelected,
      };
    });
  };

  const showAllowedEntryColumn = useMemo(() => {
    if (activeTab === "exit") return true;
    if (
      activeMaterials.length > 0 &&
      activeMaterials.every((item) => isNonReturnableUnspecified(item))
    ) {
      return false;
    }
    return true;
  }, [activeTab, activeMaterials, isNonReturnableUnspecified]);

  const handleRecordMovement = async (allowFully = false) => {
    if (!selectedPass) return;

    const itemsToSubmit = [];
    // Process ALL candidate materials for this request (not limited to active sub-tab)
    const itemsToCheck = allPassMaterials;

    if (itemsToCheck.length === 0) {
      toast.error(
        activeTab === "exit"
          ? "No returnable materials are eligible for exit in this pass."
          : "No materials listed to allow."
      );
      return;
    }

    for (let idx = 0; idx < itemsToCheck.length; idx++) {
      const item = itemsToCheck[idx];
      if (isExcludedItem(item)) continue;

      const key = getItemKey(item, idx);
      const isEligible = isItemEligible(item);
      const isSelected = Boolean(selectedItems[key]);

      // If item is not eligible (allowed qty is 0) or not selected by gate user, skip it!
      if (!isEligible || !isSelected) {
        continue;
      }

      const isUnspecifiedNonRet = isNonReturnableUnspecified(item);
      const totalEntered = Number(item.totalEnteredQty || 0);
      const insidePort = Number(item.insidePortQty || 0);
      const approved =
        item.approvedQty !== null &&
        item.approvedQty !== undefined &&
        item.approvedQty !== "" &&
        !isNaN(Number(item.approvedQty))
          ? Number(item.approvedQty)
          : null;

      let qty = 0;
      if (activeTab === "entry") {
        if (isUnspecifiedNonRet) {
          // Unspecified non-returnable items are recorded as 1 unit lot in the movement
          qty = 1;
        } else {
          const val = allowedQuantities[key];
          qty = val === "" || val === undefined ? 0 : Number(val);
          if (qty < 1) {
            toast.error(
              `Allowed entry quantity cannot be 0 for selected item "${item.name}". Please specify at least 1, or uncheck the item to exclude it.`
            );
            return;
          }
          const maxRemaining = approved !== null ? Math.max(0, approved - totalEntered) : 1;
          if (approved !== null && qty > maxRemaining) {
            toast.error(
              `Cannot allow ${qty} for "${item.name}". Exceeds remaining approved quantity (${maxRemaining}).`
            );
            return;
          }
        }
      } else {
        // Exit tab
        const val = allowedQuantities[key];
        qty = val === "" || val === undefined ? 0 : Number(val);
        if (qty < 1) {
          toast.error(
            `Allowed exit quantity cannot be 0 for selected item "${item.name}". Please specify at least 1, or uncheck the item to exclude it.`
          );
          return;
        }
        if (qty > insidePort) {
          toast.error(
            `Cannot exit ${qty} for "${item.name}". Exceeds quantity inside port (${insidePort}).`
          );
          return;
        }
      }

      if (qty > 0) {
        itemsToSubmit.push({
          id: item.id,
          allowedQty: qty,
        });
      }
    }

    if (itemsToSubmit.length === 0) {
      toast.error(
        activeTab === "entry"
          ? "Please select at least one material item to permit inward entry."
          : "Please select at least one material item to permit outward exit."
      );
      return;
    }

    if (!selectedGateId) {
      toast.error("Please select the gate through which materials are moving.");
      return;
    }

    setSubmitting(true);
    try {
      let token =
        typeof window !== "undefined"
          ? localStorage.getItem("accessToken")
          : null;
      if (token) token = token.replace(/^["']|["']$/g, "");

      const headers = {
        Authorization: token ? `Bearer ${token}` : undefined,
      };

      const payload = {
        passRequestId: selectedPass.id,
        originType: selectedPass.originType || "REGULAR",
        movementType: activeTab.toUpperCase(),
        allowFully: Boolean(allowFully),
        items: itemsToSubmit,
        gateId: Number(selectedGateId),
      };

      let response;
      try {
        response = await axios.post(
          `${AGENT_API}/material-pass/gate-movement`,
          payload,
          { headers }
        );
      } catch (agentErr) {
        if (
          agentErr.response?.status &&
          agentErr.response.status >= 400 &&
          agentErr.response.status < 500
        ) {
          throw agentErr;
        }
        response = await axios.post(
          `${ADMIN_API}/material-pass/gate-movement`,
          payload,
          { headers }
        );
      }

      if (response.data && response.data.success) {
        toast.success(
          response.data.message ||
            (activeTab === "entry"
              ? "Inward movement allowed successfully!"
              : "Outward movement recorded successfully!")
        );
        if (response.data.data) {
          setSelectedPass(response.data.data);
        }
      } else {
        toast.error(response.data?.message || "Failed to record movement.");
      }
    } catch (err) {
      console.error("Record movement error:", err);
      toast.error(
        err.response?.data?.message ||
          err.message ||
          "Failed to record movement. Please try again."
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-full p-4 sm:p-6 lg:p-8 space-y-6">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-[#0a1e4d] via-[#122b68] to-[#1e3a8a] text-white rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 translate-x-8 -translate-y-8 w-64 h-64 bg-orange-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-orange-400 font-bold text-xs uppercase tracking-widest mb-1.5">
              <PackageCheck className="h-4 w-4" />
              <span>CISF Gate Control · Material Movement</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Material In / Out
            </h1>
            <p className="text-sm text-slate-300 mt-1 max-w-xl">
              Verify incoming and outgoing material consignments at port gates.
              Search by Material Pass Request ID to inspect verified goods,
              approved quantities, and gate permissions.
            </p>
          </div>
          <div className="flex items-center gap-2 bg-white/10 backdrop-blur-md px-4 py-2 rounded-xl border border-white/10 self-start md:self-auto">
            <ShieldCheck className="h-5 w-5 text-emerald-400" />
            <div className="text-left">
              <span className="block text-[10px] text-slate-300 uppercase tracking-wider font-bold">
                Access Level
              </span>
              <span className="text-xs font-bold text-white">
                CISF Gate Officer
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Container */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        {/* Navigation Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50/70 p-2 gap-2">
          <button
            type="button"
            onClick={() => handleTabChange("entry")}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl font-bold text-sm transition-all duration-200 cursor-pointer ${
              activeTab === "entry"
                ? "bg-white text-emerald-700 shadow-sm border border-emerald-200 ring-2 ring-emerald-500/10"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <LogIn
              className={`h-4 w-4 ${
                activeTab === "entry" ? "text-emerald-600" : "text-slate-400"
              }`}
            />
            <span>Entry (Gate Inward)</span>
          </button>

          <button
            type="button"
            onClick={() => handleTabChange("exit")}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl font-bold text-sm transition-all duration-200 cursor-pointer ${
              activeTab === "exit"
                ? "bg-white text-orange-700 shadow-sm border border-orange-200 ring-2 ring-orange-500/10"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            }`}
          >
            <LogOut
              className={`h-4 w-4 ${
                activeTab === "exit" ? "text-orange-600" : "text-slate-400"
              }`}
            />
            <span>Exit (Gate Outward)</span>
          </button>
        </div>

        {/* Tab Content & Search Section */}
        <div className="p-6 sm:p-8 space-y-6">
          <div className="max-w-3xl">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
              <Clock className="h-3.5 w-3.5 text-slate-400" />
              <span>
                {activeTab === "entry"
                  ? "Incoming Gate Inward Inspection"
                  : "Outgoing Gate Outward Inspection"}
              </span>
            </div>
            <h2 className="text-lg sm:text-xl font-bold text-slate-900">
              {activeTab === "entry"
                ? "Search Material Pass for Entry"
                : "Search Material Pass for Exit"}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Enter the Material Pass Request ID or Reference Number (e.g.,{" "}
              <span className="font-mono font-semibold text-slate-700">
                REQ-101
              </span>
              ,{" "}
              <span className="font-mono font-semibold text-slate-700">
                VMR1410260002
              </span>
              ) provided by the carrier or driver.
            </p>

            {/* Search Input Box */}
            <form
              onSubmit={handleSearch}
              className="mt-5 flex flex-col sm:flex-row items-stretch gap-3"
            >
              <div className="relative flex-1">
                <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-slate-400 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    if (errorMsg) setErrorMsg("");
                  }}
                  placeholder="Enter Material Pass Request ID (e.g., REQ-101, VMR1410260002)..."
                  className="w-full pl-11 pr-10 py-3.5 rounded-xl border border-slate-300 bg-white text-slate-900 placeholder:text-slate-400 text-sm font-medium focus:outline-none focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 transition-all shadow-2xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery("");
                      setErrorMsg("");
                    }}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-600 rounded-lg"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 px-7 py-3.5 rounded-xl bg-orange-600 text-white font-bold text-sm hover:bg-orange-700 active:scale-95 disabled:opacity-60 disabled:cursor-not-allowed transition-all shadow-md shadow-orange-600/20 cursor-pointer"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Searching...</span>
                  </>
                ) : (
                  <>
                    <Search className="h-4 w-4" />
                    <span>Search</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* Error Banner */}
          {errorMsg && (
            <div className="p-4 sm:p-5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 flex items-start gap-3.5 animate-in fade-in zoom-in-95 duration-200 shadow-2xs max-w-3xl">
              <AlertCircle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              <div className="flex-1 min-w-0">
                <h4 className="text-sm font-bold text-rose-950">
                  Search Result
                </h4>
                <p className="text-sm text-rose-800 mt-0.5 font-medium leading-relaxed">
                  {errorMsg}
                </p>
                <p className="text-xs text-rose-600 mt-1">
                  Please verify that the ID was entered correctly and that the
                  pass has not exceeded its validity period.
                </p>
              </div>
            </div>
          )}

          {/* Gate Tips Card */}
          <div className="mt-8 border-t border-slate-100 pt-6 max-w-3xl">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">
              Gate Inspection Guidelines
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-slate-600">
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Inspect vehicle number and carrier credentials before granting
                  gate clearance.
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <span>
                  Only approved items are displayed. Verify and adjust allowed quantities before granting movement.
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Pop-up Modal: Display Material Pass Request */}
      {isModalOpen && selectedPass && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl flex flex-col max-h-[90vh] overflow-hidden border border-slate-200">
            {/* Modal Header */}
            <div className="flex justify-between items-center gap-3 px-6 py-4.5 bg-[#0a1e4d] text-white shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <PackageCheck className="h-6 w-6 text-orange-400 shrink-0" />
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <h2 className="text-lg font-bold truncate">
                      Material Pass Request:{" "}
                      <span className="font-mono text-orange-300">
                        {selectedPass.referenceNo || `REQ-${selectedPass.id}`}
                      </span>
                    </h2>
                    <span className="px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-white/20 text-white">
                      {selectedPass.originType || "REGULAR"} PASS
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                        activeTab === "entry"
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-400/30"
                          : "bg-orange-500/20 text-orange-300 border border-orange-400/30"
                      }`}
                    >
                      {activeTab === "entry" ? "ENTRY VERIFICATION" : "EXIT VERIFICATION"}
                    </span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="text-white/70 hover:text-white p-1.5 rounded-lg hover:bg-white/10 transition-colors"
                title="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="overflow-y-auto p-6 space-y-6 flex-1">
              {/* Status Banner */}
              <div className="flex items-center justify-between gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                  <div>
                    <span className="text-xs text-slate-500 font-medium">
                      Approval Status
                    </span>
                    <h4 className="text-sm font-bold text-slate-900 uppercase">
                      {selectedPass.status || "APPROVED"}
                    </h4>
                  </div>
                </div>
                <div className="flex items-center gap-2 font-mono text-xs text-slate-600">
                  <Calendar className="h-4 w-4 text-slate-400" />
                  <span>
                    Valid:{" "}
                    <strong>
                      {formatDateTime(
                        selectedPass.validFrom || selectedPass.entryDate
                      )}
                    </strong>{" "}
                    to{" "}
                    <strong>
                      {formatDateTime(
                        selectedPass.validTo || selectedPass.expiryDate
                      )}
                    </strong>
                  </span>
                </div>
              </div>

              {/* Grid: Company Details & Movement Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Company / Transporter Info */}
                <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Building2 className="h-3.5 w-3.5 text-slate-500" />
                    Company & Carrier Details
                  </h4>
                  <div className="space-y-1.5 text-xs text-slate-700">
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Company Name:</span>
                      <span className="font-bold text-slate-900">
                        {selectedPass.companyName ||
                          selectedPass.entityName ||
                          "—"}
                      </span>
                    </div>
                    {selectedPass.personName && (
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Driver / Carrier:</span>
                        <span className="font-bold text-slate-900 flex items-center gap-1">
                          <User className="h-3 w-3 text-slate-400" />
                          {selectedPass.personName}
                        </span>
                      </div>
                    )}
                    {selectedPass.vehicleNumber && (
                      <div className="flex justify-between py-1 border-b border-slate-100">
                        <span className="text-slate-500">Vehicle Number:</span>
                        <span className="font-mono font-bold text-slate-900 flex items-center gap-1">
                          <Truck className="h-3 w-3 text-slate-400" />
                          {selectedPass.vehicleNumber}
                        </span>
                      </div>
                    )}
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Contact:</span>
                      <span className="font-mono text-slate-800">
                        {selectedPass.mobileNo ||
                          selectedPass.phone ||
                          selectedPass.vendorMobile ||
                          "—"}
                      </span>
                    </div>
                    <div className="flex justify-between py-1">
                      <span className="text-slate-500">Email:</span>
                      <span className="text-slate-800 truncate max-w-[180px]">
                        {selectedPass.email || selectedPass.vendorEmail || "—"}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Movement & Gates */}
                <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-3">
                  <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-slate-500" />
                    Movement & Gate Clearance
                  </h4>
                  <div className="space-y-1.5 text-xs text-slate-700">
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Movement Direction:</span>
                      <span className="font-bold text-slate-900">
                        {selectedPass.movement || "IN / OUT"}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Purpose:</span>
                      <span className="font-semibold text-slate-900">
                        {selectedPass.purpose || "Movement of Materials"}
                      </span>
                    </div>
                    <div className="flex justify-between py-1 border-b border-slate-100">
                      <span className="text-slate-500">Department:</span>
                      <span className="font-bold text-slate-900">
                        {selectedPass.concernedDepartment || "Port Operations"}
                      </span>
                    </div>
                    <div className="py-1">
                      <span className="text-slate-500 block mb-1">
                        Permitted Gates:
                      </span>
                      <div className="flex flex-wrap gap-1">
                        {Array.isArray(selectedPass.permittedGates) &&
                        selectedPass.permittedGates.length > 0 ? (
                          selectedPass.permittedGates.map((g, idx) => (
                            <span
                              key={idx}
                              className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200"
                            >
                              {typeof g === "string" ? g : g.name || `Gate ${g.id}`}
                            </span>
                          ))
                        ) : selectedPass.locationOther ? (
                          <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                            {selectedPass.locationOther}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">
                            All Configured Gates
                          </span>
                        )}
                      </div>
                    </div>

                    {/* CISF Active Movement Gate Selector */}
                    <div className="pt-2.5 border-t border-slate-100">
                      <label
                        htmlFor="cisf-movement-gate-select"
                        className="text-xs font-bold text-slate-800 flex items-center justify-between mb-1"
                      >
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3.5 w-3.5 text-orange-600" />
                          <span>Active Movement Gate <span className="text-rose-500">*</span></span>
                        </span>
                        {selectedGateId ? (
                          <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.2 rounded border border-emerald-200">
                            Selected
                          </span>
                        ) : (
                          <span className="text-[10px] font-mono text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200">
                            Required
                          </span>
                        )}
                      </label>
                      <select
                        id="cisf-movement-gate-select"
                        value={selectedGateId}
                        onChange={(e) => setSelectedGateId(e.target.value)}
                        className="w-full px-2.5 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 transition-all cursor-pointer shadow-2xs"
                      >
                        <option value="">-- Choose Gate for Movement --</option>
                        {availableGateOptions.map((gate) => (
                          <option key={gate.id} value={gate.id}>
                            {gate.name || `Gate ${gate.id}`} {gate.code ? `(${gate.code})` : ""} {gate.isPermitted ? "✓ Permitted" : ""}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              {/* Material Items List Section */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-2xs">
                {/* Switcher for Returnable vs Non-Returnable */}
                <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50 px-4 py-2.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setActiveMaterialTab("returnable")}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                        activeMaterialTab === "returnable" || activeTab === "exit"
                          ? "bg-white text-[#0a1e4d] shadow-2xs border border-slate-200"
                          : "text-slate-500 hover:text-slate-800"
                      }`}
                    >
                      <Recycle className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Returnable Items</span>
                      <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600">
                        {returnableMaterials.length}
                      </span>
                    </button>

                    {activeTab !== "exit" && (
                      <button
                        type="button"
                        onClick={() => setActiveMaterialTab("nonReturnable")}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                          activeMaterialTab === "nonReturnable"
                            ? "bg-white text-[#0a1e4d] shadow-2xs border border-slate-200"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        <Package className="h-3.5 w-3.5 text-blue-600" />
                        <span>Non-Returnable Items</span>
                        <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-600">
                          {nonReturnableMaterials.length}
                        </span>
                      </button>
                    )}
                  </div>
                  {activeTab === "exit" && (
                    <span className="text-[11px] font-semibold text-slate-500 italic">
                      Exit movement permits returnable items only
                    </span>
                  )}
                </div>

                {/* Materials Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200 uppercase tracking-wider text-[11px]">
                      <tr>
                        <th className="p-3 w-10 text-center">
                          {eligibleItemsInCurrentTab.length > 0 ? (
                            <input
                              type="checkbox"
                              checked={allEligibleInCurrentTabSelected}
                              onChange={toggleSelectAll}
                              className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer"
                              title={allEligibleInCurrentTabSelected ? "Deselect all items in this view" : "Select all eligible items in this view"}
                            />
                          ) : (
                            <span className="text-slate-300 text-xs font-mono select-none" title="No items available to select in this view">—</span>
                          )}
                        </th>
                        <th className="p-3 w-10 text-center">#</th>
                        <th className="p-3">Material Item</th>
                        <th className="p-3 text-center">Hazardous Status</th>
                        <th className="p-3 text-center">Unit</th>
                        <th className="p-3 text-center text-blue-900 bg-blue-50/50">Allowed Qty</th>
                        {showAllowedEntryColumn && (
                          <th className="p-3 text-center min-w-[210px]">
                            {activeTab === "entry" ? "Allowed Entry Qty" : "Allowed Exit Qty"}
                          </th>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {activeMaterials.length === 0 ? (
                        <tr>
                          <td
                            colSpan={showAllowedEntryColumn ? 7 : 6}
                            className="p-8 text-center text-slate-400 italic"
                          >
                            {activeTab === "exit"
                              ? "No returnable materials found in this pass. Non-returnable items cannot be exited from the port."
                              : "No materials listed in this category."}
                          </td>
                        </tr>
                      ) : (
                        activeMaterials.map((item, idx) => {
                          const key = getItemKey(item, idx);
                          const isHazardous = Boolean(
                            item.isHazardous || item.is_hazardous
                          );
                          const isUnspecifiedNonRet = isNonReturnableUnspecified(item);
                          const totalEntered = Number(item.totalEnteredQty || 0);
                          const insidePort = Number(item.insidePortQty || 0);
                          const approved =
                            item.approvedQty !== null &&
                            item.approvedQty !== undefined &&
                            item.approvedQty !== "" &&
                            !isNaN(Number(item.approvedQty))
                              ? Number(item.approvedQty)
                              : null;

                          const isEligible = isItemEligible(item);
                          const isSelected = Boolean(selectedItems[key]);

                          const allowedQtyValue =
                            activeTab === "entry"
                              ? isUnspecifiedNonRet
                                ? "N/A"
                                : approved !== null
                                ? Math.max(0, approved - totalEntered)
                                : "N/A"
                              : insidePort;

                          const maxAllowed =
                            activeTab === "entry"
                              ? isUnspecifiedNonRet
                                ? null
                                : approved !== null
                                ? Math.max(0, approved - totalEntered)
                                : null
                              : insidePort;

                          const currentAllowed = allowedQuantities[key] ?? "";
                          const isFullyEntered =
                            activeTab === "entry" &&
                            !isUnspecifiedNonRet &&
                            approved !== null &&
                            maxAllowed <= 0;
                          const isNotInPort =
                            activeTab === "exit" && insidePort <= 0;

                          return (
                            <tr
                              key={key}
                              className={`hover:bg-slate-50/60 transition-colors ${
                                isEligible && isSelected ? "bg-orange-50/20" : ""
                              }`}
                            >
                              <td className="p-3 text-center">
                                {isEligible ? (
                                  <input
                                    type="checkbox"
                                    checked={isSelected}
                                    onChange={() => toggleItemSelection(key, item)}
                                    className="h-4 w-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500 cursor-pointer"
                                    title={
                                      isSelected
                                        ? "Uncheck to exclude this item from movement"
                                        : "Check to include this item in movement"
                                    }
                                  />
                                ) : (
                                  <span
                                    className="text-slate-300 text-xs font-mono select-none"
                                    title={
                                      activeTab === "entry"
                                        ? "Already fully entered (Allowed Qty is 0)"
                                        : "Not currently in port (Allowed Qty is 0)"
                                    }
                                  >
                                    —
                                  </span>
                                )}
                              </td>
                              <td className="p-3 text-center font-mono text-slate-400">
                                {idx + 1}
                              </td>
                              <td className="p-3 font-bold text-slate-900">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className={!isSelected && isEligible ? "text-slate-400 font-medium" : ""}>
                                    {item.name || item.itemName}
                                  </span>
                                  {item.isNew && (
                                    <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-blue-100 text-blue-700 tracking-wider">
                                      NEW
                                    </span>
                                  )}
                                  {isEligible && !isSelected && (
                                    <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded bg-slate-100 text-slate-500 border border-slate-200">
                                      Excluded
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="p-3 text-center whitespace-nowrap">
                                {isHazardous ? (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-red-50 text-red-700 border border-red-300">
                                    <Flame className="h-3 w-3 text-red-600" />
                                    Hazardous
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-50 text-slate-600 border border-slate-200">
                                    <ShieldCheck className="h-3 w-3 text-emerald-600" />
                                    Non-Hazardous
                                  </span>
                                )}
                              </td>
                              <td className="p-3 text-center whitespace-nowrap">
                                <span className="inline-flex items-center justify-center px-2.5 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-slate-100 text-slate-700 border border-slate-200">
                                  {isUnspecifiedNonRet ? "N/A" : item.unit || item.unitName || "NA"}
                                </span>
                              </td>
                              <td className="p-3 text-center font-mono font-bold text-blue-900 bg-blue-50/20 whitespace-nowrap">
                                {allowedQtyValue}
                              </td>
                              {showAllowedEntryColumn && (
                                <td className="p-3 text-center whitespace-nowrap">
                                  {isFullyEntered ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-md border border-emerald-200">
                                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                                      Fully Entered
                                    </span>
                                  ) : isNotInPort ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-slate-500 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200">
                                      Not in Port
                                    </span>
                                  ) : isUnspecifiedNonRet ? (
                                    <span
                                      className="inline-flex items-center justify-center px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-slate-100 text-slate-400 border border-slate-200 select-none cursor-not-allowed"
                                      title="Allowed entry quantity is not applicable because quantity and unit are unspecified"
                                    >
                                      N/A
                                    </span>
                                  ) : !isSelected ? (
                                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400 bg-slate-100 px-2.5 py-1 rounded-md border border-slate-200 select-none">
                                      Excluded
                                    </span>
                                  ) : (
                                    <div className="inline-flex items-center gap-1.5">
                                      <div className="inline-flex items-center border border-slate-300 rounded-lg overflow-hidden bg-white shadow-2xs focus-within:ring-2 focus-within:ring-emerald-500/20 focus-within:border-emerald-500">
                                        <button
                                          type="button"
                                          onClick={() => stepAllowedQty(key, -1, maxAllowed)}
                                          disabled={Number(currentAllowed || 0) <= 1}
                                          className="h-8 w-8 flex items-center justify-center font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer select-none"
                                          title="Decrease Allowed Qty (Min: 1)"
                                        >
                                          −
                                        </button>
                                        <input
                                          type="number"
                                          min="1"
                                          max={maxAllowed !== null ? maxAllowed : undefined}
                                          value={currentAllowed}
                                          onChange={(e) => handleAllowedQtyChange(key, e.target.value, maxAllowed)}
                                          onBlur={() => handleAllowedQtyBlur(key, maxAllowed)}
                                          className="w-16 h-8 text-center text-xs font-mono font-bold text-slate-900 outline-none border-x border-slate-200 bg-transparent [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                                          placeholder="1"
                                          title="Modify Allowed Quantity (Must be >= 1)"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => stepAllowedQty(key, 1, maxAllowed)}
                                          disabled={maxAllowed !== null && Number(currentAllowed || 0) >= maxAllowed}
                                          className="h-8 w-8 flex items-center justify-center font-bold text-slate-600 hover:bg-slate-100 disabled:opacity-30 disabled:cursor-not-allowed transition-colors cursor-pointer select-none"
                                          title="Increase Allowed Qty"
                                        >
                                          +
                                        </button>
                                      </div>
                                      {maxAllowed !== null && (
                                        <button
                                          type="button"
                                          onClick={() => handleAllowedQtyChange(key, maxAllowed, maxAllowed)}
                                          className="px-2 py-1 text-[10px] font-bold uppercase rounded bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 transition-colors cursor-pointer"
                                          title={activeTab === "entry" ? "Set to remaining allowed qty" : "Set to full inside port qty"}
                                        >
                                          Full
                                        </button>
                                      )}
                                    </div>
                                  )}
                                </td>
                              )}
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2">
                <span className="text-xs text-slate-500">
                  {allRequestItemsExhausted
                    ? activeTab === "entry"
                      ? "All materials in this request have already entered the port."
                      : "No materials from this request are inside the port to exit."
                    : totalSelectedCount > 0
                    ? `${totalSelectedCount} item${totalSelectedCount > 1 ? "s" : ""} selected across this request for gate movement.`
                    : "Select material items using the checkboxes to permit movement."}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsHistoryOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 font-bold text-xs hover:bg-slate-100 transition-colors cursor-pointer shadow-2xs"
                  title="View full audit log of all gate movements for this pass"
                >
                  <History className="h-4 w-4 text-orange-600" />
                  <span>Movement history</span>
                </button>
                <button
                  type="button"
                  onClick={closeModal}
                  className="px-4 py-2 rounded-xl border border-slate-300 bg-white text-slate-700 font-bold text-xs hover:bg-slate-100 transition-colors cursor-pointer shadow-2xs"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => handleRecordMovement(false)}
                  disabled={submitting || allPassMaterials.length === 0 || allRequestItemsExhausted || totalSelectedCount === 0}
                  className={`inline-flex items-center gap-1.5 px-5 py-2 rounded-xl text-white font-bold text-xs transition-colors shadow-2xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                    activeTab === "entry"
                      ? "bg-emerald-600 hover:bg-emerald-700"
                      : "bg-blue-600 hover:bg-blue-700"
                  }`}
                  title={
                    allRequestItemsExhausted
                      ? activeTab === "entry"
                        ? "All items in this pass request have already fully entered the port."
                        : "No items in this pass request are currently inside the port to exit."
                      : totalSelectedCount === 0
                      ? "Select at least one item using the checkboxes"
                      : undefined
                  }
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin text-white" />
                  ) : activeTab === "entry" ? (
                    <LogIn className="h-4 w-4 text-white" />
                  ) : (
                    <LogOut className="h-4 w-4 text-white" />
                  )}
                  {activeTab === "entry" ? "Confirm Inward Entry" : "Confirm Outward Exit"}
                  {totalSelectedCount > 0 ? ` (${totalSelectedCount})` : ""}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Movement Audit Log History Modal */}
      {selectedPass && (
        <MaterialMovementHistoryModal
          isOpen={isHistoryOpen}
          onClose={() => setIsHistoryOpen(false)}
          passRequestId={selectedPass.id}
          originType={selectedPass.originType || "REGULAR"}
          referenceNo={selectedPass.referenceNo || `REQ-${selectedPass.id}`}
        />
      )}
    </div>
  );
}

