import { Component } from 'react';
import {
  View,
  Text,
  Pressable,
  Image,
  StyleSheet,
  ScrollView,
} from 'react-native';
import ProgressBar from 'react-native-progress/Bar';
import firebase from 'firebase';

import Archery from '../images/AerialArchery.png';
import Factory from '../images/FruitFactory.png';
import Spree from '../images/SeashellSpree.png';

export default class PickGame extends Component {
  updateStatus = () => {
    const user = firebase.auth().currentUser;
    if (user) {
      const uid = user.uid;
      const userRef = firebase.database().ref('users').child(uid);
      userRef.update({
        isPlaying: true,
      });
    }
  };

  render() {
    return (
      <ScrollView contentContainerStyle={styles.scrollViewContainer}>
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
          <Text
            style={[
              styles.text,
              {
                fontSize: 30,
                fontWeight: '400',
                color: 'white',
              },
            ]}>
            Pick a game.
          </Text>
          <View
            style={[
              styles.container,
              { backgroundColor: '#2d2f36', marginTop: 20 },
            ]}>
            <Pressable
              onPress={() => this.props.navigation.navigate('AerialArchery')}>
              <Image source={Archery} style={styles.image} />
              <Text style={[styles.text, styles.archeryTitle]}>
                Aerial Archery
              </Text>
              <Text style={[styles.text, styles.archerySubtitle]}>Core</Text>
              <Text style={styles.text}>
                Show your superior aim high in the skies! Land enough shots to
                move a level and forge upgrades by completing math quizzes.
              </Text>
            </Pressable>
          </View>
          <View
            style={[
              styles.container,
              { backgroundColor: '#2d2f36', marginTop: 20 },
            ]}>
            <Pressable
              onPress={() => this.props.navigation.navigate('FruitFactory')}>
              <Image source={Factory} style={styles.image} />
              <Text style={[styles.text, styles.factoryTitle]}>
                Fruit Factory
              </Text>
              <Text style={[styles.text, styles.factorySubtitle]}>Rotation</Text>
              <Text style={styles.text}>
                The factory runs on your intellect! Answer math questions to
                increase the time before it shuts down and passively unlock
                fruits which grant rewards.
              </Text>
            </Pressable>
          </View>
          <View
            style={[
              styles.container,
              { backgroundColor: '#2d2f36', marginTop: 20 },
            ]}>
            <Pressable
              onPress={() => this.props.navigation.navigate('SeashellSpree')}>
              <Image source={Spree} style={styles.image} />
              <Text style={[styles.text, styles.spreeTitle]}>
                Seashell Spree
              </Text>
              <Text style={[styles.text, styles.spreeSubtitle]}>Rotation</Text>
              <Text style={styles.text}>
                Dive into the seas, find seashells and crack them using a
                powerful weapon - your brain! Seashells must be cracked in order
                to be claimed.
              </Text>
            </Pressable>
          </View>

          <Pressable
            style={styles.button}
            onPress={() => this.props.navigation.navigate('Portal')}>
            <Text style={[styles.text, { marginLeft: 50, marginTop: 10 }]}>
              Return to Portal
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    );
  }
}

const styles = StyleSheet.create({
  scrollViewContainer: {
    flexGrow: 1,
    justifyContent: 'flex-start',
  },
  container: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'center',
    backgroundColor: 'black',
    padding: 10,
  },
  text: {
    fontSize: 15,
    fontWeight: '300',
    color: 'white',
    marginVertical: 2,
  },
  image: {
    width: 180,
    height: 120,
  },
  archeryTitle: {
    fontSize: 25,
    fontWeight: '500',
    color: '#dea03c',
  },
  archerySubtitle: {
    fontSize: 20,
    fontWeight: '400',
    color: '#e6c185',
  },
  factoryTitle: {
    fontSize: 25,
    fontWeight: '500',
    color: '#f0266d',
  },
  factorySubtitle: {
    fontSize: 20,
    fontWeight: '400',
    color: '#ed749f',
  },
  spreeTitle: {
    fontSize: 25,
    fontWeight: '500',
    color: '#42b9f5',
  },
  spreeSubtitle: {
    fontSize: 20,
    fontWeight: '400',
    color: '#87d3fa',
  },
  button: {
    height: 40,
    width: 200,
    borderRadius: 20,
    backgroundColor: '#0ab2f5',
    marginTop: 50,
  },
});
