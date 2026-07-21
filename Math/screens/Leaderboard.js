import React, { Component } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  ScrollView,
  Pressable,
} from 'react-native';
import firebase from 'firebase';

export default class Leaderboard extends Component {
  constructor(props) {
    super(props);
    this.state = {
      users: [],
      loading: true,
    };
  }

  componentDidMount() {
    this.fetchUsers();
  }

  fetchUsers() {
    const usersRef = firebase.database().ref('users');
    usersRef.once('value', (snapshot) => {
      const usersData = [];
      snapshot.forEach((childSnapshot) => {
        const user = childSnapshot.val();
        usersData.push({
          name: user.displayName,
          coins: user.coins,
        });
      });

      usersData.sort((a, b) => b.coins - a.coins);
      this.setState({ users: usersData, loading: false });
    });
  }

  render() {
    const { users, loading } = this.state;

    return (
      <ScrollView style={styles.scrollViewContainer}>
        <Text style={[styles.text, styles.title]}>MATHMASTER</Text>
        <Text style={styles.text}>Leaderboard</Text>
        {loading ? (
          <Text style={styles.text}>Loading...</Text>
        ) : (
          <FlatList
            data={users}
            keyExtractor={(item, index) => index.toString()}
            renderItem={({ item, index }) => (
              <View style={styles.userContainer}>
                <Text
                  style={
                    item.level < 5
                      ? styles.text
                      : item.level >= 5 && item.level <= 10
                      ? [styles.text, { color: '#f2bdf0' }]
                      : styles.text
                  }>
                  {index + 1}. {item.name} | {item.coins}
                </Text>
              </View>
            )}
          />
        )}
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
  text: {
    color: 'white',
    fontSize: 15,
    fontWeight: '300',
  },
  title: {
    fontSize: 40,
    fontWeight: '600',
    marginLeft: 0,
    marginTop: 0,
    color: 'white',
  },
  userContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '80%',
    marginVertical: 10,
  },
  button: {
    height: 40,
    width: 200,
    borderRadius: 20,
    backgroundColor: '#0ab2f5',
    marginTop: 50,
  },
});
