import { Component } from 'react';
import { View, Text, Pressable, Image, StyleSheet, ScrollView } from 'react-native';
import Play from '../images/PlayIcon.png';
import Leaderboard from '../images/LeaderboardIcon.png';
import Streak from '../images/StreakIcon.png';
import LuckyBox from '../images/LuckyBoxIcon.png';
import Inventory from '../images/InventoryIcon.png';

export default class Portal extends Component {
  constructor(props) {
    super(props);
    this.state = {
      viewingTutorial: false,
    };
  }

  render() {
    return (
      <ScrollView style={styles.container}>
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
          onPress={() =>
            this.setState({ viewingTutorial: !this.state.viewingTutorial })
          }>
          <Text
            style={[
              styles.text,
              { marginLeft: 20, marginTop: 15, fontSize: 14, color: 'black' },
            ]}>
            {this.state.viewingTutorial ? 'Close' : 'View'} Tutorial
          </Text>
        </Pressable>
        <Text
          style={[
            styles.text,
            { fontSize: 15, fontWeight: '300', marginLeft: 15 },
          ]}>
          {this.state.viewingTutorial
            ? 'Practice a variety of math concepts through fun games and earn coins to rise on the leaderboard! You earn 4 coins for every question you get right and 1 for every one you get wrong. After answering 15 questions, you are unable to obtain any more coins for the rest of the day. Answering at least 15 questions in a day counts as a day of practice. Each day of practice permanently increases the amount of coins you receive by 1%.'
            : ''}
        </Text>
        <View style={styles.itemContainer}>
          <Image source={Streak} style={styles.image} />
          <Pressable
            style={[styles.button, { backgroundColor: '#fc2403' }]}
            onPress={() => this.props.navigation.navigate('Stats')}>
            <Text style={[styles.text, { marginLeft: 50 }]}>Stats</Text>
          </Pressable>
        </View>
        <View style={styles.itemContainer}>
          <Image source={Leaderboard} style={styles.image} />
          <Pressable
            style={[styles.button, { backgroundColor: '#f5a607' }]}
            onPress={() => this.props.navigation.navigate('Leaderboard')}>
            <Text style={[styles.text, { marginLeft: 20 }]}>Leaderboard</Text>
          </Pressable>
        </View>
        <View style={styles.itemContainer}>
          <Image source={Play} style={styles.image} />
          <Pressable
            style={styles.button}
            onPress={() => this.props.navigation.navigate('PickGame')}>
            <Text style={styles.text}>Play</Text>
          </Pressable>
        </View>
        <View style={styles.itemContainer}>
          <Image source={LuckyBox} style={styles.image} />
          <Pressable
            style={[styles.button, {backgroundColor: '#ab8b18'}]}
            onPress={() => this.props.navigation.navigate('CaseOpening')}>
            <Text style={[styles.text, {marginLeft: 25}]}>Open Cases</Text>
          </Pressable>
        </View>
        <View style={styles.itemContainer}>
          <Image source={Inventory} style={styles.image} />
          <Pressable
            style={[styles.button, {backgroundColor: '#705a3a'}]}
            onPress={() => this.props.navigation.navigate('Inventory')}>
            <Text style={[styles.text, {marginLeft: 40}]}>Inventory</Text>
          </Pressable>
        </View>
      </ScrollView>
    );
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
    height: 60,
    width: 150,
    borderRadius: 20,
    backgroundColor: '#64ed66',
    marginTop: 25,
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  image: {
    width: 60,
    height: 60,
  },
});
