import { Component } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import firebase from 'firebase';

export default class Login extends Component {
  constructor(props) {
    super(props);
    this.state = {
      displayName: '',
      errorMessage: '',
      message: '',
    };
  }

  signIn = async () => {
    try {
      const provider = new firebase.auth.GoogleAuthProvider();
      const result = await firebase.auth().signInWithPopup(provider);
      const user = result.user;

      // Truncate displayName if longer than 12 characters
      let displayName = user.displayName;
      if (displayName.length > 12) {
        const truncDisplay = displayName.substring(0, 7);
        const random = Math.floor(Math.random() * 90000) + 10000;
        displayName = `${truncDisplay}${random}`;
      }

      this.setState({ displayName });
      this.setState({ submitState: 'Creating' });

      const userRef = firebase.database().ref('/users/' + user.uid);
      userRef.once('value', (snapshot) => {
        if (!snapshot.exists()) {
          userRef.set({
            displayName: displayName,
            email: user.email,
            status: 'User',
            coins: 0,
            dailyMultiplier: 1,
            practicedToday: false,
            questionsRight: 0,
            questionsWrong: 0,
            isPlaying: false,
            xp: 0,
            requiredXP: 1000,
            level: 1,
            maxQuestions: 15,
            coinsOnRight: 4,
            luckyBoxes: 0,
            cosmetics: [],
            selectedBundle: 'Default'
          });
        }
        this.props.navigation.navigate('Portal');
      });
    } catch (error) {
      console.error('Google sign-in error:', error);
      this.setState({ errorMessage: 'Error logging in.' });
    }
  };

  componentDidMount() {
    this.pickRandomMessage();
  }

  pickRandomMessage = () => {
    const bingChilling = [
      'Aspire.',
      'Your journey awaits.',
      'Success is near the corner.',
      'Keep fighting.',
      'Welcome back, soldier.',
    ];
    const index = Math.floor(Math.random() * bingChilling.length);
    this.setState({ message: `${bingChilling[index]}` });
  };

  render() {
    return (
      <View style={styles.container}>
        <Text
          style={[
            styles.text,
            {
              fontSize: 40,
              fontWeight: '600',
              color: 'white',
            },
          ]}>
          MATHMASTER
        </Text>
        <Text style={styles.text}>{this.state.message}</Text>
        <Pressable style={styles.button} onPress={this.signIn}>
          <Text style={[styles.text, { color: 'black' }]}>
            Sign In With Google
          </Text>
        </Pressable>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'black',
  },
  button: {
    height: 70,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 30,
    backgroundColor: '#72f03c',
    paddingHorizontal: 20,
    marginTop: 100,
  },
  text: {
    fontSize: 20,
    fontWeight: '400',
    color: 'white',
  },
});
