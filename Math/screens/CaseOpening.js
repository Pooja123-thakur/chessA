import { Component } from 'react';
import { View, Text, Pressable, Image, StyleSheet } from 'react-native';
import LuckyBox from '../images/LuckyBoxIcon.png';
import firebase from 'firebase';

export default class CaseOpening extends Component {
  constructor(props) {
    super(props);
    this.state = {
      cases: 0,
      unboxing: false,
      reward: '',
    };
  }

  componentDidMount() {
    this.fetchData();
  }

  fetchData = () => {
    const user = firebase.auth().currentUser;
    if (user) {
      const uid = user.uid;
      const usersRef = firebase.database().ref('users').child(uid);

      usersRef.once('value', (snapshot) => {
        const userData = snapshot.val();
        this.setState({ cases: userData.luckyBoxes });
      });
    }
  };

  checkForCrates = () => {
    if (this.state.cases >= 1) {
      this.setState({ unboxing: true, cases: this.state.cases - 1 });
    }
  };

  unbox = () => {
    const roll = Math.round(Math.floor() * 100) + 1;
    const roll2 = Math.round(Math.floor() * 3) + 1;
    const roll3 = Math.round(Math.floor() * 2) + 1;
    if (roll <= 50 && roll > 0) {
      if (roll2 === 1) {
        this.setState({ reward: 'Red' });
      } else if (roll2 === 2) {
        this.setState({ reward: 'Yellow' });
      } else {
        this.setState({ reward: 'Blue' });
      }
    } else if (roll <= 75 && roll > 50) {
      if (roll3 === 1) {
        this.setState({ reward: 'Gold' });
      } else {
        this.setState({ reward: 'Silver' });
      }
    } else if (roll <= 90 && roll > 75) {
      this.setState({ reward: 'Aquatic' });
    } else if (roll <= 98 && roll > 90) {
      this.setState({ reward: 'Cosmic' });
    } else if (roll <= 100 && roll < 98) {
      this.setState({ reward: 'Rainbow' });
    }
    this.updateCosmetics();
    setTimeout(() => {
      this.setState({ reward: '', unboxing: false });
    }, 5000);
  };

  updateCosmetics = () => {
    const user = firebase.auth().currentUser;
    if (user) {
      const uid = user.uid;
      const usersRef = firebase.database().ref('users').child(uid);

      usersRef.once('value', (snapshot) => {
        const userData = snapshot.val();
        const currentCosmetics = userData.cosmetics || [];
        const newReward = this.state.reward;

        usersRef.update({
          luckyBoxes: this.state.cases,
        });

        if (!currentCosmetics.includes(newReward)) {
          const updatedCosmetics = [...currentCosmetics, newReward];

          usersRef.update({
            cosmetics: updatedCosmetics,
          });
        }
      });
    }
  };

  render() {
    if (this.state.unboxing) {
      return (
        <View style={styles.container}>
          <Text
            style={[
              styles.text,
              {
                fontSize: 40,
                fontWeight: '600',
                marginLeft: 0,
                marginTop: 0,
                color: 'white',
              },
            ]}>
            MATHMASTER
          </Text>
          <Image source={LuckyBox} style={styles.image} />
          <Text style={styles.text}>{this.state.reward}</Text>
        </View>
      );
    } else {
      return (
        <View style={styles.container}>
          <Text
            style={[
              styles.text,
              {
                fontSize: 40,
                fontWeight: '600',
                marginLeft: 0,
                marginTop: 0,
                color: 'white',
              },
            ]}>
            MATHMASTER
          </Text>
          <Pressable
            style={[
              styles.button,
              { backgroundColor: '#edeb5c', height: 50, width: 120 },
            ]}
            onPress={() => this.checkForCrates()}>
            <Text
              style={[
                styles.text,
                { marginLeft: 20, marginTop: 15, fontSize: 14, color: 'black' },
              ]}>
              {this.state.cases < 1
                ? 'No Lucky Boxes'
                : `Open Lucky Boxes (${this.state.cases} left)`}
            </Text>
          </Pressable>
          <Pressable
            style={styles.button}
            onPress={() => this.props.navigation.navigate('Portal')}>
            <Text style={[styles.text, { marginLeft: 50, marginTop: 10 }]}>
              Return to Portal
            </Text>
          </Pressable>
        </View>
      );
    }
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'center',
    backgroundColor: 'black',
    padding: 10,
  },
  text: {
    fontSize: 20,
    fontWeight: '400',
    color: 'white',
    marginLeft: 60,
    marginTop: 20,
  },
  button: {
    height: 40,
    width: 200,
    borderRadius: 20,
    backgroundColor: '#0ab2f5',
    marginTop: 50,
  },
  image: {
    width: 60,
    height: 60,
  },
});
