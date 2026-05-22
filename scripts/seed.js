import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcrypt";
import connectDB from "../configs/db.js";
import User from "../models/User.js";
import PlatformSettings from "../models/PlatformSettings.js";

await connectDB();

const SUPER_ADMIN_EMAIL = "ranamubeen2749@gmail.com";
const SUPER_ADMIN_PASSWORD = "test@123";
const SUPER_ADMIN_NAME = "Mubeen";

let admin = await User.findOne({ email: SUPER_ADMIN_EMAIL });

if (!admin) {
    const hashedPassword = await bcrypt.hash(SUPER_ADMIN_PASSWORD, 10);
    admin = await User.create({
        name: SUPER_ADMIN_NAME,
        email: SUPER_ADMIN_EMAIL,
        password: hashedPassword,
        hasRoles: ["super_admin"],
        currentRole: "super_admin",
        isVerified: true,
        verificationStatus: "approved"
    });
    console.log("Super admin created:", SUPER_ADMIN_EMAIL);
} else {
    console.log("Super admin already exists:", SUPER_ADMIN_EMAIL);
}

const settings = [
    {
        key: "business_fee_pct",
        value: "10",
        description: "Commission percentage deducted from business owner gross earnings"
    },
    {
        key: "independent_driver_fee_pct",
        value: "15",
        description: "Commission percentage deducted from independent driver gross earnings"
    },
    {
        key: "fee_cycle",
        value: "monthly",
        description: "Billing period for platform fee generation — monthly or weekly"
    },
    {
        key: "payment_deadline_days",
        value: "7",
        description: "Number of days after cycle end within which fee payment must be made"
    },
    {
        key: "payment_bank_name",
        value: "Your Bank Name",
        description: "Platform bank name shown to users at fee payment screen"
    },
    {
        key: "payment_account_number",
        value: "0000000000",
        description: "Platform account number shown to users at fee payment screen"
    },
    {
        key: "payment_account_name",
        value: "Car Rental Platform",
        description: "Platform account holder name shown to users at fee payment screen"
    }
];

for (const setting of settings) {
    const existing = await PlatformSettings.findOne({ key: setting.key });
    if (existing) {
        console.log(`Skipped (already exists): ${setting.key}`);
        continue;
    }
    await PlatformSettings.create({ ...setting, updatedBy: admin._id });
    console.log(`Seeded: ${setting.key} = ${setting.value}`);
}

console.log("\nSeed complete.");
await mongoose.disconnect();
process.exit(0);
