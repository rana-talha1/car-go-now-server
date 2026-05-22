import Business from "../models/Business.js";
import IndependentDriver from "../models/IndependentDriver.js";
import CarBooking from "../models/CarBooking.js";
import DriverBooking from "../models/DriverBooking.js";
import PlatformFees from "../models/PlatformFees.js";
import PlatformSettings from "../models/PlatformSettings.js";

const getSettings = async () => {
    const keys = ["business_fee_pct", "independent_driver_fee_pct", "payment_deadline_days", "fee_cycle"];
    const records = await PlatformSettings.find({ key: { $in: keys } });
    const map = {};
    for (const r of records) map[r.key] = r.value;
    return {
        businessFeePct: parseFloat(map["business_fee_pct"] || "10"),
        driverFeePct: parseFloat(map["independent_driver_fee_pct"] || "15"),
        paymentDeadlineDays: parseInt(map["payment_deadline_days"] || "7"),
        feeCycle: map["fee_cycle"] || "monthly"
    };
};

const buildPeriodChunks = (fromDate, toDate, feeCycle) => {
    const chunks = [];
    let cursor = new Date(fromDate);
    cursor.setHours(0, 0, 0, 0);

    while (cursor < toDate) {
        let periodStart = new Date(cursor);
        let periodEnd, periodLabel;

        if (feeCycle === "weekly") {
            periodEnd = new Date(cursor);
            periodEnd.setDate(cursor.getDate() + 6);
            periodEnd.setHours(23, 59, 59, 999);

            const year = periodStart.getFullYear();
            const startOfYear = new Date(year, 0, 1);
            const weekNum = Math.ceil(((periodStart - startOfYear) / 86400000 + startOfYear.getDay() + 1) / 7);
            periodLabel = `${year}-W${String(weekNum).padStart(2, "0")}`;
        } else {
            periodEnd = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0, 23, 59, 59, 999);
            const year = periodStart.getFullYear();
            const month = periodStart.getMonth() + 1;
            periodLabel = `${year}-${String(month).padStart(2, "0")}`;
        }

        if (periodEnd > toDate) periodEnd = new Date(toDate);
        periodEnd.setHours(23, 59, 59, 999);

        chunks.push({ periodLabel, periodStart, periodEnd });

        if (feeCycle === "weekly") {
            cursor.setDate(cursor.getDate() + 7);
        } else {
            cursor = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 1);
        }
    }

    return chunks;
};

const getStartDate = async () => {
    const lastFee = await PlatformFees.findOne().sort({ createdAt: -1 });

    if (lastFee) {
        const lastPeriodEnd = lastFee.createdAt;
        const next = new Date(lastPeriodEnd);
        next.setDate(next.getDate() + 1);
        next.setHours(0, 0, 0, 0);
        return next;
    }

    const [firstCarBooking, firstDriverBooking] = await Promise.all([
        CarBooking.findOne({ status: "completed" }).sort({ completedAt: 1 }).select("completedAt"),
        DriverBooking.findOne({ status: "completed" }).sort({ completedAt: 1 }).select("completedAt")
    ]);

    const dates = [firstCarBooking?.completedAt, firstDriverBooking?.completedAt].filter(Boolean);

    if (dates.length === 0) return null;

    const earliest = new Date(Math.min(...dates.map(d => d.getTime())));
    earliest.setDate(1);
    earliest.setHours(0, 0, 0, 0);
    return earliest;
};

export const generatePlatformFees = async () => {
    const settings = await getSettings();

    const startDate = await getStartDate();
    if (!startDate) {
        return { generated: 0, skipped: 0, periods: [], message: "No completed bookings found" };
    }

    const now = new Date();
    now.setHours(23, 59, 59, 999);

    if (startDate >= now) {
        return { generated: 0, skipped: 0, periods: [], message: "Already up to date" };
    }

    const chunks = buildPeriodChunks(startDate, now, settings.feeCycle);

    const dueAt = new Date();
    dueAt.setDate(dueAt.getDate() + settings.paymentDeadlineDays);

    let generated = 0;
    let skipped = 0;
    const processedPeriods = [];

    const businesses = await Business.find({ status: "active" });
    const drivers = await IndependentDriver.find({ status: "active", isActive: true, verification_status: "approved" });

    for (const chunk of chunks) {
        const { periodLabel, periodStart, periodEnd } = chunk;

        for (const business of businesses) {
            const alreadyExists = await PlatformFees.findOne({ business: business._id, period: periodLabel });
            if (alreadyExists) { skipped++; continue; }

            const completedBookings = await CarBooking.find({
                business: business._id,
                status: "completed",
                completedAt: { $gte: periodStart, $lte: periodEnd }
            }).select("price");

            const grossEarning = completedBookings.reduce((sum, b) => sum + b.price, 0);
            if (grossEarning === 0) { skipped++; continue; }

            const feeAmount = parseFloat(((grossEarning * settings.businessFeePct) / 100).toFixed(2));

            await PlatformFees.create({
                business: business._id,
                entity_type: "business",
                settings_ref: `business_fee_pct=${settings.businessFeePct}`,
                period: periodLabel,
                gross_earning: grossEarning,
                fee_percentage: settings.businessFeePct,
                fee_amount: feeAmount,
                payment_status: "unpaid",
                dueAt
            });

            generated++;
        }

        for (const driver of drivers) {
            const alreadyExists = await PlatformFees.findOne({ independentDriver: driver._id, period: periodLabel });
            if (alreadyExists) { skipped++; continue; }

            const completedBookings = await DriverBooking.find({
                independentDriver: driver._id,
                status: "completed",
                completedAt: { $gte: periodStart, $lte: periodEnd }
            }).select("price");

            const grossEarning = completedBookings.reduce((sum, b) => sum + b.price, 0);
            if (grossEarning === 0) { skipped++; continue; }

            const feeAmount = parseFloat(((grossEarning * settings.driverFeePct) / 100).toFixed(2));

            await PlatformFees.create({
                independentDriver: driver._id,
                entity_type: "independent_driver",
                settings_ref: `independent_driver_fee_pct=${settings.driverFeePct}`,
                period: periodLabel,
                gross_earning: grossEarning,
                fee_percentage: settings.driverFeePct,
                fee_amount: feeAmount,
                payment_status: "unpaid",
                dueAt
            });

            generated++;
        }

        processedPeriods.push(periodLabel);
    }

    return { generated, skipped, periods: [...new Set(processedPeriods)] };
};
