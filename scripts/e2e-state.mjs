import mongoose from "mongoose";
import CarBooking from "../models/CarBooking.js";
import DriverBooking from "../models/DriverBooking.js";
import User from "../models/User.js";
import { hashPasswordResetToken } from "../utils/passwordReset.js";

const [action, type, id, value] = process.argv.slice(2);
const Model = type === "car" ? CarBooking : type === "driver" ? DriverBooking : null;

if (!mongoose.isValidObjectId(id)) {
    throw new Error("A valid record ID is required");
}

await mongoose.connect(`${process.env.MONGODB_URI}/car-go-now`);

if (action === "password-reset-token" && type === "user" && value) {
    const user = await User.findByIdAndUpdate(id, {
        passwordResetToken: hashPasswordResetToken(value),
        passwordResetExpires: new Date(Date.now() + 15 * 60 * 1000),
    });
    if (!user) throw new Error(`User not found: ${id}`);
    console.log(JSON.stringify({ id, action, type }));
    await mongoose.disconnect();
    process.exit(0);
}

if (!Model) {
    throw new Error("Booking actions require car or driver type");
}

const date = new Date();
const update =
    action === "expire"
        ? {
              status: "awaiting_payment_proof",
              paymentStatus: "awaiting_proof",
              paymentProofExpiresAt: new Date(date.getTime() - 60_000),
          }
        : action === "backdate"
          ? {
                completedAt: new Date(
                    Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - 2, 15, 12)
                ),
            }
          : null;

if (!update) throw new Error(`Unknown action: ${action}`);

const booking = await Model.findByIdAndUpdate(id, { $set: update }, { new: true });
if (!booking) throw new Error(`Booking not found: ${id}`);

console.log(JSON.stringify({ id, action, type }));
await mongoose.disconnect();
