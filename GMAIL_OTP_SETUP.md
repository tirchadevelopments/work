# 📧 Gmail OTP Integration Setup

## 🚀 Quick Start

### 1. Start the Backend Server
```bash
npm run server
```

### 2. Start the Mobile App
```bash
npm run ios    # For iOS Simulator
npm run android # For Android Emulator
```

### 3. Or Run Both Simultaneously
```bash
npm run dev    # Runs both server and app
```

## 🔧 Gmail Configuration

The app is configured with your Gmail account:
- **Email**: `rachitbishnoiai@gmail.com`
- **App Password**: `hgrm pwnp qbeq phos`

## 📱 How It Works

### **Landing Page:**
- Beautiful welcome screen with app branding
- Two options: "Get Started" (Signup) and "I already have an account" (Login)

### **Signup Flow:**
1. User enters: First Name, Last Name, Email, User Type
2. **Gmail OTP** is sent to their email address
3. User receives a **6-digit OTP** via email
4. User enters OTP in the app
5. **Account is verified** and user can access the app

### **Login Flow:**
1. User enters their email address (used during signup)
2. **Gmail OTP** is sent to their email address
3. User receives a **6-digit OTP** via email
4. User enters OTP in the app
5. **Account is verified** and user can access the app

### **Email Features:**
- ✅ **Professional HTML email** with FreelancerHub branding
- ✅ **6-digit OTP** (more secure than 4-digit)
- ✅ **10-minute expiry** for security
- ✅ **Beautiful design** with gradient header
- ✅ **Responsive layout** for all devices

## 🌐 API Endpoints

The app automatically discovers the working endpoint by trying:
1. **IP Address**: `http://192.168.1.16:3000`
2. **Hostname**: `http://Rachits-MacBook-Pro.local:3000`
3. **Localhost**: `http://localhost:3000`

### **Send OTP**
```
POST {working-endpoint}/api/send-otp
Body: { "email": "user@example.com", "firstName": "John" }
```

### **Verify OTP**
```
POST {working-endpoint}/api/verify-otp
Body: { "email": "user@example.com", "otp": "123456" }
```

### **Health Check**
```
GET {working-endpoint}/api/health
```

## 🔒 Security Features

- **App Password**: Uses Gmail app password (not main password)
- **OTP Expiry**: 10-minute automatic expiration
- **One-time Use**: OTP is deleted after verification
- **Email Validation**: Ensures email matches signup email

## 🐛 Troubleshooting

### **Gmail Issues:**
- Ensure app password is correct
- Check if 2FA is enabled on Gmail
- Verify Gmail account is active

### **Server Issues:**
- Check if port 3000 is available
- Ensure all dependencies are installed
- Check console for error messages

### **App Issues:**
- Verify server is running on 192.168.1.16:3000
- Check network permissions in simulator
- Ensure AsyncStorage is working
- **Important**: Use your computer's IP address (192.168.1.16) instead of localhost

## 📋 Dependencies

### **Backend:**
- `express` - Web server framework
- `nodemailer` - Email sending
- `cors` - Cross-origin requests

### **Mobile App:**
- `@react-native-async-storage/async-storage` - Local storage
- All existing React Native dependencies

## 🎯 Next Steps

1. **Test the OTP flow** with real email addresses
2. **Customize email template** if needed
3. **Add rate limiting** for production
4. **Implement database storage** for OTPs
5. **Add email templates** for different scenarios

---

**Your Gmail OTP system is ready! 🎉**
