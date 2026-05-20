import express from "express";
import "dotenv/config";
import cors from "cors";
import connectDB from "./configs/db.js";
import userRouter from "./routes/userRoutes.js";
import ownerRouter from "./routes/ownerRoutes.js";
import bookingRouter from "./routes/bookingRoutes.js";
import businessRouter from "./routes/businessRoutes.js";
import independentDriverRouter from "./routes/independentDriverRoutes.js";
import businessDriverRouter from "./routes/businessDriverRoutes.js";
import carRouter from "./routes/carRoutes.js";

const app = express();

await connectDB();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => res.send("Server is running"));
app.use('/api/user', userRouter);
app.use('/api/owner', ownerRouter);
app.use('/api/bookings', bookingRouter);
app.use('/api/business', businessRouter);
app.use('/api/driver', independentDriverRouter);
app.use('/api/business-driver', businessDriverRouter);
app.use('/api/car', carRouter);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));