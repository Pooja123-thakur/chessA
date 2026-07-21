import { Component } from 'react';
import {
  Text,
  View,
  StyleSheet,
  TextInput,
  Pressable,
  Image,
} from 'react-native';
import firebase from 'firebase';
let data = require('../data.json');

import AppleImage from '../images/Apple.png';
import BlissfulBananaImage from '../images/BlissfulBanana.png';
import LimeyLuckImage from '../images/LimeyLuck.png';

export default class FruitFactory extends Component {
  constructor(props) {
    super(props);
    this.state = {
      gameState: 'SelectingDifficulty',
      concepts: [],
      concept: '',
      question: '',
      values: [],
      answer: '',
      userAnswer: '',
      poweredFor: 20,
      messageLog: '',
      fruit: '',
      explanations: [],
      examples: [],
      example: '',
      explanation: '',
      conceptOptions: [],
      data: [],
      viewingTutorial: false,
      cosmeticBundle: ''
    };
    this.money = 0;
    this.creationInterval = 3000;
    this.specialFruitThreshold = 5;
    this.finalMoneyMade = 0;
    this.questionsWrong = 0;
    this.questionsRight = 0;
    this.correct = false;
    this.maxQuestions = 0;
    this.coinsOnRight = 0;
  }

  componentDidMount() {
    this.fetchData();
    this.organizeConcepts();
  }

  componentWillUnmount() {
    clearInterval(this.creationLoop);
  }

  organizeConcepts = () => {
    this.setState({ data: data }, () => {
      const conceptOptions = data.map((item) => item.concept);
      this.setState({ conceptOptions });
    });
  }

  fetchData = () => {
    const user = firebase.auth().currentUser;
    if (user) {
      const uid = user.uid;
      const usersRef = firebase.database().ref('users').child(uid);

      usersRef.once('value', (snapshot) => {
        const userData = snapshot.val();
        let { questionsWrong, questionsRight, maxQuestions, coinsOnRight } =
          userData;

        this.questionsWrong += questionsWrong;
        this.questionsRight += questionsRight;
        this.maxQuestions = maxQuestions;
        this.coinsOnRight = coinsOnRight;
      });
    }
  };

  updateCoins = () => {
    const user = firebase.auth().currentUser;
    if (user) {
      const uid = user.uid;
      const usersRef = firebase.database().ref('users').child(uid);

      usersRef.once('value', (snapshot) => {
        const userData = snapshot.val();
        let {
          practicedToday,
          dailyMultiplier,
          coins,
          questionsWrong,
          questionsRight,
          xp,
          requiredXP,
          level,
          coinsOnRight,
          maxQuestions,
          luckyBoxes
        } = userData;

        questionsRight = this.questionsRight;
        questionsWrong = this.questionsWrong;

        if (questionsRight + questionsWrong >= maxQuestions) {
          if (!practicedToday) {
            practicedToday = true;
            dailyMultiplier += 0.01;
          }
        }

        if (questionsRight + questionsWrong <= maxQuestions) {
          if (this.correct === true) {
            coins += Math.round(coinsOnRight * dailyMultiplier);
          } else {
            coins += Math.round((coinsOnRight / 4) * dailyMultiplier);
          }
        }

        console.log(coins);

        if (this.correct === true) {
          xp += 40;
        } else {
          xp += 10;
        }

        if (xp > requiredXP) {
          if (level <= 10) {
            xp -= requiredXP;
            requiredXP += 1000;
            level += 1;
            luckyBoxes += 1;
            if (level === 5) {
              dailyMultiplier += 0.05;
            } else if (level === 10) {
              maxQuestions += 5;
            }
          }
        }

        usersRef.update({
          coins: coins,
          practicedToday: practicedToday,
          dailyMultiplier: dailyMultiplier,
          questionsRight: questionsRight,
          questionsWrong: questionsWrong,
          xp: xp,
          requiredXP: requiredXP,
          level: level,
          coinsOnRight: coinsOnRight,
          maxQuestions: maxQuestions,
          luckyBoxes: luckyBoxes
        });
      });
    }
  };

  lowerTime = () => {
    this.setState({ poweredFor: this.state.poweredFor - 1 });
    if (this.state.poweredFor === 0) {
      this.endGame();
    }
  };

  deployFruit = () => {
    const roll = Math.floor(Math.random() * 99) + 1;
    if (roll <= this.specialFruitThreshold) {
      const roll = Math.floor(Math.random() * 2) + 1;
      if (roll === 1) {
        //Limey Luck Fruit
        if (this.specialFruitThreshold < 75) {
          this.specialFruitThreshold += 1;
          this.setState({
            messageLog: 'You have produced the Limey Luck fruit!',
          });
          setTimeout(() => {
            this.setState({ messageLog: '' });
          }, 1000);
        }
      } else {
        //Blissful Banana Fruit
        if (this.creationInterval > 200) {
          this.creationInterval -= 100;
          this.setState({
            messageLog: 'You have produced the Blissful Banana fruit!',
          });
          setTimeout(() => {
            this.setState({ messageLog: '' });
          }, 1000);
        }
      }
    } else {
      //Apple
      this.money += 5;
      this.setState({ messageLog: 'You have produced the Apple fruit!' });
      setTimeout(() => {
        this.setState({ messageLog: '' });
      }, 1000);
    }
  };

  toggleConcept = (concept) => {
    this.setState((prevState) => {
      const isConceptInState = prevState.concepts.includes(concept);
      if (isConceptInState) {
        return {
          concepts: prevState.concepts.filter((c) => c !== concept),
          explanations: prevState.explanations.filter(
            (_, index) => prevState.concepts[index] !== concept
          ),
          examples: prevState.examples.filter(
            (_, index) => prevState.concepts[index] !== concept
          ),
        };
      } else {
        const matchingItem = prevState.data.find(
          (item) => item.concept === concept
        );
        if (matchingItem) {
          return {
            concepts: [...prevState.concepts, concept],
            explanations: [...prevState.explanations, matchingItem.explanation],
            examples: [...prevState.examples, matchingItem.example],
          };
        }
      }
    });
  };

  endGame = () => {
    this.setState({ gameState: 'Over' });
    clearInterval(this.creationLoop);
    this.finalMoneyMade = this.money;
    this.setState({
      concept: '',
      concepts: [],
      question: '',
      values: [],
      answer: '',
      userAnswer: '',
      poweredFor: 20,
    });
    this.money = 0;
    this.creationInterval = 3000;
    this.specialFruitThreshold = 5;
  };

  restartGame = () => {
    this.setState({ gameState: 'SelectingDifficulty' });
    this.finalMoneyMade = 0;
  };

  setQuestion = () => {
    const { data, concepts, explanations, examples } = this.state;
    const randomIndex = Math.floor(Math.random() * concepts.length);
    const selectedConcept = concepts[randomIndex];
    const selectedExplanation = explanations[randomIndex];
    const selectedExample = examples[randomIndex];

    this.setState({
      concept: selectedConcept,
      example: selectedExample,
      explanation: selectedExplanation,
    });

    data.forEach((item) => {
      if (item.concept === selectedConcept) {
        let question = item.questionFormat;

        const values = Array.from({ length: item.numOfValues }, () =>
          Math.floor(Math.random() * 16)
        );
        question = question.replace(/Val(\d+)/g, (match, p1) => {
          const index = parseInt(p1, 10) - 1;
          return values[index];
        });

        let answerFormula = item.answerFormula.replace(
          /Val(\d+)/g,
          (match, p1) => {
            const index = parseInt(p1, 10) - 1;
            return values[index];
          }
        );

        const answer = eval(answerFormula);
        this.setState({ values, question, answer });
      }
    });
  };

  check = () => {
    let isCorrect;
    if (this.state.userAnswer === '') {
      if (this.questionsRight + this.questionsWrong < 15) {
        this.questionsWrong += 1;
      }
      isCorrect = false;
    } else {
      let convertedAnswer, convertedUserAnswer;

      if (
        typeof this.state.answer === 'string' &&
        typeof this.state.userAnswer === 'string'
      ) {
        convertedAnswer = this.state.answer;
        convertedUserAnswer = this.state.userAnswer;
      } else if (
        typeof this.state.answer === 'number' &&
        typeof this.state.userAnswer === 'string'
      ) {
        convertedUserAnswer = parseFloat(this.state.userAnswer);
        convertedAnswer = this.state.answer;
      } else if (
        typeof this.state.answer === 'number' &&
        typeof this.state.userAnswer === 'number'
      ) {
        convertedUserAnswer = this.state.userAnswer;
        convertedAnswer = this.state.answer;
      } else if (
        typeof this.state.answer === 'string' &&
        typeof this.state.userAnswer === 'number'
      ) {
        convertedUserAnswer = this.state.userAnswer;
        convertedAnswer = this.state.answer;
      }

      // Check if the concept needs special handling
      if (this.state.concept === 'Division') {
        if (this.state.values[0] % this.state.values[1] === 0) {
          isCorrect = convertedAnswer === convertedUserAnswer;
        } else {
          const gap = Math.abs(convertedAnswer - convertedUserAnswer);
          isCorrect = gap < 0.1;
        }
      } else {
        isCorrect = convertedAnswer === convertedUserAnswer;
      }
    }

    if (isCorrect === true) {
      this.correct = true;
      this.setState({ poweredFor: this.state.poweredFor + 3 });
      if (this.questionsRight + this.questionsWrong <= this.maxQuestions) {
        this.questionsRight += 1;
      }
    } else {
      this.correct = false;
      this.setState({ poweredFor: this.state.poweredFor - 3 });
      if (this.questionsRight + this.questionsWrong <= this.maxQuestions) {
        this.questionsWrong += 1;
      }
    }
    this.setState({ userAnswer: '' });
    this.setQuestion();
    this.updateCoins();
  };

  render() {
    if (this.state.gameState === 'Factory') {
      return (
        <View style={styles.container}>
          <Text>Money Produced: ${this.money}</Text>
          <Text>
            Fruit Production Interval: {this.creationInterval / 1000} seconds
          </Text>
          <Text>Chance at Special Fruit: {this.specialFruitThreshold}%</Text>
          <Text>Shuts Down in {this.state.poweredFor} seconds</Text>
          <Text>Apples Produced: {this.money / 5}</Text>
          <Image source={AppleImage} style={{ width: 50, height: 50 }} />
          <Text>Bananas Produced: {(3000 - this.creationInterval) / 100}</Text>
          <Image
            source={BlissfulBananaImage}
            style={{ width: 50, height: 50 }}
          />
          <Text>Limes Produced: {this.specialFruitThreshold - 5}</Text>
          <Image source={LimeyLuckImage} style={{ width: 50, height: 50 }} />
          <Text>{this.state.question}</Text>
          <TextInput
            placeholder={'Answer Here'}
            autoFocus={true}
            onChangeText={(text) => this.setState({ userAnswer: text })}
            onSubmitEditing={this.check}
            value={this.state.userAnswer}
          />
          <Pressable
            onPress={() =>
              this.setState({ viewingTutorial: !this.state.viewingTutorial })
            }>
            <Text>
              {this.state.viewingTutorial ? 'Close' : 'View'} Tutorial
            </Text>
          </Pressable>
          <Text
            style={[
              styles.text,
              { fontSize: 15, fontWeight: '300', marginLeft: 15 },
            ]}>
            {this.state.viewingTutorial ? `${this.state.explanation}` : ''}
          </Text>
          <Text>{this.state.messageLog}</Text>
          <View style={styles.ground} />
        </View>
      );
    } else if (this.state.gameState === 'SelectingDifficulty') {
      return (
        <View style={[styles.container, { backgroundColor: 'black' }]}>
          <Text style={[styles.text, { color: 'white', fontSize: 18 }]}>
            Select the concepts you would like to practice.
          </Text>
          <Text style={[styles.text, { color: 'white', fontSize: 18 }]}>
            Concepts Selected: {this.state.concepts}
          </Text>
          {this.state.conceptOptions.map((concept) => (
            <ConceptButton
              key={concept}
              concept={concept}
              toggleConcept={this.toggleConcept}
            />
          ))}
          <Pressable
            onPress={() => {
              this.setState({ gameState: 'Factory' });
              this.setQuestion();
              this.creationLoop = setInterval(
                this.deployFruit,
                this.creationInterval
              );
              this.decreaseTime = setInterval(this.lowerTime, 1000);
            }}>
            <Text style={[styles.text, { color: 'white' }]}>Begin</Text>
          </Pressable>
        </View>
      );
    } else if (this.state.gameState === 'Over') {
      return (
        <View style={[styles.container, { backgroundColor: 'black' }]}>
          <Text style={[styles.text, { color: 'white' }]}>Game Over</Text>
          <Text style={[styles.text, { color: 'white', fontSize: 18 }]}>
            Stats
          </Text>
          <Text style={[styles.text, { color: 'white' }]}>
            Money Produced: {this.money}
          </Text>
          <Pressable
            onPress={() => {
              this.restartGame();
            }}>
            <Text style={[styles.text, { color: 'white' }]}>Restart Game</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              this.props.navigation.navigate('Portal');
            }}>
            <Text style={[styles.text, { color: 'white' }]}>
              Return to Home
            </Text>
          </Pressable>
        </View>
      );
    }
  }
}

const ConceptButton = ({ concept, toggleConcept }) => (
  <Pressable onPress={() => toggleConcept(concept)}>
    <Text style={[styles.text, { color: 'white', fontSize: 15 }]}>
      {concept}
    </Text>
  </Pressable>
);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'flex-start',
    alignItems: 'center',
    backgroundColor: '#85c4ff',
  },
  text: {
    fontSize: 15,
    fontWeight: 400,
    color: 'black',
  },
  ground: {
    position: 'absolute',
    width: '100%',
    height: 200,
    marginTop: 400,
    backgroundColor: 'gray',
  },
});
