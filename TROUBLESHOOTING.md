# 🔧 Gmail OTP Troubleshooting Guide

## 🚨 Common Issues & Solutions

### 1. Network Request Failed Error

**Problem**: `TypeError: Network request failed` during signup

**Root Cause**: Mobile app trying to connect to `localhost:3000` instead of your computer's IP address

**Solution**: 
- ✅ **Fixed**: App now automatically discovers working endpoint
- 🔍 **Tries in order**: IP address → Hostname → Localhost
- 🔍 **Verify**: Check your computer's IP with `ifconfig | grep "inet " | grep -v 127.0.0.1`

### 2. Navigation Error

**Problem**: `The action 'NAVIGATE' with payload {"name":"MainApp"} was not handled by any navigator`

**Root Cause**: Manual navigation after OTP verification instead of automatic navigation

**Solution**: 
- ✅ **Fixed**: Removed manual navigation - app now navigates automatically when user state changes
- 🔍 **How it works**: After successful OTP verification, the user state changes and React Navigation automatically shows the main app

### 3. Server Not Accessible

**Problem**: Can't connect to the backend server

**Solutions**:
```bash
# Start the server
npm run server

# Check if server is running
curl http://192.168.1.16:3000/api/health

# Expected response: {"status":"OK","message":"FreelancerHub API is running"}
```

### 4. Gmail Authentication Issues

**Problem**: OTP emails not being sent

**Checklist**:
- ✅ Gmail account: `rachitbishnoiai@gmail.com`
- ✅ App password: `hgrm pwnp qbeq phos`
- ✅ 2FA enabled on Gmail
- ✅ Gmail account is active

**Test Gmail connection**:
```bash
# Check server logs for Gmail errors
npm run server
```

### 5. Mobile App Connection Issues

**Problem**: App can't reach the server

**Solutions**:
1. **Use correct IP address**: `192.168.1.16:3000` (not localhost)
2. **Check network permissions** in iOS/Android simulator
3. **Verify server is running** before starting the app
4. **Use same WiFi network** for both computer and mobile device

### 6. OTP Verification Fails

**Problem**: OTP verification returns error

**Common causes**:
- OTP expired (10-minute limit)
- Wrong email address
- OTP already used
- Server restarted (clears OTP store)

**Solution**: Request new OTP by signing up again

## ✅ Current Status

**All major issues have been resolved! 🎉**

- ✅ **Network Request Failed**: Fixed by using correct IP address
- ✅ **Navigation Error**: Fixed by removing manual navigation
- ✅ **Syntax Errors**: Fixed in App.tsx
- ✅ **Server Connection**: Working and accessible
- ✅ **OTP System**: Fully functional
- ✅ **Landing Page**: Added with login and signup options
- ✅ **Login Functionality**: Implemented with email-only input

## 🧪 Testing Your Setup

### Step 1: Test Server
```bash
# Terminal 1: Start server
npm run server

# Terminal 2: Test connection
curl http://192.168.1.16:3000/api/health
```

### Step 2: Test Mobile App
```bash
# Terminal 3: Start mobile app
npm run ios    # or npm run android
```

### Step 3: Test OTP Flow
1. Fill signup form with real email
2. Check email for OTP
3. Enter OTP in app
4. Verify successful login

## 🔍 Debug Mode

Enable detailed logging in your mobile app:

```typescript
// Add this to your fetch calls for debugging
console.log('API Request:', {
  url: 'http://192.168.1.16:3000/api/send-otp',
  method: 'POST',
  body: { email, firstName }
});

console.log('API Response:', response.status, responseData);
```

## 📱 Platform-Specific Issues

### iOS Simulator
- ✅ Usually works with `192.168.1.16:3000`
- ⚠️ Check iOS network permissions
- 🔧 Reset simulator if issues persist

### Android Emulator
- ✅ Use `10.0.2.2:3000` for Android emulator
- ⚠️ Different IP for Android vs iOS
- 🔧 Check Android network settings

### Physical Device
- ✅ Must be on same WiFi network
- ⚠️ Firewall might block connections
- 🔧 Check device network settings

## 🚀 Quick Fix Commands

```bash
# Kill existing server
pkill -f "node server.js"

# Start fresh server
npm run server

# Check server status
curl http://192.168.1.16:3000/api/health

# Test OTP endpoint
curl -X POST http://192.168.1.16:3000/api/send-otp \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","firstName":"Test"}'
```

## 📞 Still Having Issues?

1. **Check server logs** for error messages
2. **Verify IP address** hasn't changed
3. **Test with curl** before trying mobile app
4. **Check Gmail settings** and app password
5. **Restart both server and mobile app**

---

**Your Gmail OTP system should now work! 🎉**

If you're still experiencing issues, the problem is likely:
- Network configuration
- Gmail authentication
- Mobile app permissions
- Server not running

Check the logs and test each component individually.
