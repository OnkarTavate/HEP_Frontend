"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import PaginationBar from "@/components/ui/PaginationBar";
import axios from "axios";
import { toast } from "sonner";
import PassPermitShareModal from "@/components/PassPermitShareModal";
import {
  CheckCircle2,
  Search,
  History,
  ShieldAlert,
  Clock,
  XCircle,
  Truck,
  Eye,
  X,
  Users,
  FileCheck2,
  ShieldCheck,
  Building2,
  FileText,
  User,
  MapPin,
  Briefcase,
  AlertCircle,
  Calendar,
  Maximize,
  Minimize,
  Loader2,
  Filter,
  Phone,
  Mail,
  CreditCard,
  RefreshCw,
  Sparkles,
  Flame,
} from "lucide-react";

import {
  getPassRequestCategory,
  getItemCategoryTag,
} from "@/utils/passCategoryHelper";

const AGENT_API =
  process.env.NEXT_PUBLIC_AGENT_API || "http://localhost:5001/api";

const ADMIN_API =
  process.env.NEXT_PUBLIC_ADMIN_API || "http://localhost:5005/api";

// --- URL Helper to reliably strip '/api' for static file fetching ---
const getFileUrl = (path) => {
  if (!path) return "";
  if (path.startsWith("http")) return path;
  return `${AGENT_API}${path.startsWith("/") ? "" : "/"}${path}`;
};

const isOilDockArea = (val) => {
  if (!val) return false;
  const str = String(val).toUpperCase();
  return str === "1" || str.includes("OIL JETTY") || str.includes("OIL_JETTY");
};


const formatDobWithAge = (dob) => {
  if (!dob) return null;
  const d = new Date(dob);
  if (isNaN(d.getTime())) return dob;
  const today = new Date();
  let age = today.getFullYear() - d.getFullYear();
  const m = today.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < d.getDate())) {
    age--;
  }
  const formattedDob = d.toLocaleDateString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
  return `${formattedDob} (${age} Yrs)`;
};

const extractEntityIndex = (entityId) => {
  // Vendor pass entity IDs are in format "vpr-{id}-p-{index}" or "vpr-{id}-v-{index}"
  if (!entityId || typeof entityId !== "string") return 0;
  const parts = entityId.split("-");
  const index = parseInt(parts[parts.length - 1]);
  return isNaN(index) ? 0 : index;
};

const formatAccessArea = (accessAreaId) => {
  if (!accessAreaId) return "N/A";
  const area = String(accessAreaId).trim().toUpperCase();
  if (
    area === "1" ||
    area === "OIL_JETTY" ||
    area === "OIL JETTY" ||
    area === "OIL JETTY AND OTHER GATES"
  ) {
    return "Oil Jetty and Other Gates";
  }
  if (area === "2" || area === "OTHER_GATES" || area === "OTHER GATES ONLY") {
    return "Other Gates Only";
  }
  return accessAreaId;
};

const formatHepType = (hepType) => {
  if (!hepType) return "N/A";
  const typeStr = String(hepType).trim();
  if (
    typeStr === "1" ||
    typeStr.toLowerCase() === "driver" ||
    typeStr.toLowerCase() === "drivers"
  )
    return "Drivers";
  if (
    typeStr === "2" ||
    typeStr.toLowerCase() === "personnel" ||
    typeStr.toLowerCase() === "personal"
  )
    return "Personnel";
  if (
    typeStr === "3" ||
    typeStr.toLowerCase() === "seafarer" ||
    typeStr.toLowerCase() === "seafarers"
  )
    return "Seafarers";
  if (
    typeStr === "4" ||
    typeStr.toLowerCase() === "vendor" ||
    typeStr.toLowerCase() === "vendors"
  )
    return "Vendors";
  return typeStr;
};

const formatPassType = (passType) => {
  if (!passType) return "N/A";
  const type = String(passType).trim().toUpperCase();
  if (type === "YEARLY" || type === "ANNUAL") {
    return "ANNUAL";
  }
  return type;
};

const formatPassPeriod = (period, passType) => {
  if (!period) return "N/A";
  const type = String(passType || "")
    .trim()
    .toUpperCase();
  const p = parseInt(period, 10);
  if (isNaN(p)) return period;
  if (type === "DAILY") {
    return `${p} Day${p > 1 ? "s" : ""}`;
  }
  if (type === "MONTHLY") {
    return `${p} Month${p > 1 ? "s" : ""}`;
  }
  if (type === "YEARLY" || type === "ANNUAL") {
    return `${p} Year${p > 1 ? "s" : ""}`;
  }
  return `${p} Day${p > 1 ? "s" : ""}`;
};

// --- Reusable UI Components ---
const DetailItem = ({
  label,
  value,
  highlight = false,
  showIfEmpty = false,
}) => {
  if (
    !showIfEmpty &&
    (!value ||
      value === "N/A" ||
      value === "null" ||
      value === "undefined" ||
      String(value).trim() === "")
  ) {
    return null;
  }
  return (
    <div className="flex flex-col">
      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
        {label}
      </span>
      <span
        className={`text-sm font-semibold ${highlight ? "text-[#0a1e4d] font-black" : "text-slate-700"}`}
      >
        {value || "N/A"}
      </span>
    </div>
  );
};

const DocumentCard = ({
  label,
  filePath,
  documentType,
  passRequestId,
  onView,
  entityIndex = 0,
  isVendorPass = false,
}) => {
  if (
    !filePath &&
    documentType !== "passRequisitionLetter" &&
    documentType !== "conversionRequisition"
  )
    return null; // Only renders if the file exists in JSON data or is a conversion requisition
  return (
    <button
      onClick={() =>
        onView(
          passRequestId,
          documentType,
          filePath || "conversion_requisition.pdf",
          entityIndex,
          isVendorPass,
        )
      }
      className="flex items-center w-full justify-between bg-white p-3 rounded-lg border border-slate-200 hover:border-[#0a1e4d] hover:shadow-sm transition-all group"
    >
      <div className="flex items-center gap-2 overflow-hidden">
        <FileText className="h-4 w-4 text-orange-500 flex-shrink-0" />
        <span className="font-medium text-xs text-slate-700 truncate group-hover:text-[#0a1e4d]">
          {label}
        </span>
      </div>
      <Eye className="h-4 w-4 text-slate-400 group-hover:text-[#0a1e4d] flex-shrink-0 ml-2" />
    </button>
  );
};

export default function AdminPassApprovalsPage() {
  const [activeTab, setActiveTab] = useState("pending");

  useEffect(() => {
    const handleSwitchTab = (e) => {
      if (e.detail) {
        setActiveTab(e.detail);
      }
    };
    window.addEventListener("switch_tab", handleSwitchTab);
    return () => window.removeEventListener("switch_tab", handleSwitchTab);
  }, []);
  const [cardFilter, setCardFilter] = useState("ALL");
  const [isViewMode, setIsViewMode] = useState(false);
  // Search and Sort States
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [sortBy, setSortBy] = useState("DATE_DESC");
  const [processedByMe, setProcessedByMe] = useState(false);

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [permitShare, setPermitShare] = useState(null);

  const userRole = currentUser?.role || "";

  const isDepartmental = Boolean(
    currentUser?.role?.toLowerCase() === "approval" ||
    currentUser?.role?.toLowerCase() === "safety officer" ||
    currentUser?.role?.toLowerCase() === "fire safety officer" ||
    currentUser?.role?.toLowerCase() === "dy. conservator" ||
    currentUser?.role?.toLowerCase() === "marine safety officer" ||
    [1, 3, 4, 7, 9, 10].includes(Number(currentUser?.departmentId)) ||
    String(currentUser?.role || "").toLowerCase().includes("cisf"),
  );

  const canUserVerifyVehicle = useCallback(
    (v) => {
      if (!v) return false;
      const role = currentUser?.role || "";
      const roleLower = String(role).trim().toLowerCase();
      const userDeptId = Number(currentUser?.departmentId);
      const userDeptName = String(
        currentUser?.departmentName || "",
      ).toLowerCase();
      const isCisfUser =
        userDeptId === 1 ||
        userDeptName.includes("cisf") ||
        roleLower.includes("cisf") ||
        roleLower === "cisf.assistant commandant" ||
        roleLower === "cisf assistant commandant";

      const vendorWorkflowState = String(v?.workflowState || "")
        .trim()
        .toUpperCase();

      if (vendorWorkflowState === "PENDING_VENDOR_MARINE") {
        return (
          userDeptId === 7 &&
          ["fire safety officer", "dy. conservator"].includes(roleLower)
        );
      }

      if (vendorWorkflowState === "PENDING_VENDOR_CONCERN_DEPARTMENT") {
        return (
          roleLower === "approval" &&
          [3, 4].includes(userDeptId) &&
          Number(v.concernDepartmentId) === userDeptId
        );
      }

      if (vendorWorkflowState === "PENDING_VENDOR_CISF") {
        return isCisfUser;
      }

      if (
        vendorWorkflowState === "PENDING_VENDOR_TRAFFIC" ||
        vendorWorkflowState === "PENDING_PASS_SECTION"
      ) {
        return roleLower === "approval" && userDeptId === 9;
      }

      const passType = String(v.passType || "").trim().toUpperCase();
      const vehicleType = String(v.vehicleTypeName || "").trim().toUpperCase();
      const vehicleStatus = String(v.status || "").trim().toLowerCase();
      const isAnnualTrailer =
        ["YEARLY", "ANNUAL"].includes(passType) &&
        ["TRAILORS", "TRAILER LORRY", "TRACTOR TRAILER"].includes(vehicleType);

      if (roleLower === "safety officer" || (roleLower.includes("safety") && !roleLower.includes("fire"))) {
        return (
          Number(userDeptId) === 9 &&
          (vendorWorkflowState === "PENDING_SAFETY" || !vendorWorkflowState) &&
          !isOilDockArea(v.accessAreaId || v.accessArea) &&
          isAnnualTrailer &&
          ["approved", "pending", "reverted"].includes(vehicleStatus) &&
          v.twistLockCertified !== true
        );
      }

      if (roleLower === "fire safety officer" || roleLower === "dy. conservator") {
        const wfState = String(v.essentialWorkflowState || "").toUpperCase();
        if (wfState) {
          return wfState.includes("MARINE") && userDeptId === 7;
        }
        return (
          isAnnualTrailer &&
          (vehicleStatus === "approved" || vehicleStatus === "pending") &&
          v.marineSafetyApproved !== true
        );
      }

      if (v.conversionWorkflowState) {
        const convState = String(v.conversionWorkflowState || "").toUpperCase();
        if (
          convState === "APPROVED" ||
          convState === "COMPLETED" ||
          convState === "REJECTED_CONVERSION"
        ) {
          return false;
        }
        if (
          convState === "PENDING_MARINE_CONVERSION" &&
          (userDeptId === 7 || userDeptName.includes("marine") || ["fire safety officer", "dy. conservator"].includes(roleLower))
        ) {
          return true;
        }
        if (
          convState === "PENDING_CIVIL_CONVERSION" &&
          (userDeptId === 3 || userDeptName.includes("civil"))
        ) {
          return true;
        }
        if (
          convState === "PENDING_MECHANICAL_CONVERSION" &&
          (userDeptId === 4 || userDeptName.includes("mechanical"))
        ) {
          return true;
        }
        if (
          convState === "PENDING_CISF_CONVERSION" &&
          isCisfUser
        ) {
          return true;
        }
        if (
          convState === "PENDING_PASS_SECTION_CONVERSION" &&
          (userDeptId === 9 || userDeptName.includes("traffic") || userDeptName.includes("pass") || roleLower === "approval")
        ) {
          return true;
        }
        return false;
      }

      // Essential Oil Dock Workflow
      const essentialState = String(v.essentialWorkflowState || "").toUpperCase();
      if (essentialState) {
        if (
          essentialState === "COMPLETED_ESSENTIAL" ||
          essentialState === "COMPLETED" ||
          essentialState === "APPROVED"
        ) {
          return false;
        }
        if (essentialState === "PENDING_CISF_ESSENTIAL" && isCisfUser) {
          return true;
        }
        if (
          essentialState.includes("MARINE") &&
          (userDeptId === 7 || userDeptName.includes("marine") || ["fire safety officer", "dy. conservator"].includes(roleLower))
        ) {
          return true;
        }
        if (
          essentialState.includes("CIVIL") &&
          (userDeptId === 3 || userDeptName.includes("civil"))
        ) {
          return true;
        }
        if (
          essentialState.includes("MECHANICAL") &&
          (userDeptId === 4 || userDeptName.includes("mechanical"))
        ) {
          return true;
        }
        if (
          (essentialState.includes("PASS_SECTION") || essentialState.includes("TRAFFIC")) &&
          (userDeptId === 9 || roleLower === "approval")
        ) {
          return true;
        }
        if (
          v.essentialDepartmentId &&
          Number(v.essentialDepartmentId) === userDeptId
        ) {
          return true;
        }
        return false;
      }

      // CISF check when pending CISF
      if (isCisfUser) {
        return (
          vendorWorkflowState === "PENDING_VENDOR_CISF" ||
          (v.conversionWorkflowState && String(v.conversionWorkflowState).toUpperCase() === "PENDING_CISF_CONVERSION") ||
          (v.essentialWorkflowState && String(v.essentialWorkflowState).toUpperCase() === "PENDING_CISF_ESSENTIAL")
        );
      }

      if (isAnnualTrailer && roleLower === "approval" && userDeptId === 9) {
        return vehicleStatus === "pending" || vehicleStatus === "reverted";
      }

      if (roleLower === "approval") {
        const isOilDock = isOilDockArea(v.accessAreaId || v.accessArea);
        if (isOilDock && !v.sparkArresterCertified) return false;
        return true;
      }

      return false;
    },
    [currentUser],
  );

  const canUserVerifyPerson = useCallback(
    (p) => {
      if (!p) return false;
      const role = currentUser?.role || "";
      const roleLower = String(role).trim().toLowerCase();
      const userDeptId = Number(currentUser?.departmentId);
      const userDeptName = String(
        currentUser?.departmentName || "",
      ).toLowerCase();
      const isCisfUser =
        userDeptId === 1 ||
        userDeptName.includes("cisf") ||
        roleLower.includes("cisf") ||
        roleLower === "cisf.assistant commandant" ||
        roleLower === "cisf assistant commandant";

      // CISF NEVER verifies persons
      if (isCisfUser) return false;

      // Safety Officer NEVER verifies persons
      if (roleLower === "safety officer" || (roleLower.includes("safety") && !roleLower.includes("fire"))) {
        return false;
      }

      const vendorWorkflowState = String(p?.workflowState || "")
        .trim()
        .toUpperCase();

      if (vendorWorkflowState === "PENDING_VENDOR_PERSON_CONCERN_DEPARTMENT") {
        return (
          roleLower === "approval" &&
          [3, 4].includes(userDeptId) &&
          Number(p.concernDepartmentId) === userDeptId
        );
      }

      if (vendorWorkflowState === "PENDING_VENDOR_PERSON_TRAFFIC") {
        return roleLower === "approval" && userDeptId === 9;
      }

      if (p.conversionWorkflowState) {
        const convState = String(p.conversionWorkflowState || "").toUpperCase();
        if (
          convState === "APPROVED" ||
          convState === "COMPLETED" ||
          convState === "REJECTED_CONVERSION"
        ) {
          return false;
        }
        if (
          convState.includes("CIVIL") &&
          (userDeptId === 3 || userDeptName.includes("civil"))
        ) {
          return true;
        }
        if (
          convState.includes("MECHANICAL") &&
          (userDeptId === 4 || userDeptName.includes("mechanical"))
        ) {
          return true;
        }
        if (
          (convState.includes("PASS_SECTION") || convState.includes("TRAFFIC")) &&
          (userDeptId === 9 || userDeptName.includes("traffic") || userDeptName.includes("pass") || roleLower === "approval")
        ) {
          return true;
        }
        return false;
      }

      if (p.essentialWorkflowState) {
        const wfState = String(p.essentialWorkflowState || "").toUpperCase();
        if (
          wfState.includes("CIVIL") &&
          (userDeptId === 3 || userDeptName.includes("civil"))
        )
          return true;
        if (
          wfState.includes("MECHANICAL") &&
          (userDeptId === 4 || userDeptName.includes("mechanical"))
        )
          return true;
        if (
          p.essentialDepartmentId &&
          Number(p.essentialDepartmentId) === userDeptId
        )
          return true;
        return false;
      }

      if (roleLower === "approval") {
        return userDeptId === 9 || userDeptId === 3 || userDeptId === 4;
      }
      return false;
    },
    [currentUser],
  );

  const isPersonRelevantToUser = useCallback(
    (p) => {
      if (!p) return false;
      const roleLower = String(currentUser?.role || "").trim().toLowerCase();
      const userDeptId = Number(currentUser?.departmentId);
      const userDeptName = String(
        currentUser?.departmentName || "",
      ).toLowerCase();

      // Global Admin and Pass Section (dept 9) see all persons
      if (
        roleLower === "admin" ||
        roleLower === "administrator" ||
        (roleLower === "approval" && userDeptId === 9)
      ) {
        return true;
      }

      // CISF NEVER reviews or sees persons
      if (
        userDeptId === 1 ||
        userDeptName.includes("cisf") ||
        roleLower.includes("cisf") ||
        roleLower === "cisf.assistant commandant" ||
        roleLower === "cisf assistant commandant"
      ) {
        return false;
      }

      // Safety Officer NEVER reviews or sees persons
      if (roleLower.includes("safety") && !roleLower.includes("fire")) {
        return false;
      }

      // Civil Department (dept 3)
      if (userDeptId === 3 || userDeptName.includes("civil")) {
        const deptId = Number(
          p.concernDepartmentId ||
            p.essentialDepartmentId ||
            p.departmentId ||
            p.conversionDepartmentId,
        );
        const wf = String(
          p.workflowState ||
            p.essentialWorkflowState ||
            p.conversionWorkflowState ||
            "",
        ).toUpperCase();
        return deptId === 3 || wf.includes("CIVIL");
      }

      // Mechanical Department (dept 4)
      if (userDeptId === 4 || userDeptName.includes("mechanical")) {
        const deptId = Number(
          p.concernDepartmentId ||
            p.essentialDepartmentId ||
            p.departmentId ||
            p.conversionDepartmentId,
        );
        const wf = String(
          p.workflowState ||
            p.essentialWorkflowState ||
            p.conversionWorkflowState ||
            "",
        ).toUpperCase();
        return deptId === 4 || wf.includes("MECHANICAL");
      }

      // Fire Safety / Marine (dept 7) - Marine only reviews vehicles
      if (userDeptId === 7 || userDeptName.includes("marine")) {
        return false;
      }

      return true;
    },
    [currentUser],
  );

  const isVehicleRelevantToUser = useCallback(
    (v) => {
      if (!v) return false;
      const roleLower = String(currentUser?.role || "").trim().toLowerCase();
      const userDeptId = Number(currentUser?.departmentId);
      const userDeptName = String(
        currentUser?.departmentName || "",
      ).toLowerCase();

      // Global Admin and Pass Section (dept 9) see all vehicles
      if (
        roleLower === "admin" ||
        roleLower === "administrator" ||
        (roleLower === "approval" && userDeptId === 9)
      ) {
        return true;
      }

      const isCisf =
        userDeptId === 1 ||
        userDeptName.includes("cisf") ||
        roleLower.includes("cisf") ||
        roleLower === "cisf.assistant commandant" ||
        roleLower === "cisf assistant commandant";

      const isOilDock = isOilDockArea(v.accessAreaId || v.accessArea);
      const hasEssentialWf = Boolean(v.essentialWorkflowState);
      const hasConversionWf = Boolean(v.conversionWorkflowState);
      const hasVendorWf = String(v.workflowState || "")
        .toUpperCase()
        .startsWith("PENDING_VENDOR_");
      const isEssentialVehicle =
        hasEssentialWf ||
        hasConversionWf ||
        hasVendorWf ||
        (isOilDock && v.concernDepartmentId != null) ||
        (isOilDock && (v.sparkArresterCertified || v.marineSafetyApproved));

      // CISF: ONLY essential vehicle passes going through CISF approval
      // Annual trailer or ordinary normal daily and monthly vehicle passes should NOT come here
      if (isCisf) {
        if (!isEssentialVehicle) return false;
        const passType = String(v.passType || "").trim().toUpperCase();
        const vehicleType = String(v.vehicleTypeName || "").trim().toUpperCase();
        const isAnnualTrailer =
          ["YEARLY", "ANNUAL"].includes(passType) &&
          ["TRAILORS", "TRAILER LORRY", "TRACTOR TRAILER"].includes(vehicleType);
        if (isAnnualTrailer && !isOilDock && !hasEssentialWf && !hasConversionWf) {
          return false;
        }
        return true;
      }

      // Civil Department (dept 3)
      if (userDeptId === 3 || userDeptName.includes("civil")) {
        const deptId = Number(
          v.concernDepartmentId ||
            v.essentialDepartmentId ||
            v.departmentId ||
            v.conversionDepartmentId,
        );
        const wf = String(
          v.workflowState ||
            v.essentialWorkflowState ||
            v.conversionWorkflowState ||
            "",
        ).toUpperCase();
        return deptId === 3 || wf.includes("CIVIL");
      }

      // Mechanical Department (dept 4)
      if (userDeptId === 4 || userDeptName.includes("mechanical")) {
        const deptId = Number(
          v.concernDepartmentId ||
            v.essentialDepartmentId ||
            v.departmentId ||
            v.conversionDepartmentId,
        );
        const wf = String(
          v.workflowState ||
            v.essentialWorkflowState ||
            v.conversionWorkflowState ||
            "",
        ).toUpperCase();
        return deptId === 4 || wf.includes("MECHANICAL");
      }

      // Fire Safety / Marine (dept 7)
      if (
        userDeptId === 7 ||
        userDeptName.includes("marine") ||
        ["fire safety officer", "dy. conservator"].includes(roleLower)
      ) {
        const wf = String(
          v.workflowState ||
            v.essentialWorkflowState ||
            v.conversionWorkflowState ||
            "",
        ).toUpperCase();
        return (
          isOilDock ||
          wf.includes("MARINE") ||
          Boolean(v.sparkArresterCertified) ||
          Boolean(v.marineSafetyApproved)
        );
      }

      return true;
    },
    [currentUser],
  );

  // Pagination state
  const [pageSize, setPageSize] = useState(20);
  const [currentPage, setCurrentPage] = useState(1);
  const [paginationMeta, setPaginationMeta] = useState({
    currentPage: 1,
    totalPages: 1,
    totalRecords: 0,
    pageSize: 20,
  });
  const [globalCounts, setGlobalCounts] = useState({
    total: 0,
    pending: 0,
    processed: 0,
  });

  // Two-Wheeler Update Request States
  const [twoWheelerRequests, setTwoWheelerRequests] = useState([]);
  const [passUpdatesCount, setPassUpdatesCount] = useState(0);
  const [rejectModal, setRejectModal] = useState({
    isOpen: false,
    requestId: null,
    reason: "",
  });

  const fetchTwoWheelerRequests = useCallback(async () => {
    try {
      const token =
        localStorage.getItem("accessToken") ||
        localStorage.getItem("hep_token");
      const res = await axios.get(
        `${AGENT_API}/pass-request/two-wheeler-update-requests`,
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      if (res.data && res.data.success) {
        setTwoWheelerRequests(res.data.data || []);
        const pendingCount = (res.data.data || []).filter(
          (r) => r.status === "PENDING",
        ).length;
        setPassUpdatesCount(pendingCount);
      }
    } catch (err) {
      console.error("fetchTwoWheelerRequests error:", err);
    }
  }, []);

  useEffect(() => {
    fetchTwoWheelerRequests();
  }, [fetchTwoWheelerRequests]);

  const handleApproveTwoWheeler = async (id) => {
    try {
      const token =
        localStorage.getItem("accessToken") ||
        localStorage.getItem("hep_token");
      await axios.put(
        `${AGENT_API}/pass-request/two-wheeler-update-requests/${id}/approve`,
        {},
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      toast.success("Two-wheeler vehicle number update approved successfully!");
      fetchTwoWheelerRequests();
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed to approve two-wheeler update.",
      );
    }
  };

  const handleRejectTwoWheeler = async () => {
    if (!rejectModal.requestId) return;
    try {
      const token =
        localStorage.getItem("accessToken") ||
        localStorage.getItem("hep_token");
      await axios.put(
        `${AGENT_API}/pass-request/two-wheeler-update-requests/${rejectModal.requestId}/reject`,
        {
          rejectedReason: rejectModal.reason,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      toast.success("Two-wheeler update request rejected.");
      setRejectModal({ isOpen: false, requestId: null, reason: "" });
      fetchTwoWheelerRequests();
    } catch (err) {
      toast.error(
        err?.response?.data?.message || "Failed to reject update request.",
      );
    }
  };

  // Main Modal & Profile States
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [companyProfile, setCompanyProfile] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const isVendorOilJettyWorkflowRequest = (request) =>
    request?.originType === "VENDOR" &&
    Boolean(request?.isOilDock);

  const isVendorOilJettyPersonWorkflowRequest = (request) => {
    if (request?.originType !== "VENDOR" || request?.isOilDock !== true) {
      return false;
    }

    return (request?.persons || []).some((p) => {
      const area = String(p?.accessAreaId || p?.accessArea || "")
        .trim()
        .toUpperCase();

      const isOilJetty =
        area === "1" ||
        area.includes("OIL JETTY") ||
        area.includes("OIL_JETTY");

      return isOilJetty && p?.concernDepartmentId != null;
    });
  };

  // const [vendorWorkflowRemark, setVendorWorkflowRemark] = useState("");
  // const handleVendorOilJettyWorkflowAction = async (decision) => {
  //   if (!selectedRequest) return;

  //   const remark = vendorWorkflowRemark.trim();

  //   if ((decision === "REJECTED" || decision === "REVERTED") && !remark) {
  //     toast.error(
  //       decision === "REVERTED"
  //         ? "Revert reason is required"
  //         : "Rejection reason is required",
  //     );
  //     return;
  //   }

  //   try {
  //     const token = localStorage.getItem("accessToken");

  //     await axios.put(
  //       `${AGENT_API}/vendor-pass/${selectedRequest.id}/workflow-action`,
  //       {
  //         decision,
  //         remarks: remark || null,
  //       },
  //       {
  //         headers: {
  //           Authorization: `Bearer ${token}`,
  //         },
  //       },
  //     );

  //     toast.success(
  //       decision === "APPROVED"
  //         ? "Vendor pass approved and moved to the next stage."
  //         : decision === "REVERTED"
  //           ? "Vendor pass reverted to the vendor."
  //           : "Vendor pass rejected.",
  //     );

  //     setVendorWorkflowRemark("");
  //     setIsModalOpen(false);
  //     fetchPassRequests(false);
  //   } catch (error) {
  //     toast.error(
  //       error?.response?.data?.message ||
  //         "Failed to process Vendor Oil-Jetty workflow.",
  //     );
  //   }
  // };

  // const [vendorWorkflowRemark, setVendorWorkflowRemark] = useState("");
  // const handleVendorOilJettyWorkflowAction = async (decision) => {
  //   if (!selectedRequest) return;

  //   const remark = vendorWorkflowRemark.trim();

  //   if ((decision === "REJECTED" || decision === "REVERTED") && !remark) {
  //     toast.error(
  //       decision === "REVERTED"
  //         ? "Revert reason is required"
  //         : "Rejection reason is required",
  //     );
  //     return;
  //   }

  //   try {
  //     const token = localStorage.getItem("accessToken");

  //     await axios.put(
  //       `${AGENT_API}/vendor-pass/${selectedRequest.id}/workflow-action`,
  //       {
  //         decision,
  //         remarks: remark || null,
  //       },
  //       {
  //         headers: {
  //           Authorization: `Bearer ${token}`,
  //         },
  //       },
  //     );

  //     toast.success(
  //       decision === "APPROVED"
  //         ? "Vendor pass approved and moved to the next stage."
  //         : decision === "REVERTED"
  //           ? "Vendor pass reverted to the vendor."
  //           : "Vendor pass rejected.",
  //     );

  //     setVendorWorkflowRemark("");
  //     setIsModalOpen(false);
  //     fetchPassRequests(false);
  //   } catch (error) {
  //     toast.error(
  //       error?.response?.data?.message ||
  //         "Failed to process Vendor Oil-Jetty workflow.",
  //     );
  //   }
  // };

  // Active Locks State for Concurrency Control
  const [activeLocks, setActiveLocks] = useState({});

  const fetchActiveLocks = useCallback(async () => {
    try {
      const token = localStorage.getItem("accessToken");
      if (!token) return;
      const response = await axios.get(`${AGENT_API}/locks/active`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (response.data && response.data.success) {
        const newLocks = response.data.data;
        setActiveLocks((prev) =>
          JSON.stringify(newLocks) === JSON.stringify(prev) ? prev : newLocks,
        );
      }
    } catch (err) {
      console.error("Error fetching active locks:", err);
    }
  }, []);

  const acquireLock = async (passId, type) => {
    try {
      const token = localStorage.getItem("accessToken");
      const res = await axios.post(
        `${AGENT_API}/locks/acquire`,
        {
          applicationId: passId,
          type,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      return { success: true, lock: res.data.lock };
    } catch (error) {
      const message = error.response?.data?.message || "Failed to acquire lock";
      return { success: false, message };
    }
  };

  const releaseLock = async (passId, type) => {
    try {
      const token = localStorage.getItem("accessToken");
      await axios.post(
        `${AGENT_API}/locks/release`,
        {
          applicationId: passId,
          type,
        },
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
    } catch (error) {
      console.error("Failed to release lock:", error);
    }
  };

  useEffect(() => {
    fetchActiveLocks();
  }, [fetchActiveLocks]);

  useEffect(() => {
    if (!isModalOpen || !selectedRequest || isViewMode) return;

    const lockType =
      selectedRequest.originType === "VENDOR" ? "vendor-pass" : "pass";

    return () => {
      releaseLock(selectedRequest.id, lockType).then(() => {
        fetchActiveLocks();
      });
    };
  }, [isModalOpen, selectedRequest, isViewMode]);

  // Entity Verification Modal States
  const [entityModal, setEntityModal] = useState({
    isOpen: false,
    type: null,
    record: null,
  });

  // Granular Entity Tracking
  const [entityStatuses, setEntityStatuses] = useState({
    persons: {},
    vehicles: {},
  });
  const [entityRemarks, setEntityRemarks] = useState({
    persons: {},
    vehicles: {},
  });
  const [currentRemark, setCurrentRemark] = useState("");

  // PDF Viewer States
  const [viewingDocUrl, setViewingDocUrl] = useState(null);
  const [isImage, setIsImage] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [iframeLoading, setIframeLoading] = useState(true);

  useEffect(() => {
    if (viewingDocUrl) {
      setIframeLoading(true);
    }
  }, [viewingDocUrl]);

  // Debounce search — reset to page 1 on new search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput);
      setCurrentPage(1);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchInput]);

  const fetchPassRequests = useCallback(
    async (isPoll = false) => {
      try {
        if (!isPoll) setLoading(true);
        const token = localStorage.getItem("accessToken");
        const storedUser = localStorage.getItem("user");

        let userRole = "";
        let userDepartmentId = null;

        if (storedUser) {
          try {
            const user = JSON.parse(storedUser);
            setCurrentUser(user);
            userRole = String(user?.role || "").trim();
            userDepartmentId = Number(user?.departmentId);
          } catch (error) {
            console.error("Failed to parse user:", error);
          }
        }

        const isEssentialOilDockApprover =
          [3, 4, 7, 9, 10].includes(userDepartmentId) ||
          [
            "Dy. Conservator",
            "Fire Safety Officer",
            "Safety Officer",
            "Marine Safety Officer",
            "Approval",
            "CISF",
            "CISF Asst Commandant",
            "CISF Assistant Commandant",
            "Cisf.Assistant Commandant",
          ].includes(userRole);
        const isVendorOilJettyApprover =
          (userDepartmentId === 7 &&
            ["Dy. Conservator", "Fire Safety Officer"].includes(userRole)) ||
          (userRole === "Approval" && [3, 4, 9].includes(userDepartmentId)) ||
          (userDepartmentId === 9 &&
            ["Safety Officer", "Fire Safety Officer"].includes(userRole)) ||
          (userDepartmentId === 1 &&
            [
              "CISF",
              "CISF Asst Commandant",
              "CISF Assistant Commandant",
              "Cisf.Assistant Commandant",
            ].includes(userRole));

        // Keep the existing sort behavior for the normal approval page.
        // Essential Oil Dock APIs accept only ASC / DESC.
        const requestSortOrder = isEssentialOilDockApprover
          ? sortBy === "DATE_ASC"
            ? "ASC"
            : "DESC"
          : sortBy === "DATE_ASC"
            ? "ASC"
            : sortBy === "EXPIRY_SOON"
              ? "EXPIRY_SOON"
              : "DESC";

        // ------------------------------------------------------------
        // ESSENTIAL OIL DOCK PERSON + VEHICLE FETCH
        //
        // Civil / Mechanical / Traffic must receive BOTH:
        //   1. existing vehicle Essential requests
        //   2. new person Essential requests
        //
        // Marine / CISF continue using ONLY the existing vehicle API.
        // ------------------------------------------------------------
        const isPersonEssentialApprover =
          isEssentialOilDockApprover && [3, 4, 9].includes(userDepartmentId);

        const requestParams = {
          page: currentPage,
          limit: pageSize,
          search: debouncedSearch || undefined,
          status: activeTab || undefined,
          sortOrder: requestSortOrder,

          // Preserve existing generic approval behavior.
          processedByMe: !isEssentialOilDockApprover
            ? processedByMe
              ? "true"
              : undefined
            : undefined,
        };

        let newRequests = [];
        let newMeta = {};
        let newCounts = {
          total: 0,
          pending: 0,
          processed: 0,
        };
        let vendorResponse = {
          data: {
            success: true,
            data: [],
            pagination: {
              total: 0,
            },
            counts: {
              total: 0,
              pending: 0,
              processed: 0,
            },
          },
        };

        /*
         * Fetch Vendor Oil-Jetty requests once.
         *
         * This must happen BEFORE the NORMAL / PERSON-ESSENTIAL
         * branching because Civil / Mechanical / Traffic can be both:
         *
         *   1. normal Essential approvers
         *   2. Vendor Oil-Jetty approvers
         */
        if (isVendorOilJettyApprover) {
          try {
            vendorResponse = await axios.get(
              `${AGENT_API}/pass-request/get-agent-pass-requests`,
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
                params: {
                  ...requestParams,
                  vendorOnly: "true",
                },
              },
            );
          } catch (error) {
            console.error(
              "Vendor Oil-Jetty fetch failed. Existing approval flow will continue:",
              error,
            );
          }
        }

        /*
         * ============================================================
         * FETCH DATA
         *
         * IMPORTANT:
         * NORMAL and VENDOR records are NEVER merged together.
         *
         * NORMAL parent key = NORMAL:<pass_requests.id>
         * VENDOR parent key = VENDOR:<vendor_pass_requests.id>
         *
         * This is required because both database tables can have
         * the same numeric ID.
         * ============================================================
         */

        const requestMap = new Map();

        const getRequestKey = (request, originType) => {
          const origin = originType || request?.originType || "NORMAL";
          return `${origin}:${String(request?.id)}`;
        };

        if (isPersonEssentialApprover) {
          /*
           * ==========================================================
           * NORMAL ESSENTIAL PERSON + NORMAL ESSENTIAL VEHICLE
           *
           * Existing normal workflow only.
           * ==========================================================
           */

          const vehicleResponse = await axios.get(
            `${AGENT_API}/pass-request/essential-oil-dock-passes`,
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
              params: requestParams,
            },
          );

          let personResponse = {
            data: {
              success: true,
              data: [],
              pagination: {
                total: 0,
              },
              counts: {
                total: 0,
                pending: 0,
                processed: 0,
              },
            },
          };

          try {
            personResponse = await axios.get(
              `${AGENT_API}/pass-request/essential-oil-dock-person-passes`,
              {
                headers: {
                  Authorization: `Bearer ${token}`,
                },
                params: requestParams,
              },
            );
          } catch (error) {
            console.error(
              "Essential Person fetch failed. Existing vehicle flow will continue:",
              error,
            );
          }

          const vehicleData = vehicleResponse.data?.success
            ? vehicleResponse.data.data || []
            : [];

          const personData = personResponse.data?.success
            ? personResponse.data.data || []
            : [];

          /*
           * -----------------------------
           * NORMAL VEHICLE REQUESTS
           * -----------------------------
           */

          vehicleData.forEach((request) => {
            const key = getRequestKey(request, "NORMAL");

            requestMap.set(key, {
              ...request,
              originType: "NORMAL",
              entityName: request.entityName || request.companyName || null,
              companyName: request.companyName || request.entityName || null,
              email: request.email || request.companyEmail || null,
              mobileNo: request.mobileNo || request.companyMobile || null,
              approvedBy: request.approvedBy || request.approvedByName || null,
              persons: Array.isArray(request.persons) ? request.persons : [],
              vehicles: Array.isArray(request.vehicles) ? request.vehicles : [],
            });
          });

          /*
           * -----------------------------
           * NORMAL PERSON REQUESTS
           * -----------------------------
           */

          personData.forEach((person) => {
            const request = {
              id: person.passRequestId,
              passRequestId: person.passRequestId,
              referenceNo: person.referenceNo,
              companyName: person.companyName || person.entityName || null,
              entityName: person.companyName || person.entityName || null,
              email: person.companyEmail || person.email || null,
              mobileNo: person.companyMobile || person.mobileNo || null,
              approvedBy: person.approvedBy || person.approvedByName || null,
              status: person.status,
              workflowState: person.conversionWorkflowState || person.essentialWorkflowState,
              conversionWorkflowState: person.conversionWorkflowState || null,
              conversionDepartmentId: person.conversionDepartmentId || null,
              conversionRequisitionFilePath: person.conversionRequisitionFilePath || null,
              conversionUpdatedAt: person.conversionUpdatedAt || null,
              submittedAt:
                person.submittedAt ||
                person.createdAt ||
                person.updatedAt ||
                new Date().toISOString(),
              createdAt:
                person.createdAt ||
                person.updatedAt ||
                new Date().toISOString(),
              originType: "NORMAL",

              persons: [
                {
                  id: person.personId || person.id,
                  passRequestId: person.passRequestId,
                  personPassNo: person.personPassNo,
                  name: person.name,
                  aadharNo: person.aadharNo,
                  mobile: person.mobile,
                  email: person.email,
                  nationality: person.nationality,
                  visaNo: person.visaNo,
                  dob: person.dob,
                  hepTypeId: person.hepTypeId,
                  hepType: person.hepType,
                  designationId: person.designationId,
                  designationOther: person.designationOther,
                  designationName: person.designationName,
                  cardNumber: person.cardNumber,
                  accessAreaId: person.accessAreaId,
                  withTwoWheeler: person.withTwoWheeler,
                  vehicleNo: person.vehicleNo,
                  idProofType: person.idProofType,
                  idProofNumber: person.idProofNumber,
                  passType: person.passType,
                  passPeriod: person.passPeriod,
                  dateFrom: person.dateFrom,
                  dateTo: person.dateTo,
                  amount: person.amount,
                  status: person.status,
                  cdcNumber: person.cdcNumber,
                  countryId: person.countryId,
                  countryName: person.countryName,
                  essentialDepartmentId: person.essentialDepartmentId,
                  essentialDepartmentName: person.essentialDepartmentName,
                  essentialWorkflowState: person.essentialWorkflowState,
                  essentialRevertStage: person.essentialRevertStage,
                  essentialAssignedUserId: person.essentialAssignedUserId,
                  rejectedReason: person.rejectedReason,
                  revertReason: person.revertReason,

                  // Essential conversion pass fields
                  conversionId: person.conversionId || null,
                  conversionWorkflowState: person.conversionWorkflowState || null,
                  conversionDepartmentId: person.conversionDepartmentId || null,
                  conversionStartDate: person.conversionStartDate || null,
                  conversionEndDate: person.conversionEndDate || null,
                  conversionStatus: person.conversionStatus || null,
                  conversionPurpose: person.conversionPurpose || null,
                  conversionRequisitionFilePath: person.conversionRequisitionFilePath || null,

                  photoFilePath: person.photoFilePath,
                  photoFileName: person.photoFileName,
                  aadharPDFFilePATH: person.aadharPDFFilePATH,
                  aadharPDFFileName: person.aadharPDFFileName,
                  idProofFilePath: person.idProofFilePath,
                  idProofFileName: person.idProofFileName,
                  driverLicensePath: person.driverLicensePath,
                  driverLicenseName: person.driverLicenseName,
                  policeVerificationPath: person.policeVerificationPath,
                  policeVerificationName: person.policeVerificationName,
                  employmentProofPath: person.employmentProofPath,
                  employmentProofName: person.employmentProofName,
                  chaLicensePath: person.chaLicensePath,
                  chaLicenseName: person.chaLicenseName,
                  passportPath: person.passportPath,
                  passportName: person.passportName,
                  visaDocPath: person.visaDocPath,
                  visaDocName: person.visaDocName,
                  immigrationDocPath: person.immigrationDocPath,
                  immigrationDocName: person.immigrationDocName,
                  cdcDocumentPath: person.cdcDocumentPath,
                  cdcDocumentName: person.cdcDocumentName,
                  entryAuthorizationFilePath: person.entryAuthorizationFilePath,
                  entryAuthorizationFileName: person.entryAuthorizationFileName,
                },
              ],

              vehicles: [],
            };

            const key = getRequestKey(request, "NORMAL");

            if (requestMap.has(key)) {
              const existing = requestMap.get(key);

              requestMap.set(key, {
                ...existing,
                conversionWorkflowState:
                  existing.conversionWorkflowState ||
                  person.conversionWorkflowState ||
                  null,
                conversionDepartmentId:
                  existing.conversionDepartmentId ||
                  person.conversionDepartmentId ||
                  null,
                conversionRequisitionFilePath:
                  existing.conversionRequisitionFilePath ||
                  person.conversionRequisitionFilePath ||
                  null,
                conversionUpdatedAt:
                  existing.conversionUpdatedAt ||
                  person.conversionUpdatedAt ||
                  null,
                companyName:
                  existing.companyName || request.companyName || null,
                entityName: existing.entityName || request.entityName || null,
                email: existing.email || request.email || null,
                mobileNo: existing.mobileNo || request.mobileNo || null,
                approvedBy: existing.approvedBy || request.approvedBy || null,

                persons: [
                  ...(Array.isArray(existing.persons) ? existing.persons : []),
                  ...(Array.isArray(request.persons) ? request.persons : []),
                ],

                vehicles: Array.isArray(existing.vehicles)
                  ? existing.vehicles
                  : [],
              });
            } else {
              requestMap.set(key, request);
            }
          });

          /*
           * ==========================================================
           * VENDOR RECORDS
           *
           * Vendor records use VENDOR:<id>.
           * They are NEVER merged with NORMAL:<id>.
           * ==========================================================
           */

          if (isVendorOilJettyApprover) {
            try {
              const vendorData = vendorResponse.data?.success
                ? vendorResponse.data.data || []
                : [];

              vendorData.forEach((request) => {
                const key = getRequestKey(request, "VENDOR");

                requestMap.set(key, {
                  ...request,
                  originType: "VENDOR",
                  persons: Array.isArray(request.persons)
                    ? request.persons
                    : [],
                  vehicles: Array.isArray(request.vehicles)
                    ? request.vehicles
                    : [],
                });
              });
            } catch (error) {
              console.error("Vendor Oil-Jetty merge failed:", error);
            }
          }

          newRequests = Array.from(requestMap.values()).sort((a, b) => {
            const getTs = (r) =>
              new Date(
                r?.conversionUpdatedAt ||
                  r?.submittedAt ||
                  r?.updatedAt ||
                  r?.createdAt ||
                  0,
              ).getTime();
            return requestSortOrder === "ASC"
              ? getTs(a) - getTs(b)
              : getTs(b) - getTs(a);
          });

          const vehicleCounts = vehicleResponse.data?.counts || {
            total: 0,
            pending: 0,
            processed: 0,
          };

          const personCounts = personResponse.data?.counts || {
            total: 0,
            pending: 0,
            processed: 0,
          };

          const vendorCounts = vendorResponse.data?.counts || {
            total: 0,
            pending: 0,
            processed: 0,
          };

          /*
           * Normal person + vehicle APIs can contain the same
           * pass request, so use MAX for NORMAL counts.
           *
           * Vendor requests are a separate dataset, therefore
           * add Vendor counts.
           */
          const normalPending = Math.max(
            Number(vehicleCounts.pending || 0),
            Number(personCounts.pending || 0),
          );

          const normalProcessed = Math.max(
            Number(vehicleCounts.processed || 0),
            Number(personCounts.processed || 0),
          );

          newCounts = {
            total:
              normalPending +
              normalProcessed +
              Number(vendorCounts.pending || 0) +
              Number(vendorCounts.processed || 0),

            pending: normalPending + Number(vendorCounts.pending || 0),

            processed: normalProcessed + Number(vendorCounts.processed || 0),
          };

          newMeta = {
            page: currentPage,
            limit: pageSize,
            currentPage,
            pageSize,
            totalRecords: newRequests.length,
            total: newRequests.length,
            totalPages: Math.max(1, Math.ceil(newRequests.length / pageSize)),
          };
        } else {
          /*
           * ==========================================================
           * EXISTING / NORMAL FLOW
           *
           * Keep the existing API behaviour.
           * Vendor results, when applicable, are APPENDED separately.
           * They are never merged by numeric ID.
           * ==========================================================
           */

          const endpoint = isEssentialOilDockApprover
            ? `${AGENT_API}/pass-request/essential-oil-dock-passes`
            : `${AGENT_API}/pass-request/get-agent-pass-requests`;

          const response = await axios.get(endpoint, {
            headers: {
              Authorization: `Bearer ${token}`,
            },
            params: requestParams,
          });

          if (response.data?.success) {
            const normalData = response.data.data || [];

            normalData.forEach((request) => {
              const key = getRequestKey(request, "NORMAL");

              requestMap.set(key, {
                ...request,
                originType: request.originType || "NORMAL",
                persons: Array.isArray(request.persons) ? request.persons : [],
                vehicles: Array.isArray(request.vehicles)
                  ? request.vehicles
                  : [],
              });
            });

            newMeta = response.data.pagination || {};
            newCounts = response.data.counts || {
              total: 0,
              pending: 0,
              processed: 0,
            };
          }

          /*
           * ----------------------------------------------------------
           * VENDOR DATA
           *
           * IMPORTANT:
           * append Vendor parents separately.
           * NEVER merge them into NORMAL parents.
           * ----------------------------------------------------------
           */

          if (isVendorOilJettyApprover) {
            try {
              const vendorData = vendorResponse.data?.success
                ? vendorResponse.data.data || []
                : [];

              const vendorCounts = vendorResponse.data?.counts || {
                total: 0,
                pending: 0,
                processed: 0,
              };

              vendorData.forEach((request) => {
                const key = getRequestKey(request, "VENDOR");

                requestMap.set(key, {
                  ...request,
                  originType: "VENDOR",
                  persons: Array.isArray(request.persons)
                    ? request.persons
                    : [],
                  vehicles: Array.isArray(request.vehicles)
                    ? request.vehicles
                    : [],
                });
              });

              /*
               * Normal and Vendor are separate parent datasets.
               * Therefore counts are additive here.
               */
              newCounts = {
                total:
                  Number(newCounts.total || 0) +
                  Number(vendorCounts.total || 0),

                pending:
                  Number(newCounts.pending || 0) +
                  Number(vendorCounts.pending || 0),

                processed:
                  Number(newCounts.processed || 0) +
                  Number(vendorCounts.processed || 0),
              };
            } catch (error) {
              console.error("Vendor Oil-Jetty fetch failed:", error);
            }
          }

          newRequests = Array.from(requestMap.values()).sort((a, b) => {
            const getTs = (r) =>
              new Date(
                r?.conversionUpdatedAt ||
                  r?.submittedAt ||
                  r?.updatedAt ||
                  r?.createdAt ||
                  0,
              ).getTime();
            return requestSortOrder === "ASC"
              ? getTs(a) - getTs(b)
              : getTs(b) - getTs(a);
          });

          newMeta = {
            ...newMeta,
            totalRecords: newRequests.length,
            total: newRequests.length,
            totalPages: Math.max(1, Math.ceil(newRequests.length / pageSize)),
            currentPage,
            pageSize,
          };
        }

        setRequests((prev) =>
          JSON.stringify(newRequests) === JSON.stringify(prev)
            ? prev
            : newRequests,
        );

        setPaginationMeta((prev) =>
          JSON.stringify(newMeta) === JSON.stringify(prev) ? prev : newMeta,
        );

        setGlobalCounts((prev) =>
          JSON.stringify(newCounts) === JSON.stringify(prev) ? prev : newCounts,
        );

        // const endpoint = isEssentialOilDockApprover
        //   ? `${AGENT_API}/pass-request/essential-oil-dock-passes`
        //   : `${AGENT_API}/pass-request/get-agent-pass-requests`;

        // // Keep the existing sort behavior for the normal approval page.
        // // Essential Oil Dock API accepts only ASC / DESC.
        // const requestSortOrder = isEssentialOilDockApprover
        //   ? sortBy === "DATE_ASC"
        //     ? "ASC"
        //     : "DESC"
        //   : sortBy === "DATE_ASC"
        //     ? "ASC"
        //     : sortBy === "EXPIRY_SOON"
        //       ? "EXPIRY_SOON"
        //       : "DESC";

        // const response = await axios.get(endpoint, {
        //   headers: {
        //     Authorization: `Bearer ${token}`,
        //   },
        //   params: {
        //     page: currentPage,
        //     limit: pageSize,
        //     search: debouncedSearch || undefined,
        //     status: activeTab || undefined,
        //     sortOrder: requestSortOrder,

        //     // Preserve existing generic approval behavior.
        //     processedByMe: !isEssentialOilDockApprover
        //       ? processedByMe
        //         ? "true"
        //         : undefined
        //       : undefined,
        //   },
        // });

        // if (response.data && response.data.success) {
        //   const newRequests = response.data.data || [];
        //   const newMeta = response.data.pagination || {};
        //   const newCounts = response.data.counts || {
        //     total: 0,
        //     pending: 0,
        //     processed: 0,
        //   };

        //   setRequests((prev) =>
        //     JSON.stringify(newRequests) === JSON.stringify(prev)
        //       ? prev
        //       : newRequests,
        //   );
        //   setPaginationMeta((prev) =>
        //     JSON.stringify(newMeta) === JSON.stringify(prev) ? prev : newMeta,
        //   );
        //   setGlobalCounts((prev) =>
        //     JSON.stringify(newCounts) === JSON.stringify(prev)
        //       ? prev
        //       : newCounts,
        //   );
        // } else {
        //   setRequests((prev) => (prev.length === 0 ? prev : []));
        // }
      } catch (error) {
        console.error("Failed to fetch requests", error);
        if (!isPoll) toast.error("Failed to load pass requests.");
      } finally {
        if (!isPoll) setLoading(false);
      }
    },
    [currentPage, pageSize, debouncedSearch, activeTab, sortBy, processedByMe],
  );

  useEffect(() => {
    fetchPassRequests(false);

    const interval = setInterval(() => {
      if (typeof document !== "undefined" && document.hidden) return;
      fetchPassRequests(true);
    }, 15000); // Poll every 15s without showing loading spinner

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchPassRequests(true);
      }
    };

    if (typeof window !== "undefined") {
      document.addEventListener("visibilitychange", handleVisibilityChange);
    }

    return () => {
      clearInterval(interval);
      if (typeof window !== "undefined") {
        document.removeEventListener(
          "visibilitychange",
          handleVisibilityChange,
        );
      }
    };
  }, [fetchPassRequests]);

  const handleViewDoc = (
    passRequestId,
    documentType,
    staticPath,
    entityIndex = 0,
    isVendorPass = false,
  ) => {
    // Check if the file is an image based on its extension
    const isImg = staticPath && /\.(jpe?g|png|gif|webp)$/i.test(staticPath);
    setIsImage(!!isImg);

    const reqId =
      passRequestId || selectedRequest?.id || entityModal?.data?.passRequestId;

    setViewingDocUrl(
      `${AGENT_API}/pass-request/viewPassRequestsDocument?passRequestId=${reqId}&documentType=${documentType}&entityIndex=${entityIndex}&isVendorPass=${isVendorPass}`,
    );
  };
  const handleEntityDecision = (status) => {
    if (
      (status === "REJECTED" || status === "REVERTED") &&
      !currentRemark.trim()
    ) {
      toast.error(
        `${status === "REVERTED" ? "Revert" : "Rejection"} Reason Required`,
        {
          description:
            status === "REVERTED"
              ? "You must provide a remark explaining what needs to be corrected."
              : "You must provide a remark explaining why this pass is being rejected.",
        },
      );
      return;
    }

    const category = entityModal.type === "person" ? "persons" : "vehicles";

    setEntityStatuses((prev) => ({
      ...prev,
      [category]: { ...prev[category], [entityModal.data.id]: status },
    }));

    setEntityRemarks((prev) => ({
      ...prev,
      [category]: { ...prev[category], [entityModal.data.id]: currentRemark },
    }));

    setEntityModal({ isOpen: false, data: null, type: null });
  };

  const assignedPersonsList = (selectedRequest?.persons || []).filter((p) =>
    canUserVerifyPerson(p),
  );
  const assignedVehiclesList = (selectedRequest?.vehicles || []).filter((v) =>
    canUserVerifyVehicle(v),
  );

  const unverifiedPersonsList = assignedPersonsList.filter(
    (p) =>
      !entityStatuses.persons[p.id] &&
      (p.status === "pending" ||
        p.status === "reverted" ||
        (p.conversionWorkflowState &&
          (!p.conversionStatus ||
            p.conversionStatus === "PENDING" ||
            p.conversionStatus === "REVERTED"))),
  );

  const unverifiedVehiclesList = assignedVehiclesList.filter(
    (v) =>
      !entityStatuses.vehicles[v.id] &&
      (v.status === "pending" ||
        v.status === "reverted" ||
        v.status === "approved" ||
        (v.conversionWorkflowState &&
          (!v.conversionStatus ||
            v.conversionStatus === "PENDING" ||
            v.conversionStatus === "REVERTED"))),
  );

  const hasAssignedEntities =
    assignedPersonsList.length > 0 || assignedVehiclesList.length > 0;

  const hasUnverifiedEntities =
    unverifiedPersonsList.length > 0 || unverifiedVehiclesList.length > 0;

  const handleSubmitReview = async () => {
    if (isSubmitting) return;

    const persons = selectedRequest.persons || [];
    const vehicles = selectedRequest.vehicles || [];
    const isVendorPass = selectedRequest?.originType === "VENDOR";

    const isNewVendorOilJettyWorkflow =
      isVendorPass && isVendorOilJettyWorkflowRequest(selectedRequest);
    let reviewStatus = null;
    let responseMessage = null;

    // 1. VALIDATION: Only pending/reverted entities need a decision
    // Already approved/rejected entities are pre-populated in entityStatuses
    const unverifiedPersons = unverifiedPersonsList;
    const unverifiedVehicles = unverifiedVehiclesList;

    if (unverifiedPersons.length > 0 || unverifiedVehicles.length > 0) {
      toast.warning("Incomplete Verification", {
        description: isNewVendorOilJettyWorkflow
          ? "You must approve, reject, or revert all entities assigned to your current workflow stage."
          : "You must approve, reject, or revert all pending/reverted entities assigned to your role.",
      });
      setIsSubmitting(false);
      return;
    }

    setIsSubmitting(true);
    const loadingToastId = toast.loading("Submitting review to backend...");

    try {
      const token = localStorage.getItem("accessToken");
      const headers = { Authorization: `Bearer ${token}` };

      // ------------------------------------------------------------
      // USER CONTEXT
      // ------------------------------------------------------------
      const storedUser = localStorage.getItem("user");

      let currentUserRole = "";
      let currentUserDepartmentId = null;

      if (storedUser) {
        try {
          const currentUser = JSON.parse(storedUser);

          currentUserRole = String(currentUser?.role || "").trim();
          currentUserDepartmentId = Number(currentUser?.departmentId);
        } catch (error) {
          console.error("Failed to parse current user:", error);
        }
      }
      const isCisfAssistantCommandant =
        Number(currentUserDepartmentId) === 1 &&
        String(currentUserRole || "")
          .trim()
          .toLowerCase() === "cisf.assistant commandant";

      // ------------------------------------------------------------
      // ESSENTIAL OIL DOCK REQUEST DETECTION
      //
      // Only use this special branch when:
      // 1. Current user is a workflow approver
      // 2. The selected request contains an Essential vehicle
      //
      // Existing normal pass flow remains untouched otherwise.
      // ------------------------------------------------------------
      const isEssentialWorkflowUser =
        (currentUserRole === "Approval" &&
          [3, 4, 9].includes(currentUserDepartmentId)) ||
        (currentUserDepartmentId === 7 &&
          ["Dy. Conservator", "Fire Safety Officer"].includes(
            currentUserRole,
          )) ||
        ["CISF", "CISF Asst Commandant", "CISF Assistant Commandant", "Cisf.Assistant Commandant"].includes(
          currentUserRole,
        );

      const hasEssentialVehicle = vehicles.some((v) => {
        const workflowState = String(v?.essentialWorkflowState || "")
          .trim()
          .toUpperCase();

        const essentialDepartmentId = v?.essentialDepartmentId;

        const accessArea = String(v?.accessAreaId || v?.accessArea || "")
          .trim()
          .toUpperCase();

        return (
          workflowState.endsWith("_ESSENTIAL") ||
          Boolean(v?.conversionWorkflowState) ||
          (essentialDepartmentId !== null &&
            essentialDepartmentId !== undefined) ||
          accessArea.includes("OIL JETTY") ||
          accessArea.includes("OIL_JETTY")
        );
      });

      const hasEssentialPerson = persons.some((p) => {
        const workflowState = String(p?.essentialWorkflowState || "")
          .trim()
          .toUpperCase();

        return (
          workflowState === "PENDING_CIVIL_PERSON_ESSENTIAL" ||
          workflowState === "PENDING_MECHANICAL_PERSON_ESSENTIAL" ||
          workflowState === "PENDING_TRAFFIC_PERSON_ESSENTIAL" ||
          workflowState === "REVERTED_PERSON_ESSENTIAL" ||
          Boolean(p?.conversionWorkflowState)
        );
      });

      // if (isVendorPass && isVendorOilJettyWorkflow(selectedRequest)) {
      //   return handleVendorOilJettyWorkflowAction(selectedWorkflowDecision);
      // }

      // ------------------------------------------------------------
      // 2. VENDOR PASS FLOW
      // EXISTING CODE - KEEP BEHAVIOUR SAME
      // ------------------------------------------------------------
      if (isNewVendorOilJettyWorkflow) {
        const vendorPassId = Number(selectedRequest.id);

        if (!Number.isInteger(vendorPassId) || vendorPassId <= 0) {
          throw new Error("Invalid Vendor Pass ID.");
        }

        const vendorPersonActions = persons
          .filter((p) => {
            const workflowState = String(p?.workflowState || "")
              .trim()
              .toUpperCase();

            const status = String(p?.status || "")
              .trim()
              .toLowerCase();

            return (
              (workflowState === "PENDING_VENDOR_PERSON_CONCERN_DEPARTMENT" ||
                workflowState === "PENDING_VENDOR_PERSON_TRAFFIC") &&
              ["pending", "reverted"].includes(status) &&
              canUserVerifyPerson(p)
            );
          })
          .map((p) => {
            const status = entityStatuses.persons[p.id];

            if (!status) {
              return null;
            }

            const personEntityId = Number(p.entityId ?? p.personId);

            if (!Number.isInteger(personEntityId) || personEntityId <= 0) {
              throw new Error(
                `Invalid Vendor person database ID for ${p.name || p.id}.`,
              );
            }

            return {
              entityType: "PERSON",
              entityId: personEntityId,
              decision: String(status).trim().toUpperCase(),
              remarks: entityRemarks.persons[p.id] || null,
            };
          })
          .filter(Boolean);

        const vendorVehicleActions = vehicles
          .filter((v) => {
            const workflowState = String(v?.workflowState || "")
              .trim()
              .toUpperCase();

            const status = String(v?.status || "")
              .trim()
              .toLowerCase();

            return (
              [
                "PENDING_VENDOR_MARINE",
                "PENDING_VENDOR_CONCERN_DEPARTMENT",
                "PENDING_VENDOR_CISF",
                "PENDING_VENDOR_TRAFFIC",
              ].includes(workflowState) &&
              ["pending", "reverted"].includes(status) &&
              canUserVerifyVehicle(v)
            );
          })
          .map((v) => {
            const status = entityStatuses.vehicles[v.id];

            if (!status) {
              return null;
            }

            const vehicleEntityId = Number(v.entityId ?? v.vehicleId);

            if (!Number.isInteger(vehicleEntityId) || vehicleEntityId <= 0) {
              throw new Error(
                `Invalid Vendor vehicle database ID for ${v.registrationNo || v.id
                }.`,
              );
            }

            return {
              entityType: "VEHICLE",
              entityId: vehicleEntityId,
              decision: String(status).trim().toUpperCase(),
              remarks: entityRemarks.vehicles[v.id] || null,
            };
          })
          .filter(Boolean);

        const normalPersonActions = persons
          .filter((p) => {
            const area = String(p?.accessAreaId || p?.accessArea || "")
              .trim()
              .toUpperCase();

            const workflowState = String(p?.workflowState || "")
              .trim()
              .toUpperCase();

            return (
              !isOilDockArea(area) &&
              workflowState === "PENDING_PASS_SECTION" &&
              ["pending", "reverted"].includes(
                String(p?.status || "")
                  .trim()
                  .toLowerCase(),
              ) &&
              canUserVerifyPerson(p)
            );
          })
          .map((p) => {
            const status = entityStatuses.persons[p.id];

            if (!status) return null;

            const personIndex = extractEntityIndex(p.id);
            const remark = entityRemarks.persons[p.id];

            const endpoint =
              status === "APPROVED"
                ? `approve-person/${personIndex}`
                : status === "REVERTED"
                  ? `revert-person/${personIndex}`
                  : `reject-person/${personIndex}`;

            const payload =
              status === "REVERTED"
                ? { revertReason: remark }
                : status === "REJECTED"
                  ? { rejectedReason: remark }
                  : {};

            return { endpoint, payload };
          })
          .filter(Boolean);

        const normalAnnualTrailerActions = vehicles
          .filter((v) => {
            const area = String(v?.accessAreaId || v?.accessArea || "")
              .trim()
              .toUpperCase();

            const passType = String(v?.passType || "")
              .trim()
              .toUpperCase();

            const vehicleType = String(v?.vehicleTypeName || "")
              .trim()
              .toUpperCase();

            const workflowState = String(v?.workflowState || "")
              .trim()
              .toUpperCase();

            const isPassSectionNormal =
              workflowState === "PENDING_PASS_SECTION" &&
              String(currentUserRole || "").trim() === "Approval" &&
              Number(currentUserDepartmentId) === 9;

            const isSafetyOfficerTrailer =
              workflowState === "PENDING_SAFETY" &&
              String(currentUserRole || "").trim() === "Safety Officer" &&
              Number(currentUserDepartmentId) === 9 &&
              ["YEARLY", "ANNUAL"].includes(passType) &&
              ["TRAILORS", "TRAILER LORRY", "TRACTOR TRAILER"].includes(
                vehicleType,
              );

            return (
              !isOilDockArea(area) &&
              (isPassSectionNormal || isSafetyOfficerTrailer) &&
              ["pending", "reverted"].includes(
                String(v?.status || "")
                  .trim()
                  .toLowerCase(),
              ) &&
              canUserVerifyVehicle(v)
            );
          })
          .map((v) => {
            const status = entityStatuses.vehicles[v.id];

            if (!status) return null;

            const vehicleIndex = extractEntityIndex(v.id);
            const remark = entityRemarks.vehicles[v.id];

            const endpoint =
              status === "APPROVED"
                ? `approve-vehicle/${vehicleIndex}`
                : status === "REVERTED"
                  ? `revert-vehicle/${vehicleIndex}`
                  : `reject-vehicle/${vehicleIndex}`;

            const payload =
              status === "REVERTED"
                ? { revertReason: remark }
                : status === "REJECTED"
                  ? { rejectedReason: remark }
                  : {};

            return { endpoint, payload };
          })
          .filter(Boolean);

        const actions = [...vendorPersonActions, ...vendorVehicleActions];

        if (
          actions.length === 0 &&
          normalPersonActions.length === 0 &&
          normalAnnualTrailerActions.length === 0
        ) {
          throw new Error(
            "No Vendor Oil-Jetty entity action was prepared for your current workflow stage.",
          );
        }

        for (const action of actions) {
          await axios.put(
            `${AGENT_API}/vendor-pass/${vendorPassId}/workflow-action`,
            action,
            { headers },
          );
        }

        for (const action of normalPersonActions) {
          await axios.put(
            `${AGENT_API}/vendor-pass/${vendorPassId}/${action.endpoint}`,
            action.payload,
            { headers },
          );
        }

        for (const action of normalAnnualTrailerActions) {
          await axios.put(
            `${AGENT_API}/vendor-pass/${vendorPassId}/${action.endpoint}`,
            action.payload,
            { headers },
          );
        }

        if (normalPersonActions.length > 0 || normalAnnualTrailerActions.length > 0) {
          try {
            await axios.put(
              `${AGENT_API}/vendor-pass/${vendorPassId}/complete-review`,
              {},
              { headers },
            );
          } catch (e) {
            console.warn("Vendor complete-review notice:", e?.message);
          }
        }

        reviewStatus = "PROCESSED";

        responseMessage =
          "Vendor workflow processed successfully.";
      } else if (isVendorPass) {
        const vendorPassId = selectedRequest.id;

        // BUILD PERSON PROMISES
        const personTasks = [];

        persons.forEach((p) => {
          const status = entityStatuses.persons[p.id];

          if (!status) return;

          const personIndex = extractEntityIndex(p.id);
          const remark = entityRemarks.persons[p.id];

          if (status === "APPROVED") {
            personTasks.push(() =>
              axios.put(
                `${AGENT_API}/vendor-pass/${vendorPassId}/approve-person/${personIndex}`,
                {},
                { headers },
              ),
            );
          } else if (status === "REVERTED") {
            personTasks.push(() =>
              axios.put(
                `${AGENT_API}/vendor-pass/${vendorPassId}/revert-person/${personIndex}`,
                { revertReason: remark },
                { headers },
              ),
            );
          } else {
            personTasks.push(() =>
              axios.put(
                `${AGENT_API}/vendor-pass/${vendorPassId}/reject-person/${personIndex}`,
                { rejectedReason: remark },
                { headers },
              ),
            );
          }
        });

        // BUILD VEHICLE PROMISES
        const vehicleTasks = [];

        vehicles.forEach((v) => {
          const status = entityStatuses.vehicles[v.id];

          if (!status) return;

          const vehicleIndex = extractEntityIndex(v.id);
          const remark = entityRemarks.vehicles[v.id];

          if (status === "APPROVED") {
            vehicleTasks.push(() =>
              axios.put(
                `${AGENT_API}/vendor-pass/${vendorPassId}/approve-vehicle/${vehicleIndex}`,
                {},
                { headers },
              ),
            );
          } else if (status === "REVERTED") {
            vehicleTasks.push(() =>
              axios.put(
                `${AGENT_API}/vendor-pass/${vendorPassId}/revert-vehicle/${vehicleIndex}`,
                { revertReason: remark },
                { headers },
              ),
            );
          } else {
            vehicleTasks.push(() =>
              axios.put(
                `${AGENT_API}/vendor-pass/${vendorPassId}/reject-vehicle/${vehicleIndex}`,
                { rejectedReason: remark },
                { headers },
              ),
            );
          }
        });

        // EXECUTE EXISTING VENDOR FLOW
        const allTasks = [...personTasks, ...vehicleTasks];

        for (const task of allTasks) {
          await task();
        }

        await axios.put(
          `${AGENT_API}/vendor-pass/${vendorPassId}/complete-review`,
          {},
          { headers },
        );
      } else if (
        !isVendorPass &&
        !isNewVendorOilJettyWorkflow &&
        (hasEssentialPerson ||
          hasEssentialVehicle ||
          Boolean(selectedRequest?.conversionWorkflowState) ||
          String(selectedRequest?.workflowState || "").toUpperCase().endsWith("_ESSENTIAL") ||
          isDepartmental)
      ) {
        /*
         * UNIFIED DEPARTMENTAL / ESSENTIAL / CONVERSION REVIEW FLOW
         * Handles both persons and vehicles consistently across all departments:
         * Civil, Mechanical, CISF, Pass Section, Marine.
         */
        const assignedPersons = persons.filter((p) => canUserVerifyPerson(p));
        const assignedVehicles = vehicles.filter((v) => canUserVerifyVehicle(v));

        const unverifiedP = assignedPersons.filter((p) => !entityStatuses.persons[p.id]);
        const unverifiedV = assignedVehicles.filter((v) => !entityStatuses.vehicles[v.id]);

        if (unverifiedP.length > 0 || unverifiedV.length > 0) {
          toast.warning("Incomplete Verification", {
            description: "Please record a decision (Approve/Reject/Revert) for all assigned entities before submitting.",
          });
          setIsSubmitting(false);
          return;
        }

        const reviewPromises = [];

        assignedPersons.forEach((p) => {
          const status = entityStatuses.persons[p.id];
          if (!status) return;

          const pState = String(p?.essentialWorkflowState || "").trim().toUpperCase();
          const isEssentialPerson =
            pState.endsWith("_PERSON_ESSENTIAL") ||
            pState.endsWith("_ESSENTIAL") ||
            Boolean(p?.conversionWorkflowState) ||
            (p?.essentialDepartmentId !== null && p?.essentialDepartmentId !== undefined);

          if (isEssentialPerson) {
            reviewPromises.push(
              axios.put(
                `${AGENT_API}/pass-request/essential-oil-dock/person-action`,
                {
                  personId: p.id,
                  decision: String(status).trim().toUpperCase(),
                  remarks: entityRemarks.persons[p.id] || null,
                },
                { headers },
              ),
            );
          } else {
            const remark = entityRemarks.persons[p.id];
            const payload = {
              personId: p.id,
              decision:
                status === "APPROVED"
                  ? "approve-person"
                  : status === "REVERTED"
                    ? "revert-person"
                    : "reject-person",
            };
            if (status === "REJECTED") payload.rejectedReason = remark;
            else if (status === "REVERTED") payload.revertReason = remark;
            reviewPromises.push(
              axios.patch(
                `${ADMIN_API}/pass-request/agent-pass-request-action`,
                payload,
                { headers },
              ),
            );
          }
        });

        assignedVehicles.forEach((v) => {
          const status = entityStatuses.vehicles[v.id];
          if (!status) return;

          const vState = String(v?.essentialWorkflowState || "").trim().toUpperCase();
          const isEssentialVehicle =
            vState.endsWith("_ESSENTIAL") ||
            Boolean(v?.conversionWorkflowState) ||
            (v?.essentialDepartmentId !== null && v?.essentialDepartmentId !== undefined);

          if (isEssentialVehicle) {
            reviewPromises.push(
              axios.put(
                `${AGENT_API}/pass-request/essential-oil-dock/vehicle-action`,
                {
                  vehicleId: v.id,
                  decision: String(status).trim().toUpperCase(),
                  remarks: entityRemarks.vehicles[v.id] || null,
                },
                { headers },
              ),
            );
          } else {
            const remark = entityRemarks.vehicles[v.id];
            const payload = {
              vehicleId: v.id,
              decision:
                status === "APPROVED"
                  ? "approve-vehicle"
                  : status === "REVERTED"
                    ? "revert-vehicle"
                    : "reject-vehicle",
            };
            if (status === "REJECTED") payload.rejectedReason = remark;
            else if (status === "REVERTED") payload.revertReason = remark;
            reviewPromises.push(
              axios.patch(
                `${ADMIN_API}/pass-request/agent-pass-request-action`,
                payload,
                { headers },
              ),
            );
          }
        });

        if (reviewPromises.length === 0) {
          throw new Error("No actions prepared for entities assigned to your role.");
        }

        await Promise.all(reviewPromises);

        reviewStatus = "PROCESSED";
        responseMessage = "Departmental review processed successfully.";
      } else {
        const actionUrl = `${ADMIN_API}/pass-request/agent-pass-request-action`;

        // BUILD PERSON PAYLOADS
        const personTasks = [];

        persons.forEach((p) => {
          const status = entityStatuses.persons[p.id];

          if (!status) return;

          const remark = entityRemarks.persons[p.id];

          const payload = {
            personId: p.id,
            decision:
              status === "APPROVED"
                ? "approve-person"
                : status === "REVERTED"
                  ? "revert-person"
                  : "reject-person",
          };

          if (status === "REJECTED") {
            payload.rejectedReason = remark;
          } else if (status === "REVERTED") {
            payload.revertReason = remark;
          }

          personTasks.push(() => axios.patch(actionUrl, payload, { headers }));
        });

        // BUILD VEHICLE PAYLOADS
        const vehicleTasks = [];

        vehicles.forEach((v) => {
          const status = entityStatuses.vehicles[v.id];

          if (!status) return;

          const remark = entityRemarks.vehicles[v.id];

          const payload = {
            vehicleId: v.id,
            decision:
              status === "APPROVED"
                ? "approve-vehicle"
                : status === "REVERTED"
                  ? "revert-vehicle"
                  : "reject-vehicle",
          };

          if (status === "REJECTED") {
            payload.rejectedReason = remark;
          } else if (status === "REVERTED") {
            payload.revertReason = remark;
          }

          vehicleTasks.push(() => axios.patch(actionUrl, payload, { headers }));
        });

        // EXECUTE EXISTING NORMAL FLOW
        const allTasks = [...personTasks, ...vehicleTasks];

        for (const task of allTasks) {
          await task();
        }

        // COMPLETE REVIEW
        const finalPayload = {
          passRequestId: selectedRequest.id,
          decision: "complete-review",
        };

        const completeResponse = await axios.patch(actionUrl, finalPayload, {
          headers,
        });

        reviewStatus = completeResponse.data?.data?.reviewStatus;

        responseMessage = completeResponse.data?.data?.message;
        // The pass reached COMPLETED and its permit was shared with iPortman;
        // show the approver whether that worked.
        if (completeResponse.data?.permitShare) {
          setPermitShare({
            passRequestId: selectedRequest.id,
            referenceNo: selectedRequest.referenceNo,
            result: completeResponse.data.permitShare,
          });
        }
      }

      // ------------------------------------------------------------
      // 5. SUCCESS
      // ------------------------------------------------------------
      if (reviewStatus === "REVERTED") {
        toast.success("Review Saved with Reverted Entities", {
          id: loadingToastId,
          description:
            responseMessage ||
            "Pass request has been reverted to the applicant for corrections.",
        });
      } else {
        toast.success("Review Submitted", {
          id: loadingToastId,
          description:
            responseMessage || "Pass Request review processed successfully.",
        });
      }

      setIsModalOpen(false);

      // Refresh existing table
      fetchPassRequests();
    } catch (error) {
      console.error("Submission error:", error);

      toast.error("Submission Failed", {
        id: loadingToastId,
        description:
          error.response?.data?.message ||
          "Failed to submit complete review to backend.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const openReviewModal = async (pass, viewOnly = false) => {
    if (!viewOnly) {
      const lockType = pass.originType === "VENDOR" ? "vendor-pass" : "pass";
      const lockRes = await acquireLock(pass.id, lockType);
      if (!lockRes.success) {
        toast.error("Application In-Use", {
          description: lockRes.message,
        });
        return;
      }
    }

    setSelectedRequest(pass);

    if (!viewOnly) {
      // Pre-populate entity statuses from DB for already-decided entities
      // Only pending/reverted entities should need fresh review
      const initialPersonStatuses = {};
      const initialPersonRemarks = {};
      const initialVehicleStatuses = {};
      const initialVehicleRemarks = {};

      (pass.persons || []).forEach((p) => {
        const isVendorOilJetty =
          pass.originType === "VENDOR" && Boolean(pass.isOilDock);

        if (isVendorOilJetty) {
          // Do not create a new decision for an already processed Vendor person.
          // Only pending/reverted entities are actionable.
          return;
        }

        if (p.conversionWorkflowState) {
          if (p.conversionStatus === "APPROVED") {
            initialPersonStatuses[p.id] = "APPROVED";
          } else if (p.conversionStatus === "REJECTED") {
            initialPersonStatuses[p.id] = "REJECTED";
            initialPersonRemarks[p.id] = p.rejectedReason || "";
          }
          // Pending conversion request — leave empty for fresh review!
        } else if (p.status === "approved") {
          initialPersonStatuses[p.id] = "APPROVED";
        } else if (p.status === "rejected") {
          initialPersonStatuses[p.id] = "REJECTED";
          initialPersonRemarks[p.id] = p.rejectedReason || "";
        }
      });

      (pass.vehicles || []).forEach((v) => {
        if (v.conversionWorkflowState) {
          if (v.conversionStatus === "APPROVED") {
            initialVehicleStatuses[v.id] = "APPROVED";
          } else if (v.conversionStatus === "REJECTED") {
            initialVehicleStatuses[v.id] = "REJECTED";
            initialVehicleRemarks[v.id] = v.rejectedReason || "";
          }
          // Pending conversion request — leave empty for review!
        } else if (
          currentUser?.role === "Safety Officer" ||
          (currentUser?.role || "").toLowerCase() === "safety officer"
        ) {
          if (v.twistLockCertified === true) {
            initialVehicleStatuses[v.id] = "APPROVED";
          } else if (v.status === "rejected") {
            initialVehicleStatuses[v.id] = "REJECTED";
            initialVehicleRemarks[v.id] = v.rejectedReason || "";
          }
        } else if (v.status === "approved") {
          initialVehicleStatuses[v.id] = "APPROVED";
        } else if (v.status === "rejected") {
          initialVehicleStatuses[v.id] = "REJECTED";
          initialVehicleRemarks[v.id] = v.rejectedReason || "";
        }
      });

      setEntityStatuses({
        persons: initialPersonStatuses,
        vehicles: initialVehicleStatuses,
      });
      setEntityRemarks({
        persons: initialPersonRemarks,
        vehicles: initialVehicleRemarks,
      });
    }

    setIsViewMode(viewOnly);
    setIsModalOpen(true);
  };

  // --- SERVER-SIDE PAGINATION: Data comes pre-filtered from the API ---
  // Use globalCounts for stat cards (always the full DB counts)
  // Use requests directly as filteredData (already paginated + filtered by server)
  const filteredData = requests;

  const handleCardClick = (tab, filter) => {
    setActiveTab(tab);
    setCardFilter(filter);
    setSearchInput("");
    setCurrentPage(1);
  };

  const isVendorOilJettyWorkflow = (request) => {
    return (
      request?.originType === "VENDOR" &&
      Boolean(request?.isOilDock) &&
      String(request?.workflowState || "")
        .trim()
        .toUpperCase()
        .startsWith("PENDING_VENDOR_")
    );
  };

  return (
    <div className="w-full max-w-7xl mx-auto flex flex-col gap-5 font-sans relative">
      {/* ── Stat cards ── */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 lg:gap-4 shrink-0">
        {/* Total */}
        <div
          onClick={() => handleCardClick("pending", "ALL")}
          className="bg-white dark:bg-[#1e293b] rounded-3xl p-4 sm:p-5 border border-slate-100 dark:border-white/5 shadow-[0_8px_30px_rgb(0,0,0,0.04),0_1px_3px_rgba(0,0,0,0.02)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.25)] hover:-translate-y-1 hover:scale-[1.01] hover:shadow-[0_20px_40px_-5px_rgba(0,0,0,0.08),0_8px_20px_-6px_rgba(0,0,0,0.04)] dark:hover:shadow-[0_30px_60px_-10px_rgba(0,0,0,0.5)] transition-all duration-300 ease-in-out cursor-pointer flex flex-col gap-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
              Total Passes
            </span>
            <span className="flex items-center justify-center h-8 w-8 rounded-xl bg-slate-100 dark:bg-slate-800">
              <Users
                className="h-4 w-4 text-slate-600 dark:text-slate-300"
                strokeWidth={2.5}
              />
            </span>
          </div>
          <p className="text-3xl font-extrabold text-[#0a1e4d] dark:text-stone-100 tabular-nums">
            {globalCounts.total}
          </p>
        </div>

        {/* Pending */}
        <div
          onClick={() => handleCardClick("pending", "ALL")}
          className="bg-white dark:bg-[#1e293b] rounded-3xl p-4 sm:p-5 border border-slate-100 dark:border-white/5 shadow-[0_8px_30px_rgb(0,0,0,0.04),0_1px_3px_rgba(0,0,0,0.02)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.25)] hover:-translate-y-1 hover:scale-[1.01] hover:shadow-[0_20px_40px_-5px_rgba(0,0,0,0.08),0_8px_20px_-6px_rgba(0,0,0,0.04)] dark:hover:shadow-[0_30px_60px_-10px_rgba(0,0,0,0.5)] transition-all duration-300 ease-in-out cursor-pointer flex flex-col gap-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400 uppercase tracking-widest">
              Pending
            </span>
            <span className="flex items-center justify-center h-8 w-8 rounded-xl bg-amber-50 dark:bg-amber-500/10">
              <Clock
                className="h-4 w-4 text-amber-600 dark:text-amber-400"
                strokeWidth={2.5}
              />
            </span>
          </div>
          <p className="text-3xl font-extrabold text-amber-600 dark:text-amber-300 tabular-nums">
            {globalCounts.pending}
          </p>
        </div>

        {/* Processed */}
        <div
          onClick={() => handleCardClick("processed", "ALL")}
          className="col-span-2 sm:col-span-1 bg-white dark:bg-[#1e293b] rounded-3xl p-4 sm:p-5 border border-slate-100 dark:border-white/5 shadow-[0_8px_30px_rgb(0,0,0,0.04),0_1px_3px_rgba(0,0,0,0.02)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.25)] hover:-translate-y-1 hover:scale-[1.01] hover:shadow-[0_20px_40px_-5px_rgba(0,0,0,0.08),0_8px_20px_-6px_rgba(0,0,0,0.04)] dark:hover:shadow-[0_30px_60px_-10px_rgba(0,0,0,0.5)] transition-all duration-300 ease-in-out cursor-pointer flex flex-col gap-2"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">
              Processed
            </span>
            <span className="flex items-center justify-center h-8 w-8 rounded-xl bg-emerald-50 dark:bg-emerald-500/10">
              <CheckCircle2
                className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                strokeWidth={2.5}
              />
            </span>
          </div>
          <p className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-300 tabular-nums">
            {globalCounts.processed}
          </p>
        </div>
      </div>

      {/* ── Page header ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-[#0a1e4d] dark:text-stone-100 tracking-tight flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-[#ff6b00]" strokeWidth={2.5} />
            Pass Approvals
          </h2>
          <p className="text-sm text-slate-500 dark:text-stone-400 mt-0.5">
            Review and authorize personnel and vehicle entry passes
          </p>
        </div>
        <button
          onClick={fetchPassRequests}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0a1e4d] hover:bg-blue-900 text-white text-sm font-bold shadow hover:opacity-90 active:scale-95 transition-all"
        >
          <RefreshCw className="h-4 w-4" strokeWidth={2.5} />
          Refresh
        </button>
      </div>

      {/* ── Tabs ── */}
      <div className="flex gap-2 border-b border-slate-200 dark:border-slate-700/50 pb-0">
        {[
          {
            id: "pending",
            label: "Pending Approvals",
            count: globalCounts.pending,
          },
          {
            id: "processed",
            label: "Processed Passes",
            count: globalCounts.processed,
          },
          ...(currentUser?.role === "Approval" &&
            Number(currentUser?.departmentId) === 9
            ? [
              {
                id: "pass_updates",
                label: "Pass Updates",
                count: passUpdatesCount,
              },
            ]
            : []),
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => {
              setActiveTab(tab.id);
              setCardFilter("ALL");
              setSearchInput("");
              setProcessedByMe(false);
              setCurrentPage(1);
            }}
            className={`relative px-5 py-2.5 text-sm font-bold rounded-t-xl transition-all ${activeTab === tab.id
                ? "bg-[#0a1e4d] text-white shadow"
                : "text-slate-500 hover:text-[#0a1e4d] hover:bg-slate-100"
              }`}
          >
            {tab.label}
            <span
              className={`ml-2 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold ${activeTab === tab.id
                  ? "bg-white/20 text-white"
                  : "bg-slate-200 text-slate-600"
                }`}
            >
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* ── Table card ── */}
      <div className="bg-white dark:bg-[#1e293b] rounded-2xl ring-1 ring-slate-200/60 dark:ring-white/5 shadow-xl overflow-hidden">
        {/* Table toolbar */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 dark:border-slate-700/50 bg-slate-50/60 dark:bg-slate-800/30">
          <h3 className="font-bold text-slate-800 dark:text-stone-100 uppercase text-xs tracking-widest flex items-center gap-2">
            {activeTab === "pending" ? (
              <>
                <ShieldAlert className="h-4 w-4 text-[#ff6b00]" /> Awaiting
                Review
              </>
            ) : (
              <>
                <History className="h-4 w-4 text-emerald-500" /> Processed
                Passes
              </>
            )}
          </h3>

          <div className="flex flex-col sm:flex-row w-full md:w-auto gap-3 items-center">
            {activeTab === "processed" && (
              <label className="flex items-center gap-2 px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors select-none">
                <input
                  type="checkbox"
                  id="processed-by-me-filter"
                  checked={processedByMe}
                  onChange={(e) => {
                    setProcessedByMe(e.target.checked);
                    setCurrentPage(1);
                  }}
                  className="rounded border-slate-300 text-slate-900 focus:ring-slate-900 h-4 w-4 cursor-pointer"
                />
                <span>Processed By Me</span>
              </label>
            )}

            <div className="relative w-full md:w-auto">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value)}
                className="w-full md:w-auto pl-9 pr-8 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-medium text-slate-600 dark:text-slate-300 focus:outline-none focus:border-[#ff6b00] appearance-none cursor-pointer"
              >
                <option value="DATE_DESC">Newest First</option>
                <option value="DATE_ASC">Oldest First</option>
                <option value="EXPIRY_SOON">Expiring Soon</option>
              </select>
            </div>

            <div className="relative w-full md:w-72">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search Ref ID, Name, Reg No..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
                className="w-full pl-9 pr-10 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:border-[#ff6b00]"
              />
              {searchInput && (
                <button
                  onClick={() => setSearchInput("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500 transition-colors"
                  title="Clear Search"
                >
                  <XCircle className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-800/20 border-b border-slate-100 dark:border-slate-700/40">
                {(activeTab === "pass_updates"
                  ? [
                    "Pass No.",
                    "Person Name",
                    "Company",
                    "Old Vehicle No.",
                    "New Vehicle No.",
                    "Requested On",
                    "Status",
                    "Actions",
                  ]
                  : activeTab === "processed"
                    ? [
                      "Ref No",
                      "Company Details",
                      "Entities Included",
                      "Applied On",
                      "Approved By",
                      "Status",
                    ]
                    : [
                      "Ref No",
                      "Company Details",
                      "Entities Included",
                      "Applied On",
                      "Status",
                    ]
                ).map((h) => {
                  const vis =
                    h === "Entities Included"
                      ? "hidden sm:table-cell"
                      : h === "Applied On"
                        ? "hidden md:table-cell"
                        : h === "Approved By"
                          ? "hidden lg:table-cell"
                          : "";
                  return (
                    <th
                      key={h}
                      className={`px-4 sm:px-6 py-4 text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider ${h === "Status" ? "text-center" : ""
                        } ${vis}`}
                    >
                      {h}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-700/30">
              {activeTab === "pass_updates" ? (
                twoWheelerRequests.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-16 text-center text-slate-500"
                    >
                      <Search className="h-10 w-10 mx-auto text-slate-200 mb-3" />
                      <p className="text-sm font-medium">
                        No two-wheeler update requests found.
                      </p>
                    </td>
                  </tr>
                ) : (
                  twoWheelerRequests.map((req, idx) => (
                    <tr
                      key={`tw-${req.id || idx}-${idx}`}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 sm:px-6 py-4 text-sm font-bold font-mono text-[#0a1e4d]">
                        {req.personPassNo ||
                          `REQ-${req.passRequestId || req.id}`}
                      </td>
                      <td className="px-4 sm:px-6 py-4 text-sm font-bold text-slate-800">
                        {req.personName || "—"}
                      </td>
                      <td className="px-4 sm:px-6 py-4 text-sm text-slate-600">
                        {req.companyName || "—"}
                      </td>
                      <td className="px-4 sm:px-6 py-4 text-sm font-mono text-slate-500">
                        {req.oldVehicleNo || "N/A"}
                      </td>
                      <td className="px-4 sm:px-6 py-4 text-sm font-mono font-bold text-emerald-600">
                        {req.newVehicleNo}
                      </td>
                      <td className="px-4 sm:px-6 py-4 text-sm text-slate-500">
                        {new Date(req.createdAt).toLocaleDateString("en-GB")}
                      </td>
                      <td className="px-4 sm:px-6 py-4 text-center">
                        <span
                          className={`px-2.5 py-1 rounded-full text-xs font-bold ${req.status === "APPROVED" ? "bg-emerald-100 text-emerald-700" : req.status === "REJECTED" ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-700"}`}
                        >
                          {req.status}
                        </span>
                      </td>
                      <td className="px-4 sm:px-6 py-4 text-center">
                        {req.status === "PENDING" ? (
                          <div className="flex items-center justify-center gap-2">
                            <button
                              onClick={() => handleApproveTwoWheeler(req.id)}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
                            >
                              Approve
                            </button>
                            <button
                              onClick={() =>
                                setRejectModal({
                                  isOpen: true,
                                  requestId: req.id,
                                  reason: "",
                                })
                              }
                              className="px-3 py-1 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
                            >
                              Reject
                            </button>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  ))
                )
              ) : loading ? (
                <tr>
                  <td
                    colSpan={activeTab === "processed" ? 6 : 5}
                    className="py-16 text-center text-slate-500"
                  >
                    <Loader2 className="h-10 w-10 mx-auto text-slate-300 mb-3 animate-spin" />
                    <p className="text-sm font-medium">Loading requests...</p>
                  </td>
                </tr>
              ) : filteredData.length === 0 ? (
                <tr>
                  <td
                    colSpan={activeTab === "processed" ? 6 : 5}
                    className="py-16 text-center text-slate-500"
                  >
                    <Search className="h-10 w-10 mx-auto text-slate-200 mb-3" />
                    <p className="text-sm font-medium">
                      No records found for the current filter/search.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredData.map((pass, index) => {
                  const statusColors = {
                    approved:
                      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20",
                    processed:
                      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20",
                    reverted:
                      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20",
                    rejected:
                      "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-300 dark:border-red-500/20",
                  };
                  const statusKey = (pass.status || "").toLowerCase();
                  const statusClass =
                    statusColors[statusKey] ||
                    "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-500/20";

                  const lockType =
                    pass.originType === "VENDOR" ? "vendor-pass" : "pass";
                  const lock = activeLocks[lockType]?.find(
                    (l) => String(l.applicationId) === String(pass.id),
                  );
                  const isLocked = !!lock;
                  const catInfo = getPassRequestCategory(pass);

                  const rowClass = isLocked
                    ? `bg-amber-50/70 hover:bg-amber-100/70 dark:bg-amber-950/20 dark:hover:bg-amber-950/30 transition-colors cursor-pointer group ${catInfo.borderAccent}`
                    : `hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer group ${catInfo.borderAccent}`;

                  return (
                    <tr
                      key={`pass-${pass.originType || "NORMAL"}-${pass.id}-${index}`}
                      onClick={() =>
                        openReviewModal(pass, activeTab === "processed")
                      }
                      className={rowClass}
                    >
                      <td className="px-4 sm:px-6 py-4 text-sm font-bold text-[#0a1e4d] dark:text-stone-200 font-mono">
                        {pass.referenceNo || `REQ-${pass.id}`}
                      </td>
                      <td className="px-4 sm:px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-amber-300 to-orange-400 dark:from-amber-400 dark:to-orange-500 flex items-center justify-center font-bold text-sm text-white shadow-sm shrink-0">
                            {(pass.entityName || pass.companyName || "?")
                              .charAt(0)
                              .toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className="text-sm font-bold text-slate-800 dark:text-stone-100 truncate">
                              {pass.entityName || pass.companyName || "—"}
                            </div>
                            <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                              {pass.email || pass.companyEmail || "—"}
                            </div>
                            {/* Compact meta shown only on mobile where columns are hidden */}
                            <div className="sm:hidden mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                              <span className="text-blue-700 dark:text-blue-300 font-semibold">
                                {pass.persons?.length || 0}P ·{" "}
                                {pass.vehicles?.length || 0}V
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold border ${catInfo.badgeClass}`}
                              >
                                {catInfo.label}
                              </span>
                              <span>
                                {new Date(
                                  pass.submittedAt || pass.createdAt,
                                ).toLocaleDateString("en-GB")}
                              </span>
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 sm:px-6 py-4 hidden sm:table-cell">
                        <div className="flex flex-col gap-1 items-start">
                          <span className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 px-2.5 py-0.5 rounded-full text-[11px] font-bold border border-slate-200 dark:border-slate-700">
                            {pass.persons?.length || 0} Persons |{" "}
                            {pass.vehicles?.length || 0} Vehicles
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${catInfo.badgeClass}`}
                          >
                            {catInfo.label}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 sm:px-6 py-4 text-sm text-slate-500 dark:text-slate-400 hidden md:table-cell">
                        {new Date(
                          pass.submittedAt || pass.createdAt,
                        ).toLocaleDateString("en-GB")}
                      </td>
                      {activeTab === "processed" && (
                        <td className="px-4 sm:px-6 py-4 text-sm font-semibold text-slate-600 dark:text-slate-300 hidden lg:table-cell">
                          {pass.approvedBy || pass.approvedByName || "—"}
                        </td>
                      )}
                      <td className="px-4 sm:px-6 py-4 text-center">
                        <div className="flex flex-col items-center gap-1">
                          {(() => {
                            const rawStatus = String(pass.status || "").toLowerCase();
                            let label = "PENDING";
                            let badgeStyle = "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-500/20";

                            if (activeTab === "processed") {
                              if (rawStatus === "rejected") {
                                label = "REJECTED";
                                badgeStyle = "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-300 dark:border-red-500/20";
                              } else if (rawStatus === "reverted") {
                                label = "REVERTED";
                                badgeStyle = "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20";
                              } else if (["approved", "completed", "issued"].includes(rawStatus)) {
                                label = "COMPLETED";
                                badgeStyle = "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20";
                              } else {
                                label = "PROCESSED";
                                badgeStyle = "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-500/10 dark:text-emerald-300 dark:border-emerald-500/20";
                              }
                            } else {
                              if (rawStatus === "reverted") {
                                label = "REVERTED";
                                badgeStyle = "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/10 dark:text-amber-300 dark:border-amber-500/20";
                              } else if (rawStatus === "rejected") {
                                label = "REJECTED";
                                badgeStyle = "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/10 dark:text-red-300 dark:border-red-500/20";
                              } else {
                                label = "PENDING";
                                badgeStyle = "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/10 dark:text-blue-300 dark:border-blue-500/20";
                              }
                            }

                            return (
                              <span
                                className={`px-3 py-1 rounded-full text-[11px] font-bold border ${badgeStyle}`}
                              >
                                {label}
                              </span>
                            );
                          })()}
                          {isLocked && (
                            <span className="text-[9px] text-amber-600 dark:text-amber-400 font-bold bg-amber-100 dark:bg-amber-950/40 px-1.5 py-0.5 rounded border border-amber-200 dark:border-amber-900 animate-pulse">
                              IN-USE BY {lock.userName.toUpperCase()}
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* ── Pagination Bar ── */}
        <div className="px-5 pb-4">
          <PaginationBar
            currentPage={paginationMeta.currentPage || currentPage}
            totalPages={paginationMeta.totalPages || 1}
            totalRecords={paginationMeta.totalRecords || 0}
            pageSize={paginationMeta.pageSize || pageSize}
            onPageChange={(page) => setCurrentPage(page)}
            onPageSizeChange={(limit) => {
              setPageSize(limit);
              setCurrentPage(1);
            }}
            loading={loading}
          />
        </div>
      </div>

      {/* ============================================================== */}
      {/* MAIN REQUEST VERIFICATION MODAL WITH PROFILE INTEGRATION */}
      {/* ============================================================== */}
      {isModalOpen && selectedRequest && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in zoom-in-95 duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl flex flex-col max-h-[90vh] overflow-hidden border border-slate-200">
            <div className="flex justify-between items-center gap-2 px-4 sm:px-6 py-4 bg-[#0a1e4d] text-white">
              <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                <ShieldCheck className="h-5 w-5 sm:h-6 sm:w-6 text-orange-500 shrink-0" />
                <h2 className="text-base sm:text-xl font-bold tracking-wide truncate">
                  {isViewMode ? "View Processed Pass" : "Review Submissions"}:{" "}
                  {selectedRequest.referenceNo || `REQ-${selectedRequest.id}`}
                </h2>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-white/70 hover:text-white p-2 shrink-0"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto flex-1 bg-slate-50 space-y-6">
              {/* COMPANY PROFILE SUMMARY */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 mb-4 border-b border-slate-100 pb-4">
                  <div className="flex items-center gap-4">
                    <div className="h-12 w-12 bg-blue-50 rounded-full flex items-center justify-center">
                      <Building2 className="h-6 w-6 text-blue-600" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                        Requesting Agency Profile
                      </h4>
                      <p className="text-lg font-bold text-[#0a1e4d]">
                        {selectedRequest.entityName || "NA"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    {(() => {
                      const reqPath =
                        selectedRequest.requisitionLetterFilePath ||
                        selectedRequest.conversionRequisitionFilePath ||
                        (selectedRequest.vehicles || []).find(
                          (v) =>
                            v.conversionRequisitionFilePath ||
                            v.requisitionLetterPath,
                        )?.conversionRequisitionFilePath ||
                        (selectedRequest.vehicles || []).find(
                          (v) =>
                            v.conversionRequisitionFilePath ||
                            v.requisitionLetterPath,
                        )?.requisitionLetterPath ||
                        (selectedRequest.persons || []).find(
                          (p) =>
                            p.conversionRequisitionFilePath ||
                            p.requisitionLetterPath,
                        )?.conversionRequisitionFilePath ||
                        (selectedRequest.persons || []).find(
                          (p) =>
                            p.conversionRequisitionFilePath ||
                            p.requisitionLetterPath,
                        )?.requisitionLetterPath ||
                        selectedRequest.requisitionLetterFileName;

                      if (!reqPath) return null;

                      return (
                        <button
                          onClick={() =>
                            handleViewDoc(
                              selectedRequest.id,
                              "passRequisitionLetter",
                              reqPath,
                            )
                          }
                          className="bg-blue-50 text-blue-700 border border-blue-200 px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 hover:bg-blue-100 transition-colors shadow-sm"
                        >
                          <FileText className="h-4 w-4 text-blue-600" /> View
                          Requisition Letter
                        </button>
                      );
                    })()}
                    {(selectedRequest.authLetterFilePath ||
                      selectedRequest.workOrderFilePath ||
                      selectedRequest.authLetterFileName) && (
                        <button
                          onClick={() =>
                            handleViewDoc(
                              selectedRequest.id,
                              "authLetter",
                              selectedRequest.authLetterFilePath ||
                              selectedRequest.workOrderFilePath ||
                              selectedRequest.authLetterFileName,
                            )
                          }
                          className="bg-orange-50 text-orange-700 border border-orange-200 px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-2 hover:bg-orange-100 transition-colors shadow-sm"
                        >
                          <FileCheck2 className="h-4 w-4 text-orange-600" /> View
                          Licence / Work Order / Contract
                        </button>
                      )}
                  </div>
                </div>

                {/* {companyProfile ? ( */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="flex items-center gap-2">
                    <Phone className="h-4 w-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-700">
                      {selectedRequest.mobileNo || "N/A"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail className="h-4 w-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-700 truncate">
                      {selectedRequest.email || "N/A"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-700">
                      GST: {selectedRequest.gstinNumber || "N/A"}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <CreditCard className="h-4 w-4 text-slate-400" />
                    <span className="text-sm font-medium text-slate-700">
                      PAN: {selectedRequest.panNumber || "N/A"}
                    </span>
                  </div>
                </div>
                {/* ) : (
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    <Loader2 className="h-4 w-4 animate-spin" /> Loading full
                    company profile data...
                  </div>
                )} */}
              </div>

              {/* PERSONNEL REVIEW LIST */}
              {selectedRequest.persons &&
                selectedRequest.persons.filter(isPersonRelevantToUser).length >
                  0 && (
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-5 py-3 bg-slate-100 border-b border-slate-200 flex justify-between items-center">
                      <h4 className="text-xs font-black text-[#0a1e4d] uppercase tracking-widest flex items-center gap-2">
                        <Users className="h-4 w-4" /> Personnel Validation Queue
                      </h4>
                    </div>
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                          <th className="p-3 font-semibold text-slate-600 uppercase text-xs">
                            Pass No
                          </th>
                          <th className="p-3 font-semibold text-slate-600 uppercase text-xs">
                            Name
                          </th>
                          <th className="p-3 font-semibold text-slate-600 uppercase text-xs">
                            Pass Type
                          </th>
                          <th className="p-3 font-semibold text-slate-600 uppercase text-xs">
                            Aadhar / ID
                          </th>
                          <th className="p-3 font-semibold text-slate-600 uppercase text-xs text-right">
                            Action / Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedRequest.persons
                          .filter(
                            (p) =>
                              isPersonRelevantToUser(p) &&
                              (isViewMode ||
                                !isVendorOilJettyWorkflowRequest(
                                  selectedRequest,
                                ) ||
                                canUserVerifyPerson(p)),
                          )
                          .map((p, idx) => (
                            <tr
                              key={`person-${p.id || idx}-${idx}`}
                              onClick={() => {
                                if (
                                  isViewMode ||
                                  p.status === "pending" ||
                                  p.status === "reverted" ||
                                  (p.conversionWorkflowState &&
                                    (!p.conversionStatus ||
                                      p.conversionStatus === "PENDING" ||
                                      p.conversionStatus === "REVERTED"))
                                ) {
                                  setEntityModal({
                                    isOpen: true,
                                    data: p,
                                    type: "person",
                                  });

                                  setCurrentRemark(
                                    entityRemarks.persons[p.id] ||
                                    p.revertReason ||
                                    p.rejectedReason ||
                                    "",
                                  );
                                }
                              }}
                              className={`transition-all hover:shadow-sm ${isViewMode ||
                                  p.status === "pending" ||
                                  p.status === "reverted" ||
                                  (p.conversionWorkflowState &&
                                    (!p.conversionStatus ||
                                      p.conversionStatus === "PENDING" ||
                                      p.conversionStatus === "REVERTED"))
                                  ? "hover:bg-slate-50 cursor-pointer"
                                  : "bg-slate-50/50 cursor-default"
                                }`}
                            >
                              <td className="p-3 text-slate-800 font-mono font-bold text-xs">
                                {p.personPassNo || "-"}
                              </td>
                              <td className="p-3 font-bold text-[#0a1e4d]">
                                <div>{p.name}</div>
                                {(p.conversionWorkflowState ||
                                  p.isConvertedToEssential ||
                                  Boolean(p.essentialWorkflowState) ||
                                  (p.essentialDepartmentId !== null && p.essentialDepartmentId !== undefined) ||
                                  p.isEssential ||
                                  (p.concernDepartmentId != null && isOilDockArea(p.accessAreaId || p.accessArea)) ||
                                  isOilDockArea(p.accessAreaId || p.accessArea)) && (
                                  <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded text-[9px] font-extrabold border bg-amber-50 text-amber-800 border-amber-300">
                                    ⚡ Essential Pass
                                  </span>
                                )}
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {(() => {
                                    /*
                                     * ============================================================
                                     * NEW VENDOR PERSON OIL-JETTY FLOW
                                     *
                                     * Civil / Mechanical -> Pass Section
                                     * Traffic             -> Pass Section directly
                                     *
                                     * IMPORTANT:
                                     * This is NOT the old Essential Person workflow.
                                     * Therefore:
                                     * - NO Fire Safety
                                     * - NO Dy. Conservator
                                     * - NO CISF
                                     * ============================================================
                                     */
                                    const isVendorPerson =
                                      isVendorOilJettyPersonWorkflowRequest(
                                        selectedRequest,
                                      );

                                    if (isVendorPerson) {
                                      const workflowState = String(
                                        p?.workflowState || "",
                                      )
                                        .trim()
                                        .toUpperCase();

                                      const personDepartmentId = Number(
                                        p?.concernDepartmentId,
                                      );

                                      const roleNorm = String(userRole || currentUser?.role || "").trim().toLowerCase();
                                      const deptNum = Number(currentUser?.departmentId || currentUser?.deptId || 0);

                                      const isCivilApprover = deptNum === 3 && (roleNorm === "approval" || !roleNorm);
                                      const isMechApprover = deptNum === 4 && (roleNorm === "approval" || !roleNorm);
                                      const isPassSectionApprover = deptNum === 9 && (roleNorm === "approval" || !roleNorm);

                                      const civilDone =
                                        personDepartmentId === 3 &&
                                        ([
                                          "PENDING_VENDOR_PERSON_TRAFFIC",
                                          "COMPLETED",
                                          "APPROVED",
                                        ].includes(workflowState) ||
                                          (isCivilApprover && entityStatuses.persons[p.id] === "APPROVED") ||
                                          String(p?.status || "").toLowerCase() === "approved");

                                      const civilRejected =
                                        personDepartmentId === 3 &&
                                        ((isCivilApprover && entityStatuses.persons[p.id] === "REJECTED") ||
                                          (workflowState.includes("REJECTED") && (p?.revertStage?.includes("CIVIL") || p?.revertStage?.includes("CONCERN"))));

                                      const civilReverted =
                                        personDepartmentId === 3 &&
                                        ((isCivilApprover && entityStatuses.persons[p.id] === "REVERTED") ||
                                          (workflowState.includes("REVERTED") && (p?.revertStage?.includes("CIVIL") || p?.revertStage?.includes("CONCERN"))));

                                      const mechDone =
                                        personDepartmentId === 4 &&
                                        ([
                                          "PENDING_VENDOR_PERSON_TRAFFIC",
                                          "COMPLETED",
                                          "APPROVED",
                                        ].includes(workflowState) ||
                                          (isMechApprover && entityStatuses.persons[p.id] === "APPROVED") ||
                                          String(p?.status || "").toLowerCase() === "approved");

                                      const mechRejected =
                                        personDepartmentId === 4 &&
                                        ((isMechApprover && entityStatuses.persons[p.id] === "REJECTED") ||
                                          (workflowState.includes("REJECTED") && (p?.revertStage?.includes("MECHANICAL") || p?.revertStage?.includes("CONCERN"))));

                                      const mechReverted =
                                        personDepartmentId === 4 &&
                                        ((isMechApprover && entityStatuses.persons[p.id] === "REVERTED") ||
                                          (workflowState.includes("REVERTED") && (p?.revertStage?.includes("MECHANICAL") || p?.revertStage?.includes("CONCERN"))));

                                      const passSectionDone =
                                        workflowState === "COMPLETED" ||
                                        String(p?.status || "").toLowerCase() === "approved" ||
                                        (isPassSectionApprover && entityStatuses.persons[p.id] === "APPROVED");

                                      const passSectionRejected =
                                        (isPassSectionApprover && entityStatuses.persons[p.id] === "REJECTED") ||
                                        (workflowState.includes("REJECTED") && p?.revertStage?.includes("TRAFFIC"));

                                      const passSectionReverted =
                                        (isPassSectionApprover && entityStatuses.persons[p.id] === "REVERTED") ||
                                        (workflowState.includes("REVERTED") && p?.revertStage?.includes("TRAFFIC"));

                                      if (personDepartmentId === 3) {
                                        return (
                                          <>
                                            <span
                                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                                civilDone
                                                  ? "bg-emerald-100 text-emerald-700"
                                                  : civilRejected
                                                    ? "bg-red-100 text-red-700"
                                                    : civilReverted
                                                      ? "bg-amber-100 text-amber-700"
                                                      : "bg-amber-100 text-amber-700"
                                              }`}
                                            >
                                              {civilDone
                                                ? "✓ Civil Dept"
                                                : civilRejected
                                                  ? "✕ Civil Dept Rejected"
                                                  : civilReverted
                                                    ? "↩ Civil Dept Reverted"
                                                    : "⏳ Pending Civil Dept"}
                                            </span>

                                            <span
                                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                                passSectionDone
                                                  ? "bg-emerald-100 text-emerald-700"
                                                  : passSectionRejected
                                                    ? "bg-red-100 text-red-700"
                                                    : passSectionReverted
                                                      ? "bg-amber-100 text-amber-700"
                                                      : "bg-amber-100 text-amber-700"
                                              }`}
                                            >
                                              {passSectionDone
                                                ? "✓ Pass Section"
                                                : passSectionRejected
                                                  ? "✕ Pass Section Rejected"
                                                  : passSectionReverted
                                                    ? "↩ Pass Section Reverted"
                                                    : "⏳ Pending Pass Section"}
                                            </span>
                                          </>
                                        );
                                      }

                                      if (personDepartmentId === 4) {
                                        return (
                                          <>
                                            <span
                                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                                mechDone
                                                  ? "bg-emerald-100 text-emerald-700"
                                                  : mechRejected
                                                    ? "bg-red-100 text-red-700"
                                                    : mechReverted
                                                      ? "bg-amber-100 text-amber-700"
                                                      : "bg-amber-100 text-amber-700"
                                              }`}
                                            >
                                              {mechDone
                                                ? "✓ Mech Dept"
                                                : mechRejected
                                                  ? "✕ Mech Dept Rejected"
                                                  : mechReverted
                                                    ? "↩ Mech Dept Reverted"
                                                    : "⏳ Pending Mech Dept"}
                                            </span>

                                            <span
                                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                                passSectionDone
                                                  ? "bg-emerald-100 text-emerald-700"
                                                  : passSectionRejected
                                                    ? "bg-red-100 text-red-700"
                                                    : passSectionReverted
                                                      ? "bg-amber-100 text-amber-700"
                                                      : "bg-amber-100 text-amber-700"
                                              }`}
                                            >
                                              {passSectionDone
                                                ? "✓ Pass Section"
                                                : passSectionRejected
                                                  ? "✕ Pass Section Rejected"
                                                  : passSectionReverted
                                                    ? "↩ Pass Section Reverted"
                                                    : "⏳ Pending Pass Section"}
                                            </span>
                                          </>
                                        );
                                      }

                                      if (personDepartmentId === 9) {
                                        return (
                                          <span
                                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                              passSectionDone
                                                ? "bg-emerald-100 text-emerald-700"
                                                : passSectionRejected
                                                  ? "bg-red-100 text-red-700"
                                                  : passSectionReverted
                                                    ? "bg-amber-100 text-amber-700"
                                                    : "bg-amber-100 text-amber-700"
                                            }`}
                                          >
                                            {passSectionDone
                                              ? "✓ Pass Section"
                                              : passSectionRejected
                                                ? "✕ Pass Section Rejected"
                                                : passSectionReverted
                                                  ? "↩ Pass Section Reverted"
                                                  : "⏳ Pending Pass Section"}
                                          </span>
                                        );
                                      }

                                      return null;
                                    }

                                    /*
                                     * ============================================================
                                     * EXISTING ESSENTIAL PERSON FLOW
                                     *
                                     * KEEP EXISTING LOGIC UNCHANGED.
                                     * ============================================================
                                     */

                                    if (p.conversionWorkflowState) {
                                      const convState = String(
                                        p.conversionWorkflowState || "",
                                      ).toUpperCase();
                                      const deptId = Number(
                                        p.conversionDepartmentId ||
                                          p.essentialDepartmentId ||
                                          p.departmentId ||
                                          selectedRequest?.essentialDepartmentId ||
                                          selectedRequest?.departmentId,
                                      );
                                      const isCivil =
                                        convState.includes("CIVIL") ||
                                        deptId === 3;
                                      const isMech =
                                        convState.includes("MECHANICAL") ||
                                        deptId === 4;
                                      const userDeptNum = Number(currentUser?.departmentId || currentUser?.deptId || 0);
                                      const userRoleNorm = String(userRole || currentUser?.role || "").trim().toLowerCase();
                                      const isCivilApprover = userDeptNum === 3 && (userRoleNorm === "approval" || !userRoleNorm);
                                      const isMechApprover = userDeptNum === 4 && (userRoleNorm === "approval" || !userRoleNorm);

                                      const civilDone =
                                        isCivil &&
                                        ([
                                          "PENDING_TRAFFIC_PERSON_CONVERSION",
                                          "PENDING_PASS_SECTION_PERSON_CONVERSION",
                                          "PENDING_PASS_SECTION_CONVERSION",
                                          "PENDING_CISF_CONVERSION",
                                          "APPROVED",
                                          "COMPLETED",
                                        ].includes(convState) ||
                                          (isCivilApprover && entityStatuses.persons[p.id] === "APPROVED"));
                                      const mechDone =
                                        isMech &&
                                        ([
                                          "PENDING_TRAFFIC_PERSON_CONVERSION",
                                          "PENDING_PASS_SECTION_PERSON_CONVERSION",
                                          "PENDING_PASS_SECTION_CONVERSION",
                                          "PENDING_CISF_CONVERSION",
                                          "APPROVED",
                                          "COMPLETED",
                                        ].includes(convState) ||
                                          (isMechApprover && entityStatuses.persons[p.id] === "APPROVED"));
                                      const isPassSectionApprover =
                                        (userRole === "Approval" || userRoleNorm === "approval") &&
                                        (Number(currentUser?.departmentId) === 9 || userDeptNum === 9);
                                      const passSectionDone =
                                        convState === "APPROVED" ||
                                        convState === "COMPLETED" ||
                                        (isPassSectionApprover && entityStatuses.persons[p.id] === "APPROVED");
                                      const isTrafficDept = !isCivil && !isMech;

                                      return (
                                        <>
                                          {isCivil && (
                                            <span
                                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${civilDone ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}
                                            >
                                              {civilDone
                                                ? "✓ Civil Dept"
                                                : "⏳ Pending Civil Dept"}
                                            </span>
                                          )}
                                          {isMech && (
                                            <span
                                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${mechDone ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}
                                            >
                                              {mechDone
                                                ? "✓ Mech Dept"
                                                : "⏳ Pending Mech Dept"}
                                            </span>
                                          )}
                                          {isTrafficDept && (
                                            <span
                                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${passSectionDone ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}
                                            >
                                              {passSectionDone
                                                ? "✓ Traffic Dept"
                                                : "⏳ Pending Traffic Dept"}
                                            </span>
                                          )}
                                        </>
                                      );
                                    }

                                    const isEssential =
                                      Boolean(p.essentialWorkflowState) ||
                                      (p.essentialDepartmentId !== null &&
                                        p.essentialDepartmentId !==
                                        undefined) ||
                                      isOilDockArea(
                                        p.accessAreaId || p.accessArea,
                                      );

                                    if (isEssential) {
                                      const workflowState = String(
                                        p.essentialWorkflowState || "",
                                      ).toUpperCase();

                                      const deptId = Number(
                                        p.essentialDepartmentId,
                                      );

                                      const isCivilDept =
                                        deptId === 3 ||
                                        workflowState.includes("CIVIL");

                                      const isMechDept =
                                        deptId === 4 ||
                                        workflowState.includes("MECHANICAL");

                                      const roleNorm = String(userRole || currentUser?.role || "").trim().toLowerCase();
                                       const deptNum = Number(currentUser?.departmentId || currentUser?.deptId || 0);

                                       const isCivilApprover = deptNum === 3 && (roleNorm === "approval" || !roleNorm);
                                       const isMechApprover = deptNum === 4 && (roleNorm === "approval" || !roleNorm);
                                       const isPassSectionApprover = deptNum === 9 && (roleNorm === "approval" || !roleNorm);

                                       const civilDone =
                                         isCivilDept &&
                                         ([
                                           "PENDING_CISF_PERSON_ESSENTIAL",
                                           "PENDING_TRAFFIC_PERSON_ESSENTIAL",
                                           "PENDING_PASS_SECTION_ESSENTIAL",
                                           "COMPLETED_PERSON_ESSENTIAL",
                                           "COMPLETED_ESSENTIAL",
                                           "COMPLETED",
                                           "APPROVED",
                                         ].includes(workflowState) ||
                                           (isCivilApprover && entityStatuses.persons[p.id] === "APPROVED"));

                                       const civilRejected =
                                         isCivilDept &&
                                         ((isCivilApprover && entityStatuses.persons[p.id] === "REJECTED") ||
                                           (workflowState.includes("REJECTED") && p.essentialRevertStage === "PENDING_CIVIL_ESSENTIAL"));

                                       const civilReverted =
                                         isCivilDept &&
                                         ((isCivilApprover && entityStatuses.persons[p.id] === "REVERTED") ||
                                           (workflowState.includes("REVERTED") && p.essentialRevertStage === "PENDING_CIVIL_ESSENTIAL"));

                                       const mechDone =
                                         isMechDept &&
                                         ([
                                           "PENDING_CISF_PERSON_ESSENTIAL",
                                           "PENDING_TRAFFIC_PERSON_ESSENTIAL",
                                           "PENDING_PASS_SECTION_ESSENTIAL",
                                           "COMPLETED_PERSON_ESSENTIAL",
                                           "COMPLETED_ESSENTIAL",
                                           "COMPLETED",
                                           "APPROVED",
                                         ].includes(workflowState) ||
                                           (isMechApprover && entityStatuses.persons[p.id] === "APPROVED"));

                                       const mechRejected =
                                         isMechDept &&
                                         ((isMechApprover && entityStatuses.persons[p.id] === "REJECTED") ||
                                           (workflowState.includes("REJECTED") && p.essentialRevertStage === "PENDING_MECHANICAL_ESSENTIAL"));

                                       const mechReverted =
                                         isMechDept &&
                                         ((isMechApprover && entityStatuses.persons[p.id] === "REVERTED") ||
                                           (workflowState.includes("REVERTED") && p.essentialRevertStage === "PENDING_MECHANICAL_ESSENTIAL"));

                                       const passSectionDone =
                                         [
                                           "COMPLETED_PERSON_ESSENTIAL",
                                           "COMPLETED_ESSENTIAL",
                                           "COMPLETED",
                                           "APPROVED",
                                         ].includes(workflowState) ||
                                         (isPassSectionApprover && entityStatuses.persons[p.id] === "APPROVED");

                                       const passSectionRejected =
                                         (isPassSectionApprover && entityStatuses.persons[p.id] === "REJECTED") ||
                                         (workflowState.includes("REJECTED") && p.essentialRevertStage === "PENDING_PASS_SECTION_ESSENTIAL");

                                       const passSectionReverted =
                                         (isPassSectionApprover && entityStatuses.persons[p.id] === "REVERTED") ||
                                         (workflowState.includes("REVERTED") && p.essentialRevertStage === "PENDING_PASS_SECTION_ESSENTIAL");

                                       return (
                                         <>
                                           {isCivilDept && (
                                             <span
                                               className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                                 civilDone
                                                   ? "bg-emerald-100 text-emerald-700"
                                                   : civilRejected
                                                     ? "bg-red-100 text-red-700"
                                                     : civilReverted
                                                       ? "bg-amber-100 text-amber-700"
                                                       : "bg-amber-100 text-amber-700"
                                               }`}
                                             >
                                               {civilDone
                                                 ? "✓ Civil Dept"
                                                 : civilRejected
                                                   ? "✕ Civil Dept Rejected"
                                                   : civilReverted
                                                     ? "↩ Civil Dept Reverted"
                                                     : "⏳ Pending Civil Dept"}
                                             </span>
                                           )}

                                           {isMechDept && (
                                             <span
                                               className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                                 mechDone
                                                   ? "bg-emerald-100 text-emerald-700"
                                                   : mechRejected
                                                     ? "bg-red-100 text-red-700"
                                                     : mechReverted
                                                       ? "bg-amber-100 text-amber-700"
                                                       : "bg-amber-100 text-amber-700"
                                               }`}
                                             >
                                               {mechDone
                                                 ? "✓ Mech Dept"
                                                 : mechRejected
                                                   ? "✕ Mech Dept Rejected"
                                                   : mechReverted
                                                     ? "↩ Mech Dept Reverted"
                                                     : "⏳ Pending Mech Dept"}
                                             </span>
                                           )}

                                           <span
                                             className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                               passSectionDone
                                                 ? "bg-emerald-100 text-emerald-700"
                                                 : passSectionRejected
                                                   ? "bg-red-100 text-red-700"
                                                   : passSectionReverted
                                                     ? "bg-amber-100 text-amber-700"
                                                     : "bg-amber-100 text-amber-700"
                                             }`}
                                           >
                                             {passSectionDone
                                               ? "✓ Pass Section"
                                               : passSectionRejected
                                                 ? "✕ Pass Section Rejected"
                                                 : passSectionReverted
                                                   ? "↩ Pass Section Reverted"
                                                   : "⏳ Pending Pass Section"}
                                           </span>
                                         </>
                                       );
                                     }

                                     return null;
                                  })()}
                                </div>
                              </td>
                              <td className="p-3">
                                {(() => {
                                  const pCat = getItemCategoryTag(p, true);
                                  return pCat ? (
                                    <span
                                      className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-extrabold border ${pCat.tagClass}`}
                                    >
                                      {pCat.label}
                                    </span>
                                  ) : (
                                    "-"
                                  );
                                })()}
                              </td>
                              <td className="p-3 text-slate-600 font-mono text-xs">
                                {p.aadharNo}
                              </td>
                              <td className="p-3 text-right">
                                <div className="flex justify-end items-center gap-3">
                                  {(() => {
                                    const isPassApproved = [
                                      "approved",
                                      "completed",
                                      "issued",
                                    ].includes(
                                      String(
                                        selectedRequest?.status || "",
                                      ).toLowerCase(),
                                    );

                                    let rawPersonStatus =
                                      entityStatuses.persons[p.id];

                                    if (!rawPersonStatus) {
                                      if (p.conversionWorkflowState) {
                                        rawPersonStatus =
                                          p.conversionStatus || "PENDING";
                                      } else if (
                                        isPassApproved &&
                                        String(
                                          p.status || "",
                                        ).toLowerCase() === "pending"
                                      ) {
                                        rawPersonStatus = "APPROVED";
                                      } else {
                                        rawPersonStatus =
                                          p.status || p.decision || "";
                                      }
                                    }

                                    const personStatus = String(
                                      rawPersonStatus || "",
                                    ).toUpperCase();

                                    const personRemark =
                                      entityRemarks.persons[p.id] ||
                                      p.revertReason ||
                                      p.rejectedReason;

                                    return (
                                      <>
                                        {personStatus && (
                                          <span
                                            className={`px-2 py-1 rounded text-[10px] font-bold ${personStatus === "APPROVED"
                                                ? "bg-emerald-100 text-emerald-700"
                                                : personStatus === "REVERTED" ||
                                                  personStatus === "PENDING"
                                                  ? "bg-amber-100 text-amber-700"
                                                  : "bg-red-100 text-red-700"
                                              }`}
                                          >
                                            {personStatus}
                                          </span>
                                        )}

                                        {(personStatus === "REJECTED" ||
                                          personStatus === "REVERTED") &&
                                          personRemark && (
                                            <div
                                              className={`mt-1 text-[10px] p-1 rounded border inline-block ${personStatus === "REVERTED"
                                                  ? "text-amber-600 bg-amber-50 border-amber-100"
                                                  : "text-red-600 bg-red-50 border-red-100"
                                                }`}
                                            >
                                              {personStatus === "REVERTED"
                                                ? "Revert: "
                                                : "Reason: "}
                                              {personRemark}
                                            </div>
                                          )}
                                      </>
                                    );
                                  })()}
                                  {!isViewMode &&
                                    canUserVerifyPerson(p) && (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();

                                          setEntityModal({
                                            isOpen: true,
                                            data: p,
                                            type: "person",
                                          });

                                          setCurrentRemark(
                                            entityRemarks.persons[p.id] || "",
                                          );
                                        }}
                                        className={`${getItemCategoryTag(p, true)?.btnClass || "bg-[#0a1e4d] hover:bg-blue-900 text-white"} px-4 py-1.5 rounded-lg text-xs font-bold transition-colors shadow-sm`}
                                      >
                                        {entityStatuses.persons[p.id]
                                          ? "Re-verify"
                                          : "Verify"}
                                      </button>
                                    )}
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}

              {/* VEHICLES REVIEW LIST */}
              {selectedRequest.vehicles &&
                selectedRequest.vehicles.filter(isVehicleRelevantToUser).length >
                  0 && (
                  <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                    <div className="px-5 py-3 bg-slate-100 border-b border-slate-200 flex justify-between items-center">
                      <h4 className="text-xs font-black text-[#0a1e4d] uppercase tracking-widest flex items-center gap-2">
                        <Truck className="h-4 w-4" /> Vehicle Validation Queue
                      </h4>
                    </div>
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 border-b border-slate-200">
                        <tr>
                          <th className="p-3 font-semibold text-slate-600 uppercase text-xs">
                            Pass No
                          </th>
                          <th className="p-3 font-semibold text-slate-600 uppercase text-xs">
                            Reg No
                          </th>
                          <th className="p-3 font-semibold text-slate-600 uppercase text-xs">
                            Pass Type
                          </th>
                          <th className="p-3 font-semibold text-slate-600 uppercase text-xs">
                            Type
                          </th>
                          <th className="p-3 font-semibold text-slate-600 uppercase text-xs text-right">
                            Action / Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {selectedRequest.vehicles
                          .filter(
                            (v) =>
                              isVehicleRelevantToUser(v) &&
                              (isViewMode ||
                                !isVendorOilJettyWorkflowRequest(
                                  selectedRequest,
                                ) ||
                                canUserVerifyVehicle(v)),
                          )
                          .map((v, idx) => (
                            <tr
                              key={`vehicle-${v.id || idx}-${idx}`}
                              onClick={() => {
                                if (
                                  isViewMode ||
                                  v.status === "pending" ||
                                  v.status === "reverted" ||
                                  (v.conversionWorkflowState &&
                                    (!v.conversionStatus ||
                                      v.conversionStatus === "PENDING" ||
                                      v.conversionStatus === "REVERTED"))
                                ) {
                                  setEntityModal({
                                    isOpen: true,
                                    data: v,
                                    type: "vehicle",
                                  });

                                  setCurrentRemark(
                                    entityRemarks.vehicles[v.id] ||
                                    v.revertReason ||
                                    v.rejectedReason ||
                                    "",
                                  );
                                }
                              }}
                              className={`transition-all hover:shadow-sm ${isViewMode ||
                                  v.status === "pending" ||
                                  v.status === "reverted" ||
                                  (v.conversionWorkflowState &&
                                    (!v.conversionStatus ||
                                      v.conversionStatus === "PENDING" ||
                                      v.conversionStatus === "REVERTED"))
                                  ? "hover:bg-slate-50 cursor-pointer"
                                  : "bg-slate-50/50 cursor-default"
                                }`}
                            >
                              <td className="p-3 text-slate-800 font-mono font-bold text-xs">
                                {v.vehiclePassNo || "-"}
                              </td>
                              <td className="p-3 font-bold text-[#0a1e4d] uppercase">
                                <div>{v.registrationNo}</div>
                                {(v.conversionWorkflowState ||
                                  v.isConvertedToEssential ||
                                  Boolean(v.essentialWorkflowState) ||
                                  (v.essentialDepartmentId !== null && v.essentialDepartmentId !== undefined) ||
                                  v.isEssential ||
                                  (v.concernDepartmentId != null && isOilDockArea(v.accessAreaId || v.accessArea)) ||
                                  isOilDockArea(v.accessAreaId || v.accessArea)) && (
                                  <span className="inline-flex items-center gap-1 mt-1 px-2 py-0.5 rounded text-[9px] font-extrabold border bg-amber-50 text-amber-800 border-amber-300">
                                    ⚡ Essential Pass
                                  </span>
                                )}
                              </td>
                              <td className="p-3">
                                {(() => {
                                  const vCat = getItemCategoryTag(v, false);
                                  return vCat ? (
                                    <span
                                      className={`inline-block px-2.5 py-0.5 rounded text-[10px] font-extrabold border ${vCat.tagClass}`}
                                    >
                                      {vCat.label}
                                    </span>
                                  ) : (
                                    "-"
                                  );
                                })()}
                              </td>
                              <td className="p-3 text-slate-600 text-xs font-medium">
                                <div>
                                  {v.vehicleTypeName || v.vehicleTypeId} •{" "}
                                  {formatPassType(v.passType)}
                                </div>
                                <div className="flex flex-wrap gap-1 mt-1">
                                  {(() => {
                                    const userRole = currentUser?.role || "";

                                    if (selectedRequest?.originType === "VENDOR") {
                                      const wf = String(v.workflowState || "").toUpperCase();
                                      const deptId = Number(v.concernDepartmentId);
                                      const passType = String(v.passType || "").trim().toUpperCase();
                                      const vehicleType = String(v.vehicleTypeName || "").trim().toUpperCase();
                                      const isAnnualTrailer =
                                        ["YEARLY", "ANNUAL"].includes(passType) &&
                                        ["TRAILORS", "TRAILER LORRY", "TRACTOR TRAILER"].includes(vehicleType);

                                      // 1. Vendor Oil Jetty Vehicle Workflow
                                      if (wf.startsWith("PENDING_VENDOR_") || isOilDockArea(v.accessAreaId || v.accessArea)) {
                                        const roleNorm = String(userRole || currentUser?.role || "").trim().toLowerCase();
                                        const deptNum = Number(
                                          currentUser?.departmentId ||
                                          currentUser?.deptId ||
                                          (typeof window !== "undefined" && (() => {
                                            try {
                                              const u = JSON.parse(localStorage.getItem("user") || "{}");
                                              return u.departmentId || u.deptId || 0;
                                            } catch { return 0; }
                                          })()) ||
                                          0
                                        );

                                        const isMarineApprover =
                                          deptNum === 7 ||
                                          [
                                            "fire safety officer",
                                            "dy. conservator",
                                            "marine department",
                                          ].includes(roleNorm);
                                        const isCivilApprover =
                                          deptNum === 3 &&
                                          (roleNorm === "approval" || !roleNorm);
                                        const isMechApprover =
                                          deptNum === 4 &&
                                          (roleNorm === "approval" || !roleNorm);
                                        const isCisfApprover =
                                          deptNum === 1 ||
                                          [
                                            "cisf",
                                            "cisf asst commandant",
                                            "cisf assistant commandant",
                                            "cisf.assistant commandant",
                                          ].includes(roleNorm) ||
                                          roleNorm.includes("cisf");
                                        const isPassSectionApprover =
                                          deptNum === 9 &&
                                          (roleNorm === "approval" || !roleNorm);

                                        const fireDone =
                                          v.sparkArresterCertified === true ||
                                          v.marineSafetyApproved === true ||
                                          ["PENDING_VENDOR_CONCERN_DEPARTMENT", "PENDING_VENDOR_CISF", "PENDING_VENDOR_TRAFFIC", "COMPLETED"].includes(wf) ||
                                          (isMarineApprover && entityStatuses.vehicles[v.id] === "APPROVED");
                                        const fireRejected =
                                          (isMarineApprover && entityStatuses.vehicles[v.id] === "REJECTED");
                                        const fireReverted =
                                          (isMarineApprover && entityStatuses.vehicles[v.id] === "REVERTED");

                                        const isCivil = deptId === 3;
                                        const isMech = deptId === 4;
                                        const civilDone =
                                          isCivil &&
                                          (["PENDING_VENDOR_CISF", "PENDING_VENDOR_TRAFFIC", "COMPLETED"].includes(wf) ||
                                            (isCivilApprover && entityStatuses.vehicles[v.id] === "APPROVED"));
                                        const civilRejected =
                                          isCivil && (isCivilApprover && entityStatuses.vehicles[v.id] === "REJECTED");
                                        const civilReverted =
                                          isCivil && (isCivilApprover && entityStatuses.vehicles[v.id] === "REVERTED");

                                        const mechDone =
                                          isMech &&
                                          (["PENDING_VENDOR_CISF", "PENDING_VENDOR_TRAFFIC", "COMPLETED"].includes(wf) ||
                                            (isMechApprover && entityStatuses.vehicles[v.id] === "APPROVED"));
                                        const mechRejected =
                                          isMech && (isMechApprover && entityStatuses.vehicles[v.id] === "REJECTED");
                                        const mechReverted =
                                          isMech && (isMechApprover && entityStatuses.vehicles[v.id] === "REVERTED");

                                        const cisfDone =
                                          ["PENDING_VENDOR_TRAFFIC", "COMPLETED"].includes(wf) ||
                                          (isCisfApprover && entityStatuses.vehicles[v.id] === "APPROVED") ||
                                          String(v.status || "").toLowerCase() === "approved";
                                        const cisfRejected =
                                          (isCisfApprover && entityStatuses.vehicles[v.id] === "REJECTED");
                                        const cisfReverted =
                                          (isCisfApprover && entityStatuses.vehicles[v.id] === "REVERTED");

                                        const passSectionDone =
                                          wf === "COMPLETED" ||
                                          String(v.status || "").toLowerCase() === "approved" ||
                                          (isPassSectionApprover && entityStatuses.vehicles[v.id] === "APPROVED");
                                        const passSectionRejected =
                                          (isPassSectionApprover && entityStatuses.vehicles[v.id] === "REJECTED");
                                        const passSectionReverted =
                                          (isPassSectionApprover && entityStatuses.vehicles[v.id] === "REVERTED");

                                        return (
                                          <>
                                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                              fireDone ? "bg-emerald-100 text-emerald-700" :
                                              fireRejected ? "bg-red-100 text-red-700" :
                                              fireReverted ? "bg-amber-100 text-amber-700" :
                                              "bg-amber-100 text-amber-700"
                                            }`}>
                                              {fireDone ? "✓ Fire Safety / Dy. Conservator" :
                                               fireRejected ? "✕ Fire Safety Rejected" :
                                               fireReverted ? "↩ Fire Safety Reverted" :
                                               "⏳ Pending Fire Safety / Dy. Conservator"}
                                            </span>
                                            {isCivil && (
                                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                                civilDone ? "bg-emerald-100 text-emerald-700" :
                                                civilRejected ? "bg-red-100 text-red-700" :
                                                civilReverted ? "bg-amber-100 text-amber-700" :
                                                "bg-amber-100 text-amber-700"
                                              }`}>
                                                {civilDone ? "✓ Civil Dept" :
                                                 civilRejected ? "✕ Civil Dept Rejected" :
                                                 civilReverted ? "↩ Civil Dept Reverted" :
                                                 "⏳ Pending Civil Dept"}
                                              </span>
                                            )}
                                            {isMech && (
                                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                                mechDone ? "bg-emerald-100 text-emerald-700" :
                                                mechRejected ? "bg-red-100 text-red-700" :
                                                mechReverted ? "bg-amber-100 text-amber-700" :
                                                "bg-amber-100 text-amber-700"
                                              }`}>
                                                {mechDone ? "✓ Mech Dept" :
                                                 mechRejected ? "✕ Mech Dept Rejected" :
                                                 mechReverted ? "↩ Mech Dept Reverted" :
                                                 "⏳ Pending Mech Dept"}
                                              </span>
                                            )}
                                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                              cisfDone ? "bg-emerald-100 text-emerald-700" :
                                              cisfRejected ? "bg-red-100 text-red-700" :
                                              cisfReverted ? "bg-amber-100 text-amber-700" :
                                              "bg-amber-100 text-amber-700"
                                            }`}>
                                              {cisfDone ? "✓ CISF Assistant Commandant" :
                                               cisfRejected ? "✕ CISF Rejected" :
                                               cisfReverted ? "↩ CISF Reverted" :
                                               "⏳ Pending CISF"}
                                            </span>
                                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                              passSectionDone ? "bg-emerald-100 text-emerald-700" :
                                              passSectionRejected ? "bg-red-100 text-red-700" :
                                              passSectionReverted ? "bg-amber-100 text-amber-700" :
                                              "bg-amber-100 text-amber-700"
                                            }`}>
                                              {passSectionDone ? "✓ Pass Section" :
                                               passSectionRejected ? "✕ Pass Section Rejected" :
                                               passSectionReverted ? "↩ Pass Section Reverted" :
                                               "⏳ Pending Pass Section"}
                                            </span>
                                          </>
                                        );
                                      }

                                      // 2. Normal Annual Trailer Safety Flow
                                      if (isAnnualTrailer) {
                                        const parentWf = String(
                                          v.workflowState ||
                                          selectedRequest?.workflowState ||
                                          ""
                                        ).toUpperCase();
                                        const currentTrailerStatus = String(entityStatuses.vehicles[v.id] || v.status || "").toLowerCase();
                                        const isPassSectionApprover = userRole === "Approval" && Number(currentUser?.departmentId) === 9;
                                        const isSafetyApprover = userRole === "Safety Officer";

                                        const passSectionApprovedPrior =
                                          parentWf === "PENDING_SAFETY" ||
                                          parentWf === "COMPLETED" ||
                                          v.status === "approved" ||
                                          (isPassSectionApprover && entityStatuses.vehicles[v.id] === "APPROVED") ||
                                          entityStatuses.vehicles[v.id] === "APPROVED";

                                        const passSectionDone =
                                          passSectionApprovedPrior &&
                                          !(isPassSectionApprover && (entityStatuses.vehicles[v.id] === "REJECTED" || entityStatuses.vehicles[v.id] === "REVERTED"));

                                        const passSectionRejected =
                                          isPassSectionApprover
                                            ? entityStatuses.vehicles[v.id] === "REJECTED"
                                            : (!passSectionApprovedPrior && currentTrailerStatus === "rejected");

                                        const passSectionReverted =
                                          isPassSectionApprover
                                            ? entityStatuses.vehicles[v.id] === "REVERTED"
                                            : (!passSectionApprovedPrior && currentTrailerStatus === "reverted");

                                        const safetyDone =
                                          v.twistLockCertified === true ||
                                          parentWf === "COMPLETED" ||
                                          (isSafetyApprover && entityStatuses.vehicles[v.id] === "APPROVED");

                                        const safetyRejected =
                                          (isSafetyApprover && entityStatuses.vehicles[v.id] === "REJECTED") ||
                                          (passSectionApprovedPrior && currentTrailerStatus === "rejected" && !isPassSectionApprover);

                                        const safetyReverted =
                                          (isSafetyApprover && entityStatuses.vehicles[v.id] === "REVERTED") ||
                                          (passSectionApprovedPrior && currentTrailerStatus === "reverted" && !isPassSectionApprover);

                                        return (
                                          <>
                                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                              passSectionDone
                                                ? "bg-emerald-100 text-emerald-700"
                                                : passSectionRejected
                                                  ? "bg-red-100 text-red-700"
                                                  : passSectionReverted
                                                    ? "bg-amber-100 text-amber-700"
                                                    : "bg-amber-100 text-amber-700"
                                            }`}>
                                              {passSectionDone
                                                ? "✓ Pass Section"
                                                : passSectionRejected
                                                  ? "✕ Pass Section Rejected"
                                                  : passSectionReverted
                                                    ? "↩ Pass Section Reverted"
                                                    : "⏳ Pending Pass Section"}
                                            </span>
                                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                              safetyDone
                                                ? "bg-emerald-100 text-emerald-700"
                                                : safetyRejected
                                                  ? "bg-red-100 text-red-700"
                                                  : safetyReverted
                                                    ? "bg-amber-100 text-amber-700"
                                                    : "bg-amber-100 text-amber-700"
                                            }`}>
                                              {safetyDone
                                                ? "✓ Safety Officer (Twist Lock & Fitness)"
                                                : safetyRejected
                                                  ? "✕ Safety Rejected"
                                                  : safetyReverted
                                                    ? "↩ Safety Reverted"
                                                    : "⏳ Pending Safety Officer"}
                                            </span>
                                          </>
                                        );
                                      }

                                      // 3. Regular Vendor Vehicle
                                      const passSectionDone =
                                        wf === "COMPLETED" ||
                                        String(v.status || "").toLowerCase() === "approved" ||
                                        (userRole === "Approval" && Number(currentUser?.departmentId) === 9 && entityStatuses.vehicles[v.id] === "APPROVED");

                                      return (
                                        <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${passSectionDone ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}>
                                          {passSectionDone ? "✓ Pass Section" : "⏳ Pending Pass Section"}
                                        </span>
                                      );
                                    }

                                    if (v.conversionWorkflowState) {
                                      const convState = String(
                                        v.conversionWorkflowState || "",
                                      ).toUpperCase();
                                      const userDeptNum = Number(currentUser?.departmentId || currentUser?.deptId || 0);
                                      const userRoleNorm = String(userRole || currentUser?.role || "").trim().toLowerCase();
                                      const isMarineApprover = userDeptNum === 7 || ["fire safety officer", "dy. conservator", "marine department"].includes(userRoleNorm);
                                      const isCivilApprover = userDeptNum === 3 && (userRoleNorm === "approval" || !userRoleNorm);
                                      const isMechApprover = userDeptNum === 4 && (userRoleNorm === "approval" || !userRoleNorm);
                                      const isCisfApprover = userDeptNum === 1 || ["cisf", "cisf asst commandant", "cisf assistant commandant", "cisf.assistant commandant"].includes(userRoleNorm);

                                      const fireDone =
                                        [
                                          "PENDING_CIVIL_CONVERSION",
                                          "PENDING_MECHANICAL_CONVERSION",
                                          "PENDING_CISF_CONVERSION",
                                          "PENDING_PASS_SECTION_CONVERSION",
                                          "APPROVED",
                                          "COMPLETED",
                                        ].includes(convState) ||
                                        (isMarineApprover && entityStatuses.vehicles[v.id] === "APPROVED");
                                      const deptId = Number(
                                        v.conversionDepartmentId ||
                                          v.essentialDepartmentId ||
                                          v.departmentId ||
                                          selectedRequest?.essentialDepartmentId ||
                                          selectedRequest?.departmentId,
                                      );
                                      const isCivil =
                                        convState.includes("CIVIL") ||
                                        deptId === 3;
                                      const isMech =
                                        convState.includes("MECHANICAL") ||
                                        deptId === 4;
                                      const civilDone =
                                        isCivil &&
                                        ([
                                          "PENDING_CISF_CONVERSION",
                                          "PENDING_PASS_SECTION_CONVERSION",
                                          "APPROVED",
                                          "COMPLETED",
                                        ].includes(convState) ||
                                          (isCivilApprover && entityStatuses.vehicles[v.id] === "APPROVED"));
                                      const mechDone =
                                        isMech &&
                                        ([
                                          "PENDING_CISF_CONVERSION",
                                          "PENDING_PASS_SECTION_CONVERSION",
                                          "APPROVED",
                                          "COMPLETED",
                                        ].includes(convState) ||
                                          (isMechApprover && entityStatuses.vehicles[v.id] === "APPROVED"));
                                      const cisfDone =
                                        [
                                          "PENDING_PASS_SECTION_CONVERSION",
                                          "APPROVED",
                                          "COMPLETED",
                                        ].includes(convState) ||
                                        (isCisfApprover && entityStatuses.vehicles[v.id] === "APPROVED");
                                      const isPassSectionApprover =
                                        userRole === "Approval" && Number(currentUser?.departmentId) === 9;
                                      const passSectionDone =
                                        (convState === "APPROVED" || convState === "COMPLETED") ||
                                        (isPassSectionApprover && entityStatuses.vehicles[v.id] === "APPROVED");

                                      return (
                                        <>
                                          <span
                                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${fireDone ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}
                                          >
                                            {fireDone
                                              ? "✓ Fire Safety / Dy. Conservator"
                                              : "⏳ Pending Fire Safety / Dy. Conservator"}
                                          </span>
                                          {isCivil && (
                                            <span
                                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${civilDone ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}
                                            >
                                              {civilDone
                                                ? "✓ Civil Dept"
                                                : "⏳ Pending Civil Dept"}
                                            </span>
                                          )}
                                          {isMech && (
                                            <span
                                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${mechDone ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}
                                            >
                                              {mechDone
                                                ? "✓ Mech Dept"
                                                : "⏳ Pending Mech Dept"}
                                            </span>
                                          )}
                                          <span
                                            className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${cisfDone ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}`}
                                          >
                                            {cisfDone
                                              ? "✓ CISF Assistant Commandant"
                                              : "⏳ Pending CISF"}
                                          </span>
                                        </>
                                      );
                                    }

                                    const isEssential =
                                      Boolean(v.essentialWorkflowState) ||
                                      (v.essentialDepartmentId !== null &&
                                        v.essentialDepartmentId !==
                                        undefined) ||
                                      isOilDockArea(
                                        v.accessAreaId || v.accessArea,
                                      );

                                    if (isEssential) {
                                      const workflowState = String(
                                        v.essentialWorkflowState || "",
                                      ).toUpperCase();
                                      const deptId = Number(
                                        v.essentialDepartmentId,
                                      );
                                      const roleNorm = String(userRole || currentUser?.role || "").trim().toLowerCase();
                                       const deptNum = Number(currentUser?.departmentId || currentUser?.deptId || 0);

                                       const isMarineApprover =
                                         deptNum === 7 ||
                                         [
                                           "fire safety officer",
                                           "dy. conservator",
                                           "marine department",
                                         ].includes(roleNorm);

                                       const isCivilApprover =
                                         deptNum === 3 &&
                                         (roleNorm === "approval" || !roleNorm);

                                       const isMechApprover =
                                         deptNum === 4 &&
                                         (roleNorm === "approval" || !roleNorm);

                                       const isCisfApprover =
                                         deptNum === 1 ||
                                         [
                                           "cisf",
                                           "cisf asst commandant",
                                           "cisf assistant commandant",
                                           "cisf.assistant commandant",
                                         ].includes(roleNorm);

                                       const isPassSectionApprover =
                                         deptNum === 9 &&
                                         (roleNorm === "approval" || !roleNorm);

                                       const sparkApproved =
                                         v.sparkArresterCertified === true ||
                                         v.marineSafetyApproved === true ||
                                         (isMarineApprover &&
                                           entityStatuses.vehicles[v.id] ===
                                             "APPROVED");

                                       const fireSafetyDone =
                                         sparkApproved ||
                                         [
                                           "PENDING_CIVIL_ESSENTIAL",
                                           "PENDING_MECHANICAL_ESSENTIAL",
                                           "PENDING_CISF_ESSENTIAL",
                                           "PENDING_PASS_SECTION_ESSENTIAL",
                                           "COMPLETED_ESSENTIAL",
                                           "COMPLETED",
                                           "APPROVED",
                                         ].includes(workflowState);

                                       const fireSafetyRejected =
                                         (isMarineApprover && entityStatuses.vehicles[v.id] === "REJECTED") ||
                                         (workflowState === "REJECTED_ESSENTIAL" &&
                                           (v.essentialRevertStage === "PENDING_MARINE_ESSENTIAL" || !v.essentialRevertStage));

                                       const fireSafetyReverted =
                                         (isMarineApprover && entityStatuses.vehicles[v.id] === "REVERTED") ||
                                         (workflowState === "REVERTED_ESSENTIAL" &&
                                           (v.essentialRevertStage === "PENDING_MARINE_ESSENTIAL" || !v.essentialRevertStage));

                                       const isCivilDept =
                                         deptId === 3 ||
                                         workflowState.includes("CIVIL");
                                       const isMechDept =
                                         deptId === 4 ||
                                         workflowState.includes("MECHANICAL");

                                       const civilDone =
                                         isCivilDept &&
                                         ([
                                           "PENDING_CISF_ESSENTIAL",
                                           "PENDING_PASS_SECTION_ESSENTIAL",
                                           "COMPLETED_ESSENTIAL",
                                           "COMPLETED",
                                           "APPROVED",
                                         ].includes(workflowState) ||
                                           (isCivilApprover && entityStatuses.vehicles[v.id] === "APPROVED"));

                                       const civilRejected =
                                         isCivilDept &&
                                         ((isCivilApprover && entityStatuses.vehicles[v.id] === "REJECTED") ||
                                           (workflowState === "REJECTED_ESSENTIAL" &&
                                             v.essentialRevertStage === "PENDING_CIVIL_ESSENTIAL"));

                                       const civilReverted =
                                         isCivilDept &&
                                         ((isCivilApprover && entityStatuses.vehicles[v.id] === "REVERTED") ||
                                           (workflowState === "REVERTED_ESSENTIAL" &&
                                             v.essentialRevertStage === "PENDING_CIVIL_ESSENTIAL"));

                                       const mechDone =
                                         isMechDept &&
                                         ([
                                           "PENDING_CISF_ESSENTIAL",
                                           "PENDING_PASS_SECTION_ESSENTIAL",
                                           "COMPLETED_ESSENTIAL",
                                           "COMPLETED",
                                           "APPROVED",
                                         ].includes(workflowState) ||
                                           (isMechApprover && entityStatuses.vehicles[v.id] === "APPROVED"));

                                       const mechRejected =
                                         isMechDept &&
                                         ((isMechApprover && entityStatuses.vehicles[v.id] === "REJECTED") ||
                                           (workflowState === "REJECTED_ESSENTIAL" &&
                                             v.essentialRevertStage === "PENDING_MECHANICAL_ESSENTIAL"));

                                       const mechReverted =
                                         isMechDept &&
                                         ((isMechApprover && entityStatuses.vehicles[v.id] === "REVERTED") ||
                                           (workflowState === "REVERTED_ESSENTIAL" &&
                                             v.essentialRevertStage === "PENDING_MECHANICAL_ESSENTIAL"));

                                       const cisfDone =
                                         [
                                           "PENDING_PASS_SECTION_ESSENTIAL",
                                           "COMPLETED_ESSENTIAL",
                                           "COMPLETED",
                                           "APPROVED",
                                         ].includes(workflowState) ||
                                         (isCisfApprover && entityStatuses.vehicles[v.id] === "APPROVED");

                                       const cisfRejected =
                                         (isCisfApprover && entityStatuses.vehicles[v.id] === "REJECTED") ||
                                         (workflowState === "REJECTED_ESSENTIAL" &&
                                           v.essentialRevertStage === "PENDING_CISF_ESSENTIAL");

                                       const cisfReverted =
                                         (isCisfApprover && entityStatuses.vehicles[v.id] === "REVERTED") ||
                                         (workflowState === "REVERTED_ESSENTIAL" &&
                                           v.essentialRevertStage === "PENDING_CISF_ESSENTIAL");

                                       const passSectionDone =
                                         [
                                           "COMPLETED_ESSENTIAL",
                                           "COMPLETED",
                                           "APPROVED",
                                         ].includes(workflowState) ||
                                         (isPassSectionApprover && entityStatuses.vehicles[v.id] === "APPROVED");

                                       const passSectionRejected =
                                         (workflowState === "REJECTED_ESSENTIAL" && v.essentialRevertStage === "PENDING_PASS_SECTION_ESSENTIAL") ||
                                         (isPassSectionApprover && entityStatuses.vehicles[v.id] === "REJECTED");

                                       const passSectionReverted =
                                         (workflowState === "REVERTED_ESSENTIAL" && v.essentialRevertStage === "PENDING_PASS_SECTION_ESSENTIAL") ||
                                         (isPassSectionApprover && entityStatuses.vehicles[v.id] === "REVERTED");

                                       return (
                                         <>
                                           {/* 1. Dy. Conservator / Fire Safety */}
                                           <span
                                             className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                               fireSafetyDone
                                                 ? "bg-emerald-100 text-emerald-700"
                                                 : fireSafetyRejected
                                                   ? "bg-red-100 text-red-700"
                                                   : fireSafetyReverted
                                                     ? "bg-amber-100 text-amber-700"
                                                     : "bg-amber-100 text-amber-700"
                                             }`}
                                           >
                                             {fireSafetyDone
                                               ? "✓ Fire Safety / Dy. Conservator"
                                               : fireSafetyRejected
                                                 ? "✕ Fire Safety Rejected"
                                                 : fireSafetyReverted
                                                   ? "↩ Fire Safety Reverted"
                                                   : "⏳ Pending Fire Safety / Dy. Conservator"}
                                           </span>

                                           {/* 2. Department Approval (if Civil or Mech selected) */}
                                           {isCivilDept && (
                                             <span
                                               className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                                 civilDone
                                                   ? "bg-emerald-100 text-emerald-700"
                                                   : civilRejected
                                                     ? "bg-red-100 text-red-700"
                                                     : civilReverted
                                                       ? "bg-amber-100 text-amber-700"
                                                       : "bg-amber-100 text-amber-700"
                                               }`}
                                             >
                                               {civilDone
                                                 ? "✓ Civil Dept"
                                                 : civilRejected
                                                   ? "✕ Civil Dept Rejected"
                                                   : civilReverted
                                                     ? "↩ Civil Dept Reverted"
                                                     : "⏳ Pending Civil Dept"}
                                             </span>
                                           )}

                                           {isMechDept && (
                                             <span
                                               className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                                 mechDone
                                                   ? "bg-emerald-100 text-emerald-700"
                                                   : mechRejected
                                                     ? "bg-red-100 text-red-700"
                                                     : mechReverted
                                                       ? "bg-amber-100 text-amber-700"
                                                       : "bg-amber-100 text-amber-700"
                                               }`}
                                             >
                                               {mechDone
                                                 ? "✓ Mech Dept"
                                                 : mechRejected
                                                   ? "✕ Mech Dept Rejected"
                                                   : mechReverted
                                                     ? "↩ Mech Dept Reverted"
                                                     : "⏳ Pending Mech Dept"}
                                             </span>
                                           )}

                                           {/* 3. CISF Approval */}
                                           <span
                                             className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                               cisfDone
                                                 ? "bg-emerald-100 text-emerald-700"
                                                 : cisfRejected
                                                   ? "bg-red-100 text-red-700"
                                                   : cisfReverted
                                                     ? "bg-amber-100 text-amber-700"
                                                     : "bg-amber-100 text-amber-700"
                                             }`}
                                           >
                                             {cisfDone
                                               ? "✓ CISF Assistant Commandant"
                                               : cisfRejected
                                                 ? "✕ CISF Rejected"
                                                 : cisfReverted
                                                   ? "↩ CISF Reverted"
                                                   : "⏳ Pending CISF"}
                                           </span>

                                           {/* 4. Pass Section Final Approval */}
                                           <span
                                             className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                               passSectionDone
                                                 ? "bg-emerald-100 text-emerald-700"
                                                 : passSectionRejected
                                                   ? "bg-red-100 text-red-700"
                                                   : passSectionReverted
                                                     ? "bg-amber-100 text-amber-700"
                                                     : "bg-amber-100 text-amber-700"
                                             }`}
                                           >
                                             {passSectionDone
                                               ? "✓ Pass Section"
                                               : passSectionRejected
                                                 ? "✕ Pass Section Rejected"
                                                 : passSectionReverted
                                                   ? "↩ Pass Section Reverted"
                                                   : "⏳ Pending Pass Section"}
                                           </span>
                                         </>
                                       );
                                     }

                                     // Normal flow ordinary vehicle
                                    const currentVehicleStatus = String(entityStatuses.vehicles[v.id] || v.status || "").toLowerCase();
                                    const isVehicleApproved = currentVehicleStatus === "approved";
                                    const isVehicleRejected = currentVehicleStatus === "rejected";
                                    const isVehicleReverted = currentVehicleStatus === "reverted";

                                    return (
                                      <span
                                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                          isVehicleApproved
                                            ? "bg-emerald-100 text-emerald-700"
                                            : isVehicleRejected
                                              ? "bg-red-100 text-red-700"
                                              : isVehicleReverted
                                                ? "bg-amber-100 text-amber-700"
                                                : "bg-amber-100 text-amber-700"
                                        }`}
                                      >
                                        {isVehicleApproved
                                          ? "✓ Pass Section"
                                          : isVehicleRejected
                                            ? "✕ Pass Section Rejected"
                                            : isVehicleReverted
                                              ? "↩ Pass Section Reverted"
                                              : "⏳ Pending Pass Section"}
                                      </span>
                                    );
                                  })()}
                                </div>
                              </td>
                              <td className="p-3 text-right">
                                <div className="flex justify-end items-center gap-3">
                                  {(() => {
                                    const isPassApproved = [
                                      "approved",
                                      "completed",
                                      "issued",
                                    ].includes(
                                      String(
                                        selectedRequest?.status || "",
                                      ).toLowerCase(),
                                    );

                                    let rawVehicleStatus =
                                      entityStatuses.vehicles[v.id];

                                    if (!rawVehicleStatus) {
                                      if (v.conversionWorkflowState) {
                                        rawVehicleStatus =
                                          v.conversionStatus || "PENDING";
                                      } else if (
                                        isPassApproved &&
                                        String(
                                          v.status || "",
                                        ).toLowerCase() === "pending"
                                      ) {
                                        rawVehicleStatus = "APPROVED";
                                      } else {
                                        rawVehicleStatus =
                                          v.status || v.decision || "";
                                      }
                                    }

                                    const vehicleStatus = String(
                                      rawVehicleStatus || "",
                                    ).toUpperCase();

                                    const vehicleRemark =
                                      entityRemarks.vehicles[v.id] ||
                                      v.revertReason ||
                                      v.rejectedReason;

                                    return (
                                      <>
                                        {vehicleStatus && (
                                          <span
                                            className={`px-2 py-1 rounded text-[10px] font-bold ${vehicleStatus === "APPROVED"
                                                ? "bg-emerald-100 text-emerald-700"
                                                : vehicleStatus === "REVERTED" ||
                                                  vehicleStatus === "PENDING"
                                                  ? "bg-amber-100 text-amber-700"
                                                  : "bg-red-100 text-red-700"
                                              }`}
                                          >
                                            {vehicleStatus}
                                          </span>
                                        )}

                                        {(vehicleStatus === "REJECTED" ||
                                          vehicleStatus === "REVERTED") &&
                                          vehicleRemark && (
                                            <div
                                              className={`mt-1 text-[10px] p-1 rounded border inline-block ${vehicleStatus === "REVERTED"
                                                  ? "text-amber-600 bg-amber-50 border-amber-100"
                                                  : "text-red-600 bg-red-50 border-red-100"
                                                }`}
                                            >
                                              {vehicleStatus === "REVERTED"
                                                ? "Revert: "
                                                : "Reason: "}
                                              {vehicleRemark}
                                            </div>
                                          )}
                                      </>
                                    );
                                  })()}
                                  {!isViewMode &&
                                    canUserVerifyVehicle(v) && (
                                      <button
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          setEntityModal({
                                            isOpen: true,
                                            data: v,
                                            type: "vehicle",
                                          });
                                          setCurrentRemark(
                                            entityRemarks.vehicles[v.id] || "",
                                          );
                                        }}
                                        className={`${getItemCategoryTag(v, false)?.btnClass || "bg-[#0a1e4d] hover:bg-blue-900 text-white"} px-4 py-1.5 rounded-lg text-xs font-bold transition-colors shadow-sm`}
                                      >
                                        {entityStatuses.vehicles[v.id]
                                          ? "Re-verify"
                                          : "Verify"}
                                      </button>
                                    )}
                                </div>
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                )}

              {!isViewMode && selectedRequest && !hasAssignedEntities && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 flex items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
                  <span>
                    This pass request contains no personnel or vehicles that require your approval at this stage.
                  </span>
                </div>
              )}
            </div>

            <div className="flex justify-between items-center p-5 border-t border-slate-200 bg-white rounded-b-2xl">
              <span className="text-xs text-slate-500 font-medium flex items-center gap-1.5">
                {!hasAssignedEntities ? (
                  <span className="text-slate-400 font-medium flex items-center gap-1">
                    <AlertCircle className="h-4 w-4 text-slate-400" />
                    No actions required for your role.
                  </span>
                ) : hasUnverifiedEntities ? (
                  <>
                    <AlertCircle className="h-4 w-4 text-amber-500 shrink-0" />
                    <span className="text-amber-700 font-medium">
                      {unverifiedPersonsList.length + unverifiedVehiclesList.length}{" "}
                      assigned entity(ies) pending review. Please verify all entities before submitting.
                    </span>
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                    <span className="text-emerald-700 font-medium">
                      All assigned entities verified. Ready to submit review.
                    </span>
                  </>
                )}
              </span>
              {!isViewMode && hasAssignedEntities && (
                <button
                  onClick={handleSubmitReview}
                  disabled={isSubmitting || hasUnverifiedEntities}
                  title={
                    hasUnverifiedEntities
                      ? "Please verify all assigned entities before submitting."
                      : ""
                  }
                  className={`px-8 py-2.5 rounded-xl font-bold transition-all ${
                    isSubmitting || hasUnverifiedEntities
                      ? "bg-slate-200 text-slate-400 cursor-not-allowed shadow-none border border-slate-300"
                      : "bg-orange-600 hover:bg-orange-700 text-white cursor-pointer shadow-md hover:shadow-lg active:scale-95"
                  }`}
                >
                  {isSubmitting ? "Submitting..." : "Submit Complete Review"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* EXHAUSTIVE INDIVIDUAL DOSSIER (NESTED MODAL) */}
      {/* ============================================================== */}
      {entityModal.isOpen && entityModal.data && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 animate-in zoom-in-95 duration-200">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl flex flex-col h-[90vh] overflow-hidden border border-slate-200">
            <div className="flex justify-between items-center px-6 py-4 bg-slate-800 text-white border-b border-slate-700 shrink-0">
              <div className="flex items-center gap-3">
                {entityModal.type === "person" ? (
                  <User className="h-6 w-6 text-orange-400" />
                ) : (
                  <Truck className="h-6 w-6 text-orange-400" />
                )}
                <div>
                  <h3 className="text-lg font-bold leading-tight">
                    {entityModal.type === "person"
                      ? entityModal.data.name
                      : entityModal.data.registrationNo}
                  </h3>
                  <p className="text-xs text-slate-300 font-medium">
                    {isViewMode
                      ? "Entity Details (Read Only)"
                      : "Complete Entity Verification"}
                  </p>
                </div>
              </div>
              <button
                onClick={() =>
                  setEntityModal({ isOpen: false, data: null, type: null })
                }
                className="text-white/70 hover:text-white p-1 bg-slate-700 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 bg-slate-50 space-y-6">
              {(() => {
                const data = entityModal.data || {};
                const isConversion =
                  Boolean(data.conversionWorkflowState) ||
                  Boolean(data.conversionStatus) ||
                  Boolean(data.conversionStartDate) ||
                  Boolean(data.conversion_start_date) ||
                  Boolean(data.conversionPurpose) ||
                  Boolean(data.conversion_purpose) ||
                  Boolean(data.isConversionRequest);

                const isFreshEssential =
                  !isConversion &&
                  (Boolean(data.essentialWorkflowState) ||
                    Boolean(data.isEssentialPass) ||
                    data.passType === "ESSENTIAL" ||
                    data.pass_type === "ESSENTIAL" ||
                    Boolean(selectedRequest?.isEssentialPass));

                if (!isConversion && !isFreshEssential) return null;

                const reqLetterPath =
                  data.conversionRequisitionFilePath ||
                  data.requisitionLetterPath ||
                  data.conversionDocumentPath ||
                  data.conversion_document_path ||
                  data.document_path ||
                  selectedRequest?.requisitionLetterFilePath ||
                  selectedRequest?.conversionRequisitionFilePath ||
                  (selectedRequest?.vehicles || []).find(
                    (v) =>
                      v.conversionRequisitionFilePath ||
                      v.requisitionLetterPath,
                  )?.conversionRequisitionFilePath ||
                  (selectedRequest?.vehicles || []).find(
                    (v) =>
                      v.conversionRequisitionFilePath ||
                      v.requisitionLetterPath,
                  )?.requisitionLetterPath ||
                  (selectedRequest?.persons || []).find(
                    (p) =>
                      p.conversionRequisitionFilePath ||
                      p.requisitionLetterPath,
                  )?.conversionRequisitionFilePath ||
                  (selectedRequest?.persons || []).find(
                    (p) =>
                      p.conversionRequisitionFilePath ||
                      p.requisitionLetterPath,
                  )?.requisitionLetterPath;

                if (isConversion) {
                  return (
                    <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-xl border border-amber-200 p-5 shadow-sm space-y-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Sparkles className="h-5 w-5 text-amber-600 animate-pulse" />
                          <h4 className="text-sm font-black text-amber-900 uppercase tracking-wider">
                            Essential Access Conversion Request Details
                          </h4>
                        </div>
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-200 text-amber-800">
                          {data.conversionWorkflowState ||
                            data.conversionStatus ||
                            "PENDING_CONVERSION"}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div>
                          <span className="text-[10px] font-bold uppercase text-slate-500 block">
                            Conversion Start Date
                          </span>
                          <span className="text-xs font-bold text-slate-800">
                            {data.conversionStartDate ||
                              data.conversion_start_date
                              ? String(
                                data.conversionStartDate ||
                                data.conversion_start_date,
                              ).split("T")[0]
                              : "-"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase text-slate-500 block">
                            Conversion End Date
                          </span>
                          <span className="text-xs font-bold text-slate-800">
                            {data.conversionEndDate || data.conversion_end_date
                              ? String(
                                data.conversionEndDate ||
                                data.conversion_end_date,
                              ).split("T")[0]
                              : "-"}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase text-slate-500 block">
                            Purpose
                          </span>
                          <span className="text-xs font-bold text-slate-800">
                            {data.conversionPurpose ||
                              data.conversion_purpose ||
                              "-"}
                          </span>
                        </div>
                      </div>

                      {reqLetterPath && (
                        <div className="pt-3 border-t border-amber-200 flex items-center justify-between">
                          <span className="text-xs font-bold text-amber-900">
                            Applicant Requisition Letter PDF:
                          </span>
                          <div className="w-64">
                            <DocumentCard
                              label="View Requisition Letter (PDF)"
                              filePath={reqLetterPath}
                              documentType="conversionRequisition"
                              passRequestId={
                                data.passRequestId || selectedRequest?.id
                              }
                              onView={handleViewDoc}
                              entityIndex={extractEntityIndex(data.id)}
                              isVendorPass={
                                selectedRequest?.originType === "VENDOR"
                              }
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                return null;
              })()}

              {/* SECTION 1: Identity & Profile Details */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-3 bg-slate-100 border-b border-slate-200">
                  <h4 className="text-xs font-black text-[#0a1e4d] uppercase tracking-widest flex items-center gap-2">
                    <Briefcase className="h-4 w-4" /> Identity & Profile
                  </h4>
                </div>
                <div className="p-5 grid grid-cols-2 md:grid-cols-4 gap-y-6 gap-x-4">
                  {entityModal.type === "person" ? (
                    <>
                      <DetailItem
                        label="Pass No."
                        value={entityModal.data.personPassNo || "Not Issued"}
                        highlight
                      />
                      <DetailItem
                        label="Full Name"
                        value={entityModal.data.name}
                        highlight
                      />
                      <DetailItem
                        label="HEP Type"
                        value={formatHepType(
                          entityModal.data.hepType ||
                          entityModal.data.hepTypeId,
                        )}
                      />
                      <DetailItem
                        label="Designation"
                        value={entityModal.data.designationId}
                      />
                      <DetailItem
                        label="Aadhar No."
                        value={entityModal.data.aadharNo}
                      />
                      <DetailItem
                        label="Mobile No."
                        value={entityModal.data.mobile}
                      />
                      <DetailItem
                        label="Email"
                        value={entityModal.data.email}
                      />
                      <DetailItem
                        label="Nationality"
                        value={entityModal.data.nationality}
                      />
                      <DetailItem
                        icon={Calendar}
                        label="Date of Birth"
                        value={formatDobWithAge(entityModal.data.dob)}
                      />
                      <DetailItem
                        label="Country"
                        value={
                          entityModal.data.country ||
                          (String(
                            entityModal.data.nationality || "",
                          ).toUpperCase() === "FOREIGNER" ||
                            String(entityModal.data.nationality) === "2"
                            ? ""
                            : "India")
                        }
                      />
                      <DetailItem
                        label="Visa No."
                        value={entityModal.data.visaNo}
                      />
                      <DetailItem
                        label="ID Proof Type"
                        value={entityModal.data.idProofType}
                      />
                      <DetailItem
                        label="ID Proof No."
                        value={entityModal.data.idProofNumber}
                      />
                      {/* <DetailItem
                        label="QR Pass Reference"
                        value={entityModal.data.cardNumber}
                      /> */}
                      <DetailItem
                        label="CDC No."
                        value={entityModal.data.cdcNumber}
                      />
                      {entityModal.data.hepTypeId === "Seafarers" && (
                        <DetailItem
                          label="Seafarer Pass For"
                          value={entityModal.data.seafarerPassFor}
                          highlight
                        />
                      )}
                      <DetailItem
                        label="With Two-Wheeler?"
                        value={entityModal.data.withTwoWheeler ? "YES" : "NO"}
                      />
                      {entityModal.data.withTwoWheeler && (
                        <DetailItem
                          label="Two-Wheeler No."
                          value={entityModal.data.vehicleNo}
                        />
                      )}
                    </>
                  ) : (
                    <>
                      <DetailItem
                        label="Pass No."
                        value={entityModal.data.vehiclePassNo || "Not Issued"}
                        highlight
                      />
                      <DetailItem
                        label="Registration No."
                        value={entityModal.data.registrationNo}
                        highlight
                      />
                      <DetailItem
                        label="Vehicle Type"
                        value={
                          entityModal.data.vehicleTypeName ||
                          entityModal.data.vehicle_type_name ||
                          entityModal.data.vehicleType ||
                          entityModal.data.vehicleTypeId ||
                          entityModal.data.type ||
                          "-"
                        }
                      />
                      {/* <DetailItem
                        label="QR Pass Reference"
                        value={entityModal.data.qrCode || entityModal.data.qrPassReference || entityModal.data.rfidCardNumber}
                      /> */}
                      <DetailItem
                        label="Insurance Expiry"
                        value={entityModal.data.insuranceExpiry}
                      />
                      <DetailItem
                        label="RC Validity"
                        value={entityModal.data.rcValidity}
                      />
                    </>
                  )}
                </div>
              </div>

              {/* SECTION 2: Pass parameters & Areas */}
              <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
                <div className="px-5 py-3 bg-slate-100 border-b border-slate-200">
                  <h4 className="text-xs font-black text-[#0a1e4d] uppercase tracking-widest flex items-center gap-2">
                    <MapPin className="h-4 w-4" /> Pass Parameters & Logistics
                  </h4>
                </div>
                <div className="p-5 grid grid-cols-2 md:grid-cols-4 gap-y-6 gap-x-4">
                  <DetailItem
                    label="Access Area"
                    value={formatAccessArea(
                      entityModal.data.accessAreaId ||
                      entityModal.data.accessArea,
                    )}
                    highlight
                  />
                  <DetailItem
                    label="Pass Type"
                    value={formatPassType(entityModal.data.passType)}
                    highlight
                  />
                  <DetailItem
                    label="Pass Period"
                    value={formatPassPeriod(
                      entityModal.data.passPeriod,
                      entityModal.data.passType,
                    )}
                  />
                  <DetailItem
                    label="Valid From Date"
                    value={entityModal.data.dateFrom}
                  />
                  <DetailItem
                    label="Valid To Date"
                    value={entityModal.data.dateTo}
                  />
                  {entityModal.data.validUptoTime && (
                    <DetailItem
                      label="Valid Upto Time"
                      value={entityModal.data.validUptoTime}
                    />
                  )}
                  <DetailItem
                    label="Calculated Amount"
                    value={`₹${entityModal.data.amount ?? selectedRequest?.amount ?? "0.00"}`}
                  />
                </div>
              </div>

              {/* SECTION 3: Exact JSON Uploaded Document Keys */}
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                  <FileText className="h-4 w-4" /> Attached Mandatory Documents
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {entityModal.type === "person" ? (
                    <>
                      {entityModal.data.photoFilePath && (
                        <div className="row-span-2 col-span-1 md:col-span-1 bg-white p-4 rounded-xl border border-slate-200 flex flex-col items-center justify-center text-center">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">
                            Passport Photo
                          </span>

                          {/* WRAPPED IN A CLICKABLE CONTAINER WITH HOVER EFFECT */}
                          <div
                            className="relative group cursor-pointer"
                            onClick={() =>
                              handleViewDoc(
                                selectedRequest.id,
                                "personPhoto",
                                entityModal.data.photoFilePath,
                                extractEntityIndex(entityModal.data.id),
                                selectedRequest.originType === "VENDOR",
                              )
                            }
                            title="Click to Enlarge Photo"
                          >
                            <img
                              src={`${AGENT_API}/pass-request/viewPassRequestsDocument?passRequestId=${selectedRequest.id}&documentType=personPhoto&entityIndex=${extractEntityIndex(entityModal.data.id)}&isVendorPass=${selectedRequest.originType === "VENDOR"}`}
                              alt="Passport Photo"
                              className="w-24 h-28 object-cover rounded-lg border border-slate-200 shadow-sm bg-slate-50 group-hover:opacity-75 transition-opacity"
                              onError={(e) => {
                                e.target.onerror = null;
                                e.target.src =
                                  "https://via.placeholder.com/100x120?text=Image+Error";
                              }}
                            />
                            {/* OVERLAY ICON THAT APPEARS ON HOVER */}
                            <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-black/20 rounded-lg">
                              <Maximize className="h-6 w-6 text-white drop-shadow-md" />
                            </div>
                          </div>
                        </div>
                      )}

                      <DocumentCard
                        label="Aadhar Card Document"
                        filePath={entityModal.data.aadharPDFFilePATH}
                        documentType="personAadhar"
                        passRequestId={selectedRequest.id}
                        onView={handleViewDoc}
                        entityIndex={extractEntityIndex(entityModal.data.id)}
                        isVendorPass={selectedRequest.originType === "VENDOR"}
                      />
                      <DocumentCard
                        label="Additional ID Proof"
                        filePath={entityModal.data.idProofFilePath}
                        documentType="personIdProof"
                        passRequestId={selectedRequest.id}
                        onView={handleViewDoc}
                        entityIndex={extractEntityIndex(entityModal.data.id)}
                        isVendorPass={selectedRequest.originType === "VENDOR"}
                      />
                      <DocumentCard
                        label="Driver License"
                        filePath={entityModal.data.driverLicensePath}
                        documentType="driverLicense"
                        passRequestId={selectedRequest.id}
                        onView={handleViewDoc}
                        entityIndex={extractEntityIndex(entityModal.data.id)}
                        isVendorPass={selectedRequest.originType === "VENDOR"}
                      />
                      <DocumentCard
                        label="Police Verification"
                        filePath={entityModal.data.policeVerificationPath}
                        documentType="policeVerification"
                        passRequestId={selectedRequest.id}
                        onView={handleViewDoc}
                        entityIndex={extractEntityIndex(entityModal.data.id)}
                        isVendorPass={selectedRequest.originType === "VENDOR"}
                      />
                      <DocumentCard
                        label="Proof Of Employment"
                        filePath={entityModal.data.employmentProofPath}
                        documentType="employmentProof"
                        passRequestId={selectedRequest.id}
                        onView={handleViewDoc}
                        entityIndex={extractEntityIndex(entityModal.data.id)}
                        isVendorPass={selectedRequest.originType === "VENDOR"}
                      />
                      <DocumentCard
                        label="CHA License"
                        filePath={entityModal.data.chaLicensePath}
                        documentType="chaLicenseCopy"
                        passRequestId={selectedRequest.id}
                        onView={handleViewDoc}
                        entityIndex={extractEntityIndex(entityModal.data.id)}
                        isVendorPass={selectedRequest.originType === "VENDOR"}
                      />
                      <DocumentCard
                        label="Passport Document"
                        filePath={entityModal.data.passportPath}
                        documentType="passportDoc"
                        passRequestId={selectedRequest.id}
                        onView={handleViewDoc}
                        entityIndex={extractEntityIndex(entityModal.data.id)}
                        isVendorPass={selectedRequest.originType === "VENDOR"}
                      />
                      <DocumentCard
                        label="Visa"
                        filePath={entityModal.data.visaDocPath}
                        documentType="visaDoc"
                        passRequestId={selectedRequest.id}
                        onView={handleViewDoc}
                        entityIndex={extractEntityIndex(entityModal.data.id)}
                        isVendorPass={selectedRequest.originType === "VENDOR"}
                      />
                      <DocumentCard
                        label="Immigration Clearance"
                        filePath={entityModal.data.immigrationDocPath}
                        documentType="immigrationDoc"
                        passRequestId={selectedRequest.id}
                        onView={handleViewDoc}
                        entityIndex={extractEntityIndex(entityModal.data.id)}
                        isVendorPass={selectedRequest.originType === "VENDOR"}
                      />
                      <DocumentCard
                        label="CDC Document"
                        filePath={entityModal.data.cdcDocumentPath}
                        documentType="cdcDocument"
                        passRequestId={selectedRequest.id}
                        onView={handleViewDoc}
                        entityIndex={extractEntityIndex(entityModal.data.id)}
                        isVendorPass={selectedRequest.originType === "VENDOR"}
                      />
                      {(entityModal.data.conversionRequisitionFilePath ||
                        entityModal.data.requisitionLetterPath ||
                        entityModal.data.conversionWorkflowState ||
                        entityModal.data.conversionStatus ||
                        selectedRequest?.requisitionLetterFilePath ||
                        selectedRequest?.conversionRequisitionFilePath) && (
                          <DocumentCard
                            label={
                              entityModal.data.conversionWorkflowState ||
                                entityModal.data.conversionRequisitionFilePath
                                ? "Requisition Letter (Conversion)"
                                : "Requisition Letter"
                            }
                            filePath={
                              entityModal.data.conversionRequisitionFilePath ||
                              entityModal.data.requisitionLetterPath ||
                              selectedRequest?.requisitionLetterFilePath ||
                              selectedRequest?.conversionRequisitionFilePath ||
                              "conversion_requisition.pdf"
                            }
                            documentType={
                              entityModal.data.conversionWorkflowState ||
                                entityModal.data.conversionRequisitionFilePath
                                ? "conversionRequisition"
                                : "passRequisitionLetter"
                            }
                            passRequestId={
                              entityModal.data.passRequestId ||
                              selectedRequest?.id
                            }
                            onView={handleViewDoc}
                            entityIndex={extractEntityIndex(entityModal.data.id)}
                            isVendorPass={
                              selectedRequest?.originType === "VENDOR"
                            }
                          />
                        )}
                      {(selectedRequest?.authLetterFilePath ||
                        selectedRequest?.workOrderFilePath) && (
                          <DocumentCard
                            label="Licence / Work Order / Contract"
                            filePath={
                              selectedRequest?.authLetterFilePath ||
                              selectedRequest?.workOrderFilePath
                            }
                            documentType="authLetter"
                            passRequestId={
                              entityModal.data.passRequestId ||
                              selectedRequest?.id
                            }
                            onView={handleViewDoc}
                            entityIndex={extractEntityIndex(entityModal.data.id)}
                            isVendorPass={
                              selectedRequest?.originType === "VENDOR"
                            }
                          />
                        )}
                    </>
                  ) : (
                    <>
                      {(entityModal.data.conversionRequisitionFilePath ||
                        entityModal.data.requisitionLetterPath ||
                        entityModal.data.conversionWorkflowState ||
                        entityModal.data.conversionStatus ||
                        selectedRequest?.requisitionLetterFilePath ||
                        selectedRequest?.conversionRequisitionFilePath) && (
                          <DocumentCard
                            label={
                              entityModal.data.conversionWorkflowState ||
                                entityModal.data.conversionRequisitionFilePath
                                ? "Requisition Letter (Conversion)"
                                : "Requisition Letter"
                            }
                            filePath={
                              entityModal.data.conversionRequisitionFilePath ||
                              entityModal.data.requisitionLetterPath ||
                              selectedRequest?.requisitionLetterFilePath ||
                              selectedRequest?.conversionRequisitionFilePath ||
                              "conversion_requisition.pdf"
                            }
                            documentType={
                              entityModal.data.conversionWorkflowState ||
                                entityModal.data.conversionRequisitionFilePath
                                ? "conversionRequisition"
                                : "passRequisitionLetter"
                            }
                            passRequestId={
                              entityModal.data.passRequestId ||
                              selectedRequest?.id
                            }
                            onView={handleViewDoc}
                            entityIndex={extractEntityIndex(entityModal.data.id)}
                            isVendorPass={
                              selectedRequest?.originType === "VENDOR"
                            }
                          />
                        )}
                      {(selectedRequest?.authLetterFilePath ||
                        selectedRequest?.workOrderFilePath) && (
                          <DocumentCard
                            label="Licence / Work Order / Contract"
                            filePath={
                              selectedRequest?.authLetterFilePath ||
                              selectedRequest?.workOrderFilePath
                            }
                            documentType="authLetter"
                            passRequestId={
                              entityModal.data.passRequestId ||
                              selectedRequest?.id
                            }
                            onView={handleViewDoc}
                            entityIndex={extractEntityIndex(entityModal.data.id)}
                            isVendorPass={
                              selectedRequest?.originType === "VENDOR"
                            }
                          />
                        )}
                      <DocumentCard
                        label="RC/NOC Document"
                        filePath={entityModal.data.scannedCopyFilePath}
                        documentType="vehicleRC"
                        passRequestId={selectedRequest.id}
                        onView={handleViewDoc}
                        entityIndex={extractEntityIndex(entityModal.data.id)}
                        isVendorPass={selectedRequest.originType === "VENDOR"}
                      />
                      <DocumentCard
                        label="Insurance Document"
                        filePath={entityModal.data.insuranceFilePath}
                        documentType="vehicleInsurance"
                        passRequestId={selectedRequest.id}
                        onView={handleViewDoc}
                        entityIndex={extractEntityIndex(entityModal.data.id)}
                        isVendorPass={selectedRequest.originType === "VENDOR"}
                      />
                      <DocumentCard
                        label="Permit Document"
                        filePath={entityModal.data.permitFilePath}
                        documentType="vehiclePermit"
                        passRequestId={selectedRequest.id}
                        onView={handleViewDoc}
                        entityIndex={extractEntityIndex(entityModal.data.id)}
                        isVendorPass={selectedRequest.originType === "VENDOR"}
                      />
                      <DocumentCard
                        label="Fitness Certificate"
                        filePath={entityModal.data.fitnessFilePath}
                        documentType="vehicleFitness"
                        passRequestId={selectedRequest.id}
                        onView={handleViewDoc}
                        entityIndex={extractEntityIndex(entityModal.data.id)}
                        isVendorPass={selectedRequest.originType === "VENDOR"}
                      />
                      <DocumentCard
                        label="Request Letter"
                        filePath={entityModal.data.requestLetterPath}
                        documentType="vehicleRequestLetter"
                        passRequestId={selectedRequest.id}
                        onView={handleViewDoc}
                        entityIndex={extractEntityIndex(entityModal.data.id)}
                        isVendorPass={selectedRequest.originType === "VENDOR"}
                      />
                      <DocumentCard
                        label="Tax Document"
                        filePath={entityModal.data.taxFilePath}
                        documentType="vehicleTax"
                        passRequestId={selectedRequest.id}
                        onView={handleViewDoc}
                        entityIndex={extractEntityIndex(entityModal.data.id)}
                        isVendorPass={selectedRequest.originType === "VENDOR"}
                      />
                      <DocumentCard
                        label="Emission Certificate (PUC)"
                        filePath={entityModal.data.emissionFilePath}
                        documentType="vehicleEmission"
                        passRequestId={selectedRequest.id}
                        onView={handleViewDoc}
                        entityIndex={extractEntityIndex(entityModal.data.id)}
                        isVendorPass={selectedRequest.originType === "VENDOR"}
                      />
                    </>
                  )}
                </div>
              </div>

              {/* REJECTION/REVERT REMARKS SECTION */}
              <div className="bg-orange-50 p-5 rounded-xl border border-orange-200 shadow-sm mt-4">
                <label className="block text-xs font-bold text-orange-900 uppercase tracking-wider mb-2">
                  Authority Remarks (Required for Rejection or Revert)
                </label>
                <textarea
                  value={currentRemark}
                  onChange={(e) => setCurrentRemark(e.target.value)}
                  disabled={isViewMode}
                  className="w-full border border-orange-200 rounded-lg p-3 text-sm focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500 outline-none bg-white shadow-inner"
                  rows="3"
                  placeholder="Enter specific remarks if rejecting or reverting this entity..."
                />
              </div>
            </div>

            <div className="flex justify-between items-center p-5 border-t border-slate-200 bg-white shrink-0">
              <span className="text-xs text-slate-500 font-medium">
                Record decisions individually per entity.
              </span>
              {!isViewMode && (
                <div className="flex gap-4">
                  <button
                    onClick={() => handleEntityDecision("REJECTED")}
                    className="bg-red-50 text-red-600 border border-red-200 px-6 py-3 rounded-xl font-bold hover:bg-red-100 transition-colors flex items-center gap-2 uppercase text-sm tracking-wider"
                  >
                    <XCircle className="h-5 w-5" /> Reject
                  </button>
                  <button
                    onClick={() => handleEntityDecision("REVERTED")}
                    className="bg-amber-100 text-amber-700 border border-amber-300 px-6 py-3 rounded-xl font-bold hover:bg-amber-200 transition-colors flex items-center gap-2 uppercase text-sm tracking-wider"
                  >
                    <RefreshCw className="h-5 w-5" /> Revert
                  </button>
                  <button
                    onClick={() => handleEntityDecision("APPROVED")}
                    className="bg-emerald-600 text-white px-6 py-3 rounded-xl font-bold shadow-md hover:bg-emerald-700 transition-colors flex items-center gap-2 uppercase text-sm tracking-wider"
                  >
                    <CheckCircle2 className="h-5 w-5" /> Approve
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ============================================================== */}
      {/* PDF VIEWER OVERLAY */}
      {/* ============================================================== */}
      {viewingDocUrl && (
        <div
          className={`fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm transition-all duration-300 ${isFullscreen ? "p-0" : "p-4 md:p-8"}`}
        >
          <div
            className={`bg-white w-full h-full flex flex-col overflow-hidden shadow-2xl transition-all duration-300 ${isFullscreen ? "max-w-full rounded-none border-none" : "max-w-6xl rounded-xl border border-slate-700"}`}
          >
            <div className="flex justify-between items-center px-4 py-3 bg-slate-800 text-white">
              <h3 className="font-bold flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-400" />
                Document Viewer
              </h3>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setIsFullscreen(!isFullscreen)}
                  className="bg-slate-700 hover:bg-slate-600 p-2 rounded-lg transition-colors"
                  title={isFullscreen ? "Exit Fullscreen" : "Maximize"}
                >
                  {isFullscreen ? (
                    <Minimize className="h-5 w-5" />
                  ) : (
                    <Maximize className="h-5 w-5" />
                  )}
                </button>
                <button
                  onClick={() => {
                    setViewingDocUrl(null);
                    setIsFullscreen(false);
                  }}
                  className="bg-slate-700 hover:bg-red-500 p-2 rounded-lg transition-colors"
                  title="Close Viewer"
                >
                  <XCircle className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Iframe / Image Container */}
            <div className="flex-1 w-full bg-slate-100 relative flex items-center justify-center p-4">
              {iframeLoading && (
                <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-slate-50">
                  <Loader2 className="h-10 w-10 text-[#ff6b00] animate-spin mb-4" />
                  <p className="text-slate-500 font-bold animate-pulse">
                    Loading document...
                  </p>
                </div>
              )}

              {isImage ? (
                <img
                  src={viewingDocUrl}
                  alt="Document Viewer"
                  className="max-w-full max-h-full object-contain relative z-0 drop-shadow-lg rounded-md"
                  onLoad={() => setIframeLoading(false)}
                />
              ) : (
                <iframe
                  src={viewingDocUrl}
                  className="w-full h-full border-none relative z-0 bg-white"
                  title="Document Viewer"
                  onLoad={() => setIframeLoading(false)}
                />
              )}
            </div>
          </div>
        </div>
      )}

      {/* REJECT UPDATE MODAL */}
      {rejectModal.isOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 animate-in zoom-in-95 duration-200">
          <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 dark:border-slate-700">
            <div className="flex justify-between items-center px-6 py-4 bg-red-600 text-white">
              <h3 className="text-base font-bold flex items-center gap-2">
                <XCircle className="h-5 w-5" />
                Reject Two-Wheeler Update
              </h3>
              <button
                onClick={() =>
                  setRejectModal({ isOpen: false, requestId: null, reason: "" })
                }
                className="text-white/70 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="p-6 space-y-3 bg-slate-50 dark:bg-slate-900">
              <label className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                Reason for Rejection <span className="text-red-500">*</span>
              </label>
              <textarea
                rows={3}
                value={rejectModal.reason}
                onChange={(e) =>
                  setRejectModal({ ...rejectModal, reason: e.target.value })
                }
                placeholder="Enter rejection reason..."
                className="w-full border border-slate-300 dark:border-slate-700 rounded-lg p-3 text-sm text-slate-700 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-red-500 bg-white dark:bg-slate-800"
              />
            </div>
            <div className="p-4 border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex justify-end gap-3">
              <button
                onClick={() =>
                  setRejectModal({ isOpen: false, requestId: null, reason: "" })
                }
                className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-700 text-sm font-bold transition-colors"
              >
                Cancel
              </button>
              <button
                onClick={handleRejectTwoWheeler}
                className="px-5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-bold shadow transition-all"
              >
                Reject Update
              </button>
            </div>
          </div>
        </div>
      )}
      {permitShare && (
        <PassPermitShareModal
          passRequestId={permitShare.passRequestId}
          referenceNo={permitShare.referenceNo}
          initialResult={permitShare.result}
          onClose={() => setPermitShare(null)}
        />
      )}
    </div>
  );
}
