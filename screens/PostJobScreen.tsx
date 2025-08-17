import React, { useState, useContext } from 'react';
import { View, StyleSheet, Alert } from 'react-native';
import { TextInput, Button, Title, Appbar } from 'react-native-paper';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../firebase';
import { AuthContext } from '../context/AuthContext';

const PostJobScreen = ({ navigation }: any) => {
  const { user } = useContext(AuthContext);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [budget, setBudget] = useState('');
  const [loading, setLoading] = useState(false);

  const handlePostJob = async () => {
    if (!title || !description) {
      Alert.alert('Error', 'Please fill in all required fields.');
      return;
    }

    setLoading(true);
    try {
      await addDoc(collection(db, 'jobs'), {
        title,
        description,
        budget: budget ? parseFloat(budget) : null,
        clientId: user.uid,
        clientName: `${user.firstName} ${user.lastName}`,
        status: 'open',
        createdAt: serverTimestamp(),
      });
      setLoading(false);
      Alert.alert('Success', 'Your job has been posted successfully.');
      navigation.goBack();
    } catch (error) {
      setLoading(false)
      Alert.alert('Error', 'There was an error posting your job.');
      console.error("Error posting job: ", error);
    }
  };

  return (
    <>
      <Appbar.Header>
        <Appbar.BackAction onPress={() => navigation.goBack()} />
        <Appbar.Content title="Post a New Job" />
      </Appbar.Header>
      <View style={styles.container}>
        <Title style={styles.title}>Job Details</Title>
        <TextInput
          label="Job Title"
          value={title}
          onChangeText={setTitle}
          style={styles.input}
          mode="outlined"
        />
        <TextInput
          label="Job Description"
          value={description}
          onChangeText={setDescription}
          style={styles.input}
          mode="outlined"
          multiline
          numberOfLines={5}
        />
        <TextInput
          label="Budget (Optional)"
          value={budget}
          onChangeText={setBudget}
          style={styles.input}
          keyboardType="numeric"
          mode="outlined"
        />
        <Button 
          mode="contained" 
          onPress={handlePostJob} 
          style={styles.button}
          loading={loading}
          disabled={loading}
        >
          Post Job
        </Button>
      </View>
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 22,
    textAlign: 'center',
    marginBottom: 20,
  },
  input: {
    marginBottom: 15,
  },
  button: {
    marginTop: 10,
    padding: 5,
  },
});

export default PostJobScreen;
