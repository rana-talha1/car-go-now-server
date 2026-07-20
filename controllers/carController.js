import Car from "../models/Car.js";
import Business from "../models/Business.js";
import Attachment from "../models/Attachment.js";
import imagekit from "../configs/imageKit.js";
import fs from "fs";

const uploadToImageKit = async (filePath, fileName, folder) => {
    const fileBuffer = fs.readFileSync(filePath);
    const response = await imagekit.upload({
        file: fileBuffer,
        fileName,
        folder
    });
    return response;
};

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
            description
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

        if (business.status === "blocked") {
            return res.json({
                success: false,
                message: "Your business account is blocked"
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
            verification_status: "pending",
            isAvailable: true
        });

        const files = req.files || {};
        const uploadedAttachments = [];

        const images = files.images || [];
        for (const file of images) {
            const ikResponse = await uploadToImageKit(
                file.path,
                file.originalname,
                "/cars/images"
            );
            const attachment = await Attachment.create({
                fileId: ikResponse.fileId,
                url: ikResponse.url,
                thumbnailUrl: ikResponse.thumbnailUrl || null,
                type: "image",
                category: "car_image",
                entityType: "car",
                entityId: car._id.toString(),
                size: ikResponse.size || null,
                format: ikResponse.fileType || null
            });
            uploadedAttachments.push(attachment);
        }

        const documents = files.documents || [];
        for (const file of documents) {
            const ikResponse = await uploadToImageKit(
                file.path,
                file.originalname,
                "/cars/documents"
            );
            const attachment = await Attachment.create({
                fileId: ikResponse.fileId,
                url: ikResponse.url,
                thumbnailUrl: null,
                type: "document",
                category: "car_document",
                entityType: "car",
                entityId: car._id.toString(),
                size: ikResponse.size || null,
                format: ikResponse.fileType || null
            });
            uploadedAttachments.push(attachment);
        }

        res.json({
            success: true,
            message: "Car added successfully. Awaiting admin approval.",
            car,
            attachments: uploadedAttachments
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

        const carIds = cars.map(c => c._id.toString());
        const attachments = await Attachment.find({
            entityType: "car",
            entityId: { $in: carIds }
        });

        const attachmentMap = {};
        for (const att of attachments) {
            if (!attachmentMap[att.entityId]) attachmentMap[att.entityId] = [];
            attachmentMap[att.entityId].push(att);
        }

        const carsWithAttachments = cars.map(car => ({
            ...car.toObject(),
            attachments: attachmentMap[car._id.toString()] || []
        }));

        res.json({ success: true, cars: carsWithAttachments });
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
            description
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

        const car = await Car.findOne({ _id: carId, business: business._id });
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

        await car.save();

        const files = req.files || {};
        const uploadedAttachments = [];

        const images = files.images || [];
        for (const file of images) {
            const ikResponse = await uploadToImageKit(
                file.path,
                file.originalname,
                "/cars/images"
            );
            const attachment = await Attachment.create({
                fileId: ikResponse.fileId,
                url: ikResponse.url,
                thumbnailUrl: ikResponse.thumbnailUrl || null,
                type: "image",
                category: "car_image",
                entityType: "car",
                entityId: car._id.toString(),
                size: ikResponse.size || null,
                format: ikResponse.fileType || null
            });
            uploadedAttachments.push(attachment);
        }

        const documents = files.documents || [];
        for (const file of documents) {
            const ikResponse = await uploadToImageKit(
                file.path,
                file.originalname,
                "/cars/documents"
            );
            const attachment = await Attachment.create({
                fileId: ikResponse.fileId,
                url: ikResponse.url,
                thumbnailUrl: null,
                type: "document",
                category: "car_document",
                entityType: "car",
                entityId: car._id.toString(),
                size: ikResponse.size || null,
                format: ikResponse.fileType || null
            });
            uploadedAttachments.push(attachment);
        }

        res.json({
            success: true,
            message: "Car updated successfully",
            car,
            newAttachments: uploadedAttachments
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const deleteCarAttachment = async (req, res) => {
    try {
        const { _id } = req.user;
        const { carId, attachmentId } = req.body;

        if (!carId || !attachmentId) {
            return res.json({
                success: false,
                message: "carId and attachmentId are required"
            });
        }

        const business = await Business.findOne({ owner: _id });
        if (!business) {
            return res.json({ success: false, message: "Business not found" });
        }

        const car = await Car.findOne({ _id: carId, business: business._id });
        if (!car) {
            return res.json({ success: false, message: "Car not found or unauthorized" });
        }

        const attachment = await Attachment.findOne({
            _id: attachmentId,
            entityType: "car",
            entityId: carId
        });

        if (!attachment) {
            return res.json({ success: false, message: "Attachment not found" });
        }

        await imagekit.deleteFile(attachment.fileId);
        await Attachment.findByIdAndDelete(attachmentId);

        res.json({ success: true, message: "Attachment deleted successfully" });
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

        const car = await Car.findOne({ _id: carId, business: business._id });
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
            message: `Car marked as ${car.isAvailable ? "available" : "unavailable"}`,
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

        const car = await Car.findOne({ _id: carId, business: business._id });
        if (!car) {
            return res.json({
                success: false,
                message: "Car not found or unauthorized"
            });
        }

        const attachments = await Attachment.find({
            entityType: "car",
            entityId: carId
        });

        for (const att of attachments) {
            await imagekit.deleteFile(att.fileId);
        }
        await Attachment.deleteMany({ entityType: "car", entityId: carId });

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

export const getCarListings = async (req, res) => {
    try {
        const {
            page = 1,
            limit = 12,
            location,
            brand,
            model,
            category,
            fuel_type,
            transmission,
            search,
            seating_capacity,
            minPrice,
            maxPrice,
            sortBy = "createdAt",
            sortOrder = "desc"
        } = req.query;

        const activeBusinesses = await Business.find({ status: "active" }).select("_id");
        const activeBusinessIds = activeBusinesses.map(b => b._id);

        const filter = {
            verification_status: "approved",
            isAvailable: true,
            business: { $in: activeBusinessIds }
        };

        if (location) filter.location = { $regex: location, $options: "i" };
        if (brand) filter.brand = { $regex: brand, $options: "i" };
        if (model) filter.model = { $regex: model, $options: "i" };
        if (category) filter.category = { $regex: category, $options: "i" };
        if (fuel_type) filter.fuel_type = { $regex: fuel_type, $options: "i" };
        if (transmission) filter.transmission = { $regex: transmission, $options: "i" };
        if (search) {
            const term = String(search)
                .trim()
                .slice(0, 100)
                .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
            if (term) {
                filter.$or = ["brand", "model", "category", "transmission"].map(
                    (field) => ({ [field]: { $regex: term, $options: "i" } })
                );
            }
        }
        if (seating_capacity) filter.seating_capacity = Number(seating_capacity);

        if (minPrice || maxPrice) {
            filter.pricePerDay = {};
            if (minPrice) filter.pricePerDay.$gte = Number(minPrice);
            if (maxPrice) filter.pricePerDay.$lte = Number(maxPrice);
        }

        const allowedSortFields = ["pricePerDay", "createdAt", "year"];
        const sortField = allowedSortFields.includes(sortBy) ? sortBy : "createdAt";
        const sortDir = sortOrder === "asc" ? 1 : -1;

        const pageNum = Math.max(1, parseInt(page));
        const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
        const skip = (pageNum - 1) * limitNum;

        const [cars, total] = await Promise.all([
            Car.find(filter)
                .populate("business", "name city")
                .sort({ [sortField]: sortDir })
                .skip(skip)
                .limit(limitNum),
            Car.countDocuments(filter)
        ]);

        const carIds = cars.map(c => c._id.toString());
        const attachments = await Attachment.find({
            entityType: "car",
            entityId: { $in: carIds },
            category: "car_image"
        });

        const attachmentMap = {};
        for (const att of attachments) {
            if (!attachmentMap[att.entityId]) attachmentMap[att.entityId] = [];
            attachmentMap[att.entityId].push(att);
        }

        const carsWithImages = cars.map(car => ({
            ...car.toObject(),
            images: attachmentMap[car._id.toString()] || []
        }));

        res.json({
            success: true,
            cars: carsWithImages,
            pagination: {
                total,
                page: pageNum,
                limit: limitNum,
                totalPages: Math.ceil(total / limitNum)
            }
        });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};

export const getCarById = async (req, res) => {
    try {
        const { carId } = req.params;

        const car = await Car.findOne({
            _id: carId,
            verification_status: "approved",
            isAvailable: true
        }).populate("business", "name phone city address status");
        if (!car) {
            return res.json({
                success: false,
                message: "Car not found or unavailable"
            });
        }

        if (!car.business || car.business.status !== "active") {
            return res.json({
                success: false,
                message: "This car is not available"
            });
        }

        const attachments = await Attachment.find({
            entityType: "car",
            entityId: carId,
            category: "car_image"
        });

        res.json({ success: true, car, attachments });
    } catch (error) {
        console.log(error.message);
        res.json({ success: false, message: error.message });
    }
};
