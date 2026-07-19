import Business from "../models/Business.js";
import IndependentDriver from "../models/IndependentDriver.js";
import CarBooking from "../models/CarBooking.js";
import DriverBooking from "../models/DriverBooking.js";
import PlatformFees from "../models/PlatformFees.js";
import PlatformSettings from "../models/PlatformSettings.js";

const getSettings = async () => {
    const keys = ["business_fee_pct", "independent_driver_fee_pct", "payment_deadline_days", "fee_cycle"];
    const records = await PlatformSettings.find({ key: { $in: keys } });
    const map = Object.fromEntries(records.map(record => [record.key, record.value]));
    return {
        businessFeePct: parseFloat(map.business_fee_pct || "10"),
        driverFeePct: parseFloat(map.independent_driver_fee_pct || "15"),
        paymentDeadlineDays: parseInt(map.payment_deadline_days || "7"),
        feeCycle: map.fee_cycle || "monthly"
    };
};

const startOfPeriod = (date, feeCycle) => {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    if (feeCycle === "weekly") {
        start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    } else {
        start.setDate(1);
    }
    return start;
};

const nextPeriod = (date, feeCycle) => {
    const next = new Date(date);
    if (feeCycle === "weekly") next.setDate(next.getDate() + 7);
    else next.setMonth(next.getMonth() + 1, 1);
    return next;
};

const periodLabel = (start, feeCycle) => {
    if (feeCycle !== "weekly") {
        return `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}`;
    }

    const weekYearDate = new Date(start);
    weekYearDate.setDate(weekYearDate.getDate() + 3);
    const weekYear = weekYearDate.getFullYear();
    const firstWeek = startOfPeriod(new Date(weekYear, 0, 4), "weekly");
    const week = 1 + Math.round((start - firstWeek) / 604800000);
    return `${weekYear}-W${String(week).padStart(2, "0")}`;
};

export const buildClosedPeriodChunks = (fromDate, now, feeCycle) => {
    const chunks = [];
    const currentPeriodStart = startOfPeriod(now, feeCycle);
    let cursor = startOfPeriod(fromDate, feeCycle);

    while (cursor < currentPeriodStart) {
        const next = nextPeriod(cursor, feeCycle);
        chunks.push({
            periodLabel: periodLabel(cursor, feeCycle),
            periodStart: new Date(cursor),
            periodEnd: new Date(next.getTime() - 1)
        });
        cursor = next;
    }

    return chunks;
};

const getStartDate = async () => {
    const [firstCarBooking, firstDriverBooking] = await Promise.all([
        CarBooking.findOne({ status: "completed", completedAt: { $ne: null } })
            .sort({ completedAt: 1 })
            .select("completedAt"),
        DriverBooking.findOne({ status: "completed", completedAt: { $ne: null } })
            .sort({ completedAt: 1 })
            .select("completedAt")
    ]);
    const dates = [firstCarBooking?.completedAt, firstDriverBooking?.completedAt].filter(Boolean);
    return dates.length ? new Date(Math.min(...dates.map(date => date.getTime()))) : null;
};

const createFeeOnce = async (filter, fee) => {
    try {
        const result = await PlatformFees.updateOne(
            filter,
            { $setOnInsert: fee },
            { upsert: true }
        );
        return result.upsertedCount === 1;
    } catch (error) {
        if (error.code === 11000) return false;
        throw error;
    }
};

export const generatePlatformFees = async () => {
    const [settings, startDate] = await Promise.all([getSettings(), getStartDate()]);
    if (!startDate) {
        return { generated: 0, skipped: 0, periods: [], message: "No completed bookings found" };
    }

    const chunks = buildClosedPeriodChunks(startDate, new Date(), settings.feeCycle);
    if (!chunks.length) {
        return { generated: 0, skipped: 0, periods: [], message: "No closed billing periods to process" };
    }

    const [businesses, drivers] = await Promise.all([
        Business.find({ status: "active" }),
        IndependentDriver.find({
            status: "active",
            isActive: true,
            verification_status: "approved"
        })
    ]);

    let generated = 0;
    let skipped = 0;

    for (const { periodLabel: period, periodStart, periodEnd } of chunks) {
        const dueAt = new Date(periodEnd);
        dueAt.setDate(dueAt.getDate() + settings.paymentDeadlineDays);

        for (const business of businesses) {
            const bookings = await CarBooking.find({
                business: business._id,
                status: "completed",
                completedAt: { $gte: periodStart, $lte: periodEnd }
            }).select("price");
            const grossEarning = bookings.reduce((sum, booking) => sum + booking.price, 0);
            if (!grossEarning) {
                skipped++;
                continue;
            }

            const created = await createFeeOnce(
                { business: business._id, period },
                {
                    business: business._id,
                    entity_type: "business",
                    settings_ref: `business_fee_pct=${settings.businessFeePct}`,
                    period,
                    gross_earning: grossEarning,
                    fee_percentage: settings.businessFeePct,
                    fee_amount: Number(((grossEarning * settings.businessFeePct) / 100).toFixed(2)),
                    payment_status: "unpaid",
                    dueAt
                }
            );
            created ? generated++ : skipped++;
        }

        for (const driver of drivers) {
            const bookings = await DriverBooking.find({
                independentDriver: driver._id,
                status: "completed",
                completedAt: { $gte: periodStart, $lte: periodEnd }
            }).select("price");
            const grossEarning = bookings.reduce((sum, booking) => sum + booking.price, 0);
            if (!grossEarning) {
                skipped++;
                continue;
            }

            const created = await createFeeOnce(
                { independentDriver: driver._id, period },
                {
                    independentDriver: driver._id,
                    entity_type: "independent_driver",
                    settings_ref: `independent_driver_fee_pct=${settings.driverFeePct}`,
                    period,
                    gross_earning: grossEarning,
                    fee_percentage: settings.driverFeePct,
                    fee_amount: Number(((grossEarning * settings.driverFeePct) / 100).toFixed(2)),
                    payment_status: "unpaid",
                    dueAt
                }
            );
            created ? generated++ : skipped++;
        }
    }

    return {
        generated,
        skipped,
        periods: chunks.map(chunk => chunk.periodLabel)
    };
};
