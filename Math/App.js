import { Component } from 'react';
import { createAppContainer, createSwitchNavigator } from 'react-navigation';
import firebase from 'firebase';
import { firebaseConfig } from './config';
import Login from './screens/Login';
import AerialArchery from './screens/AerialArchery';
import FruitFactory from './screens/FruitFactory';
import PickGame from './screens/PickGame';
import Portal from './screens/Portal';
import SeashellSpree from './screens/SeashellSpree';
import Leaderboard from './screens/Leaderboard';
import Stats from './screens/Stats';
import CaseOpening from './screens/CaseOpening';
import Inventory from './screens/Inventory';

if (!firebase.apps.length) {
  firebase.initializeApp(firebaseConfig);
} else {
  firebase.app();
}

export default class App extends Component {
  render() {
    return <AppContainer />;
  }
}

var AppNavigator = createSwitchNavigator({
  Login: Login,
  AerialArchery: AerialArchery,
  SeashellSpree: SeashellSpree,
  FruitFactory: FruitFactory,
  PickGame: PickGame,
  Portal: Portal,
  Leaderboard: Leaderboard,
  Stats: Stats,
  CaseOpening: CaseOpening,
  Inventory: Inventory
});

const AppContainer = createAppContainer(AppNavigator);
