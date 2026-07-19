import mongoose from "mongoose";
import CarBooking from "../models/CarBooking.js";
import DriverBooking from "../models/DriverBooking.js";

const [action, type, id] = process.argv.slice(2);
const Model = type === "car" ? CarBooking : type === "driver" ? DriverBooking : null;

if (!Model || !mongoose.isValidObjectId(id)) {
    throw new Error("Usage: e2e-state.mjs <expire|backdate> <car|driver> <bookingId>");
}

await mongoose.connect(`${process.env.MONGODB_URI}/car-go-now`);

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
