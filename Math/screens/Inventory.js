import React, { Component } from 'react';
import { View, Text, Pressable, StyleSheet, FlatList } from 'react-native';
import firebase from 'firebase';

export default class Inventory extends Component {
  constructor(props) {
    super(props);
    this.state = {
      cosmetics: [],
      selected: ''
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
        this.setState({ cosmetics: userData.cosmetics, selected: userData.selectedBundle });
      });
    }
  };

  selectCosmetic = (cosmetic) => {
    const user = firebase.auth().currentUser;
    if (user) {
      const uid = user.uid;
      const usersRef = firebase.database().ref('users').child(uid);

      usersRef.update({
        selectedBundle: cosmetic
      });
      this.setState({ selected: cosmetic });
    }
  }

  reset = () => {
    const user = firebase.auth().currentUser;
    if (user) {
      const uid = user.uid;
      const usersRef = firebase.database().ref('users').child(uid);

      usersRef.update({
        selectedBundle: 'Default'
      });
      this.setState({ selected: '' });
    }
  }

  renderCosmeticItem = ({ item }) => (
    <Pressable
      onPress={() => this.selectCosmetic(item)}
      style={[
        styles.cosmeticItem,
        { backgroundColor: this.state.selected === item ? '#0ab2f5' : 'transparent' }
      ]}
    >
      <Text style={styles.text}>{item}</Text>
    </Pressable>
  );

  render() {
    return (
      <View style={styles.container}>
        <Text style={[styles.text, styles.title]}>MATHMASTER</Text>
        <Text style={styles.text}>Select a bundle, giving you cosmetics for core minigames (ex: Aerial Archery bow skins). They can be obtained via lucky boxes.</Text>
        <FlatList
          data={this.state.cosmetics}
          renderItem={this.renderCosmeticItem}
          keyExtractor={(item) => item}
          style={styles.list}
        />
        <Pressable
          style={styles.button}
          onPress={() => this.reset()}
        >
          <Text style={styles.text}>Set to Default</Text>
        </Pressable>
        <Pressable
          style={styles.button}
          onPress={() => this.props.navigation.navigate('Portal')}
        >
          <Text style={[styles.text, { fontWeight: '300' }]}>
            Return to Portal
          </Text>
        </Pressable>
      </View>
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
  title: {
    fontSize: 40,
    fontWeight: '600',
    marginLeft: 0,
    marginTop: 0,
  },
  button: {
    height: 40,
    width: 200,
    borderRadius: 20,
    backgroundColor: '#0ab2f5',
    marginTop: 50,
  },
  list: {
    width: '100%',
    paddingHorizontal: 10,
  },
  cosmeticItem: {
    padding: 10,
    marginVertical: 5,
    borderRadius: 10,
  },
});