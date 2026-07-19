import IndependentDriver from "../models/IndependentDriver.js";
import DriverBooking from "../models/DriverBooking.js";
import PlatformFees from "../models/PlatformFees.js";

export const getDriverDashboard = async (req, res) => {
    try {
        const { _id } = req.user;

        const driver = await IndependentDriver.findOne({ user: _id });
        if (!driver) {
            return res.json({ success: false, message: "Driver profile not found" });
        }

        const driverId = driver._id;

        const [allBookings, platformFees] = await Promise.all([
            DriverBooking.find({ independentDriver: driverId }).select("status price createdAt completedAt"),
            PlatformFees.find({ independentDriver: driverId }).sort({ createdAt: -1 })
        ]);

        const bookingStats = {
            total: allBookings.length,
            pending: 0,
            confirmed: 0,
            completed: 0,
            rejected: 0,
            cancelled: 0,
            awaiting_payment_proof: 0
        };

        let totalRevenue = 0;

        for (const b of allBookings) {
            if (bookingStats[b.status] !== undefined) bookingStats[b.status]++;
            if (b.status === "completed") totalRevenue += b.price;
        }

        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const monthlyRevenue = allBookings
            .filter(b => b.status === "completed" && b.completedAt >= startOfMonth)
            .reduce((sum, b) => sum + b.price, 0);

        const recentBookings = await DriverBooking.find({ independentDriver: driverId })
            .populate("user", "name email")
            .sort({ createdAt: -1 })
            .limit(5);

        const currentFee = platformFees[0] || null;
        const unpaidFees = platformFees.filter(f => f.payment_status === "unpaid");
        const totalOutstanding = unpaidFees.reduce((sum, f) => sum + f.fee_amount, 0);

        res.json({
            success: true,
            dashboard: {
                driver: {
                    _id: driver._id,
                    name: driver.name,
                    city: driver.city,
                    pricePerDay: driver.pricePerDay,
                    status: driver.status,
                    verification_status: driver.verification_status,
                    isActive: driver.isActive,
                    hasBankDetails: !!(driver.bank_name && driver.account_number && driver.account_name)
                },
                bookings: bookingStats,
                revenue: {
                    total: totalRevenue,
                    thisMonth: monthlyRevenue
                },
                platformFees: {
                    current: currentFee,
                    totalOutstanding
                },
                recentBookings
            }
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};
