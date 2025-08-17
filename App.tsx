import React, { useState, useEffect, useContext, useRef } from 'react';
import { StatusBar } from 'expo-status-bar';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createStackNavigator } from '@react-navigation/stack';
import { StyleSheet, Text, View, ScrollView, TouchableOpacity, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Provider as PaperProvider, TextInput, Button } from 'react-native-paper';
import { auth, db } from './firebase';
import { RecaptchaVerifier, signInWithPhoneNumber, onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, setDoc, getDoc, collection, query, orderBy, onSnapshot, where } from 'firebase/firestore';
import { AuthContext } from './context/AuthContext';
import PostJobScreen from './screens/PostJobScreen';
import JobDetailScreen from './screens/JobDetailScreen';

const Tab = createBottomTabNavigator();
const AuthStack = createStackNavigator();
const AppStack = createStackNavigator();

// --- TYPES ---
interface User {
  uid: string;
  firstName: string;
  lastName: string;
  email: string;
  userType: 'client' | 'freelancer';
  profileCompleted: boolean;
}

interface Job {
  id: string;
  title: string;
  description: string;
  budget?: number;
  clientId: string;
  clientName: string;
  status: 'open' | 'in-progress' | 'completed';
  bids: Bid[];
  createdAt: any;
}

interface Bid {
  id: string;
  jobId: string;
  freelancerId: string;
  freelancerName: string;
  amount: number;
  proposal: string;
  status: 'pending' | 'accepted' | 'rejected';
}

// --- AUTH PROVIDER ---
function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        const userDoc = await getDoc(userDocRef);
        if (userDoc.exists()) {
          setUser({ uid: firebaseUser.uid, ...userDoc.data() } as User);
        } else {
          setUser(null);
        }
      } else {
        setUser(null);
      }
      setIsLoading(false);
    });
    return unsubscribe;
  }, []);

  const authContextValue = {
    user,
    sendOtp: async (phoneNumber, recaptchaVerifier) => {
      try {
        const confirmationResult = await signInWithPhoneNumber(auth, phoneNumber, recaptchaVerifier);
        return confirmationResult;
      } catch (error: any) {
        Alert.alert('OTP Error', error.message);
        return null;
      }
    },
    confirmCode: async (confirmationResult, code) => {
      try {
        await confirmationResult.confirm(code);
        return true;
      } catch (error: any) {
        Alert.alert('OTP Error', error.message);
        return false;
      }
    },
    signup: async (firstName, lastName, email, userType) => {
      try {
        const { uid } = auth.currentUser;
        await setDoc(doc(db, 'users', uid), {
          firstName,
          lastName,
          email,
          userType,
          profileCompleted: false,
        });
        return true;
      } catch (error: any) {
        Alert.alert('Signup Error', error.message);
        return false;
      }
    },
    logout: async () => {
      try {
        await signOut(auth);
      } catch (error: any) {
        Alert.alert('Logout Error', error.message);
      }
    },
  };

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <AuthContext.Provider value={authContextValue}>
      {children}
    </AuthContext.Provider>
  );
}

// --- SCREENS ---
function LandingScreen({ navigation }: any) {
  return (
    <View style={styles.container}>
      <View style={styles.landingHeader}>
        <View style={styles.logoContainer}>
          <Ionicons name="briefcase" size={80} color="white" />
        </View>
        <Text style={styles.landingTitle}>FreelancerHub</Text>
        <Text style={styles.landingSubtitle}>Connect with amazing talent</Text>
        <Text style={styles.landingDescription}>
          Find the perfect freelancer for your project or showcase your skills to clients worldwide
        </Text>
      </View>
      
      <View style={styles.landingActions}>
        <TouchableOpacity 
          style={styles.primaryButton} 
          onPress={() => navigation.navigate('Signup')}
        >
          <Text style={styles.buttonText}>Get Started</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.secondaryButton} 
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.secondaryButtonText}>I already have an account</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function LoginScreen({ navigation }: any) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [code, setCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState(null);
  const { sendOtp, confirmCode } = useContext(AuthContext);
  const recaptchaVerifier = useRef(null);

  useEffect(() => {
    recaptchaVerifier.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
      'size': 'invisible',
      'callback': (response) => {
        // reCAPTCHA solved, allow signInWithPhoneNumber.
        // ...
      }
    });
  }, []);

  const handleSendOtp = async () => {
    if (!phoneNumber) {
      Alert.alert('Error', 'Please enter your phone number.');
      return;
    }
    const result = await sendOtp(phoneNumber, recaptchaVerifier.current);
    if (result) {
      setConfirmationResult(result);
    }
  };

  const handleLogin = async () => {
    if (!code) {
      Alert.alert('Error', 'Please enter the OTP code.');
      return;
    }
    const success = await confirmCode(confirmationResult, code);
    if (success) {
      navigation.navigate('Home');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.authHeader}>
        <Text style={styles.authTitle}>Welcome Back</Text>
        <Text style={styles.authSubtitle}>Sign in to your account</Text>
      </View>
      
      <View style={styles.authForm}>
        <TextInput
          label="Phone Number"
          style={styles.input}
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
          autoCapitalize="none"
          mode="outlined"
        />
        <Button 
          mode="contained"
          style={styles.primaryButton}
          onPress={handleSendOtp}
        >
          Send OTP
        </Button>
        <TextInput
          label="OTP Code"
          style={styles.input}
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          mode="outlined"
        />
        
        <Button 
          mode="contained"
          style={styles.primaryButton}
          onPress={handleLogin}
        >
          Login
        </Button>
        
        <TouchableOpacity 
          style={styles.secondaryButton}
          onPress={() => navigation.navigate('Signup')}
        >
          <Text style={styles.secondaryButtonText}>Don't have an account? Sign up</Text>
        </TouchableOpacity>
      </View>
      <View id="recaptcha-container"></View>
    </ScrollView>
  );
}

function SignupScreen({ navigation }: any) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [userType, setUserType] = useState<'client' | 'freelancer' | null>(null);
  const { signup } = useContext(AuthContext);

  const handleSignup = () => {
    if (!firstName || !lastName || !email || !userType) {
      Alert.alert('Error', 'Please fill all fields and select a user type.');
      return;
    }
    signup(firstName, lastName, email, userType);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.authHeader}>
        <Text style={styles.authTitle}>Join FreelancerHub</Text>
        <Text style={styles.authSubtitle}>Create your account</Text>
      </View>
      
      <View style={styles.authForm}>
        <TextInput
          label="First Name"
          style={styles.input}
          value={firstName}
          onChangeText={setFirstName}
          mode="outlined"
        />
        <TextInput
          label="Last Name"
          style={styles.input}
          value={lastName}
          onChangeText={setLastName}
          mode="outlined"
        />
        <TextInput
          label="Email"
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          mode="outlined"
        />
        
        <Text style={styles.userTypeLabel}>I want to:</Text>
        <View style={styles.userTypeSelection}>
          <TouchableOpacity 
            style={[styles.userTypeOption, userType === 'client' && styles.selectedUserType]}
            onPress={() => setUserType('client')}
          >
            <Ionicons name="briefcase" size={24} color={userType === 'client' ? 'white' : '#007AFF'} />
            <Text style={[styles.userTypeOptionText, userType === 'client' && styles.selectedUserTypeText]}>
              Post Work (Hire Freelancers)
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.userTypeOption, userType === 'freelancer' && styles.selectedUserType]}
            onPress={() => setUserType('freelancer')}
          >
            <Ionicons name="person" size={24} color={userType === 'freelancer' ? 'white' : '#34C759'} />
            <Text style={[styles.userTypeOptionText, userType === 'freelancer' && styles.selectedUserTypeText]}>
              Find Work (Be a Freelancer)
            </Text>
          </TouchableOpacity>
        </View>
        
        <Button 
          mode="contained"
          style={styles.primaryButton}
          onPress={handleSignup}
          disabled={!userType}
        >
          Sign Up
        </Button>
        
        <TouchableOpacity 
          style={styles.secondaryButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.secondaryButtonText}>Back to Landing</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
function LandingScreen({ navigation }: any) {
  return (
    <View style={styles.container}>
      <View style={styles.landingHeader}>
        <View style={styles.logoContainer}>
          <Ionicons name="briefcase" size={80} color="white" />
        </View>
        <Text style={styles.landingTitle}>FreelancerHub</Text>
        <Text style={styles.landingSubtitle}>Connect with amazing talent</Text>
        <Text style={styles.landingDescription}>
          Find the perfect freelancer for your project or showcase your skills to clients worldwide
        </Text>
      </View>
      
      <View style={styles.landingActions}>
        <TouchableOpacity 
          style={styles.primaryButton} 
          onPress={() => navigation.navigate('Signup')}
        >
          <Text style={styles.buttonText}>Get Started</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.secondaryButton} 
          onPress={() => navigation.navigate('Login')}
        >
          <Text style={styles.secondaryButtonText}>I already have an account</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

function LoginScreen({ navigation }: any) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [code, setCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState(null);
  const { sendOtp, confirmCode } = useContext(AuthContext);
  const recaptchaVerifier = useRef(null);

  useEffect(() => {
    recaptchaVerifier.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
      'size': 'invisible',
      'callback': (response) => {
        // reCAPTCHA solved, allow signInWithPhoneNumber.
        // ...
      }
    });
  }, []);

  const handleSendOtp = async () => {
    if (!phoneNumber) {
      Alert.alert('Error', 'Please enter your phone number.');
      return;
    }
    const result = await sendOtp(phoneNumber, recaptchaVerifier.current);
    if (result) {
      setConfirmationResult(result);
    }
  };

  const handleLogin = async () => {
    if (!code) {
      Alert.alert('Error', 'Please enter the OTP code.');
      return;
    }
    const success = await confirmCode(confirmationResult, code);
    if (success) {
      navigation.navigate('Home');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.authHeader}>
        <Text style={styles.authTitle}>Welcome Back</Text>
        <Text style={styles.authSubtitle}>Sign in to your account</Text>
      </View>
      
      <View style={styles.authForm}>
        <TextInput
          label="Phone Number"
          style={styles.input}
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
          autoCapitalize="none"
          mode="outlined"
        />
        <Button 
          mode="contained"
          style={styles.primaryButton}
          onPress={handleSendOtp}
        >
          Send OTP
        </Button>
        <TextInput
          label="OTP Code"
          style={styles.input}
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          mode="outlined"
        />
        
        <Button 
          mode="contained"
          style={styles.primaryButton}
          onPress={handleLogin}
        >
          Login
        </Button>
        
        <TouchableOpacity 
          style={styles.secondaryButton}
          onPress={() => navigation.navigate('Signup')}
        >
          <Text style={styles.secondaryButtonText}>Don't have an account? Sign up</Text>
        </TouchableOpacity>
      </View>
      <View id="recaptcha-container"></View>
    </ScrollView>
  );
}

function SignupScreen({ navigation }: any) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [userType, setUserType] = useState<'client' | 'freelancer' | null>(null);
  const { signup } = useContext(AuthContext);

  const handleSignup = () => {
    if (!firstName || !lastName || !email || !userType) {
      Alert.alert('Error', 'Please fill all fields and select a user type.');
      return;
    }
    signup(firstName, lastName, email, userType);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.authHeader}>
        <Text style={styles.authTitle}>Join FreelancerHub</Text>
        <Text style={styles.authSubtitle}>Create your account</Text>
      </View>
      
      <View style={styles.authForm}>
        <TextInput
          label="First Name"
          style={styles.input}
          value={firstName}
          onChangeText={setFirstName}
          mode="outlined"
        />
        <TextInput
          label="Last Name"
          style={styles.input}
          value={lastName}
          onChangeText={setLastName}
          mode="outlined"
        />
        <TextInput
          label="Email"
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          mode="outlined"
        />
        
        <Text style={styles.userTypeLabel}>I want to:</Text>
        <View style={styles.userTypeSelection}>
          <TouchableOpacity 
            style={[styles.userTypeOption, userType === 'client' && styles.selectedUserType]}
            onPress={() => setUserType('client')}
          >
            <Ionicons name="briefcase" size={24} color={userType === 'client' ? 'white' : '#007AFF'} />
            <Text style={[styles.userTypeOptionText, userType === 'client' && styles.selectedUserTypeText]}>
              Post Work (Hire Freelancers)
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.userTypeOption, userType === 'freelancer' && styles.selectedUserType]}
            onPress={() => setUserType('freelancer')}
          >
            <Ionicons name="person" size={24} color={userType === 'freelancer' ? 'white' : '#34C759'} />
            <Text style={[styles.userTypeOptionText, userType === 'freelancer' && styles.selectedUserTypeText]}>
              Find Work (Be a Freelancer)
            </Text>
          </TouchableOpacity>
        </View>
        
        <Button 
          mode="contained"
          style={styles.primaryButton}
          onPress={handleSignup}
          disabled={!userType}
        >
          Sign Up
        </Button>
        
        <TouchableOpacity 
          style={styles.secondaryButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.secondaryButtonText}>Back to Landing</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}


function LoginScreen({ navigation }: any) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [code, setCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState(null);
  const { sendOtp, confirmCode } = useContext(AuthContext);
  const recaptchaVerifier = useRef(null);

  useEffect(() => {
    recaptchaVerifier.current = new RecaptchaVerifier(auth, 'recaptcha-container', {
      'size': 'invisible',
      'callback': (response) => {
        // reCAPTCHA solved, allow signInWithPhoneNumber.
        // ...
      }
    });
  }, []);

  const handleSendOtp = async () => {
    if (!phoneNumber) {
      Alert.alert('Error', 'Please enter your phone number.');
      return;
    }
    const result = await sendOtp(phoneNumber, recaptchaVerifier.current);
    if (result) {
      setConfirmationResult(result);
    }
  };

  const handleLogin = async () => {
    if (!code) {
      Alert.alert('Error', 'Please enter the OTP code.');
      return;
    }
    const success = await confirmCode(confirmationResult, code);
    if (success) {
      navigation.navigate('Home');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.authHeader}>
        <Text style={styles.authTitle}>Welcome Back</Text>
        <Text style={styles.authSubtitle}>Sign in to your account</Text>
      </View>
      
      <View style={styles.authForm}>
        <TextInput
          label="Phone Number"
          style={styles.input}
          value={phoneNumber}
          onChangeText={setPhoneNumber}
          keyboardType="phone-pad"
          autoCapitalize="none"
          mode="outlined"
        />
        <Button 
          mode="contained"
          style={styles.primaryButton}
          onPress={handleSendOtp}
        >
          Send OTP
        </Button>
        <TextInput
          label="OTP Code"
          style={styles.input}
          value={code}
          onChangeText={setCode}
          keyboardType="number-pad"
          mode="outlined"
        />
        
        <Button 
          mode="contained"
          style={styles.primaryButton}
          onPress={handleLogin}
        >
          Login
        </Button>
        
        <TouchableOpacity 
          style={styles.secondaryButton}
          onPress={() => navigation.navigate('Signup')}
        >
          <Text style={styles.secondaryButtonText}>Don't have an account? Sign up</Text>
        </TouchableOpacity>
      </View>
      <View id="recaptcha-container"></View>
    </ScrollView>
  );
}

function SignupScreen({ navigation }: any) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [userType, setUserType] = useState<'client' | 'freelancer' | null>(null);
  const { signup } = useContext(AuthContext);

  const handleSignup = () => {
    if (!firstName || !lastName || !email || !userType) {
      Alert.alert('Error', 'Please fill all fields and select a user type.');
      return;
    }
    signup(firstName, lastName, email, userType);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.authHeader}>
        <Text style={styles.authTitle}>Join FreelancerHub</Text>
        <Text style={styles.authSubtitle}>Create your account</Text>
      </View>
      
      <View style={styles.authForm}>
        <TextInput
          label="First Name"
          style={styles.input}
          value={firstName}
          onChangeText={setFirstName}
          mode="outlined"
        />
        <TextInput
          label="Last Name"
          style={styles.input}
          value={lastName}
          onChangeText={setLastName}
          mode="outlined"
        />
        <TextInput
          label="Email"
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          keyboardType="email-address"
          autoCapitalize="none"
          mode="outlined"
        />
        
        <Text style={styles.userTypeLabel}>I want to:</Text>
        <View style={styles.userTypeSelection}>
          <TouchableOpacity 
            style={[styles.userTypeOption, userType === 'client' && styles.selectedUserType]}
            onPress={() => setUserType('client')}
          >
            <Ionicons name="briefcase" size={24} color={userType === 'client' ? 'white' : '#007AFF'} />
            <Text style={[styles.userTypeOptionText, userType === 'client' && styles.selectedUserTypeText]}>
              Post Work (Hire Freelancers)
            </Text>
          </TouchableOpacity>
          
          <TouchableOpacity 
            style={[styles.userTypeOption, userType === 'freelancer' && styles.selectedUserType]}
            onPress={() => setUserType('freelancer')}
          >
            <Ionicons name="person" size={24} color={userType === 'freelancer' ? 'white' : '#34C759'} />
            <Text style={[styles.userTypeOptionText, userType === 'freelancer' && styles.selectedUserTypeText]}>
              Find Work (Be a Freelancer)
            </Text>
          </TouchableOpacity>
        </View>
        
        <Button 
          mode="contained"
          style={styles.primaryButton}
          onPress={handleSignup}
          disabled={!userType}
        >
          Sign Up
        </Button>
        
        <TouchableOpacity 
          style={styles.secondaryButton}
          onPress={() => navigation.goBack()}
        >
          <Text style={styles.secondaryButtonText}>Back to Landing</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}


function HomeScreen({ navigation }: any) {
  const { user } = useContext(AuthContext);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const q = query(collection(db, "jobs"), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const jobsData: Job[] = [];
      querySnapshot.forEach((doc) => {
        jobsData.push({ id: doc.id, ...doc.data() } as Job);
      });
      setJobs(jobsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Welcome back, {user?.firstName}!</Text>
        <Text style={styles.headerSubtitle}>
          {user?.userType === 'client' ? 'Manage your posted jobs' : 'Find amazing opportunities'}
        </Text>
      </View>
      
      <View style={styles.jobsContainer}>
        <Text style={styles.sectionTitle}>
          {user?.userType === 'client' ? 'Your Posted Jobs' : 'Latest Jobs'}
        </Text>
        {jobs.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyStateText}>No jobs posted yet. Be the first!</Text>
          </View>
        ) : (
          jobs.map(job => (
            <TouchableOpacity key={job.id} style={styles.jobCard} onPress={() => navigation.navigate('JobDetail', { jobId: job.id })}>
              <Text style={styles.jobTitle}>{job.title}</Text>
              <Text style={styles.jobDescription}>{job.description}</Text>
              <View style={styles.jobMeta}>
                <Text style={styles.jobBudget}>${job.budget}</Text>
                <Text style={styles.jobClient}>by {job.clientName}</Text>
              </View>
              {user?.userType === 'freelancer' ? (
                <TouchableOpacity style={styles.bidButton}>
                  <Text style={styles.bidButtonText}>Place Bid</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity style={styles.viewBidsButton}>
                  <Text style={styles.viewBidsButtonText}>View Bids</Text>
                </TouchableOpacity>
              )}
            </TouchableOpacity>
          ))
        )}
      </View>
    </ScrollView>
  );
}

function JobsScreen() {
  const { user } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState<'posted' | 'bidding'>('posted');
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    setLoading(true);
    let q;
    if (user.userType === 'client') {
        q = query(collection(db, "jobs"), where("clientId", "==", user.uid), orderBy('createdAt', 'desc'));
    } else {
        // For freelancers, this would be jobs they have bid on.
        // We will implement this later.
        setJobs([]);
        setLoading(false);
        return;
    }

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const jobsData: Job[] = [];
      querySnapshot.forEach((doc) => {
        jobsData.push({ id: doc.id, ...doc.data() } as Job);
      });
      setJobs(jobsData);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [user]);

  return (
    <View style={styles.container}>
      <View style={styles.tabContainer}>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'posted' && styles.activeTab]}
          onPress={() => setActiveTab('posted')}
        >
          <Text style={[styles.tabText, activeTab === 'posted' && styles.activeTabText]}>
            {user?.userType === 'client' ? 'Posted Jobs' : 'Applied Jobs'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity 
          style={[styles.tab, activeTab === 'bidding' && styles.activeTab]}
          onPress={() => setActiveTab('bidding')}
        >
          <Text style={[styles.tabText, activeTab === 'bidding' && styles.activeTabText]}>
            {user?.userType === 'client' ? 'Received Bids' : 'My Bids'}
          </Text>
        </TouchableOpacity>
      </View>
      
      <ScrollView style={styles.jobsList}>
        {loading ? (
          <ActivityIndicator size="large" style={{marginTop: 20}}/>
        ) : (
          <>
            {jobs.length === 0 ? (
              <View style={styles.emptyState}>
                <Ionicons 
                  name={user?.userType === 'client' ? 'document-text' : 'hand-left'} 
                  size={48} 
                  color="#C7C7CC" 
                />
                <Text style={styles.emptyStateText}>
                  {user?.userType === 'client' 
                    ? 'You have not posted any jobs yet.' 
                    : 'You have not applied to any jobs yet.'
                  }
                </Text>
                {user?.userType === 'client' &&
                  <Button onPress={() => {/** Navigate to post job screen */}}>
                    Post a Job
                  </Button>
                }
              </View>
            ) : (
              jobs.map(job => (
                <View key={job.id} style={styles.jobCard}>
                  <Text style={styles.jobTitle}>{job.title}</Text>
                  <Text style={styles.jobDescription}>{job.description}</Text>
                  <View style={styles.jobMeta}>
                    <Text style={styles.jobBudget}>${job.budget}</Text>
                    <Text style={styles.jobClient}>by {job.clientName}</Text>
                  </View>
                </View>
              ))
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

function DashboardScreen({ navigation }: any) {
  const { user } = useContext(AuthContext);
  const [earnings, setEarnings] = useState(0);
  const [completedJobs, setCompletedJobs] = useState(0);
  const [postedJobs, setPostedJobs] = useState(0);
  const [receivedBids, setReceivedBids] = useState(0);

  // Client Dashboard
  if (user?.userType === 'client') {
    return (
      <ScrollView style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Client Dashboard</Text>
          <Text style={styles.headerSubtitle}>Manage your projects</Text>
        </View>
        
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{postedJobs}</Text>
            <Text style={styles.statLabel}>Posted Jobs</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{receivedBids}</Text>
            <Text style={styles.statLabel}>Received Bids</Text>
          </View>
        </View>
        
        <View style={styles.subscriptionSection}>
          <Text style={styles.sectionTitle}>Subscription</Text>
          <View style={styles.subscriptionCard}>
            <Text style={styles.subscriptionType}>Free Plan</Text>
            <Text style={styles.subscriptionDetails}>
              Post unlimited jobs for free. No subscription required.
            </Text>
          </View>
        </View>
        
        <View style={styles.quickActions}>
          <Text style={styles.sectionTitle}>Quick Actions</Text>
          <TouchableOpacity style={styles.actionButton} onPress={() => navigation.navigate('PostJob')}>
            <Ionicons name="add-circle" size={24} color="#007AFF" />
            <Text style={styles.actionButtonText}>Post New Job</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.actionButton}>
            <Ionicons name="people" size={24} color="#34C759" />
            <Text style={styles.actionButtonText}>View All Bids</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    );
  }

  // Freelancer Dashboard
  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Freelancer Dashboard</Text>
        <Text style={styles.headerSubtitle}>Track your earnings</Text>
      </View>
      
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>${earnings}</Text>
          <Text style={styles.statLabel}>Total Earnings</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statValue}>{completedJobs}</Text>
          <Text style={styles.statLabel}>Completed Jobs</Text>
        </View>
      </View>
      
      <View style={styles.subscriptionSection}>
        <Text style={styles.sectionTitle}>Subscription</Text>
        <View style={styles.subscriptionCard}>
          <Text style={styles.subscriptionType}>Free Trial</Text>
          <Text style={styles.subscriptionDetails}>
            Free trial - no upfront cost
          </Text>
        </View>
      </View>
      
      <View style={styles.quickActions}>
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <TouchableOpacity style={styles.actionButton}>
          <Ionicons name="search" size={24} color="#007AFF" />
          <Text style={styles.actionButtonText}>Browse Jobs</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.actionButton}>
          <Ionicons name="card" size={24} color="#FF9500" />
          <Text style={styles.actionButtonText}>Upgrade Plan</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

function ProfileScreen() {
  const { user, logout } = useContext(AuthContext);

  const handleLogout = () => {
    Alert.alert(
      'Logout',
      'Are you sure you want to logout?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Logout', onPress: logout },
      ]
    );
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.profileHeader}>
        <View style={styles.avatarContainer}>
          <Ionicons name="person-circle" size={80} color="#007AFF" />
        </View>
        <Text style={styles.profileName}>{user?.firstName} {user?.lastName}</Text>
        <Text style={styles.profileEmail}>{user?.email}</Text>
        <View style={styles.userTypeBadge}>
          <Text style={styles.userTypeBadgeText}>
            {user?.userType === 'client' ? 'Client' : 'Freelancer'}
          </Text>
        </View>
      </View>
      
      <View style={styles.menuSection}>
        <TouchableOpacity style={styles.menuItem}>
          <Ionicons name="settings-outline" size={24} color="#007AFF" />
          <Text style={styles.menuText}>Settings</Text>
          <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.menuItem}>
          <Ionicons name="card-outline" size={24} color="#007AFF" />
          <Text style={styles.menuText}>
            {user?.userType === 'client' ? 'Billing' : 'Subscription'}
          </Text>
          <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.menuItem}>
          <Ionicons name="help-circle-outline" size={24} color="#007AFF" />
          <Text style={styles.menuText}>Help & Support</Text>
          <Ionicons name="chevron-forward" size={20} color="#C7C7CC" />
        </TouchableOpacity>
        
        <TouchableOpacity style={styles.menuItem} onPress={handleLogout}>
          <Ionicons name="log-out-outline" size={24} color="#FF3B30" />
          <Text style={[styles.menuText, { color: '#FF3B30' }]}>Logout</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

// --- NAVIGATORS ---

const AuthFlow = () => (
  <AuthStack.Navigator screenOptions={{ headerShown: false }}>
    <AuthStack.Screen name="Landing" component={LandingScreen} />
    <AuthStack.Screen name="Signup" component={SignupScreen} />
    <AuthStack.Screen name="Login" component={LoginScreen} />
  </AuthStack.Navigator>
);

const MainAppFlow = () => (
  <Tab.Navigator
    screenOptions={({ route }) => ({
      tabBarIcon: ({ focused, color, size }) => {
        let iconName: keyof typeof Ionicons.glyphMap;
        if (route.name === 'Home') {
          iconName = focused ? 'home' : 'home-outline';
        } else if (route.name === 'Jobs') {
          iconName = focused ? 'briefcase' : 'briefcase-outline';
        } else if (route.name === 'Dashboard') {
          iconName = focused ? 'speedometer' : 'speedometer-outline';
        } else if (route.name === 'Profile') {
          iconName = focused ? 'person' : 'person-outline';
        } else {
          iconName = 'help-circle';
        }
        return <Ionicons name={iconName} size={size} color={color} />;
      },
      tabBarActiveTintColor: '#007AFF',
      tabBarInactiveTintColor: 'gray',
      headerShown: false,
    })}
  >
    <Tab.Screen name="Home" component={HomeScreen} />
    <Tab.Screen name="Jobs" component={JobsScreen} />
    <Tab.Screen name="Dashboard" component={DashboardScreen} />
    <Tab.Screen name="Profile" component={ProfileScreen} />
  </Tab.Navigator>
);

const AppFlow = () => (
    <AppStack.Navigator>
        <AppStack.Screen name="Main" component={MainAppFlow} options={{ headerShown: false }}/>
        <AppStack.Screen name="PostJob" component={PostJobScreen} options={{ headerShown: false }}/>
        <AppStack.Screen name="JobDetail" component={JobDetailScreen} options={{ headerShown: false }}/>
    </AppStack.Navigator>
)


function App() {
  const { user } = useContext(AuthContext);
  return (
    <NavigationContainer>
      <StatusBar style="auto" />
      {user ? <AppFlow /> : <AuthFlow />}
    </NavigationContainer>
  );
}

export default function AppWrapper() {
  return (
    <View style={{flex: 1}}>
        <View style={{padding: 20, backgroundColor: 'red'}}>
            <Text style={{color: 'white', textAlign: 'center'}}>DEBUG MODE</Text>
        </View>
        <PaperProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </PaperProvider>
    </View>
  );
}

// --- STYLES ---
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F2F2F7',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F2F2F7',
  },
  authHeader: {
    backgroundColor: '#007AFF',
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  authTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  authSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
  },
  authForm: {
    padding: 20,
  },
  input: {
    marginBottom: 16,
  },
  userTypeLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
    color: '#1C1C1E',
  },
  userTypeSelection: {
    marginBottom: 24,
  },
  userTypeOption: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderWidth: 2,
    borderColor: '#E5E5EA',
  },
  selectedUserType: {
    borderColor: '#007AFF',
    backgroundColor: '#007AFF',
  },
  userTypeOptionText: {
    fontSize: 16,
    marginLeft: 12,
    color: '#1C1C1E',
  },
  selectedUserTypeText: {
    color: 'white',
  },
  primaryButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    marginBottom: 16,
  },
  disabledButton: {
    backgroundColor: '#C7C7CC',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  secondaryButton: {
    alignItems: 'center',
  },
  secondaryButtonText: {
    color: '#007AFF',
    fontSize: 16,
  },
  header: {
    backgroundColor: '#007AFF',
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 20,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 8,
  },
  headerSubtitle: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
  },
  jobsContainer: {
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 16,
    color: '#1C1C1E',
  },
  jobCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  jobTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
    color: '#1C1C1E',
  },
  jobDescription: {
    fontSize: 14,
    color: '#666',
    marginBottom: 16,
    lineHeight: 20,
  },
  jobMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  jobBudget: {
    fontSize: 16,
    fontWeight: '600',
    color: '#34C759',
  },
  jobClient: {
    fontSize: 14,
    color: '#666',
  },
  bidButton: {
    backgroundColor: '#007AFF',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  bidButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  viewBidsButton: {
    backgroundColor: '#34C759',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  viewBidsButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: '600',
  },
  landingHeader: {
    backgroundColor: '#007AFF',
    paddingTop: 80,
    paddingBottom: 60,
    paddingHorizontal: 20,
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
  },
  logoContainer: {
    marginBottom: 20,
  },
  landingTitle: {
    fontSize: 36,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 12,
    textAlign: 'center',
  },
  landingSubtitle: {
    fontSize: 20,
    color: 'rgba(255, 255, 255, 0.9)',
    marginBottom: 16,
    textAlign: 'center',
  },
  landingDescription: {
    fontSize: 16,
    color: 'rgba(255, 255, 255, 0.8)',
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: 20,
  },
  landingActions: {
    padding: 20,
    paddingBottom: 40,
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: 'white',
    paddingTop: 10,
  },
  tab: {
    flex: 1,
    padding: 16,
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeTab: {
    borderBottomColor: '#007AFF',
  },
  tabText: {
    fontSize: 16,
    color: '#666',
  },
  activeTabText: {
    color: '#007AFF',
    fontWeight: '600',
  },
  jobsList: {
    flex: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#666',
    marginTop: 16,
    marginBottom: 24,
    textAlign: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 20,
  },
  statCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 8,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  statLabel: {
    fontSize: 14,
    color: '#666',
    marginTop: 8,
  },
  subscriptionSection: {
    padding: 20,
  },
  subscriptionCard: {
    backgroundColor: 'white',
    borderRadius: 16,
    padding: 20,
  },
  subscriptionType: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  subscriptionDetails: {
    fontSize: 14,
    color: '#666',
  },
  quickActions: {
    padding: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  actionButtonText: {
    fontSize: 16,
    marginLeft: 12,
  },
  profileHeader: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
  },
  avatarContainer: {
    marginBottom: 12,
  },
  profileName: {
    fontSize: 22,
    fontWeight: 'bold',
  },
  profileEmail: {
    fontSize: 16,
    color: '#666',
    marginBottom: 8,
  },
  userTypeBadge: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  userTypeBadgeText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  menuSection: {
    marginTop: 20,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  menuText: {
    flex: 1,
    fontSize: 16,
    marginLeft: 16,
  },
});
