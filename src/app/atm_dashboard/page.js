"use client";

import GeotagMapView from "@/components/blacklist/GeotagMapView";
import { showLocationHelp } from "@/lib/geoPermission";
import React, { useState, useEffect, useCallback, useRef } from "react";
import axios from "axios";
import { toast } from "sonner";
import {
  ShieldBan,
  ShieldCheck,
  Search,
  Plus,
  X,
  Eye,
  Truck,
  User,
  CreditCard,
  Building2,
  AlertTriangle,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Filter,
  FileText,
  ChevronRight,
  Ban,
  Loader2,
  ArrowRight,
  CircleDot,
  Banknote,
  ClipboardCheck,
  Send,
  Camera,
  MapPin,
  Download,
  Wallet,
  Globe,
  GripVertical,
  RotateCcw,
  Zap,
  Copy,
  ExternalLink,
  CalendarDays,
  UserCheck,
} from "lucide-react";
import { useBlacklistLookup, BlacklistLookupPanel } from "@/components/blacklist/EntityLookup";
import GeotagMapPicker from "@/components/blacklist/GeotagMapPicker";

// Inline IndianRupee SVG icon component to match Lucide style
const IndianRupee = ({ className, ...props }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    {...props}
  >
    <path d="M6 3h12M6 8h12M6 13h4a5.5 5.5 0 0 0 0-11M9 13l9 9" />
  </svg>
);

const ADMIN_API = process.env.NEXT_PUBLIC_ADMIN_API;

/* ─────────── Reason Code Config (fallback — overridden by API) ─────────── */
const REASON_CODES_DEFAULT = [
  { code: "001", label: "001 - Unauthorized parking", penalty: 500 },
  { code: "002", label: "002 - Tampering of documents", penalty: 1000 },
  { code: "003", label: "003 - Misbehaviour with port officials", penalty: 750 },
  { code: "004", label: "004 - Criminal offense inside port", penalty: 2000 },
  { code: "005", label: "005 - Unauthorized entry without passes caught", penalty: 1025 },
  { code: "006", label: "006 - Traffic Violation", penalty: 500 },
  { code: "007", label: "007 - Others", penalty: 0 },
];

/* ─────────── Entity type config ─────────── */
const ENTITY_TYPES = [
  { value: "VEHICLE", label: "Vehicle", icon: Truck, placeholder: "e.g. TN01AB1234", idLabel: "Vehicle Registration Number" },
  { value: "PERSON", label: "Person", icon: User, placeholder: "e.g. 1234 5678 9012", idLabel: "Aadhaar Number" },
  { value: "DRIVER", label: "Driver", icon: CreditCard, placeholder: "e.g. TN01 20200001234", idLabel: "Driving License / Aadhaar Number" },
  { value: "COMPANY", label: "Company / Firm", icon: Building2, placeholder: "e.g. COMP-001", idLabel: "User ID" },
];

const SCENARIOS = [
  { value: "TRAFFIC_VIOLATION", label: "Traffic Violation" },
  { value: "FORGED_DOCUMENTS", label: "Forged / Incorrect Documents" },
  { value: "DAMAGES", label: "Damages within Port Premises" },
];

// Auto-map reason code → scenario (removes need for manual scenario selection)
const SCENARIO_MAP = {
  "001": "TRAFFIC_VIOLATION",
  "002": "FORGED_DOCUMENTS",
  "003": "TRAFFIC_VIOLATION",
  "004": "TRAFFIC_VIOLATION",
  "005": "TRAFFIC_VIOLATION",
  "006": "TRAFFIC_VIOLATION",
  "007": "TRAFFIC_VIOLATION",
};

const STATUS_CONFIG = {
  BLACKLISTED: { color: "bg-red-50 text-red-700 border-red-200", dot: "bg-red-500", label: "Blacklisted" },
  PENDING_BLACKLIST: { color: "bg-indigo-50 text-indigo-700 border-indigo-200", dot: "bg-indigo-500 animate-pulse", label: "Pending Approval" },
  UNBLACKLIST_REQUESTED: { color: "bg-amber-50 text-amber-700 border-amber-200", dot: "bg-amber-500", label: "Unblacklist Requested" },
  UNBLACKLISTED: { color: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500", label: "Unblacklisted" },
  REJECTED: { color: "bg-slate-50 text-slate-500 border-slate-200", dot: "bg-slate-400", label: "Rejected" },
};

const PENALTY_STATUS_CONFIG = {
  NOT_APPLICABLE: { color: "text-slate-400", label: "N/A" },
  PENDING: { color: "text-amber-600 font-bold", label: "Pending" },
  PAID: { color: "text-emerald-600 font-bold", label: "Paid" },
};

/* ─────────── Detail modal presentation helpers ─────────── */
const DETAIL_THEME = {
  BLACKLISTED: { hero: "from-red-50 to-white border-red-100", tile: "bg-red-100 text-red-600" },
  PENDING_BLACKLIST: { hero: "from-indigo-50 to-white border-indigo-100", tile: "bg-indigo-100 text-indigo-600" },
  UNBLACKLIST_REQUESTED: { hero: "from-amber-50 to-white border-amber-100", tile: "bg-amber-100 text-amber-600" },
  UNBLACKLISTED: { hero: "from-emerald-50 to-white border-emerald-100", tile: "bg-emerald-100 text-emerald-600" },
  REJECTED: { hero: "from-slate-100 to-white border-slate-200", tile: "bg-slate-200 text-slate-500" },
};

const AUDIT_TONES = {
  red: "bg-red-50 text-red-600",
  slate: "bg-slate-100 text-slate-500",
  amber: "bg-amber-50 text-amber-600",
  blue: "bg-blue-50 text-blue-600",
  emerald: "bg-emerald-50 text-emerald-600",
};

const AUDIT_ACTION_META = {
  BLACKLISTED: { label: "Blacklist entry created", icon: ShieldBan, tone: "red" },
  BLACKLIST_APPROVED: { label: "Blacklisting approved", icon: CheckCircle2, tone: "red" },
  BLACKLIST_REJECTED: { label: "Blacklist request rejected", icon: XCircle, tone: "slate" },
  PENALTY_PAID: { label: "Penalty paid", icon: IndianRupee, tone: "amber" },
  COMPLIANCE_SUBMITTED: { label: "Compliance submitted", icon: ClipboardCheck, tone: "blue" },
  UNBLACKLIST_REQUESTED: { label: "Unblacklisting requested", icon: Send, tone: "amber" },
  UNBLACKLIST_APPROVED: { label: "Unblacklisting approved", icon: ShieldCheck, tone: "emerald" },
  UNBLACKLIST_REJECTED: { label: "Unblacklisting rejected", icon: XCircle, tone: "red" },
  UNBLACKLISTED: { label: "Released / unblacklisted", icon: ShieldCheck, tone: "emerald" },
  REINSTATED: { label: "Reinstated", icon: RotateCcw, tone: "emerald" },
};

const fmtDetailDateTime = (d) =>
  d
    ? new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
    : "—";

function DetailFact({ icon: Icon, label, children }) {
  return (
    <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm">
      <p className="mb-1.5 flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
        <Icon className="h-3.5 w-3.5" /> {label}
      </p>
      {children}
    </div>
  );
}

function DetailSection({ title, icon: Icon, aside, children }) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h4 className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {Icon && <Icon className="h-3.5 w-3.5" />} {title}
        </h4>
        {aside && <span className="text-[11px] font-semibold text-slate-400">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

const validateVehicleRegNo = (val) => {
  // Only accept compact no-separator format: TN01AB1234 (2 letters + 1-2 digits + 1-3 letters + 4 digits)
  const clean = val.replace(/\s/g, "");
  const regex = /^[A-Z]{2}[0-9]{1,2}[A-Z]{1,3}[0-9]{4}$/i;
  return regex.test(clean);
};

const validateAadhar = (val) => {
  const clean = val.replace(/\s/g, "");
  return /^\d{12}$/.test(clean);
};

const validateDL = (val) => {
  const clean = val.replace(/[-\s]/g, "");
  return /^[A-Z]{2}[0-9]{13}$/i.test(clean);
};

const validateDriverID = (val) => {
  return validateAadhar(val) || validateDL(val);
};

const validateCompanyID = (val) => {
  const clean = val.trim();
  return /^(190\d{6}|[a-zA-Z0-9_-]{3,20})$/.test(clean);
};

const validateName = (val) => {
  const clean = val.trim();
  if (!clean) return true;
  return /^[a-zA-Z\s.-]{2,100}$/.test(clean);
};

const validateOfficer = (val) => {
  const clean = val.trim();
  return /^[a-zA-Z\s.]{3,50}$/.test(clean);
};

/* ─────────── Main Page ─────────── */
export default function ATMBlacklistPage() {
  const [entries, setEntries] = useState([]);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("active");
  const [searchInput, setSearchInput] = useState("");
  const [entityFilter, setEntityFilter] = useState("");

  // Dynamic penalty config fetched from backend
  const [penaltyConfig, setPenaltyConfig] = useState(REASON_CODES_DEFAULT);

  // ── Drag & Drop Stat Card Order ──
  const [cardOrder, setCardOrder] = useState(["active", "pending", "penalties", "unblacklisted"]);
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);

  useEffect(() => {
    const saved = localStorage.getItem("atm-card-order");
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length === 4) {
          setCardOrder(parsed);
        }
      } catch (e) { }
    }
  }, []);

  const handleDragStart = (e, idx) => {
    setDraggedIndex(idx);
    e.dataTransfer.effectAllowed = "move";
  };

  const handleDragOver = (e, idx) => {
    e.preventDefault();
    if (dragOverIndex !== idx) setDragOverIndex(idx);
  };

  const handleDrop = (e, idx) => {
    e.preventDefault();
    if (draggedIndex === null) return;
    const newOrder = [...cardOrder];
    const [draggedItem] = newOrder.splice(draggedIndex, 1);
    newOrder.splice(idx, 0, draggedItem);
    setCardOrder(newOrder);
    localStorage.setItem("atm-card-order", JSON.stringify(newOrder));
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const handleDragEnd = () => {
    setDraggedIndex(null);
    setDragOverIndex(null);
  };

  const resetCardOrder = () => {
    const defaultOrder = ["active", "pending", "penalties", "unblacklisted"];
    setCardOrder(defaultOrder);
    localStorage.removeItem("atm-card-order");
    toast.success("Stat card layout reset to default!");
  };
  const [currentUser, setCurrentUser] = useState(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("user");
      return stored ? JSON.parse(stored) : null;
    }
    return null;
  });

  const canApproveBlacklist =
    currentUser?.role?.toLowerCase() === "atm" ||
    currentUser?.username?.toLowerCase() === "atm";

  // Create Modal & Form
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    entity_type: "VEHICLE",
    identifier: "",
    entity_name: "",
    reason: "",
    scenario: "TRAFFIC_VIOLATION",
    has_penalty: true,
    penalty_amount: "1270",
    reason_code: "001",
    authorizing_officer: "",
    geotag_latitude: "",
    geotag_longitude: "",
    geotag_accuracy: "",
    permit_one_gate_out: false,
  });
  const [supportingFile, setSupportingFile] = useState(null);
  const [geotagStatus, setGeotagStatus] = useState("No location tagged");
  const [createLoading, setCreateLoading] = useState(false);

  // Detail Modal
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [detailEntry, setDetailEntry] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  // In-page image preview (lightbox) — avoids opening evidence photos in a new tab
  const [imagePreview, setImagePreview] = useState(null);

  // NOTE: Payment checkout has been removed from ATM portal.
  // Penalty payments must be made by the company via the Company Dashboard.

  // Action states
  const [actionLoading, setActionLoading] = useState(false);
  const [complianceNotes, setComplianceNotes] = useState("");
  const [actionRemarks, setActionRemarks] = useState("");
  const [directRemarks, setDirectRemarks] = useState("");

  const getAuthHeaders = () => ({
    Authorization: `Bearer ${localStorage.getItem("accessToken")}`,
  });

  // Live lookup while typing the identifier: flags existing blacklist entries
  // and auto-fills the Name field from APACS pass / agent records.
  const entityLookup = useBlacklistLookup({
    apiBase: ADMIN_API,
    getHeaders: getAuthHeaders,
    entityType: createForm.entity_type,
    identifier: isCreateOpen ? createForm.identifier : "",
    currentName: createForm.entity_name,
    setName: (name) => setCreateForm((f) => ({ ...f, entity_name: name })),
  });

  useEffect(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("user");
      if (stored) {
        const u = JSON.parse(stored);
        setCurrentUser(u);
        setCreateForm((prev) => ({
          ...prev,
          authorizing_officer: u.username ? u.username.split("@")[0] : "ATM Officer",
        }));
      }
    }
  }, [isCreateOpen]);

  /* ── Fetch data ── */
  const fetchEntries = useCallback(async () => {
    try {
      const params = new URLSearchParams({ limit: "100" });
      if (activeTab === "active") params.set("status", "BLACKLISTED");
      else if (activeTab === "pending") params.set("status", "PENDING_BLACKLIST");
      else if (activeTab === "requests") params.set("status", "UNBLACKLIST_REQUESTED");
      if (entityFilter) params.set("entity_type", entityFilter);
      if (searchInput) params.set("search", searchInput);

      const res = await axios.get(`${ADMIN_API}/blacklist/list?${params}`, {
        headers: getAuthHeaders(),
      });

      if (res.data.success) {
        setEntries(res.data.data || []);
      }
    } catch (err) {
      console.error("Fetch error:", err);
      toast.error("Failed to load blacklist entries");
    } finally {
      setLoading(false);
    }
  }, [activeTab, entityFilter, searchInput]);

  const fetchStats = useCallback(async () => {
    try {
      const res = await axios.get(`${ADMIN_API}/blacklist/stats`, {
        headers: getAuthHeaders(),
      });
      if (res.data.success) setStats(res.data.data);
    } catch (err) {
      console.error("Stats error:", err);
    }
  }, []);

  useEffect(() => {
    fetchEntries();
    fetchStats();
  }, [fetchEntries, fetchStats]);

  /* ── Fetch dynamic penalty config from backend ── */
  const fetchPenaltyConfig = useCallback(async () => {
    try {
      const res = await axios.get(`${ADMIN_API}/blacklist/penalty-config`, {
        headers: getAuthHeaders(),
      });
      if (res.data.success && res.data.data?.length > 0) {
        const mapped = res.data.data.map((cfg) => ({
          code: cfg.reason_code,
          label: `${cfg.reason_code} - ${cfg.reason_label}`,
          penalty: parseFloat(cfg.default_amount) || 0,
          isMandatory: cfg.is_mandatory,
          minAmount: parseFloat(cfg.min_amount) || 0,
        }));
        setPenaltyConfig(mapped);
      }
    } catch (err) {
      // Silently fall back to defaults — penalty-config table may not be ready yet
      console.warn("Could not load penalty config from server, using defaults:", err.message);
    }
  }, []);

  useEffect(() => {
    fetchPenaltyConfig();
  }, [fetchPenaltyConfig]);

  /* ── High-Accuracy GPS Geotagging ── */
  const [gpsLoading, setGpsLoading] = useState(false);

  /* ── Geotag (map picker lives in components/blacklist/GeotagMapPicker) ── */
  const [geotagEnabled, setGeotagEnabled] = useState(false);

  const handleMapPick = (lat, lon) => {
    const latStr = Number(lat).toFixed(7);
    const lonStr = Number(lon).toFixed(7);
    setCreateForm((prev) => ({ ...prev, geotag_latitude: latStr, geotag_longitude: lonStr, geotag_accuracy: "0" }));
    setGeotagStatus(`✅ Location confirmed on map · Lat ${latStr}, Lon ${lonStr}`);
  };

  const clearGeotag = () => {
    setCreateForm((prev) => ({ ...prev, geotag_latitude: "", geotag_longitude: "", geotag_accuracy: "" }));
    setGeotagStatus("No location tagged");
  };

  const captureGeotag = () => {
    if (!navigator.geolocation) {
      setGeotagStatus("Geolocation not supported by this browser");
      toast.error("GPS not available. Please use a modern browser.");
      return;
    }

    setGpsLoading(true);
    setGeotagStatus("Acquiring GPS signal...");

    let bestPosition = null;
    let watchId = null;
    let attempts = 0;
    const MAX_ATTEMPTS = 6;
    const ACCURACY_THRESHOLD = 30; // Accept ≤ 30 metres as "good"

    const applyPosition = (pos) => {
      const lat = pos.coords.latitude.toFixed(7);
      const lon = pos.coords.longitude.toFixed(7);
      const acc = pos.coords.accuracy.toFixed(1);
      setCreateForm((prev) => ({
        ...prev,
        geotag_latitude: lat,
        geotag_longitude: lon,
        geotag_accuracy: acc,
      }));
      const quality =
        pos.coords.accuracy <= 10
          ? "Excellent"
          : pos.coords.accuracy <= 30
            ? "Good"
            : pos.coords.accuracy <= 80
              ? "Fair"
              : "Poor";
      setGeotagStatus(
        `✅ Tagged (${quality}) · Lat ${lat}, Lon ${lon} · ±${acc}m`
      );
    };

    const stopWatch = () => {
      if (watchId !== null) {
        navigator.geolocation.clearWatch(watchId);
        watchId = null;
      }
      setGpsLoading(false);
    };

    watchId = navigator.geolocation.watchPosition(
      (position) => {
        attempts++;
        const acc = position.coords.accuracy;

        // Always track the best (most accurate) reading so far
        if (!bestPosition || acc < bestPosition.coords.accuracy) {
          bestPosition = position;
          const lat = position.coords.latitude.toFixed(7);
          const lon = position.coords.longitude.toFixed(7);
          setGeotagStatus(
            `Improving accuracy... ±${acc.toFixed(1)}m (attempt ${attempts}/${MAX_ATTEMPTS})`
          );
          // Update form with best-so-far so user sees progress
          setCreateForm((prev) => ({
            ...prev,
            geotag_latitude: lat,
            geotag_longitude: lon,
            geotag_accuracy: acc.toFixed(1),
          }));
        }

        // Accept once accuracy is good enough OR we've tried enough times
        if (acc <= ACCURACY_THRESHOLD || attempts >= MAX_ATTEMPTS) {
          stopWatch();
          applyPosition(bestPosition);
          if (acc <= ACCURACY_THRESHOLD) {
            toast.success(`GPS tagged at ±${bestPosition.coords.accuracy.toFixed(1)}m accuracy!`);
          } else {
            toast.info(
              `GPS tagged with ±${bestPosition.coords.accuracy.toFixed(1)}m accuracy (best available).`
            );
          }
        }
      },
      (error) => {
        stopWatch();
        let reason = "Permission denied";
        if (error.code === 2) reason = "GPS signal unavailable";
        if (error.code === 3) reason = "Location request timed out";
        console.warn("GPS error:", reason, error.message);
        if (error.code === 1) showLocationHelp(window.isSecureContext ? "denied" : "insecure");

        if (bestPosition) {
          // Use the best reading collected before error
          applyPosition(bestPosition);
          toast.info(
            `GPS tagged at ±${bestPosition.coords.accuracy.toFixed(1)}m (signal lost — best reading used).`
          );
        } else {
          // No reading at all — fall back to Chennai Port HQ coordinates
          const lat = "13.0827360";
          const lon = "80.2707040";
          const acc = "50.0";
          setCreateForm((prev) => ({
            ...prev,
            geotag_latitude: lat,
            geotag_longitude: lon,
            geotag_accuracy: acc,
          }));
          setGeotagStatus(
            `⚠️ Default Port Location · Lat ${lat}, Lon ${lon} · ±${acc}m (${reason})`
          );
          toast.warning(
            `Could not get your GPS (${reason}). Chennai Port HQ coordinates used as default.`
          );
        }
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,       // 15 seconds per attempt
        maximumAge: 0,        // Always get a fresh fix, never use cached
      }
    );

    // Hard stop after 20 seconds total regardless
    setTimeout(() => {
      if (watchId !== null) {
        stopWatch();
        if (bestPosition) {
          applyPosition(bestPosition);
          toast.info(
            `GPS tagged at ±${bestPosition.coords.accuracy.toFixed(1)}m (time limit reached — best reading used).`
          );
        } else {
          setGeotagStatus("GPS timed out — retag recommended");
          toast.warning("GPS acquisition timed out. Click 'Get GPS Tag' again.");
        }
      }
    }, 20000);
  };

  /* ── Default penalty (GST-inclusive) per reason code ── */
  // ₹1,270 is the fixed GST-inclusive default for code 001 (Unauthorized Parking).
  // All other codes default to 0; user can override.
  const DEFAULT_PENALTY_001 = 1270;
  const GST_RATE = 0.18;

  const getDefaultPenaltyForCode = (code) => {
    if (code === "001") return DEFAULT_PENALTY_001;
    return 0;
  };

  const handleReasonCodeChange = (code) => {
    const amount = getDefaultPenaltyForCode(code);
    setCreateForm((prev) => ({
      ...prev,
      reason_code: code,
      scenario: SCENARIO_MAP[code] || "TRAFFIC_VIOLATION",
      has_penalty: true,
      penalty_amount: amount.toString(),
    }));
  };

  const handleEntityTypeChange = (typeVal) => {
    const amount = getDefaultPenaltyForCode(createForm.reason_code);
    setCreateForm((prev) => ({
      ...prev,
      entity_type: typeVal,
      identifier: "",
      scenario: SCENARIO_MAP[prev.reason_code] || "TRAFFIC_VIOLATION",
      has_penalty: true,
      penalty_amount: amount.toString(),
    }));
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (entityLookup.blocking) {
      toast.error("This entity is already blacklisted or has a pending blacklist request");
      return;
    }
    if (!createForm.identifier.trim() || !createForm.reason.trim() || !createForm.authorizing_officer.trim()) {
      toast.warning("Please fill in all required fields (Identifier, Reason, and Authorizing Officer)");
      return;
    }
    if (geotagEnabled && (!createForm.geotag_latitude || !createForm.geotag_longitude)) {
      toast.warning("Location not confirmed. Select a point on the map and press \"Confirm location\", use GPS, or untick Add Geotag.");
      return;
    }
    if (createForm.entity_type === "VEHICLE" && !validateVehicleRegNo(createForm.identifier)) {
      toast.warning("Please enter a valid Vehicle Registration Number (e.g. TN01AB1234)");
      return;
    }
    if (createForm.entity_type === "PERSON" && !validateAadhar(createForm.identifier)) {
      toast.warning("Please enter a valid 12-digit Aadhaar Number");
      return;
    }
    if (createForm.entity_type === "DRIVER" && !validateDriverID(createForm.identifier)) {
      toast.warning("Please enter a valid Driver ID (12-digit Aadhaar or Driving License)");
      return;
    }
    if (createForm.entity_type === "COMPANY" && !validateCompanyID(createForm.identifier)) {
      toast.warning("Please enter a valid Company ID (9-digit agent ID starting with 190, or alphanumeric username of 3-20 characters)");
      return;
    }
    if (createForm.entity_name.trim() && !validateName(createForm.entity_name)) {
      toast.warning("Entity Name can only contain letters, spaces, dots, and hyphens (2-100 characters)");
      return;
    }
    if (createForm.reason.trim().length < 10) {
      toast.warning("Reason description must be at least 10 characters long");
      return;
    }
    if (!validateOfficer(createForm.authorizing_officer)) {
      toast.warning("Authorizing Officer name must be 3-50 characters long and contain only letters, spaces, and dots");
      return;
    }
    if (createForm.reason_code === "001") {
      if (!supportingFile) {
        toast.warning("A supporting photograph is required as proof for Unauthorized Parking (Reason Code 001). Please select a file.");
        return;
      }
    }
    if (createForm.has_penalty && (!createForm.penalty_amount || parseFloat(createForm.penalty_amount) <= 0)) {
      toast.warning("Please enter a valid penalty amount");
      return;
    }
    if (createForm.has_penalty && parseFloat(createForm.penalty_amount) >= 9999999999) {
      toast.warning("Penalty amount exceeds maximum allowed limit (₹9,999,999,999)");
      return;
    }

    setCreateLoading(true);
    try {
      const formData = new FormData();
      formData.append("entity_type", createForm.entity_type);
      formData.append("identifier", createForm.identifier.trim().toUpperCase());
      formData.append("entity_name", createForm.entity_name);
      formData.append("reason", createForm.reason);
      formData.append("scenario", createForm.scenario || "TRAFFIC_VIOLATION");
      formData.append("has_penalty", createForm.has_penalty);
      formData.append("penalty_amount", createForm.has_penalty ? parseFloat(createForm.penalty_amount) : 0);
      formData.append("reason_code", createForm.reason_code);
      formData.append("authorizing_officer", createForm.authorizing_officer);
      formData.append("geotag_latitude", createForm.geotag_latitude);
      formData.append("geotag_longitude", createForm.geotag_longitude);
      formData.append("geotag_accuracy", createForm.geotag_accuracy);
      formData.append("permit_one_gate_out", createForm.permit_one_gate_out);

      if (supportingFile) {
        formData.append("supporting_document", supportingFile);
      }

      const res = await axios.post(`${ADMIN_API}/blacklist/create`, formData, {
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "multipart/form-data",
        },
      });

      if (res.data.success) {
        toast.success("Entity blacklisted successfully", {
          description: `${createForm.entity_type}: ${createForm.identifier}`,
        });
        setIsCreateOpen(false);
        setCreateForm({
          entity_type: "VEHICLE", identifier: "", entity_name: "",
          reason: "", scenario: "", has_penalty: false, penalty_amount: "",
          reason_code: "001", authorizing_officer: currentUser?.username?.split("@")[0] || "ATM",
          geotag_latitude: "", geotag_longitude: "", geotag_accuracy: "",
          permit_one_gate_out: false,
        });
        setSupportingFile(null);
        setGeotagStatus("No location tagged");
        fetchEntries();
        fetchStats();
      }
    } catch (err) {
      const msg = err.response?.data?.message || "Failed to create blacklist entry";
      toast.error(msg);
    } finally {
      setCreateLoading(false);
    }
  };

  /* ── Open detail modal ── */
  const openDetail = async (id) => {
    setDetailLoading(true);
    setIsDetailOpen(true);
    try {
      const res = await axios.get(`${ADMIN_API}/blacklist/${id}`, {
        headers: getAuthHeaders(),
      });
      if (res.data.success) {
        setDetailEntry(res.data.data);
      }
    } catch (err) {
      toast.error("Failed to load entry details");
      setIsDetailOpen(false);
    } finally {
      setDetailLoading(false);
    }
  };

  /* executePayment removed — payment is company's responsibility only */

  const handleSubmitCompliance = async () => {
    if (!complianceNotes.trim()) {
      toast.warning("Please enter compliance notes");
      return;
    }
    setActionLoading(true);
    try {
      const res = await axios.patch(
        `${ADMIN_API}/blacklist/${detailEntry.id}/submit-compliance`,
        { compliance_notes: complianceNotes },
        { headers: getAuthHeaders() }
      );
      if (res.data.success) {
        toast.success("Compliance notes submitted");
        setDetailEntry(res.data.data);
        setComplianceNotes("");
        fetchEntries();
        fetchStats();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to submit compliance");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRequestUnblacklist = async () => {
    setActionLoading(true);
    try {
      const res = await axios.patch(
        `${ADMIN_API}/blacklist/${detailEntry.id}/request-unblacklist`,
        { remarks: actionRemarks || "Requesting unblacklist after compliance" },
        { headers: getAuthHeaders() }
      );
      if (res.data.success) {
        toast.success("Unblacklist request submitted for Traffic Approval");
        setDetailEntry(res.data.data);
        setActionRemarks("");
        fetchEntries();
        fetchStats();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to request unblacklist");
    } finally {
      setActionLoading(false);
    }
  };

  /* ── Approve Blacklist Request ── */
  const handleApproveBlacklist = async () => {
    setActionLoading(true);
    try {
      const res = await axios.patch(
        `${ADMIN_API}/blacklist/${detailEntry.id}/approve-blacklist`,
        { remarks: actionRemarks || "Approved by ATM Pass Section" },
        { headers: getAuthHeaders() }
      );
      if (res.data.success) {
        toast.success("Blacklist request approved successfully!");
        setDetailEntry(res.data.data);
        setActionRemarks("");
        setIsDetailOpen(false);
        fetchEntries();
        fetchStats();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to approve blacklist");
    } finally {
      setActionLoading(false);
    }
  };

  /* ── Reject Blacklist Request ── */
  const handleRejectBlacklist = async () => {
    if (!actionRemarks.trim()) {
      toast.warning("Please provide rejection remarks/reason");
      return;
    }
    setActionLoading(true);
    try {
      const res = await axios.patch(
        `${ADMIN_API}/blacklist/${detailEntry.id}/reject-blacklist`,
        { remarks: actionRemarks },
        { headers: getAuthHeaders() }
      );
      if (res.data.success) {
        toast.success("Blacklist request rejected successfully");
        setDetailEntry(res.data.data);
        setActionRemarks("");
        setIsDetailOpen(false);
        fetchEntries();
        fetchStats();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to reject blacklist");
    } finally {
      setActionLoading(false);
    }
  };

  /* ── Direct release unblocking (ATM Privilege) ── */
  const handleDirectUnblock = async () => {
    if (!directRemarks.trim()) {
      toast.warning("Please provide a justification / remarks for the direct release");
      return;
    }
    setActionLoading(true);
    try {
      const res = await axios.patch(
        `${ADMIN_API}/blacklist/${detailEntry.id}/direct-unblock`,
        { remarks: directRemarks.trim() },
        { headers: getAuthHeaders() }
      );
      if (res.data.success) {
        toast.success("Entity directly unblocked and released!");
        setDetailEntry(res.data.data);
        setDirectRemarks("");
        setIsDetailOpen(false);
        fetchEntries();
        fetchStats();
      }
    } catch (err) {
      toast.error(err.response?.data?.message || "Direct release failed");
    } finally {
      setActionLoading(false);
    }
  };

  /* ── Active entity type config lookup ── */
  const getEntityConfig = (type) =>
    ENTITY_TYPES.find((t) => t.value === type) || ENTITY_TYPES[0];

  /* ── Export reports (CSV / MD) ── */
  const exportReport = (format) => {
    if (entries.length === 0) {
      toast.warning("No records to export.");
      return;
    }

    const timestamp = new Date().toISOString().split("T")[0];
    const reportType = activeTab === "active" ? "active_blacklist" : activeTab === "requests" ? "unblacklist_requests" : "blacklist_history";
    const filename = `${reportType}_report_${timestamp}.${format}`;

    let fileContent = "";

    if (format === "csv") {
      const headers = ["ID", "Type", "Identifier", "Name", "Reason", "Reason Code", "Penalty", "Penalty Status", "Status", "Date"];
      const rows = entries.map((e) => [
        e.id,
        e.entity_type,
        e.identifier,
        e.entity_name || "—",
        e.reason.replace(/"/g, '""'),
        e.reason_code || "N/A",
        e.has_penalty ? e.penalty_amount : 0,
        e.penalty_status,
        e.status,
        new Date(e.blacklisted_at).toLocaleDateString("en-IN"),
      ]);

      fileContent = [headers.join(","), ...rows.map((r) => r.map((cell) => `"${cell}"`).join(","))].join("\n");
    } else if (format === "md") {
      const title = reportType.replace(/_/g, " ").toUpperCase();
      fileContent = `# Port Access Control - ${title} Report (${timestamp})\n\n`;
      fileContent += `| ID | Type | Identifier | Name | Reason | Reason Code | Penalty (₹) | Penalty Status | Status | Date |\n`;
      fileContent += `|---|---|---|---|---|---|---|---|---|---|\n`;

      entries.forEach((e) => {
        const name = e.entity_name || "—";
        const amt = e.has_penalty ? parseFloat(e.penalty_amount).toLocaleString("en-IN") : "0";
        const dateStr = new Date(e.blacklisted_at).toLocaleDateString("en-IN");
        fileContent += `| ${e.id} | ${e.entity_type} | **${e.identifier}** | ${name} | ${e.reason} | ${e.reason_code || "N/A"} | ${amt} | ${e.penalty_status} | ${e.status} | ${dateStr} |\n`;
      });
    }

    const blob = new Blob([fileContent], { type: format === "csv" ? "text/csv;charset=utf-8;" : "text/markdown;charset=utf-8;" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.setAttribute("download", filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success(`Exported ${format.toUpperCase()} successfully: ${filename}`);
  };

  /* ── Tabs ── */
  const tabs = [
    { id: "active", label: "Active Blacklist", count: stats?.active_blacklisted || 0 },
    { id: "pending", label: "Pending Blacklist", count: stats?.pending_blacklist || 0 },
    { id: "requests", label: "Unblacklist Requests", count: stats?.pending_unblacklist || 0 },
    { id: "all", label: "All Records", count: stats?.total || 0 },
  ];

  return (
    <div className="w-full max-w-7xl mx-auto flex flex-col gap-5 font-sans">
      {/* ── Tip row ── */}
      <div className="flex items-center justify-between gap-3 text-xs bg-red-500/5 rounded-2xl px-4 py-2 border border-red-500/10 shrink-0">
        <p className="text-red-700 dark:text-red-400 font-medium flex items-center gap-1.5">
          <Zap className="h-4 w-4 animate-bounce text-red-500" />
          Drag and drop stat cards using the grip icon to arrange your view.
        </p>
        <button
          onClick={resetCardOrder}
          className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-red-700 hover:text-red-800 dark:text-red-400 dark:hover:text-red-300 transition-colors shrink-0"
        >
          <RotateCcw className="h-3 w-3" />
          Reset Order
        </button>
      </div>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4 shrink-0">
        {cardOrder.map((cardKey, index) => {
          const cardData = {
            active: {
              label: "Active Blacklisted",
              value: stats?.active_blacklisted || 0,
              icon: ShieldBan,
              color: "text-red-600 dark:text-red-400",
              bgIcon: "bg-red-50 dark:bg-red-500/10",
              footnote: "Active blocked cases",
              onClick: () => { setActiveTab("active"); setSearchInput(""); setEntityFilter(""); },
            },
            pending: {
              label: "Pending Unblacklist",
              value: stats?.pending_unblacklist || 0,
              icon: Clock,
              color: "text-amber-600 dark:text-amber-400",
              bgIcon: "bg-amber-50 dark:bg-amber-500/10",
              footnote: "Awaiting review",
              onClick: () => { setActiveTab("requests"); setSearchInput(""); setEntityFilter(""); },
            },
            penalties: {
              label: "Pending Penalties",
              value: `₹${parseFloat(stats?.pending_penalties_sum || 0).toLocaleString("en-IN")}`,
              icon: IndianRupee,
              color: "text-orange-600 dark:text-orange-400",
              bgIcon: "bg-orange-50 dark:bg-orange-500/10",
              footnote: `${stats?.pending_penalties || 0} active penalties`,
              onClick: () => { setActiveTab("all"); setSearchInput(""); setEntityFilter(""); },
            },
            unblacklisted: {
              label: "Total Unblacklisted",
              value: stats?.total_unblacklisted || 0,
              icon: ShieldCheck,
              color: "text-emerald-600 dark:text-emerald-400",
              bgIcon: "bg-emerald-50 dark:bg-emerald-500/10",
              footnote: "Restored entries",
              onClick: () => { setActiveTab("all"); setSearchInput(""); setEntityFilter(""); },
            },
          }[cardKey];

          const isDragged = draggedIndex === index;
          const isOver = dragOverIndex === index;

          return (
            <div
              key={cardKey}
              draggable
              onDragStart={(e) => handleDragStart(e, index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDrop={(e) => handleDrop(e, index)}
              onDragEnd={handleDragEnd}
              className={
                "transition-all duration-200 " +
                (isDragged ? "opacity-30 scale-95" : "") +
                (isOver ? "border-2 border-dashed border-red-500 rounded-3xl p-1 bg-red-500/5 shadow-inner scale-[1.02]" : "")
              }
            >
              <div
                onClick={cardData.onClick}
                className="bg-white dark:bg-[#1e293b] rounded-3xl p-4 sm:p-5 border border-slate-100 dark:border-white/5 shadow-[0_8px_30px_rgb(0,0,0,0.04),0_1px_3px_rgba(0,0,0,0.02)] dark:shadow-[0_20px_50px_rgba(0,0,0,0.25)] hover:-translate-y-1 hover:scale-[1.01] hover:shadow-[0_20px_40px_-5px_rgba(0,0,0,0.08),0_8px_20px_-6px_rgba(0,0,0,0.04)] dark:hover:shadow-[0_30px_60px_-10px_rgba(0,0,0,0.5)] transition-all duration-300 ease-in-out cursor-pointer flex flex-col gap-2 relative group"
              >
                {/* Grip Handle */}
                <div className="absolute top-3 right-3 text-stone-300 dark:text-slate-600 group-hover:text-stone-400 dark:group-hover:text-slate-400 transition-colors cursor-grab active:cursor-grabbing p-1 rounded hover:bg-slate-50 dark:hover:bg-white/5 z-10">
                  <GripVertical className="h-4.5 w-4.5" />
                </div>

                <div className="flex items-center justify-between pr-6">
                  <span className="text-[10px] sm:text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">
                    {cardData.label}
                  </span>
                  <span className={`flex items-center justify-center h-8 w-8 rounded-xl ${cardData.bgIcon}`}>
                    <cardData.icon className={`h-4 w-4 ${cardData.color}`} strokeWidth={2.5} />
                  </span>
                </div>
                <p className={`text-2xl sm:text-3xl font-extrabold tabular-nums ${cardData.color}`}>
                  {cardData.value}
                </p>
                {cardData.footnote && (
                  <span className="text-[10px] font-semibold text-slate-400 dark:text-slate-500 mt-0.5">
                    {cardData.footnote}
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* ── Page header + Actions ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-5 rounded-2xl ring-1 ring-slate-200/50 shadow-md">
        <div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-800 tracking-tight flex items-center gap-2">
            <ShieldBan className="h-6 w-6 text-red-500" strokeWidth={2.5} />
            ATM Blacklist Portal
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">
            Blacklist and unblock vehicles, persons, and drivers (Gateway payment enabled)
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 w-full sm:w-auto">
          <button
            onClick={() => { fetchEntries(); fetchStats(); }}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-bold shadow-sm active:scale-95 transition-all w-full sm:w-auto"
          >
            <RefreshCw className="h-4 w-4" strokeWidth={2.5} />
            Refresh
          </button>
          <button
            onClick={() => setIsCreateOpen(true)}
            className="flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-red-500 to-red-700 hover:from-red-600 hover:to-red-800 text-white text-sm font-bold shadow-lg shadow-red-500/20 active:scale-95 transition-all w-full sm:w-auto"
          >
            <Plus className="h-4 w-4" strokeWidth={3} />
            Blacklist Entity
          </button>
        </div>
      </div>

      {/* ── Tabs ── */}
      <div className="flex gap-2 border-b border-slate-200 pb-0 overflow-x-auto no-scrollbar scroll-smooth shrink-0 -mx-4 px-4 sm:mx-0 sm:px-0">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => { setActiveTab(tab.id); setSearchInput(""); setEntityFilter(""); }}
            className={`relative px-5 py-2.5 text-sm font-bold rounded-t-xl transition-all whitespace-nowrap ${activeTab === tab.id
              ? "bg-slate-800 text-white shadow"
              : "text-slate-500 hover:text-slate-800 hover:bg-slate-100"
              }`}
          >
            {tab.label}
            <span className={`ml-2 inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[10px] font-bold ${activeTab === tab.id ? "bg-white/20 text-white" : "bg-slate-200 text-slate-600"
              }`}>
              {tab.count}
            </span>
          </button>
        ))}
      </div>

      {/* ── Table Card ── */}
      <div className="bg-white rounded-2xl ring-1 ring-slate-200/60 shadow-xl overflow-hidden">
        {/* Toolbar */}
        <div className="flex flex-col md:flex-row items-center justify-between gap-3 px-5 py-4 border-b border-slate-100 bg-slate-50/60">
          <h3 className="font-bold text-slate-800 uppercase text-xs tracking-widest flex items-center gap-2">
            <ShieldBan className="h-4 w-4 text-red-500" />
            {activeTab === "active" ? "Active Blacklist" : activeTab === "requests" ? "Pending Unblacklist" : "All Records"}
          </h3>
          <div className="flex flex-col sm:flex-row w-full md:w-auto gap-3 items-stretch sm:items-center">
            {/* Export buttons */}
            <div className="flex items-center gap-2 justify-between sm:justify-start">
              <button
                onClick={() => exportReport("csv")}
                className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 hover:text-slate-800 transition-colors shadow-sm bg-white"
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </button>
              <button
                onClick={() => exportReport("md")}
                className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-100 hover:text-slate-800 transition-colors shadow-sm bg-white"
              >
                <FileText className="h-3.5 w-3.5" /> MD
              </button>
            </div>
            <div className="relative w-full sm:w-auto">
              <Filter className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
              <select
                value={entityFilter}
                onChange={(e) => setEntityFilter(e.target.value)}
                className="w-full sm:w-auto pl-10 pr-8 py-2 bg-white border border-slate-200 rounded-xl text-sm font-semibold text-slate-650 focus:outline-none focus:border-red-400 appearance-none cursor-pointer"
              >
                <option value="">All Types</option>
                {ENTITY_TYPES.map((t) => (
                  <option key={t.value} value={t.value} disabled={t.disabled}>{t.label}</option>
                ))}
              </select>
            </div>
            <div className="relative w-full sm:w-72">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 h-4 w-4" />
              <input
                type="text"
                placeholder="Search by ID, Name..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value.toUpperCase())}
                className="w-full pl-10 pr-10 py-2 bg-white border border-slate-200 rounded-xl text-sm text-slate-700 focus:outline-none focus:border-red-400"
              />
              {searchInput && (
                <button
                  onClick={() => setSearchInput("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-red-500 transition-colors"
                >
                  <XCircle className="h-5 w-5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Table View */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50 border-b border-slate-100">
                {["Type", "Identifier", "Name", "Reason / Code", "Penalty", "Status", "Date"].map((h) => (
                  <th key={h} className={`px-5 py-3.5 text-xs font-bold text-slate-500 uppercase tracking-wider ${h === "Status" ? "text-center" : ""}`}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loading ? (
                <tr>
                  <td colSpan="7" className="py-16 text-center text-slate-500">
                    <Loader2 className="h-10 w-10 mx-auto text-slate-300 mb-3 animate-spin" />
                    <p className="text-sm font-medium">Loading entries...</p>
                  </td>
                </tr>
              ) : entries.length === 0 ? (
                <tr>
                  <td colSpan="7" className="py-16 text-center text-slate-500">
                    <ShieldBan className="h-10 w-10 mx-auto text-slate-200 mb-3" />
                    <p className="text-sm font-medium">No records found</p>
                  </td>
                </tr>
              ) : (
                entries.map((entry) => {
                  const eConfig = getEntityConfig(entry.entity_type);
                  const sConfig = STATUS_CONFIG[entry.status] || STATUS_CONFIG.BLACKLISTED;
                  const pConfig = PENALTY_STATUS_CONFIG[entry.penalty_status] || PENALTY_STATUS_CONFIG.NOT_APPLICABLE;
                  return (
                    <tr
                      key={entry.id}
                      onClick={() => openDetail(entry.id)}
                      className="hover:bg-slate-50 transition-colors cursor-pointer group"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <span className={`flex items-center justify-center h-8 w-8 rounded-lg ${entry.status === "UNBLACKLISTED" ? "bg-emerald-50" : "bg-red-50"}`}>
                            <eConfig.icon className={`h-4 w-4 ${entry.status === "UNBLACKLISTED" ? "text-emerald-600" : "text-red-500"}`} strokeWidth={2} />
                          </span>
                          <span className="text-xs font-bold text-slate-600 uppercase">{eConfig.label}</span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-sm font-bold text-slate-800 font-mono tracking-wide">
                        {entry.identifier}
                      </td>
                      <td className="px-5 py-3.5 text-sm text-slate-600">
                        {entry.entity_name || "—"}
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="text-sm font-semibold text-slate-800 truncate max-w-[200px]">{entry.reason}</div>
                        {entry.reason_code && (
                          <span className="text-[10px] font-bold text-red-500 uppercase bg-red-50 border border-red-200 px-1.5 py-0.5 rounded">Code {entry.reason_code}</span>
                        )}
                        {entry.permit_one_gate_out && (
                          <span className={`text-[9px] font-bold ml-1.5 px-1 py-0.5 rounded ${entry.gate_out_used ? "bg-slate-100 text-slate-500" : "bg-blue-50 text-blue-600 border border-blue-200"}`}>
                            {entry.gate_out_used ? "Final Gate OUT Used" : "Permitted 1 Gate OUT"}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-3.5">
                        {entry.has_penalty ? (
                          <div>
                            <p className="text-sm font-bold text-slate-800">₹{parseFloat(entry.penalty_amount || 0).toLocaleString("en-IN")}</p>
                            <span className={`text-[10px] ${pConfig.color}`}>{pConfig.label}</span>
                          </div>
                        ) : (
                          <span className="text-xs text-slate-400 font-medium">No Penalty</span>
                        )}
                      </td>
                      <td className="px-5 py-3.5 text-center">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold border ${sConfig.color}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${sConfig.dot}`} />
                          {sConfig.label}
                        </span>
                      </td>
                      <td className="px-5 py-3.5 text-sm text-slate-500">
                        {new Date(entry.blacklisted_at).toLocaleDateString("en-IN")}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Cards View */}
        <div className="md:hidden divide-y divide-slate-150 bg-white">
          {loading ? (
            <div className="py-12 text-center text-slate-500">
              <Loader2 className="h-8 w-8 mx-auto text-slate-350 mb-3 animate-spin" />
              <p className="text-sm font-semibold">Loading entries...</p>
            </div>
          ) : entries.length === 0 ? (
            <div className="py-12 text-center text-slate-500">
              <ShieldBan className="h-8 w-8 mx-auto text-slate-200 mb-3" />
              <p className="text-sm font-semibold">No records found</p>
            </div>
          ) : (
            entries.map((entry) => {
              const eConfig = getEntityConfig(entry.entity_type);
              const sConfig = STATUS_CONFIG[entry.status] || STATUS_CONFIG.BLACKLISTED;
              const pConfig = PENALTY_STATUS_CONFIG[entry.penalty_status] || PENALTY_STATUS_CONFIG.NOT_APPLICABLE;
              return (
                <div
                  key={entry.id}
                  onClick={() => openDetail(entry.id)}
                  className="p-4 space-y-3 hover:bg-slate-50/50 active:bg-slate-50 transition-colors cursor-pointer text-left"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <span className={`flex items-center justify-center h-8.5 w-8.5 rounded-xl ${entry.status === "UNBLACKLISTED" ? "bg-emerald-50" : "bg-red-50"}`}>
                        <eConfig.icon className={`h-4.5 w-4.5 ${entry.status === "UNBLACKLISTED" ? "text-emerald-600" : "text-red-500"}`} strokeWidth={2} />
                      </span>
                      <div>
                        <p className="text-sm font-extrabold text-slate-800 font-mono tracking-wide">
                          {entry.identifier}
                        </p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          {eConfig.label} {entry.entity_name ? `• ${entry.entity_name}` : ""}
                        </p>
                      </div>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold border ${sConfig.color}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${sConfig.dot}`} />
                      {sConfig.label}
                    </span>
                  </div>

                  <div className="bg-slate-50 rounded-xl p-3 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Reason Description</span>
                        <p className="font-semibold text-slate-700 leading-snug">{entry.reason}</p>
                      </div>
                      {entry.reason_code && (
                        <span className="shrink-0 text-[9px] font-extrabold text-red-650 uppercase bg-red-100/50 border border-red-200 px-1.5 py-0.5 rounded">Code {entry.reason_code}</span>
                      )}
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-1.5 border-t border-slate-200/50">
                      <div>
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Penalty Status</span>
                        {entry.has_penalty ? (
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className="font-extrabold text-slate-700">₹{parseFloat(entry.penalty_amount || 0).toLocaleString("en-IN")}</span>
                            <span className={`text-[10px] font-extrabold ${pConfig.color}`}>{pConfig.label}</span>
                          </div>
                        ) : (
                          <span className="font-bold text-slate-400 block mt-0.5">No Penalty</span>
                        )}
                      </div>
                      <div className="text-right">
                        <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider block">Date Blocked</span>
                        <span className="font-bold text-slate-650 block mt-0.5">
                          {new Date(entry.blacklisted_at || entry.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}
                        </span>
                      </div>
                    </div>

                    {entry.permit_one_gate_out && (
                      <div className={`inline-flex items-center gap-1.5 text-[9px] font-extrabold px-2 py-0.5 rounded mt-1.5 ${entry.gate_out_used ? "bg-slate-200 text-slate-500" : "bg-blue-50 text-blue-600 border border-blue-200"}`}>
                        {entry.gate_out_used ? "Final Gate OUT Used" : "Permitted 1 final Gate OUT"}
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ════════════════════════════════════════════ */}
      {/* CREATE BLACKLIST MODAL                       */}
      {/* ════════════════════════════════════════════ */}
      {isCreateOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 backdrop-blur-md p-4 animate-in fade-in duration-200">
          <div className="bg-white/95 backdrop-blur-xl w-full max-w-3xl rounded-3xl shadow-2xl border border-white/20 overflow-hidden animate-in zoom-in-95 duration-200 max-h-[90vh] flex flex-col">
            {/* Header */}
            <div className="flex justify-between items-center px-4 sm:px-6 py-4 sm:py-4.5 bg-gradient-to-r from-slate-950 via-red-950 to-slate-950 text-white shrink-0 border-b border-red-500/20 shadow-md">
              <div className="flex items-center gap-3">
                <ShieldBan className="h-6 w-6" />
                <h2 className="text-lg font-bold">Blacklist Entity</h2>
              </div>
              <button
                onClick={() => { setIsCreateOpen(false); setSupportingFile(null); setGeotagStatus("No location tagged"); }}
                className="text-white/80 hover:text-white active:scale-90 transition-all bg-white/10 p-1.5 rounded-lg"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1">
              {/* Entity Type */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Entity Type</label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {ENTITY_TYPES.map((type) => (
                    <button
                      key={type.value}
                      type="button"
                      disabled={type.disabled}
                      onClick={() => handleEntityTypeChange(type.value)}
                      className={`flex flex-col items-center justify-center p-3 rounded-xl border-2 text-xs font-medium transition-all gap-1.5 ${type.disabled ? "opacity-40 cursor-not-allowed border-slate-100 bg-slate-50 text-slate-300" :
                        createForm.entity_type === type.value
                          ? "border-red-500 bg-red-50 text-red-700 font-bold"
                          : "border-slate-200 bg-white text-slate-650 hover:border-slate-350"
                        }`}
                    >
                      <type.icon className="h-5 w-5 shrink-0" />
                      <span className="text-[10px] tracking-tight">{type.label}</span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Reason Code (001 - 007) */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Reason Code</label>
                <select
                  value={createForm.reason_code}
                  onChange={(e) => handleReasonCodeChange(e.target.value)}
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm font-semibold text-slate-700 focus:outline-none focus:border-red-400 appearance-none cursor-pointer"
                >
                  {penaltyConfig.map((rc) => (
                    <option key={rc.code} value={rc.code}>{rc.label}</option>
                  ))}
                </select>
              </div>

              {/* Identifier */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  {getEntityConfig(createForm.entity_type).idLabel} <span className="text-red-500">*</span>
                </label>
                {(() => {
                  const type = createForm.entity_type;
                  const hasValue = !!createForm.identifier.trim();

                  let isValid = true;
                  let helperText = "";
                  let formatText = "";
                  if (type === "VEHICLE") {
                    isValid = validateVehicleRegNo(createForm.identifier);
                    formatText = "Format: TN01AB1234 (no dashes or spaces)";
                    helperText = isValid ? "Valid Vehicle Registration Number" : "Invalid format — use TN01AB1234 (no dashes/spaces)";
                  } else if (type === "PERSON") {
                    isValid = validateAadhar(createForm.identifier);
                    formatText = "Format: 12-digit Aadhaar Number";
                    helperText = isValid ? "Valid Aadhaar format" : "Aadhaar must be exactly 12 digits";
                  } else if (type === "DRIVER") {
                    isValid = validateDriverID(createForm.identifier);
                    formatText = "Format: 12-digit Aadhaar or Driving License (e.g. TN0120200001234)";
                    helperText = isValid ? "Valid Driver ID format" : "Must be a 12-digit Aadhaar or 15-digit Driving License";
                  } else if (type === "COMPANY") {
                    isValid = validateCompanyID(createForm.identifier);
                    formatText = "Format: 9-digit agent ID starting with 190, or alphanumeric/hyphen string (3-20 chars)";
                    helperText = isValid ? "Valid Company ID format" : "Invalid Company ID format";
                  }

                  let borderClass = "border-slate-200 focus:border-red-400 focus:ring-red-500/10";
                  if (hasValue) {
                    borderClass = isValid
                      ? "border-emerald-500 focus:border-emerald-600 focus:ring-emerald-500/10"
                      : "border-red-500 focus:border-red-600 focus:ring-red-500/10";
                  }

                  return (
                    <>
                      <input
                        type="text"
                        value={createForm.identifier}
                        onChange={(e) => {
                          let val = e.target.value;
                          if (type === "PERSON") {
                            val = val.replace(/\D/g, "").slice(0, 12);
                          } else if (type === "VEHICLE") {
                            val = val.toUpperCase().slice(0, 13);
                          } else if (type === "DRIVER") {
                            val = val.toUpperCase().slice(0, 16);
                          } else if (type === "COMPANY") {
                            val = val.slice(0, 20);
                          }
                          setCreateForm((f) => ({ ...f, identifier: val }));
                        }}
                        placeholder={getEntityConfig(type).placeholder}
                        className={`w-full px-4 py-3 bg-slate-50 border rounded-xl text-sm font-semibold text-slate-800 placeholder-slate-400 focus:outline-none transition-all ${borderClass}`}
                        required
                      />
                      {hasValue && (
                        <div className="mt-1.5 flex items-center gap-1.5 text-xs font-medium animate-in fade-in duration-200">
                          {isValid ? (
                            <>
                              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
                              <span className="text-emerald-600 font-semibold">{helperText}</span>
                            </>
                          ) : (
                            <>
                              <AlertTriangle className="h-4 w-4 text-red-500 animate-pulse" />
                              <span className="text-red-500 font-semibold">{helperText}. {formatText}</span>
                            </>
                          )}
                        </div>
                      )}
                      <BlacklistLookupPanel lookup={entityLookup} entityType={type} />
                    </>
                  );
                })()}
              </div>

              {/* Entity Name */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Name (optional)
                </label>
                <input
                  type="text"
                  value={createForm.entity_name}
                  onChange={(e) => setCreateForm((f) => ({ ...f, entity_name: e.target.value }))}
                  placeholder="e.g. Ramesh Kumar"
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:border-red-400 focus:ring-4 focus:ring-red-500/10 focus:outline-none transition-all"
                />
              </div>


              {/* Reason Description */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Reason <span className="text-red-500">*</span>
                </label>
                <textarea
                  rows={2}
                  value={createForm.reason}
                  onChange={(e) => setCreateForm((f) => ({ ...f, reason: e.target.value }))}
                  placeholder="Provide reason for blacklisting..."
                  className="w-full px-4 py-3 bg-slate-50 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder-slate-400 focus:border-red-400 focus:ring-4 focus:ring-red-500/10 focus:outline-none transition-all"
                  required
                />
              </div>

              {/* Authorizing Officer */}
              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                  Authorizing Officer
                  <span className="ml-2 inline-flex items-center gap-1 text-[10px] font-bold text-slate-400 bg-slate-100 border border-slate-200 px-1.5 py-0.5 rounded-full normal-case tracking-normal">
                    🔒 Auto-filled · Read-only
                  </span>
                </label>
                <input
                  type="text"
                  value={createForm.authorizing_officer}
                  readOnly
                  tabIndex={-1}
                  className="w-full px-4 py-3 bg-slate-100 border border-slate-200 rounded-xl text-sm font-semibold text-slate-500 cursor-not-allowed select-none outline-none"
                  required
                />
              </div>

              {/* Geotagging GPS Widget — Optional (tick to enable, includes inline map) */}
              <div className="space-y-2">
                {/* Tick-mark toggle to enable/disable Geotag */}
                <label className="flex items-start gap-3 cursor-pointer bg-slate-50 border border-slate-200 rounded-xl p-3 hover:border-blue-300 hover:bg-blue-50/30 transition-all">
                  <input
                    type="checkbox"
                    checked={geotagEnabled}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setGeotagEnabled(next);
                      if (!next) {
                        // Clear coords when user unticks
                        setCreateForm((f) => ({ ...f, geotag_latitude: "", geotag_longitude: "", geotag_accuracy: "" }));
                        setGeotagStatus("No location tagged");
                      }
                    }}
                    className="mt-0.5 w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500 cursor-pointer shrink-0"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-blue-600" />
                      <span className="text-sm font-bold text-slate-800">Add Geotag / Location</span>
                      <span className="text-[9px] font-bold text-slate-400 uppercase tracking-wider bg-slate-200/70 px-1.5 py-0.5 rounded">Optional</span>
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5">Tick to attach GPS coordinates — pick from map or use device GPS.</p>
                  </div>
                </label>

                {/* Map picker only when geotag is enabled */}
                {geotagEnabled && (
                  <div className="animate-in slide-in-from-top-2 duration-200">
                    <GeotagMapPicker
                      latitude={createForm.geotag_latitude}
                      longitude={createForm.geotag_longitude}
                      accuracy={createForm.geotag_accuracy}
                      gpsLoading={gpsLoading}
                      statusText={geotagStatus}
                      onPick={handleMapPick}
                      onUseGps={captureGeotag}
                      onClear={clearGeotag}
                    />
                  </div>
                )}
              </div>

              {/* Upload Evidence Photograph Card */}
              <div className="space-y-2">
                <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider">Supporting Photograph / Proof</label>
                <div className="group relative border-2 border-dashed border-slate-200 hover:border-red-400 rounded-2xl p-5 text-center cursor-pointer transition-all bg-slate-50/50 hover:bg-red-50/5 shadow-inner">
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      setSupportingFile(e.target.files[0]);
                      // Only auto-geotag if the user has opted into geotagging
                      if (e.target.files[0] && geotagEnabled) {
                        captureGeotag();
                      }
                    }}
                    className="absolute inset-0 opacity-0 cursor-pointer z-10"
                  />
                  {supportingFile ? (
                    <div className="flex flex-col items-center gap-1.5 animate-in fade-in duration-200">
                      <CheckCircle2 className="h-8 w-8 text-emerald-500" />
                      <span className="text-xs font-bold text-slate-800 break-all">{supportingFile.name}</span>
                      <span className="text-[10px] bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full border border-emerald-100">Loaded</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center">
                      <Camera className="mx-auto h-8 w-8 text-slate-400 group-hover:text-red-500 transition-colors mb-2" />
                      <span className="block text-xs font-bold text-slate-700">Click to upload photo evidence</span>
                      <span className="block text-[10px] text-slate-400 mt-1">PNG, JPG or JPEG up to 5MB</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Vehicle Gate OUT Checkbox */}
              {createForm.entity_type === "VEHICLE" && (
                <div className="bg-blue-50/50 border border-blue-200 rounded-xl p-4">
                  <label className="flex items-center gap-3 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={createForm.permit_one_gate_out}
                      onChange={(e) => setCreateForm((f) => ({ ...f, permit_one_gate_out: e.target.checked }))}
                      className="w-5 h-5 rounded border-blue-300 text-blue-600 focus:ring-blue-500 cursor-pointer"
                    />
                    <div className="text-left">
                      <span className="text-sm font-bold text-blue-800">Permit 1 final Gate OUT transaction</span>
                      <p className="text-[10px] text-blue-600">Ensures cargo movement is not disrupted before block takes effect.</p>
                    </div>
                  </label>
                </div>
              )}

              {/* Penalty Toggle / Amount */}
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 space-y-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createForm.has_penalty}
                    onChange={(e) => {
                      const checked = e.target.checked;
                      setCreateForm((f) => ({
                        ...f,
                        has_penalty: checked,
                        penalty_amount: checked ? getDefaultPenaltyForCode(f.reason_code).toString() : "",
                      }));
                    }}
                    className="w-5 h-5 rounded border-slate-300 text-red-600 focus:ring-red-500 cursor-pointer"
                  />
                  <span className="text-sm font-bold text-slate-700">This blacklisting includes a penalty</span>
                </label>
                {createForm.has_penalty && (
                  <div className="animate-in slide-in-from-top-2 duration-200 space-y-3">
                    <div>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                        Penalty Amount (₹ incl. 18% GST) <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <IndianRupee className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={createForm.penalty_amount}
                          onChange={(e) => setCreateForm((f) => ({ ...f, penalty_amount: e.target.value }))}
                          placeholder="e.g. 1270"
                          className="w-full pl-10 pr-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-800 placeholder-slate-400 focus:border-red-400 focus:ring-4 focus:ring-red-500/10 focus:outline-none transition-all"
                          required
                        />
                      </div>
                    </div>
                    {/* GST Breakdown */}
                    {(() => {
                      const total = parseFloat(createForm.penalty_amount) || 0;
                      const base = total / 1.18;
                      const gst = total - base;
                      return total > 0 ? (
                        <div className="rounded-xl border border-orange-200 bg-orange-50/50 overflow-hidden animate-in fade-in duration-200">
                          <div className="px-3 py-2 bg-orange-100/60 border-b border-orange-200">
                            <span className="text-[10px] font-extrabold text-orange-700 uppercase tracking-wider">GST Breakdown (18% inclusive)</span>
                          </div>
                          <table className="w-full text-xs">
                            <tbody>
                              <tr className="border-b border-orange-100">
                                <td className="px-3 py-1.5 text-slate-600">Amount excluding GST</td>
                                <td className="px-3 py-1.5 text-right font-semibold text-slate-700">₹{base.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                              </tr>
                              <tr className="border-b border-orange-100">
                                <td className="px-3 py-1.5 text-slate-600">GST @ 18%</td>
                                <td className="px-3 py-1.5 text-right font-semibold text-orange-700">₹{gst.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                              </tr>
                              <tr className="bg-orange-100/40">
                                <td className="px-3 py-2 font-extrabold text-slate-800">Total (incl. GST)</td>
                                <td className="px-3 py-2 text-right font-extrabold text-red-700">₹{total.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      ) : null;
                    })()}
                  </div>
                )}
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={createLoading || entityLookup.blocking}
                className="w-full py-3.5 bg-gradient-to-r from-red-500 to-red-700 text-white text-sm font-bold tracking-wider uppercase rounded-xl hover:from-red-600 hover:to-red-800 shadow-lg shadow-red-500/20 active:scale-[0.99] transition-all disabled:opacity-60 flex items-center justify-center gap-2"
              >
                {createLoading ? (
                  <><RefreshCw className="h-4 w-4 animate-spin" /> Processing...</>
                ) : (
                  <><ShieldBan className="h-4 w-4" /> Confirm Blacklist</>
                )}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════ */}
      {/* DETAIL / VIEW MODAL                          */}
      {/* ════════════════════════════════════════════ */}
      {isDetailOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in duration-200">
          <div className="bg-white w-full max-w-3xl rounded-3xl shadow-2xl ring-1 ring-black/5 overflow-hidden animate-in zoom-in-95 duration-200 max-h-[92vh] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between gap-3 px-5 sm:px-6 py-3.5 bg-[#0a1e4d] text-white shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                  <ShieldBan className="h-[18px] w-[18px] text-red-300" />
                </span>
                <div className="min-w-0">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-white/50">Blacklist Entry</p>
                  <h2 className="text-base sm:text-lg font-extrabold leading-tight">#{detailEntry?.id || "…"}</h2>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => { setIsDetailOpen(false); setDetailEntry(null); setComplianceNotes(""); setActionRemarks(""); }}
                className="rounded-lg p-2 text-white/70 hover:text-white hover:bg-white/10 active:scale-90 transition-all"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {detailLoading ? (
              <div className="p-12 flex flex-col items-center gap-3">
                <Loader2 className="h-8 w-8 text-slate-300 animate-spin" />
                <p className="text-sm text-slate-500">Loading details...</p>
              </div>
            ) : detailEntry ? (() => {
              const eConf = getEntityConfig(detailEntry.entity_type);
              const sConf = STATUS_CONFIG[detailEntry.status] || STATUS_CONFIG.BLACKLISTED;
              const theme = DETAIL_THEME[detailEntry.status] || DETAIL_THEME.BLACKLISTED;
              const isRejected = detailEntry.status === "REJECTED";
              const notYetBlacklisted = isRejected || detailEntry.status === "PENDING_BLACKLIST";
              const rejection = isRejected
                ? [...(detailEntry.auditLog || [])].reverse().find((l) => l.action === "BLACKLIST_REJECTED")
                : null;
              const reasonCode = detailEntry.reason_code || "007";
              const reasonLabel = (penaltyConfig.find((rc) => rc.code === reasonCode)?.label || "").replace(/^\d{3}\s*-\s*/, "");
              const raisedAt = detailEntry.blacklisted_at || detailEntry.createdAt;
              const photoUrl = detailEntry.supporting_document_path
                ? `${ADMIN_API.replace("/api", "")}/${detailEntry.supporting_document_path}`
                : null;
              const lat = parseFloat(detailEntry.geotag_latitude);
              const lon = parseFloat(detailEntry.geotag_longitude);
              const hasGeo = !isNaN(lat) && !isNaN(lon);
              const accuracy = parseFloat(detailEntry.geotag_accuracy);
              const penaltyAmt = parseFloat(detailEntry.penalty_amount || 0).toLocaleString("en-IN");
              const raisedByOther =
                detailEntry.blacklisted_by_name &&
                detailEntry.blacklisted_by_name.toLowerCase() !== String(detailEntry.authorizing_officer || "").toLowerCase();

              return (
              <div className="p-4 sm:p-6 space-y-4 overflow-y-auto flex-1 bg-slate-50/70">
                {/* ── Entity summary ── */}
                <div className={`rounded-2xl border bg-gradient-to-br p-4 sm:p-5 ${theme.hero}`}>
                  <div className="flex items-start gap-4">
                    <span className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl ${theme.tile}`}>
                      <eConf.icon className="h-7 w-7" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <p className="truncate font-mono text-xl sm:text-2xl font-extrabold tracking-wide text-slate-900">
                            {detailEntry.identifier}
                          </p>
                          <button
                            type="button"
                            title="Copy identifier"
                            onClick={() => {
                              navigator.clipboard?.writeText(detailEntry.identifier);
                              toast.success("Identifier copied");
                            }}
                            className="shrink-0 rounded-md p-1.5 text-slate-400 hover:bg-white hover:text-slate-700 transition-colors"
                          >
                            <Copy className="h-4 w-4" />
                          </button>
                        </div>
                        <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${sConf.color}`}>
                          <span className={`h-2 w-2 rounded-full ${sConf.dot}`} />
                          {sConf.label}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <span className={`text-sm font-semibold ${detailEntry.entity_name ? "text-slate-700" : "text-slate-400 italic"}`}>
                          {detailEntry.entity_name || "Name not recorded"}
                        </span>
                        <span className="rounded-md bg-white/80 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-slate-500 ring-1 ring-slate-200">
                          {eConf.label}
                        </span>
                        {detailEntry.permit_one_gate_out && (
                          <span className="rounded-md bg-blue-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-blue-600 ring-1 ring-blue-200">
                            1 Gate-OUT {detailEntry.gate_out_used ? "used" : "permitted"}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* ── Outcome of a rejected request ── */}
                {isRejected && (
                  <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                    <div className="flex items-start gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100">
                        <XCircle className="h-5 w-5 text-slate-500" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-bold text-slate-800">Blacklist request rejected</p>
                        <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                          {rejection
                            ? <>By <span className="font-semibold text-slate-600">{rejection.performed_by_name || "ATM Pass Section"}</span> on {fmtDetailDateTime(rejection.createdAt)}. </>
                            : "Rejected by the ATM Pass Section. "}
                          This entity was not blacklisted and no penalty is due.
                        </p>
                        {rejection?.remarks && (
                          <p className="mt-2.5 rounded-lg border-l-4 border-slate-300 bg-slate-50 px-3 py-2 text-sm leading-relaxed text-slate-700">
                            {rejection.remarks}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* ── Key facts ── */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  <DetailFact icon={FileText} label="Reason code">
                    <p className="text-sm font-extrabold text-red-600">Code {reasonCode}</p>
                    {reasonLabel && <p className="mt-0.5 text-[11px] leading-snug text-slate-500">{reasonLabel}</p>}
                  </DetailFact>

                  <DetailFact icon={IndianRupee} label="Penalty">
                    {isRejected && detailEntry.has_penalty ? (
                      <>
                        <p className="text-sm font-extrabold text-slate-400 line-through">₹{penaltyAmt}</p>
                        <p className="mt-0.5 text-[11px] font-semibold text-slate-500">Not applicable</p>
                      </>
                    ) : detailEntry.has_penalty ? (
                      <>
                        <p className="text-sm font-extrabold text-slate-900">₹{penaltyAmt}</p>
                        <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold ${detailEntry.penalty_status === "PAID" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
                          {PENALTY_STATUS_CONFIG[detailEntry.penalty_status]?.label || detailEntry.penalty_status}
                        </span>
                      </>
                    ) : (
                      <p className="text-sm font-semibold text-slate-400">No penalty</p>
                    )}
                  </DetailFact>

                  <DetailFact icon={CalendarDays} label={notYetBlacklisted ? "Raised on" : "Blacklisted on"}>
                    <p className="text-sm font-bold text-slate-800">
                      {raisedAt ? new Date(raisedAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
                    </p>
                    {raisedAt && (
                      <p className="mt-0.5 text-[11px] text-slate-500">
                        {new Date(raisedAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}
                      </p>
                    )}
                  </DetailFact>

                  <DetailFact icon={UserCheck} label="Authorizing officer">
                    <p className="truncate text-sm font-bold text-slate-800" title={detailEntry.authorizing_officer || ""}>
                      {detailEntry.authorizing_officer || "—"}
                    </p>
                    {raisedByOther && (
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">Raised by {detailEntry.blacklisted_by_name}</p>
                    )}
                  </DetailFact>
                </div>

                {/* ── Reason ── */}
                <DetailSection title="Reason">
                  <p className="whitespace-pre-line break-words text-sm leading-relaxed text-slate-700">{detailEntry.reason}</p>
                </DetailSection>

                {/* ── Evidence ── */}
                {(hasGeo || photoUrl) && (
                  <div className={`grid gap-3 ${hasGeo && photoUrl ? "sm:grid-cols-2" : ""}`}>
                    {hasGeo && (
                      <DetailSection title="Location" icon={MapPin}>
                        <div className="mb-3">
                          <GeotagMapView latitude={lat} longitude={lon} accuracy={accuracy} height={200} />
                        </div>
                        <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                          <div>
                            <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Latitude</dt>
                            <dd className="font-mono font-semibold text-slate-800">{lat.toFixed(6)}</dd>
                          </div>
                          <div>
                            <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Longitude</dt>
                            <dd className="font-mono font-semibold text-slate-800">{lon.toFixed(6)}</dd>
                          </div>
                        </dl>
                        <div className="mt-3 flex flex-wrap items-center gap-2">
                          {!isNaN(accuracy) && accuracy <= 0 && (
                            <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-blue-700">Confirmed on map</span>
                          )}
                          {!isNaN(accuracy) && accuracy > 0 && (
                            <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${accuracy <= 30 ? "bg-emerald-50 text-emerald-700" : accuracy <= 80 ? "bg-amber-50 text-amber-700" : "bg-red-50 text-red-700"}`}>
                              ±{Math.round(accuracy)} m GPS accuracy
                            </span>
                          )}
                          <a
                            href={`https://www.google.com/maps?q=${lat},${lon}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="ml-auto inline-flex items-center gap-1 text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline"
                          >
                            Open in Google Maps <ExternalLink className="h-3.5 w-3.5" />
                          </a>
                        </div>
                      </DetailSection>
                    )}
                    {photoUrl && (
                      <DetailSection title="Evidence photo" icon={Camera}>
                        <button
                          type="button"
                          onClick={() => setImagePreview(photoUrl)}
                          className="group relative block h-32 w-full overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200"
                        >
                          <span className="absolute inset-0 flex items-center justify-center gap-1.5 text-xs font-bold text-slate-500">
                            <Camera className="h-4 w-4" /> View photo
                          </span>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={photoUrl}
                            alt="Evidence"
                            className="relative h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                            onError={(e) => { e.currentTarget.style.display = "none"; }}
                          />
                          <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1.5 bg-gradient-to-t from-slate-900/70 to-transparent py-2 text-[11px] font-bold text-white opacity-0 transition-opacity group-hover:opacity-100">
                            <Eye className="h-3.5 w-3.5" /> Click to enlarge
                          </span>
                        </button>
                      </DetailSection>
                    )}
                  </div>
                )}

                {detailEntry.compliance_notes && (
                  <DetailSection title="Compliance notes" icon={ClipboardCheck}>
                    <p className="text-sm leading-relaxed text-slate-700">{detailEntry.compliance_notes}</p>
                  </DetailSection>
                )}
                {detailEntry.reinstatement_justification && (
                  <DetailSection title="Reinstatement justification" icon={ShieldCheck}>
                    <p className="text-sm leading-relaxed text-slate-700">{detailEntry.reinstatement_justification}</p>
                  </DetailSection>
                )}

                {/* ── Action Panels (context-dependent) ── */}
                {detailEntry.status === "BLACKLISTED" && (
                  <div className="space-y-3">
                    {/* ATM DIRECT UNBLOCK — per spec: "ATM Pass Section can unblock with or without penalty" */}
                    {canApproveBlacklist && (
                      <div className="bg-gradient-to-br from-red-50 to-rose-50 border-2 border-red-300 rounded-xl p-5 space-y-4 shadow-sm">
                        <div className="flex items-center gap-2 text-red-800 font-bold text-sm">
                          <ShieldCheck className="h-5 w-5 text-red-600" />
                          ATM Pass Section — Direct Release Authority
                        </div>
                        <p className="text-xs text-red-700 leading-relaxed">
                          As the <strong>ATM Pass Section</strong>, you have the authority to directly unblock and release this entity <strong>with or without penalty settlement</strong>. Provide justification below and click to release immediately.
                        </p>
                        <div>
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                            Release Justification / Remarks <span className="text-red-500">*</span>
                          </label>
                          <textarea
                            rows={2}
                            value={directRemarks}
                            onChange={(e) => setDirectRemarks(e.target.value)}
                            placeholder="State reason for direct release (e.g., 'Senior Traffic Dept authorized', 'Penalty waived by authority', 'Compliance verified')"
                            className="w-full px-3 py-2.5 bg-white border border-red-200 rounded-xl text-sm focus:outline-none focus:border-red-400 focus:ring-2 focus:ring-red-500/10 resize-none font-medium text-slate-800"
                            required
                          />
                        </div>
                        <button
                          onClick={handleDirectUnblock}
                          disabled={actionLoading}
                          className="w-full py-3 bg-gradient-to-r from-red-600 to-rose-700 hover:from-red-700 hover:to-rose-800 text-white text-xs font-bold tracking-wider uppercase rounded-xl transition-all shadow-lg shadow-red-500/20 active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2"
                        >
                          {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShieldCheck className="h-4 w-4" />}
                          Direct Release & Unblock Entity
                        </button>
                      </div>
                    )}

                    {/* Divider if both ATM panel and standard workflow are shown */}
                    {canApproveBlacklist && (
                      <div className="flex items-center gap-3 py-2">
                        <div className="flex-1 h-px bg-slate-200"></div>
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Or use standard workflow below</span>
                        <div className="flex-1 h-px bg-slate-200"></div>
                      </div>
                    )}

                    {/* Step 1: Penalty notice (ATM cannot pay — company must pay via Company Portal) */}
                    {detailEntry.has_penalty && detailEntry.penalty_status === "PENDING" && (
                      <div className="bg-orange-50 border border-orange-300 rounded-xl p-4 space-y-2">
                        <div className="flex items-center gap-2 text-orange-800 font-bold text-sm">
                          <Banknote className="h-5 w-5" />
                          <span>Penalty Outstanding — ₹{parseFloat(detailEntry.penalty_amount).toLocaleString("en-IN")}</span>
                        </div>
                        <p className="text-xs text-orange-700 leading-relaxed">
                          This penalty must be paid by the <strong>registered company / agent</strong> through
                          their <strong>Company Dashboard → Blacklist &amp; Penalties</strong> section.
                          ATM officers are not authorized to process penalty payments.
                        </p>
                        <div className="flex items-center gap-2 bg-orange-100 border border-orange-200 rounded-lg px-3 py-2">
                          <Clock className="h-4 w-4 text-orange-600 shrink-0" />
                          <span className="text-[11px] font-semibold text-orange-700">Waiting for company to clear the penalty before unblacklisting can proceed.</span>
                        </div>
                      </div>
                    )}

                    {/* Step 2: Submit Compliance */}
                    {(!detailEntry.has_penalty || detailEntry.penalty_status === "PAID") && !detailEntry.compliance_notes && (
                      <div className="bg-blue-50 border border-blue-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-center gap-2 text-blue-800 font-bold text-sm">
                          <ClipboardCheck className="h-5 w-5" />
                          {detailEntry.has_penalty ? "Step 2" : "Step 1"}: Submit Compliance / Corrective Actions
                        </div>
                        <textarea
                          rows={2}
                          value={complianceNotes}
                          onChange={(e) => setComplianceNotes(e.target.value)}
                          placeholder="Describe the corrective actions taken..."
                          className="w-full px-3 py-2.5 bg-white border border-blue-200 rounded-lg text-sm focus:outline-none focus:border-blue-400 resize-none"
                        />
                        <button
                          onClick={handleSubmitCompliance}
                          disabled={actionLoading}
                          className="w-full py-2.5 bg-blue-500 hover:bg-blue-600 text-white text-sm font-bold rounded-lg transition-all active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2"
                        >
                          {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ClipboardCheck className="h-4 w-4" />}
                          Submit Compliance
                        </button>
                      </div>
                    )}

                    {/* Step 3: Request Unblacklist */}
                    {(!detailEntry.has_penalty || detailEntry.penalty_status === "PAID") && detailEntry.compliance_notes && (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-3">
                        <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                          <Send className="h-5 w-5" />
                          {detailEntry.has_penalty ? "Step 3" : "Step 2"}: Request Unblacklisting
                        </div>
                        <p className="text-xs text-emerald-700">Enter remarks to submit unblacklisting request for Traffic Department approval.</p>
                        <input
                          type="text"
                          value={actionRemarks}
                          onChange={(e) => setActionRemarks(e.target.value)}
                          placeholder="Additional remarks/justification"
                          className="w-full px-3 py-2.5 bg-white border border-emerald-200 rounded-lg text-sm focus:outline-none focus:border-emerald-400"
                        />
                        <button
                          onClick={handleRequestUnblacklist}
                          disabled={actionLoading}
                          className="w-full py-2.5 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-lg transition-all active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-1.5 shadow"
                        >
                          {actionLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
                          Request Traffic Approval
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {detailEntry.status === "PENDING_BLACKLIST" && (
                  canApproveBlacklist ? (
                    <div className="border-t border-slate-200 pt-5 space-y-3">
                      <h4 className="text-xs font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5">
                        <Clock className="h-4 w-4 animate-pulse text-indigo-500" />
                        Awaiting ATM Pass Section Approval
                      </h4>
                      <div>
                        <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">
                          Remarks / Justification
                        </label>
                        <textarea
                          rows={2}
                          value={actionRemarks}
                          onChange={(e) => setActionRemarks(e.target.value)}
                          placeholder="Add decision remarks here (required if rejecting)..."
                          className="w-full px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:border-red-400"
                        />
                      </div>
                      <div className="flex gap-3">
                        <button
                          onClick={handleRejectBlacklist}
                          disabled={actionLoading}
                          className="flex-1 py-3 bg-white border-2 border-red-300 text-red-700 font-bold text-sm rounded-xl hover:bg-red-50 hover:border-red-400 transition-all active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2"
                        >
                          <XCircle className="h-4 w-4" />
                          Reject Blacklist
                        </button>
                        <button
                          onClick={handleApproveBlacklist}
                          disabled={actionLoading}
                          className="flex-1 py-3 bg-gradient-to-r from-emerald-500 to-emerald-700 text-white font-bold text-sm rounded-xl hover:from-emerald-600 hover:to-emerald-800 shadow-lg shadow-emerald-500/20 transition-all active:scale-[0.99] disabled:opacity-60 flex items-center justify-center gap-2"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Approve Blacklist
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="bg-indigo-50 border border-indigo-200 rounded-xl p-4 space-y-2">
                      <div className="flex items-center gap-2 text-indigo-800 font-bold text-sm">
                        <Clock className="h-5 w-5 animate-pulse" />
                        Pending Blacklist Approval
                      </div>
                      <p className="text-xs text-indigo-750 leading-relaxed">
                        This blacklisting request has been successfully raised/initiated and is currently awaiting final approval by the ATM Pass Section.
                      </p>
                    </div>
                  )
                )}

                {detailEntry.status === "UNBLACKLIST_REQUESTED" && (
                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-2">
                    <div className="flex items-center gap-2 text-amber-800 font-bold text-sm">
                      <Clock className="h-5 w-5 animate-pulse" />
                      Awaiting Traffic Approval
                    </div>
                    <p className="text-xs text-amber-755 leading-relaxed">
                      This unblacklisting request has been submitted and is currently awaiting review and approval by the Senior Traffic Department.
                    </p>
                  </div>
                )}

                {detailEntry.status === "UNBLACKLISTED" && (
                  <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4">
                    <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                      <CheckCircle2 className="h-5 w-5" />
                      Entity has been unblacklisted
                    </div>
                    {detailEntry.unblacklisted_by_name && (
                      <p className="text-xs text-emerald-700 mt-1">
                        Approved by {detailEntry.unblacklisted_by_name} on{" "}
                        {detailEntry.unblacklisted_at ? new Date(detailEntry.unblacklisted_at).toLocaleDateString("en-IN") : "—"}
                      </p>
                    )}
                  </div>
                )}

                {/* ── Audit Trail ── */}
                {detailEntry.auditLog && detailEntry.auditLog.length > 0 && (
                  <DetailSection
                    title="Audit trail"
                    icon={FileText}
                    aside={`${detailEntry.auditLog.length} event${detailEntry.auditLog.length === 1 ? "" : "s"}`}
                  >
                    <ol className="relative">
                      {detailEntry.auditLog.map((log, i) => {
                        const meta = AUDIT_ACTION_META[log.action] || {
                          label: String(log.action || "").replace(/_/g, " ").toLowerCase().replace(/^\w/, (c) => c.toUpperCase()),
                          icon: CircleDot,
                          tone: "slate",
                        };
                        const MetaIcon = meta.icon;
                        const isLast = i === detailEntry.auditLog.length - 1;
                        return (
                          <li key={log.id || i} className="relative flex gap-3.5 pb-5 last:pb-0">
                            {!isLast && <span className="absolute left-[15px] top-9 bottom-1 w-px bg-slate-200" aria-hidden="true" />}
                            <span className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ring-4 ring-white ${AUDIT_TONES[meta.tone] || AUDIT_TONES.slate}`}>
                              <MetaIcon className="h-4 w-4" strokeWidth={2.4} />
                            </span>
                            <div className="min-w-0 flex-1 pt-0.5">
                              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                                <p className="text-sm font-bold text-slate-800">{meta.label}</p>
                                <time className="text-[11px] font-medium text-slate-400">{fmtDetailDateTime(log.createdAt)}</time>
                              </div>
                              <p className="text-xs text-slate-500">
                                by <span className="font-semibold text-slate-600">{log.performed_by_name || "System"}</span>
                              </p>
                              {log.remarks && (
                                <p className="mt-2 break-words rounded-xl border border-slate-100 bg-slate-50 px-3 py-2 text-xs leading-relaxed text-slate-600">
                                  {log.remarks}
                                </p>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </DetailSection>
                )}
              </div>
              );
            })() : null}
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════ */}
      {/* IMAGE PREVIEW LIGHTBOX (in-page, no new tab)  */}
      {/* ════════════════════════════════════════════ */}
      {imagePreview && (
        <div
          className="fixed inset-0 z-[130] flex items-center justify-center bg-slate-950/80 backdrop-blur-md p-4 animate-in fade-in duration-200"
          onClick={() => setImagePreview(null)}
        >
          <div
            className="relative max-w-3xl w-full max-h-[90vh] flex flex-col animate-in zoom-in-95 duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-bold text-white/90 bg-white/10 px-3 py-1.5 rounded-lg">
                <Camera className="h-4 w-4" /> Geotagged Evidence Photo
              </span>
              <div className="flex items-center gap-2">
                <a
                  href={imagePreview}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-white/90 bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-lg transition-all"
                >
                  <Download className="h-4 w-4" /> Open Full Size
                </a>
                <button
                  type="button"
                  onClick={() => setImagePreview(null)}
                  className="text-white/80 hover:text-white active:scale-90 transition-all bg-white/10 p-1.5 rounded-lg"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <img
              src={imagePreview}
              alt="Geotagged evidence"
              className="w-full h-auto max-h-[80vh] object-contain rounded-2xl border border-white/20 shadow-2xl bg-white"
            />
          </div>
        </div>
      )}

      {/* Payment checkout removed from ATM portal — handled by Company Dashboard */}
    </div>
  );
}
