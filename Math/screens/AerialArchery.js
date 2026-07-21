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

import ArrowImage from '../images/Arrow.png';
import SpeedIcon from '../images/SpeedIcon.png';
import RechargeIcon from '../images/RechargeIcon.png';
import LuckIcon from '../images/LuckIcon.png';
import TitaniumSpeedIcon from '../images/TitaniumSpeedIcon.png';
import TitaniumRechargeIcon from '../images/TitaniumRechargeIcon.png';
import TitaniumLuckIcon from '../images/TitaniumLuckIcon.png';
import TargetImage from '../images/Target.png';

const cosmeticBundles = {
  default: {
    ChargedBow: require('../archeryCosmetics/Charged.png'),
    ReleasedBow: require('../archeryCosmetics/Released.png'),
    ReleasingBow: require('../archeryCosmetics/Releasing.png'),
  },
  red: {
    ChargedBow: require('../archeryCosmetics/RedCharged.png'),
    ReleasedBow: require('../archeryCosmetics/RedReleased.png'),
    ReleasingBow: require('../archeryCosmetics/RedReleasing.png'),
  },
  yellow: {
    ChargedBow: require('../archeryCosmetics/YellowCharged.png'),
    ReleasedBow: require('../archeryCosmetics/YellowReleased.png'),
    ReleasingBow: require('../archeryCosmetics/YellowReleasing.png'),
  },
  blue: {
    ChargedBow: require('../archeryCosmetics/BlueCharged.png'),
    ReleasedBow: require('../archeryCosmetics/BlueReleased.png'),
    ReleasingBow: require('../archeryCosmetics/BlueReleasing.png'),
  },
  gold: {
    ChargedBow: require('../archeryCosmetics/GoldCharged.png'),
    ReleasedBow: require('../archeryCosmetics/GoldReleased.png'),
    ReleasingBow: require('../archeryCosmetics/GoldReleasing.png'),
  },
  silver: {
    ChargedBow: require('../archeryCosmetics/SilverCharged.png'),
    ReleasedBow: require('../archeryCosmetics/SilverReleased.png'),
    ReleasingBow: require('../archeryCosmetics/SilverReleasing.png'),
  },
  aquatic: {
    ChargedBow: require('../archeryCosmetics/AquaticCharged.png'),
    ReleasedBow: require('../archeryCosmetics/AquaticReleased.png'),
    ReleasingBow: require('../archeryCosmetics/AquaticReleasing.png'),
  },
  cosmic: {
    ChargedBow: require('../archeryCosmetics/CosmicCharged.png'),
    ReleasedBow: require('../archeryCosmetics/CosmicReleased.png'),
    ReleasingBow: require('../archeryCosmetics/CosmicReleasing.png'),
  },
  rainbow: {
    ChargedBow: require('../archeryCosmetics/RainbowCharged.png'),
    ReleasedBow: require('../archeryCosmetics/RainbowReleased.png'),
    ReleasingBow: require('../archeryCosmetics/RainbowReleasing.png'),
  },
};

export default class AerialArchery extends Component {
  constructor(props) {
    super(props);
    this.state = {
      archerPos: { x: 260, y: 260 },
      targetPos: { x: 0, y: 260 },
      bullet: [],
      gameState: 'SelectingDifficulty',
      forgingUpgrade: '',
      succeeded: false,
      animation: 'ChargedBow',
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
      horizontalMovement: false,
      viewingTutorial: false,
      cosmeticBundle: '',
    };
    this.onCooldown = false;
    this.correct = false;
    this.moveBy = 8;
    this.bulletSpeed = 5;
    this.capacity = 10;
    this.successfulShots = 0;
    this.targetDirection = 'Up';
    this.deployCooldown = 2000;
    this.requiredSuccessfulShots = 6;
    this.level = 1;
    this.time = 35;
    this.finalLevel = 0;
    this.finalShotsHit = 0;
    this.speedUpgrade = 0;
    this.reloadUpgrade = 0;
    this.luckUpgrade = 0;
    this.strikes = 1;
    this.luck = 0.0;
    this.questionNumber = 0;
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
    clearInterval(this.checkState);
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
        this.setState({ cosmeticBundle: userData.selectedBundle });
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
      case ' ':
      case 'Space':
        this.deployBullet();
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
      archerPos: {
        ...prevState.archerPos,
        y: Math.max(prevState.archerPos.y - this.moveBy, 50),
      },
    }));
  };

  moveDown = () => {
    this.setState((prevState) => ({
      archerPos: {
        ...prevState.archerPos,
        y: Math.min(prevState.archerPos.y + this.moveBy, 450),
      },
    }));
  };

  moveLeft = () => {
    if (this.state.horizontalMovement) {
      this.setState((prevState) => ({
        archerPos: {
          ...prevState.archerPos,
          x: Math.max(prevState.archerPos.x - this.moveBy, 190),
        },
      }));
    }
  };

  moveRight = () => {
    if (this.state.horizontalMovement) {
      this.setState((prevState) => ({
        archerPos: {
          ...prevState.archerPos,
          x: Math.min(prevState.archerPos.x + this.moveBy, 260),
        },
      }));
    }
  };

  updateTime = () => {
    this.time = this.time - 1;
    if (this.time <= 0) {
      this.endGame();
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
    this.finalShotsHit += this.successfulShots;
    this.finalLevel = this.level;
    this.setState({
      archerPos: { x: 260, y: 260 },
      targetPos: { x: 0, y: 260 },
      bullet: [],
      gameState: 'Over',
      horizontalMovement: false,
      concept: '',
      concepts: [],
      question: '',
      answer: '',
      userAnswer: '',
    });
    this.onCooldown = false;
    this.moveBy = 8;
    this.bulletSpeed = 5;
    this.capacity = 10;
    this.successfulShots = 0;
    this.targetDirection = 'Up';
    this.deployCooldown = 2000;
    this.requiredSuccessfulShots = 6;
    this.level = 1;
    this.time = 35;
    this.speedUpgrade = 0;
    this.luckUpgrade = 0;
    this.rechargeSpeed = 0;
    this.luck = 0.0;
    this.questionNumber = 0;
    clearInterval(this.gameLoop);
    clearInterval(this.lowerTime);
    clearInterval(this.checkState);
  };

  restartGame = () => {
    this.finalShotsHit = 0;
    this.finalLevel = 0;
    this.gameLoop = setInterval(this.updatePositions, 16);
    this.lowerTime = setInterval(this.updateTime, 1000);
    this.checkState = setInterval(this.checkGameState, 16);
    this.setState({ gameState: 'SelectingDifficulty', succeeded: false });
  };

  deployBullet = () => {
    if (this.onCooldown || this.capacity < 1) return;

    const newBullet = {
      x: this.state.archerPos.x - 20,
      y: this.state.archerPos.y + 20,
      width: 25,
      height: 10,
    };
    this.setState((prevState) => ({
      bullet: [...prevState.bullet, newBullet],
    }));
    this.setState({ animation: 'ReleasingBow' });
    setTimeout(() => {
      this.setState({ animation: 'ReleasedBow' });
    }, 50);
    this.onCooldown = true;
    setTimeout(() => {
      this.onCooldown = false;
      this.setState({ animation: 'ChargedBow' });
    }, this.deployCooldown);
    this.capacity -= 1;
  };

  updatePositions = () => {
    if (this.state.targetPos.y === 50) {
      this.targetDirection = 'Down';
    } else if (this.state.targetPos.y === 450) {
      this.targetDirection = 'Up';
    }

    this.setState((prevState) => ({
      targetPos: {
        ...prevState.targetPos,
        y:
          this.targetDirection === 'Down'
            ? prevState.targetPos.y + 2
            : prevState.targetPos.y - 2,
      },
    }));

    const bulletUpdatedPos = this.state.bullet.map((bullet) => ({
      ...bullet,
      x: bullet.x - this.bulletSpeed,
    }));

    const updatedBullet = bulletUpdatedPos.filter((bullet) => {
      const bulletRight = bullet.x + bullet.width;
      const bulletBottom = bullet.y + bullet.height;
      const targetLeft = this.state.targetPos.x;
      const targetRight = this.state.targetPos.x + 10;
      const targetTop = this.state.targetPos.y;
      const targetBottom = this.state.targetPos.y + 30;

      const hitsTarget =
        bulletRight >= targetLeft &&
        bullet.x <= targetRight &&
        bulletBottom >= targetTop &&
        bullet.y <= targetBottom;

      if (hitsTarget) {
        // If bullet hits the target, count as successful shot
        this.successfulShots += 1;

        // Apply luck upgrade for extra points
        const doublePointsChance = Math.floor(Math.random() * 100) + 1;
        if (doublePointsChance / 100 < this.luck) {
          if (this.luckUpgrade === 4) {
            this.successfulShots += 2; // 3 points total for level 4 luck upgrade
          } else {
            this.successfulShots += 1; // 2 points total for other luck levels
          }
        }

        // Apply recharge upgrade
        if (this.reloadUpgrade === 4) {
          const roll = Math.floor(Math.random() * 3) + 1;
          if (roll === 1) {
            this.capacity += 1;
          }
        }
        return false;
      }

      return bulletRight >= targetLeft;
    });

    this.setState({
      bullet: updatedBullet,
    });
  };

  advanceLevel = () => {
    if (this.level === 5) {
      this.setState({ succeeded: true });
      this.endGame();
    } else {
      clearInterval(this.gameLoop);
      clearInterval(this.lowerTime);
      clearInterval(this.checkState);
      this.level += 1;
      this.setState({
        archerPos: { x: 260, y: 260 },
        targetPos: { x: 0, y: 260 },
        bullet: [],
        gameState: 'SelectingUpgrade',
      });

      this.onCooldown = false;
      this.capacity = 10;
      this.successfulShots = 0;
      this.targetDirection = 'Up';
      if (this.level === 2) {
        this.time = 31;
      } else if (this.level === 3) {
        this.requiredSuccessfulShots = 7;
        this.time = 28;
      } else if (this.level === 4) {
        this.time = 24;
      } else if (this.level === 5) {
        this.requiredSuccessfulShots = 8;
        this.time = 21;
      }
    }
  };

  checkGameState = () => {
    if (
      this.capacity + this.successfulShots < this.requiredSuccessfulShots &&
      this.state.bullet.length === 0
    ) {
      this.endGame();
    } else if (this.successfulShots >= this.requiredSuccessfulShots) {
      this.finalShotsHit += this.successfulShots;
      this.finalLevel += 1;
      this.advanceLevel();
    }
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

  upgradeAbilities = () => {
    if (this.state.forgingUpgrade === 'Luck') {
      this.luckUpgrade += 1;
    } else if (this.state.forgingUpgrade === 'Speed') {
      this.speedUpgrade += 1;
    } else if (this.state.forgingUpgrade === 'Recharge') {
      this.rechargeUpgrade += 1;
    }
    if (this.speedUpgrade < 4) {
      this.moveBy += 1;
    } else if (this.speedUpgrade === 4) {
      this.setState({ horizontalMovement: true });
    }
    if (this.luckUpgrade < 4) {
      this.luck += 0.05;
    }
    if (this.reloadUpgrade < 4) {
      this.deployCooldown = 2000 - 400 * this.reloadUpgrade;
    }
  };

  check = () => {
    let isCorrect = false;

    if (this.state.userAnswer === '') {
      if (this.questionsRight + this.questionsWrong < 15) {
        this.questionsWrong += 1;
      }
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

    // Update question counts
    if (isCorrect) {
      this.correct = true;
      if (this.questionsRight + this.questionsWrong < this.maxQuestions) {
        this.questionsRight += 1;
      }
    } else {
      this.correct = false;
      if (this.strikes > 0) {
        this.strikes -= 1;
      }
      if (this.questionsRight + this.questionsWrong < this.maxQuestions) {
        this.questionsWrong += 1;
      }
    }

    // Update state and manage game progression
    this.setState({ userAnswer: '' });
    this.questionNumber += 1;

    if (this.questionNumber === 5) {
      if (this.strikes >= 0) {
        this.upgradeAbilities();
      }
      this.gameLoop = setInterval(this.updatePositions, 16);
      this.lowerTime = setInterval(this.updateTime, 1000);
      this.checkState = setInterval(this.checkGameState, 16);
      this.setState({ gameState: 'Archery' });
      this.questionNumber = 0;
    } else {
      this.setQuestion();
    }
  };

  render() {
    const { cosmeticBundle } = this.state;
    if (this.state.gameState === 'Archery') {
      return (
        <View style={styles.container}>
          <Image
            source={
              animation === 'ChargedBow'
                ? cosmeticBundles[cosmeticBundle].ChargedBow
                : animation === 'ReleasingBow'
                ? cosmeticBundles[cosmeticBundle].ReleasingBow
                : cosmeticBundles[cosmeticBundle].ReleasedBow
            }
            style={[
              styles.archer,
              { left: this.state.archerPos.x, top: this.state.archerPos.y },
            ]}
          />
          <Image
            source={TargetImage}
            style={[
              styles.target,
              { left: this.state.targetPos.x, top: this.state.targetPos.y },
            ]}
          />
          {this.state.bullet.map((bullet, index) => (
            <Image
              key={index}
              source={ArrowImage}
              style={[
                styles.bullet,
                {
                  left: bullet.x,
                  top: bullet.y,
                  width: bullet.width,
                  height: bullet.height,
                },
              ]}
            />
          ))}
          <Text style={styles.text}>Seconds Remaining</Text>
          <Text style={styles.number}>{this.time}</Text>
          <Text style={styles.bottomText}>Level {this.level}</Text>
          <Text style={[styles.number, { fontWeight: 400, fontSize: 20 }]}>
            {this.successfulShots}/{this.requiredSuccessfulShots} points
            required | {this.capacity} arrows left
          </Text>
        </View>
      );
    } else if (this.state.gameState === 'Over') {
      return (
        <View style={[styles.container, { backgroundColor: 'black' }]}>
          <Text style={[styles.number, { color: 'white' }]}>
            {!this.state.succeeded ? 'Game Over!' : 'Game Completed!'}
          </Text>
          <Text style={[styles.text, { color: 'white', fontSize: 18 }]}>
            Stats
          </Text>
          <Text style={[styles.text, { color: 'white' }]}>
            Level: {this.finalLevel}
          </Text>
          <Text style={[styles.text, { color: 'white' }]}>
            Shots Hit: {this.finalShotsHit}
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
    } else if (this.state.gameState === 'SelectingUpgrade') {
      return (
        <View style={[styles.container, { backgroundColor: 'black' }]}>
          <Text style={[styles.text, { color: 'white', fontSize: 18 }]}>
            You've advanced to Level {this.level}!
          </Text>
          <Text style={[styles.number, { color: 'white' }]}>
            Forge an upgrade.
          </Text>

          <View style={styles.upgradeItem}>
            <Pressable
              onPress={() => {
                this.setState({ forgingUpgrade: 'Speed', gameState: 'Quiz' });
                this.setQuestion();
              }}>
              <Image
                source={this.speedUpgrade === 4 ? TitaniumSpeedIcon : SpeedIcon}
                style={{ width: 50, height: 50 }}
              />
            </Pressable>
            <Text style={[styles.text, { color: 'white' }]}>
              Swift - Level {this.speedUpgrade + 1}
            </Text>
            <Text style={[styles.text, { color: 'white', fontSize: 12 }]}>
              You will move faster. The titanium forge unlocks horizontal
              movement.
            </Text>
            <Text style={[styles.text, { color: 'white' }]}>
              {this.speedUpgrade < 4
                ? `Default vs Upgraded Speed: 5 -> ${this.moveBy + 1} seconds`
                : 'Horizontal Boundaries (in x): 190-260'}
            </Text>
          </View>
          <View style={styles.upgradeItem}>
            <Pressable
              onPress={() => {
                this.setState({
                  forgingUpgrade: 'Recharge',
                  gameState: 'Quiz',
                });
                this.setQuestion();
              }}>
              <Image
                source={
                  this.bulletSpeedUpgrade === 4
                    ? TitaniumRechargeIcon
                    : RechargeIcon
                }
                style={{ width: 50, height: 50 }}
              />
            </Pressable>
            <Text style={[styles.text, { color: 'white' }]}>
              Recharge - Level {this.reloadUpgrade + 1}
            </Text>
            <Text style={[styles.text, { color: 'white', fontSize: 12 }]}>
              You can shoot faster. The titanium forge unlocks the chance to
              regain an arrow after hitting the target.
            </Text>
            <Text style={[styles.text, { color: 'white' }]}>
              {this.reloadUpgrade < 4
                ? `Default vs Upgraded Cooldown: 2 seconds -> ${
                    2 - 0.4 * this.reloadUpgrade
                  } seconds`
                : 'Chance of Arrow Refund: 1/3'}
            </Text>
          </View>
          <View style={styles.upgradeItem}>
            <Pressable
              onPress={() => {
                this.setState({
                  forgingUpgrade: 'Luck',
                  gameState: 'Quiz',
                });
                this.quiz();
              }}>
              <Image
                source={this.reloadUpgrade === 4 ? TitaniumLuckIcon : LuckIcon}
                style={{ width: 50, height: 50 }}
              />
            </Pressable>
            <Text style={[styles.text, { color: 'white' }]}>
              Luck - Level {this.luckUpgrade + 1}
            </Text>
            <Text style={[styles.text, { color: 'white', fontSize: 12 }]}>
              Shots have a chance to grant 2 points. The titanium forge unlocks
              the chance to get 3 points from a shot.
            </Text>
            <Text style={[styles.text, { color: 'white' }]}>
              {this.luckUpgrade < 4
                ? `Upgraded Chance to Double Points: ${this.luck * 100 + 5}%`
                : 'Points Rewarded from Luck: 2 -> 3'}
            </Text>
          </View>
        </View>
      );
    } else if (this.state.gameState === 'Quiz') {
      return (
        <View style={[styles.container, { backgroundColor: 'black' }]}>
          <Text style={[styles.text, { color: 'white', fontSize: 18 }]}>
            {this.state.question}
          </Text>
          <TextInput
            placeholder={'Answer Here'}
            autoFocus={true}
            onChangeText={(text) => this.setState({ userAnswer: text })}
            value={this.state.userAnswer}
          />
          <Pressable onPress={this.check}>
            <Text style={[styles.text, { color: 'white', fontSize: 15 }]}>
              'Submit Answer'
            </Text>
          </Pressable>
          <Text style={[styles.text, { color: 'white', fontSize: 18 }]}>
            {this.strikes + 1} strikes remaining
          </Text>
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
    } else if (this.state.gameState === 'SelectingDifficulty') {
      return (
        <View style={[styles.container, { backgroundColor: 'black' }]}>
          <Text style={[styles.text, { color: 'white', fontSize: 18 }]}>
            Select the concepts you would like to practice.
          </Text>
          <Text style={[styles.text, { color: 'white', fontSize: 18 }]}>
            Concepts Selected: {this.state.concepts.join(', ')}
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
              this.setState({ gameState: 'Archery' });
              this.gameLoop = setInterval(this.updatePositions, 16);
              this.lowerTime = setInterval(this.updateTime, 1000);
              this.checkState = setInterval(this.checkGameState, 16);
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
    backgroundColor: '#85c4ff',
  },
  archer: {
    width: 60,
    height: 60,
    position: 'absolute',
  },
  target: {
    width: 10,
    height: 30,
    borderRadius: 20,
    backgroundColor: 'red',
    position: 'absolute',
  },
  bullet: {
    width: 40,
    height: 20,
    borderRadius: 40,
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
    marginTop: 450,
    backgroundColor: '#f5e942',
  },
  upgradeItem: {
    alignItems: 'center',
    marginHorizontal: 10,
  },
});
