import express from "express";
import "dotenv/config";
import cors from "cors";
import connectDB from "./configs/db.js";
import userRouter from "./routes/userRoutes.js";
import bookingRouter from "./routes/bookingRoutes.js";
import businessRouter from "./routes/businessRoutes.js";
import independentDriverRouter from "./routes/independentDriverRoutes.js";
import businessDriverRouter from "./routes/businessDriverRoutes.js";
import carRouter from "./routes/carRoutes.js";
import adminRouter from "./routes/adminRoutes.js";
import reviewRouter from "./routes/reviewRoutes.js";
import notificationRouter from "./routes/notificationRoutes.js";

const app = express();

await connectDB();

app.use(cors());
app.use(express.json());

app.get('/', (_req, res) => res.send("Server is running"));
app.use('/api/user', userRouter);
app.use('/api/bookings', bookingRouter);
app.use('/api/business', businessRouter);
app.use('/api/driver', independentDriverRouter);
app.use('/api/business-driver', businessDriverRouter);
app.use('/api/car', carRouter);
app.use('/api/admin', adminRouter);
app.use('/api/reviews', reviewRouter);
app.use('/api/notifications', notificationRouter);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));