import Business from "../models/Business.js";
import Car from "../models/Car.js";
import CarBooking from "../models/CarBooking.js";
import BusinessDriver from "../models/BusinessDriver.js";
import PlatformFees from "../models/PlatformFees.js";

export const getBusinessDashboard = async (req, res) => {
    try {
        const { _id } = req.user;

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({ success: false, message: "Business not found" });
        }

        const businessId = business._id;

        const [
            totalCars,
            approvedCars,
            pendingCars,
            rejectedCars,
            totalDrivers,
            activeDrivers,
            allBookings,
            platformFees
        ] = await Promise.all([
            Car.countDocuments({ business: businessId }),
            Car.countDocuments({ business: businessId, verification_status: "approved" }),
            Car.countDocuments({ business: businessId, verification_status: "pending" }),
            Car.countDocuments({ business: businessId, verification_status: "rejected" }),
            BusinessDriver.countDocuments({ business: businessId }),
            BusinessDriver.countDocuments({ business: businessId, status: "active", verification_status: "approved" }),
            CarBooking.find({ business: businessId }).select("status price paymentStatus createdAt completedAt"),
            PlatformFees.find({ business: businessId }).sort({ createdAt: -1 })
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

        const recentBookings = await CarBooking.find({ business: businessId })
            .populate("car", "brand model year")
            .populate("user", "name email")
            .sort({ createdAt: -1 })
            .limit(5);

        const currentFee = platformFees[0] || null;
        const unpaidFees = platformFees.filter(f => f.payment_status === "unpaid");
        const totalOutstanding = unpaidFees.reduce((sum, f) => sum + f.fee_amount, 0);

        res.json({
            success: true,
            dashboard: {
                business: {
                    _id: business._id,
                    name: business.name,
                    status: business.status,
                    hasBankDetails: !!(business.bank_name && business.account_number && business.account_name)
                },
                cars: {
                    total: totalCars,
                    approved: approvedCars,
                    pending: pendingCars,
                    rejected: rejectedCars
                },
                drivers: {
                    total: totalDrivers,
                    activeAndApproved: activeDrivers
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
