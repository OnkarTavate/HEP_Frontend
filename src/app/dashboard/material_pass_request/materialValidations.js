import { z } from "zod";

export const returnableMaterialSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Please enter an item.")
        .refine((val) => {
            if (!val) return true;
            const words = val.trim().split(/\s+/).filter(Boolean);
            return words.length <= 25;
        }, {
            message: "Item name cannot exceed 25 words.",
        }),

    isHazardous: z.boolean().default(false).optional(),

    quantity: z
        .number()
        .nullable()
        .refine((value) => value !== null && value > 0, {
            message: "Please enter a valid quantity.",
        }),

    unit: z
        .number()
        .nullable()
        .refine((value) => value !== null && value > 0, {
            message: "Please select a Unit.",
        }),

    description: z
        .string()
        .trim()
        .refine((val) => {
            if (!val) return true;
            const words = val.trim().split(/\s+/).filter(Boolean);
            return words.length <= 150;
        }, {
            message: "Description cannot exceed 150 words.",
        })
        .optional()
});

export const nonReturnableMaterialSchema = z.object({
    name: z
        .string()
        .trim()
        .min(1, "Please enter an item.")
        .refine((val) => {
            if (!val) return true;
            const words = val.trim().split(/\s+/).filter(Boolean);
            return words.length <= 25;
        }, {
            message: "Item name cannot exceed 25 words.",
        }),

    isHazardous: z.boolean().default(false).optional(),

    quantity: z
        .union([z.number(), z.string(), z.null()])
        .optional()
        .transform((val) => {
            if (val === null || val === undefined || val === "") return null;
            const num = Number(val);
            return isNaN(num) ? null : num;
        }),

    unit: z
        .union([z.number(), z.string(), z.null()])
        .optional()
        .transform((val) => {
            if (val === null || val === undefined || val === "") return null;
            const num = Number(val);
            return isNaN(num) ? null : num;
        }),

    description: z
        .string()
        .trim()
        .refine((val) => {
            if (!val) return true;
            const words = val.trim().split(/\s+/).filter(Boolean);
            return words.length <= 150;
        }, {
            message: "Description cannot exceed 150 words.",
        })
        .optional()
}).superRefine((data, ctx) => {
    const isHazardous = Boolean(data.isHazardous);
    const hasQty = data.quantity !== null && data.quantity !== undefined;
    const hasUnit = data.unit !== null && data.unit !== undefined && Number(data.unit) > 0;

    if (isHazardous) {
        if (!hasQty || data.quantity <= 0) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["quantity"],
                message: "Quantity is mandatory for hazardous materials."
            });
        }
        if (!hasUnit) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["unit"],
                message: "Unit is mandatory for hazardous materials."
            });
        }
    } else {
        if (hasQty && data.quantity <= 0) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["quantity"],
                message: "Please enter a valid quantity."
            });
        }

        if (hasUnit && (!hasQty || data.quantity <= 0)) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["quantity"],
                message: "Please enter quantity for the selected unit."
            });
        }

        if (hasQty && !hasUnit) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["unit"],
                message: "Please select a unit."
            });
        }
    }
});

export const materialSchema = returnableMaterialSchema;


export const MAX_ENTRY_DAYS_AHEAD = 60;
export const VALIDITY_MONTHS = 24;

export const calculateValidTillDate = (entryDateStr, months = VALIDITY_MONTHS) => {
  if (!entryDateStr) return "";
  const parts = String(entryDateStr).split("-");
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const targetMonthDate = new Date(year, month + months, 1);
    if (!isNaN(targetMonthDate.getTime())) {
      const targetYear = targetMonthDate.getFullYear();
      const targetMonth = targetMonthDate.getMonth();
      const lastDay = new Date(targetYear, targetMonth + 1, 0).getDate();
      const d = new Date(targetYear, targetMonth, Math.min(day, lastDay));
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      return `${yyyy}-${mm}-${dd}`;
    }
  }
  const d = new Date(entryDateStr);
  if (isNaN(d.getTime())) return "";
  const origDay = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(origDay, lastDay));
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const dd = String(d.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
};

export const formatDisplayDate = (dateStr) => {
  if (!dateStr) return "";
  const parts = String(dateStr).split("-");
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const d = new Date(year, month, day);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    }
  }
  return dateStr;
};

export const getMaxEntryDateString = (daysAhead = MAX_ENTRY_DAYS_AHEAD) => {
  const date = new Date();
  date.setDate(date.getDate() + daysAhead);

  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");

  return `${yyyy}-${mm}-${dd}`;
};

export const createMaterialPassSchema = (othersPurposeId, othersLocationId) =>
    z.object({
        purpose: z
            .number()
            .nullable()
            .refine((value) => value !== null && value > 0, {
                message: "Please select a Purpose of visit"
            }),
        purposeOther: z.string().optional(),
        concernedDepartment: z
            .number()
            .nullable()
            .refine((value) => value !== null && value > 0, {
                message: "Please select a Department.",
            }),
        location: z
            .union([
                z.array(z.union([z.number(), z.string()])),
                z.number(),
                z.string(),
            ])
            .nullable()
            .optional()
            .refine((value) => {
                if (Array.isArray(value)) return value.length > 0;
                return value !== null && value !== undefined && value !== "";
            }, {
                message: "Please select a Location.",
            }),
        locationOther: z.string().optional(),
        entryDate: z
            .string()
            .nullable()
            .refine((value) => value, {
                message: "Please select an Entry Date."
            })
            .refine((value) => !isNaN(Date.parse(value)), {
                message: "Please select a valid Entry Date."
            })
            .refine((value) => {
                const selectedDate = new Date(value);
                const today = new Date();

                selectedDate.setHours(0, 0, 0, 0);
                today.setHours(0, 0, 0, 0);

                return selectedDate >= today;
            }, {
                message: "Entry Date cannot be before today."
            })
            .refine((value) => {
                const selectedDate = new Date(value);
                const maxDate = new Date();
                maxDate.setDate(maxDate.getDate() + MAX_ENTRY_DAYS_AHEAD);

                selectedDate.setHours(0, 0, 0, 0);
                maxDate.setHours(23, 59, 59, 999);

                return selectedDate <= maxDate;
            }, {
                message: `Entry Date cannot be more than ${MAX_ENTRY_DAYS_AHEAD} days from today.`
            }),

        entryFromDate: z.string().optional(),
        validTillDate: z.string().nullable().optional(),
        validTill: z.string().nullable().optional(),

        returnables: z.array(returnableMaterialSchema),
        nonReturnables: z.array(nonReturnableMaterialSchema)
    })
    .superRefine((data, ctx) => {
        if (data.entryDate && data.validTillDate) {
            const entry = new Date(data.entryDate);
            const validTill = new Date(data.validTillDate);
            entry.setHours(0, 0, 0, 0);
            validTill.setHours(0, 0, 0, 0);

            if (validTill < entry) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ["validTillDate"],
                    message: "Valid Till date cannot be before Entry Date."
                });
            }

            const maxAllowed = new Date(entry);
            const targetMonthDate = new Date(maxAllowed.getFullYear(), maxAllowed.getMonth() + VALIDITY_MONTHS, 1);
            const lastDay = new Date(targetMonthDate.getFullYear(), targetMonthDate.getMonth() + 1, 0).getDate();
            maxAllowed.setFullYear(
                targetMonthDate.getFullYear(),
                targetMonthDate.getMonth(),
                Math.min(entry.getDate(), lastDay)
            );
            maxAllowed.setHours(23, 59, 59, 999);

            if (validTill > maxAllowed) {
                ctx.addIssue({
                    code: z.ZodIssueCode.custom,
                    path: ["validTillDate"],
                    message: "Valid Till date cannot exceed 2 years from Entry Date."
                });
            }
        }
        if (
            data.purpose === othersPurposeId &&
            (!data.purposeOther || data.purposeOther.trim().length < 5)
        ) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["purposeOther"],
                message: "Please specify the purpose (minimum 5 characters)."
            });
        }

        const isOthersSelected = Array.isArray(data.location)
            ? data.location.some((id) => String(id) === String(othersLocationId))
            : String(data.location) === String(othersLocationId);

        if (
            isOthersSelected &&
            (!data.locationOther || data.locationOther.trim().length < 5)
        ) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["locationOther"],
                message: "Please specify the location (minimum 5 characters)."
            });
        }

        if (
            data.returnables.length === 0 &&
            data.nonReturnables.length === 0
        ) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                path: ["returnables"],
                message: "Please add at least one Returnable or Non-Returnable material."
            });
        }
    });