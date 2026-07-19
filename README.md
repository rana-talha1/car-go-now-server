# Car Rental Platform - Backend API 🚗

A comprehensive car rental platform backend built with Node.js, Express, and MongoDB. Supports car rentals with/without drivers, independent driver bookings, multi-role management, and complete admin panel.

---

## 🚀 Quick Start

### Installation
```bash
npm install
```

### Environment Setup
Create a `.env` file:
```env
PORT=3002
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
IMAGEKIT_PUBLIC_KEY=your_imagekit_public_key
IMAGEKIT_PRIVATE_KEY=your_imagekit_private_key
IMAGEKIT_URL_ENDPOINT=your_imagekit_url_endpoint
CLIENT_URL=http://localhost:5173
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your_google_account@gmail.com
SMTP_PASS=your_google_app_password
SMTP_FROM=Car Rental <your_google_account@gmail.com>
```

### Run Development Server
```bash
npm run server
```

### Run Production Server
```bash
npm start
```

### Seed Database (Optional)
```bash
npm run seed
```

---

## 📚 Documentation

| File | Description |
|------|-------------|
| **[QUICK_REFERENCE.md](QUICK_REFERENCE.md)** | 🎯 Quick API reference |
| **[FRONTEND_HANDOFF.md](FRONTEND_HANDOFF.md)** | 📱 Complete frontend integration guide |
| **[DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md)** | ☁️ Deployment guide |
| **[docs/api/](docs/api/)** | 📖 Detailed API documentation |
| **[docs/app-documentation.md](docs/app-documentation.md)** | 📋 System overview |
| **[docs/schema.md](docs/schema.md)** | 🗄️ Database schema |

---

## ✨ Features

### User Management
- ✅ Multi-role system (Customer, Business Owner, Independent Driver, Super Admin)
- ✅ JWT authentication
- ✅ Email password reset
- ✅ Role switching
- ✅ License upload & verification

### Car Rental Business
- ✅ Business registration & approval
- ✅ Car listing management
- ✅ Business driver management
- ✅ Booking management (confirm/reject/complete)
- ✅ Dashboard analytics
- ✅ Platform fee tracking

### Independent Drivers
- ✅ Driver registration & approval
- ✅ Profile management
- ✅ Booking request management
- ✅ Dashboard analytics
- ✅ Platform fee tracking

### Customer Features
- ✅ Browse cars & drivers
- ✅ Book cars (with/without driver)
- ✅ Book independent drivers
- ✅ Cash & prepaid payment options
- ✅ Upload payment proof
- ✅ Cancel bookings
- ✅ Review system
- ✅ Notification system

### Admin Panel
- ✅ Comprehensive dashboard
- ✅ Approve/reject businesses, drivers, cars
- ✅ Verify licenses
- ✅ Verify payment proofs
- ✅ Block/unblock entities
- ✅ Platform fee management
- ✅ Platform settings
- ✅ Complete system oversight

### Additional Features
- ✅ Real-time notifications
- ✅ Review & rating system
- ✅ Platform fee calculation & tracking
- ✅ Payment proof verification
- ✅ File upload (ImageKit)
- ✅ Advanced filtering & pagination

---

## 📊 Statistics

- **Total Endpoints:** 100
- **Controllers:** 13
- **Models:** 13
- **Routes:** 9
- **Documentation Files:** 16

---

## 🏗️ Architecture

### Tech Stack
- **Runtime:** Node.js
- **Framework:** Express.js v5
- **Database:** MongoDB with Mongoose
- **Authentication:** JWT
- **File Storage:** ImageKit
- **Password Hashing:** bcrypt

### Project Structure
```
├── controllers/         # Business logic
├── models/             # Database models
├── routes/             # API routes
├── middleware/         # Auth middleware
├── configs/            # Configuration files
├── utils/              # Utility functions
├── jobs/               # Background jobs
├── scripts/            # Database scripts
├── docs/               # API documentation
└── server.js           # Entry point
```

---

## 🔐 Security

- ✅ JWT-based authentication
- ✅ Password hashing with bcrypt
- ✅ Role-based access control
- ✅ Input validation
- ✅ Protected routes
- ✅ Secure file uploads

---

## 📦 Dependencies

### Production
- express (^5.1.0)
- mongoose (^8.16.0)
- bcrypt (^6.0.0)
- jsonwebtoken (^9.0.2)
- cors (^2.8.5)
- dotenv (^16.5.0)
- imagekit (^6.0.0)
- multer (^2.0.1)
- nodemailer

### Development
- nodemon (^3.1.10)

---

## 🌐 API Overview

### User Routes (`/api/user`)
- Register, Login, Forgot/Reset password, Profile
- License upload & management
- Role switching

### Business Routes (`/api/business`)
- Registration, Profile management
- Bank details
- Dashboard & fees

### Car Routes (`/api/car`)
- Public listings
- CRUD operations
- Availability management

### Driver Routes (`/api/driver`)
- Registration, Profile
- Public listings
- Dashboard & fees

### Booking Routes (`/api/bookings`)
- Car bookings (customer & owner)
- Driver bookings (customer & driver)
- Payment proof uploads

### Review Routes (`/api/reviews`)
- Submit reviews
- View ratings

### Admin Routes (`/api/admin`)
- Dashboard analytics
- Approval workflows
- Entity management
- Platform settings

### Notification Routes (`/api/notifications`)
- Get notifications
- Mark as read
- Unread count

---

## 🧪 Testing

### Manual Testing
1. Register a user
2. Login and get token
3. Test protected endpoints with token
4. Test each role's functionality
5. Test file uploads
6. Test booking flows

### Recommended Tools
- Postman
- Thunder Client (VS Code)
- cURL

---

## 🚀 Deployment

### Supported Platforms
- ✅ Vercel (Recommended)
- ✅ Railway
- ✅ Render
- ✅ Heroku

See [DEPLOYMENT_CHECKLIST.md](DEPLOYMENT_CHECKLIST.md) for detailed instructions.

---

## 📝 API Response Format

### Success
```json
{
  "success": true,
  "message": "Operation successful",
  "data": { },
  "pagination": { }
}
```

### Error
```json
{
  "success": false,
  "message": "Error description"
}
```

---

## 🤝 Frontend Integration

See [FRONTEND_HANDOFF.md](FRONTEND_HANDOFF.md) for:
- Complete user flows by role
- Request/response examples
- Authentication setup
- File upload handling
- Status value references

---

## 📞 Support

For questions or issues:
1. Check documentation in `docs/api/`
2. Review `QUICK_REFERENCE.md`
3. See `FRONTEND_HANDOFF.md`

---

## ✅ Ready for Production

✅ All features implemented  
✅ Complete API documentation  
✅ Error handling & validation  
✅ Security best practices  
✅ Deployment ready  
✅ Frontend integration guide  

---

## 📄 License

ISC

---

**Built with ❤️ for seamless car rental management**
