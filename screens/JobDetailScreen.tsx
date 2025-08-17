import React, { useState, useEffect, useContext } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator, Alert } from 'react-native';
import { Appbar, Title, Paragraph, Button, TextInput, Card } from 'react-native-paper';
import { doc, getDoc, collection, addDoc, serverTimestamp, onSnapshot, query, orderBy } from 'firebase/firestore';
import { db } from '../firebase';
import { AuthContext } from '../context/AuthContext';

const JobDetailScreen = ({ route, navigation }) => {
  const { jobId } = route.params;
  const { user } = useContext(AuthContext);
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [bids, setBids] = useState([]);
  const [bidAmount, setBidAmount] = useState('');
  const [proposal, setProposal] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchJob = async () => {
      const docRef = doc(db, 'jobs', jobId);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        setJob({ id: docSnap.id, ...docSnap.data() });
      } else {
        Alert.alert('Error', 'Job not found.');
        navigation.goBack();
      }
      setLoading(false);
    };

    fetchJob();

    const bidsQuery = query(collection(db, 'jobs', jobId, 'bids'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(bidsQuery, (querySnapshot) => {
        const bidsData = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setBids(bidsData);
    });

    return () => unsubscribe();

  }, [jobId]);

  const handlePlaceBid = async () => {
    if (!bidAmount || !proposal) {
      Alert.alert('Invalid Bid', 'Please enter both a bid amount and a proposal.');
      return;
    }
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'jobs', jobId, 'bids'), {
        amount: parseFloat(bidAmount),
        proposal,
        freelancerId: user.uid,
        freelancerName: `${user.firstName} ${user.lastName}`,
        status: 'pending',
        createdAt: serverTimestamp(),
      });
      Alert.alert('Success', 'Your bid has been placed.');
      setBidAmount('');
      setProposal('');
    } catch (error) {
      Alert.alert('Error', 'Could not place your bid. Please try again.');
      console.error("Error placing bid: ", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <ActivityIndicator size="large" style={{ flex: 1, justifyContent: 'center' }} />;
  }

  if (!job) {
    return <Text>Job not found.</Text>;
  }

  const isClientOwner = user?.uid === job.clientId;

  return (
    <>
      <Appbar.Header>
        <Appbar.BackAction onPress={() => navigation.goBack()} />
        <Appbar.Content title={job.title} />
      </Appbar.Header>
      <ScrollView style={styles.container}>
        <Title style={styles.title}>{job.title}</Title>
        <Paragraph style={styles.client}>Posted by: {job.clientName}</Paragraph>
        <Paragraph style={styles.budget}>Budget: ${job.budget}</Paragraph>
        <Paragraph style={styles.description}>{job.description}</Paragraph>

        {user && user.userType === 'freelancer' && !isClientOwner && (
          <View style={styles.bidContainer}>
            <Title>Place Your Bid</Title>
            <TextInput
              label="Bid Amount ($)"
              value={bidAmount}
              onChangeText={setBidAmount}
              keyboardType="numeric"
              mode="outlined"
              style={styles.input}
            />
            <TextInput
              label="Your Proposal"
              value={proposal}
              onChangeText={setProposal}
              multiline
              numberOfLines={4}
              mode="outlined"
              style={styles.input}
            />
            <Button mode="contained" onPress={handlePlaceBid} loading={isSubmitting} disabled={isSubmitting}>
              Submit Bid
            </Button>
          </View>
        )}

        {isClientOwner && (
          <View style={styles.bidsSection}>
            <Title>Bids Received</Title>
            {bids.length > 0 ? (
                bids.map(bid => (
                    <Card key={bid.id} style={styles.bidCard}>
                        <Card.Content>
                            <Title>${bid.amount}</Title>
                            <Paragraph>By: {bid.freelancerName}</Paragraph>
                            <Paragraph>{bid.proposal}</Paragraph>
                        </Card.Content>
                    </Card>
                ))
            ) : (
                <Text>No bids have been placed yet.</Text>
            )}
          </View>
        )}
      </ScrollView>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  client: {
    fontSize: 16,
    color: 'gray',
    marginBottom: 8,
  },
  budget: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'green',
    marginBottom: 16,
  },
  description: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 24,
  },
  bidContainer: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderColor: '#eee',
  },
  input: {
    marginBottom: 16,
  },
  bidsSection: {
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderColor: '#eee',
  },
  bidCard: {
      marginBottom: 10,
  }
});

export default JobDetailScreen;
