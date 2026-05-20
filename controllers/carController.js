import Car from "../models/Car.js";
import Business from "../models/Business.js";

export const addCar = async (req, res) => {
    try {
        const { _id } = req.user;
        const { 
            brand, 
            model, 
            year, 
            category, 
            seating_capacity, 
            fuel_type, 
            transmission, 
            pricePerDay, 
            location, 
            description,
            image 
        } = req.body;

        if (!brand || !model || !year || !category || !seating_capacity || 
            !fuel_type || !transmission || !pricePerDay || !location || !description) {
            return res.json({ 
                success: false, 
                message: "Fill all required fields" 
            });
        }

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({ 
                success: false, 
                message: "Business not found. Register a business first." 
            });
        }

        const car = await Car.create({
            business: business._id,
            brand,
            model,
            year,
            category,
            seating_capacity,
            fuel_type,
            transmission,
            pricePerDay,
            location,
            description,
            image: image || "",
            verification_status: "pending",
            isAvailable: true
        });

        res.json({ 
            success: true, 
            message: "Car added successfully. Awaiting admin approval.",
            car 
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getBusinessCars = async (req, res) => {
    try {
        const { _id } = req.user;

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({ 
                success: false, 
                message: "Business not found" 
            });
        }

        const cars = await Car.find({ business: business._id })
            .populate("business", "name city")
            .sort({ createdAt: -1 });

        res.json({ success: true, cars });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const updateCar = async (req, res) => {
    try {
        const { _id } = req.user;
        const { 
            carId, 
            brand, 
            model, 
            year, 
            category, 
            seating_capacity, 
            fuel_type, 
            transmission, 
            pricePerDay, 
            location, 
            description,
            image 
        } = req.body;

        if (!carId) {
            return res.json({ 
                success: false, 
                message: "Car ID is required" 
            });
        }

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({ 
                success: false, 
                message: "Business not found" 
            });
        }

        const car = await Car.findOne({ 
            _id: carId, 
            business: business._id 
        });

        if (!car) {
            return res.json({ 
                success: false, 
                message: "Car not found or unauthorized" 
            });
        }

        if (brand) car.brand = brand;
        if (model) car.model = model;
        if (year) car.year = year;
        if (category) car.category = category;
        if (seating_capacity) car.seating_capacity = seating_capacity;
        if (fuel_type) car.fuel_type = fuel_type;
        if (transmission) car.transmission = transmission;
        if (pricePerDay) car.pricePerDay = pricePerDay;
        if (location) car.location = location;
        if (description) car.description = description;
        if (image) car.image = image;

        await car.save();

        res.json({ 
            success: true, 
            message: "Car updated successfully",
            car 
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const toggleCarAvailability = async (req, res) => {
    try {
        const { _id } = req.user;
        const { carId } = req.body;

        if (!carId) {
            return res.json({ 
                success: false, 
                message: "Car ID is required" 
            });
        }

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({ 
                success: false, 
                message: "Business not found" 
            });
        }

        const car = await Car.findOne({ 
            _id: carId, 
            business: business._id 
        });

        if (!car) {
            return res.json({ 
                success: false, 
                message: "Car not found or unauthorized" 
            });
        }

        car.isAvailable = !car.isAvailable;
        await car.save();

        res.json({ 
            success: true, 
            message: `Car ${car.isAvailable ? "available" : "unavailable"}`,
            car 
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const deleteCar = async (req, res) => {
    try {
        const { _id } = req.user;
        const { carId } = req.body;

        if (!carId) {
            return res.json({ 
                success: false, 
                message: "Car ID is required" 
            });
        }

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({ 
                success: false, 
                message: "Business not found" 
            });
        }

        const car = await Car.findOne({ 
            _id: carId, 
            business: business._id 
        });

        if (!car) {
            return res.json({ 
                success: false, 
                message: "Car not found or unauthorized" 
            });
        }

        await Car.findByIdAndDelete(carId);

        res.json({ 
            success: true, 
            message: "Car deleted successfully" 
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getCarById = async (req, res) => {
    try {
        const { carId } = req.params;

        const car = await Car.findById(carId).populate("business", "name phone city address");

        if (!car) {
            return res.json({ 
                success: false, 
                message: "Car not found" 
            });
        }

        res.json({ success: true, car });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};
