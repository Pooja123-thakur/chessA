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

import Coin from '../images/CoinIcon.png';
import Streak from '../images/StreakIcon.png';
import Level from '../images/LevelIcon.png';
import Progress from '../images/ProgressIcon.png';
import Calculation from '../images/CalculationIcon.png';
import Milestone from '../images/MilestoneIcon.png';

export default class Stats extends Component {
  constructor(props) {
    super(props);
    this.state = {
      coins: 0,
      daysPracticed: 0,
      questions: 0,
      xp: 0,
      neededXP: 0,
      level: 0,
      milestonesList: [],
      maxQuestions: 0,
      coinsOnRight: 0,
    };
  }

  componentDidMount() {
    const user = firebase.auth().currentUser;
    if (user) {
      const uid = user.uid;
      const userRef = firebase.database().ref('/users/' + uid);
      userRef.once('value', (snapshot) => {
        if (snapshot.exists()) {
          const userData = snapshot.val();
          this.setState({
            coins: userData.coins,
            daysPracticed: (userData.dailyMultiplier - 1) * 100,
            questions: userData.questionsWrong + userData.questionsRight,
            xp: userData.xp,
            neededXP: userData.requiredXP,
            level: userData.level,
            maxQuestions: userData.maxQuestions,
            coinsOnRight: userData.coinsOnRight,
          });
          if (this.state.level < 5) {
            this.setState({
              milestonesList: [
                '+0.05 to Daily Multiplier (Lv. 5)',
                '+5 Questions Per Day (Lv. 10)',
              ],
            });
          } else if (5 <= this.state.level < 10) {
            this.setState({
              milestonesList: ['+5 Questions Per Day (Lv. 10)'],
            });
          } else if (this.state.level === 10) {
            this.setState({ milestonesList: [] });
          }
        }
      });
    }
  }

  render() {
    return (
      <ScrollView contentContainerStyle={styles.scrollViewContainer}>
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
        <View style={styles.itemContainer}>
          <Text
            style={[
              styles.text,
              {
                fontSize: 30,
                fontWeight: '500',
                color: '#b3fa6b',
                marginTop: 30,
              },
            ]}>
            Progress
          </Text>
          <Image
            source={Progress}
            style={[styles.image, { width: 50, height: 50 }]}
          />
        </View>
        <Text style={[styles.headerText, { color: '#b3fa6b' }]}>
          {this.state.questions}/{this.state.maxQuestions} questions answered
          today
        </Text>
        <ProgressBar
          progress={this.state.questions / this.state.maxQuestions}
          width={200}
          color="#b3fa6b"
        />
        <View style={styles.itemContainer}>
          <Image
            source={Coin}
            style={[styles.image, { width: 30, height: 30, marginLeft: 50 }]}
          />
          <Text style={[styles.headerText, { marginRight: 20 }]}>
            {this.state.coins}
          </Text>
          <Image
            source={Streak}
            style={[styles.image, { width: 50, height: 50, marginRight: 5 }]}
          />
          <Text style={styles.headerText}>
            {this.state.daysPracticed.toFixed(0)} days
          </Text>
        </View>
        <View style={styles.itemContainer}>
          <Text
            style={[
              styles.text,
              {
                fontSize: 30,
                fontWeight: '500',
                color: '#f5ba25',
                marginTop: 30,
              },
            ]}>
            Levels
          </Text>
          <Image
            source={Level}
            style={[styles.image, { width: 30, height: 30, marginLeft: 50 }]}
          />
        </View>
        <Text style={[styles.headerText, { color: '#f5ba25' }]}>
          {this.state.xp}/{this.state.neededXP} XP gained
        </Text>
        <ProgressBar
          progress={this.state.xp / this.state.neededXP}
          width={200}
          color="#f5ba25"
        />
        <Text style={styles.headerText}>Level {this.state.level}</Text>
        <View style={styles.itemContainer}>
          <Text
            style={[
              styles.text,
              {
                fontSize: 30,
                fontWeight: '500',
                color: '#e3ce59',
                marginTop: 30,
              },
            ]}>
            Milestones
          </Text>
          <Image
            source={Milestone}
            style={[styles.image, { width: 30, height: 30, marginLeft: 50 }]}
          />
        </View>
        <Text style={[styles.headerText, { color: '#f0d478' }]}>
          {this.state.milestonesList[0]}
        </Text>
        <Text style={[styles.headerText, { color: '#f0db97' }]}>
          {this.state.milestonesList[1]}
        </Text>
        <Text style={[styles.headerText, { color: '#eddfb2' }]}>
          {this.state.milestonesList[2]}
        </Text>
        <Text style={[styles.headerText, { color: '#ede6ce' }]}>
          {this.state.milestonesList[3]}
        </Text>
        <View style={styles.itemContainer}>
          <Text
            style={[
              styles.text,
              {
                fontSize: 30,
                fontWeight: '500',
                color: '#e0243d',
                marginTop: 30,
              },
            ]}>
            Coin Formula
          </Text>
          <Image
            source={Calculation}
            style={[styles.image, { width: 30, height: 30, marginLeft: 50 }]}
          />
        </View>
        <Text style={[styles.headerText, { color: '#b51d31' }]}>{`${
          1 + this.state.daysPracticed / 100
        }(${this.state.coinsOnRight}r + ${
          this.state.coinsOnRight / 4
        }w)`}</Text>
        <Pressable
          style={styles.button}
          onPress={() => this.props.navigation.navigate('Portal')}>
          <Text style={[styles.text, { marginLeft: 50, marginTop: 10 }]}>
            Return to Portal
          </Text>
        </Pressable>
      </ScrollView>
    );
  }
}

const styles = StyleSheet.create({
  scrollViewContainer: {
    flexGrow: 1,
    justifyContent: 'flex-start',
    backgroundColor: 'black',
    alignItems: 'center',
  },
  itemContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerText: {
    fontSize: 20,
    color: 'white',
    marginVertical: 5,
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
  button: {
    height: 40,
    width: 200,
    borderRadius: 20,
    backgroundColor: '#0ab2f5',
    marginTop: 25,
  },
});
