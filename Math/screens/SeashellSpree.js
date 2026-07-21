import { Component } from 'react';
import {
  View,
  StyleSheet,
  Platform,
  Text,
  Image,
  Pressable,
  TextInput,
} from 'react-native';
import firebase from 'firebase';
let data = require('../data.json');

import CrackedSeashell from '../images/CrackedSeashell.png';
import Seashell from '../images/Seashell.png';
import Swimmer from '../images/Swimmer.png';

export default class SeashellSpree extends Component {
  constructor(props) {
    super(props);
    this.state = {
      swimmerPos: { x: 260, y: 260 },
      seashells: [],
      gameState: 'SelectingDifficulty',
      concepts: [],
      concept: '',
      question: '',
      values: [],
      answer: '',
      userAnswer: '',
      explanations: [],
      examples: [],
      example: '',
      explanation: '',
      conceptOptions: [],
      data: [],
      viewingTutorial: false,
      cosmeticBundle: '',
    };

    this.time = 60;
    this.correct = false;
    this.finalSeashellsObtained = 0;
    this.seashellsObtained = 0;
    this.seashellsCracked = 0;
    this.questionsWrong = 0;
    this.questionsRight = 0;
    this.maxQuestions = 0;
    this.coinsOnRight = 0;
  }

  componentDidMount() {
    if (Platform.OS === 'web') {
      window.addEventListener('keydown', this.handleKeyDown);
    }
    this.fetchData();
    this.organizeConcepts();
  }

  componentWillUnmount() {
    if (Platform.OS === 'web') {
      window.removeEventListener('keydown', this.handleKeyDown);
    }
    clearInterval(this.gameLoop);
    clearInterval(this.lowerTime);
    clearInterval(this.createSeashells);
  }

  organizeConcepts = () => {
    this.setState({ data: data }, () => {
      const conceptOptions = data.map((item) => item.concept);
      this.setState({ conceptOptions });
    });
  };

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
          luckyBoxes,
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
          luckyBoxes: luckyBoxes,
        });
      });
    }
  };

  handleKeyDown = (event) => {
    switch (event.key) {
      case 'ArrowUp':
        this.moveUp();
        break;
      case 'ArrowDown':
        this.moveDown();
        break;
      case 'ArrowLeft':
        this.moveLeft();
        break;
      case 'ArrowRight':
        this.moveRight();
        break;
    }
  };

  moveUp = () => {
    this.setState((prevState) => ({
      swimmerPos: {
        ...prevState.swimmerPos,
        y: Math.max(prevState.swimmerPos.y - 10, 50),
      },
    }));
  };

  moveDown = () => {
    this.setState((prevState) => ({
      swimmerPos: {
        ...prevState.swimmerPos,
        y: Math.min(prevState.swimmerPos.y + 10, 450),
      },
    }));
  };

  moveLeft = () => {
    this.setState((prevState) => ({
      swimmerPos: {
        ...prevState.swimmerPos,
        x: Math.max(prevState.swimmerPos.x - 10, 50),
      },
    }));
  };

  moveRight = () => {
    this.setState((prevState) => ({
      swimmerPos: {
        ...prevState.swimmerPos,
        x: Math.min(prevState.swimmerPos.x + 10, 250),
      },
    }));
  };

  updateTime = () => {
    this.time = this.time - 1;
    if (this.time <= 0) {
      this.endGame();
    }
  };

  spawnSeashell = () => {
    let cracked;
    if (this.seashellsCracked >= 1) {
      this.seashellsCracked -= 1;
      cracked = true;
    } else {
      cracked = false;
    }
    const newSeashell = {
      x: 50,
      y: Math.floor(Math.random() * 150) + 150,
      width: 40,
      height: 40,
      cracked: cracked === true ? true : false,
    };
    this.setState((prevState) => ({
      seashells: [...prevState.seashells, newSeashell],
    }));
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
    clearInterval(this.gameLoop);
    clearInterval(this.createSeashells);
    clearInterval(this.lowerTime);
    this.finalSeashellsObtained += this.seashellsObtained;
    this.setState({
      swimmerPos: { x: 260, y: 260 },
      seashells: [],
      gameState: 'Over',
      concept: '',
      concepts: [],
      question: '',
      answer: '',
      userAnswer: '',
    });
    this.time = 60;
    this.seashellsObtained = 0;
    this.seashellsCracked = 0;
    this.questionsAnswered = 0;
  };

  restartGame = () => {
    this.finalSeashellsObtained = 0;
    this.setState({ gameState: 'SelectingDifficulty' });
  };

  updatePositions = () => {
    const seashellUpdatedPos = this.state.seashells.map((seashell) => ({
      ...seashell,
      x: seashell.x + 2,
    }));

    const updatedSeashells = seashellUpdatedPos.filter((seashell) => {
      const seashellRight = seashell.x + seashell.width;
      const seashellBottom = seashell.y + seashell.height;
      const playerLeft = this.state.swimmerPos.x;
      const playerRight = this.state.swimmerPos.x + 40;
      const playerTop = this.state.swimmerPos.y;
      const playerBottom = this.state.swimmerPos.y + 40;

      const touchesPlayer =
        seashellRight >= playerLeft &&
        seashell.x <= playerRight &&
        seashellBottom >= playerTop &&
        seashell.y <= playerBottom;

      if (touchesPlayer) {
        if (seashell.cracked === true) {
          this.seashellsObtained += 1;
        }
        return false;
      }

      return seashell.x <= 450;
    });

    this.setState({
      seashells: updatedSeashells,
    });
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
      if (this.seashellsCracked <= 3) {
        this.seashellsCracked += 1;
      }
      if (this.questionsRight + this.questionsWrong <= this.maxQuestions) {
        this.questionsRight += 1;
      }
    } else {
      this.correct = false;
      if (this.questionsRight + this.questionsWrong <= this.maxQuestions) {
        this.questionsWrong += 1;
      }
    }
    this.setState({ userAnswer: '' });
    this.setQuestion();
    this.updateCoins();
  };

  render() {
    if (this.state.gameState === 'Swimming') {
      return (
        <View style={styles.container}>
          <Image
            source={Swimmer}
            style={[
              styles.swimmer,
              {
                left: this.state.swimmerPos.x,
                top: this.state.swimmerPos.y,
              },
            ]}
          />
          {this.state.seashells.map((seashell, index) => (
            <Image
              key={index}
              source={seashell.cracked === true ? CrackedSeashell : Seashell}
              style={[
                styles.shell,
                {
                  left: seashell.x,
                  top: seashell.y,
                  width: seashell.width,
                  height: seashell.height,
                },
              ]}
            />
          ))}
          <Text style={styles.text}>Seconds Remaining</Text>
          <Text style={styles.number}>{this.time}</Text>
          <Text style={styles.bottomText}>
            Seashells Obtained: {this.seashellsObtained}
          </Text>
          <Text style={[styles.bottomText, { marginTop: 20 }]}>
            Seashells Cracked: {this.seashellsCracked}
          </Text>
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
        </View>
      );
    } else if (this.state.gameState === 'Over') {
      return (
        <View style={[styles.container, { backgroundColor: 'black' }]}>
          <Text style={[styles.text, { color: 'white', fontSize: 18 }]}>
            Stats
          </Text>
          <Text style={[styles.text, { color: 'white' }]}>
            Seashells Obtained: {this.finalSeashellsObtained}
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
              this.setState({ gameState: 'Swimming' });
              this.gameLoop = setInterval(this.updatePositions, 16);
              this.lowerTime = setInterval(this.updateTime, 1000);
              this.createSeashells = setInterval(this.spawnSeashell, 5000);
              this.setQuestion();
            }}>
            <Text style={[styles.text, { color: 'white' }]}>Begin</Text>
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
    backgroundColor: '#5ca2f7',
  },
  swimmer: {
    width: 40,
    height: 40,
    position: 'absolute',
  },
  text: {
    fontSize: 15,
    fontWeight: 400,
    color: 'black',
  },
  number: {
    fontSize: 25,
    fontWeight: 600,
    color: 'black',
  },
  bottomText: {
    textAlign: 'center',
    fontSize: 30,
    fontWeight: 400,
    color: 'black',
    marginTop: 400,
    backgroundColor: '#f5e942',
  },
  shell: {
    position: 'absolute',
  },
});
