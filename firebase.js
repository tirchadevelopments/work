import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';
import { initializeAuth, getReactNativePersistence } from 'firebase/auth';
import ReactNativeAsyncStorage from '@react-native-async-storage/async-storage';

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyC642f5pLzcaz1iETLgjesePR8oi427ISA",
  authDomain: "freelence-app.firebaseapp.com",
  databaseURL: "https://freelence-app-default-rtdb.firebaseio.com",
  projectId: "freelence-app",
  storageBucket: "freelence-app.appspot.com",
  messagingSenderId: "674756098045",
  appId: "1:674756098045:web:f88cf64a7be9e378f78b94",
  measurementId: "G-9D4ENFXEKJ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize and export Firebase services
export const auth = initializeAuth(app, {
  persistence: getReactNativePersistence(ReactNativeAsyncStorage)
});
export const db = getFirestore(app);
