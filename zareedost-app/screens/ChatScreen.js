import React, { useState, useRef } from 'react';
import {
  View, ScrollView, StyleSheet, KeyboardAvoidingView,
  Platform, TouchableOpacity,
} from 'react-native';
import { TextInput, Text, ActivityIndicator } from 'react-native-paper';
import axios from 'axios';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import C from '../constants/colors';

// Update this whenever your ngrok URL changes
const BACKEND_URL = 'https://equation-private-gradually.ngrok-free.dev';

const WELCOME_MSG = {
  role: 'ai',
  text: 'Assalam-o-Alaikum! 👋 I am ZareeExpert, your AI farming consultant.\n\nAsk me anything about crops (fasal), fertilizers (khad), pests, or market prices. I am here to help!',
};

const QUICK_PROMPTS = [
  'My wheat leaves are turning yellow',
  'Best time to sow cotton in Punjab?',
  'How much khad for rice per acre?',
  'Is rain good for my sugarcane?',
];

export default function ChatScreen() {
  const [messages, setMessages]   = useState([WELCOME_MSG]);
  const [input, setInput]         = useState('');
  const [isTyping, setIsTyping]   = useState(false);
  const scrollRef = useRef(null);

  const sendMessage = async (text) => {
    const msgText = (text || input).trim();
    if (!msgText) return;
    setMessages(prev => [...prev, { role: 'user', text: msgText }]);
    setInput('');
    setIsTyping(true);

    try {
      const res = await axios.post(
        `${BACKEND_URL}/api/v1/chat`,
        { message: msgText },
        { 
          timeout: 15000,
          headers: { 'ngrok-skip-browser-warning': 'true' }
        }
      );
      setMessages(prev => [...prev, { role: 'ai', text: res.data.reply }]);
    } catch (err) {
      setMessages(prev => [...prev, {
        role: 'ai',
        text: `System Error: ${err.message}\nIf this says "Network Error" or "502", your Ngrok tunnel is broken.`,
      }]);
    } finally {
      setIsTyping(false);
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 100);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      {/* Quick Prompts */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.quickBar}
        contentContainerStyle={styles.quickBarContent}
      >
        {QUICK_PROMPTS.map((q, i) => (
          <TouchableOpacity key={i} style={styles.quickChip} onPress={() => sendMessage(q)}>
            <Text style={styles.quickChipText}>{q}</Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* Chat Area */}
      <ScrollView
        style={styles.chatArea}
        ref={scrollRef}
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        contentContainerStyle={{ paddingVertical: 12 }}
      >
        {messages.map((m, i) => (
          <View key={i} style={[styles.row, m.role === 'user' ? styles.rowUser : styles.rowAi]}>
            {m.role === 'ai' && (
              <View style={styles.aiAvatar}>
                <MaterialCommunityIcons name="robot-excited" size={18} color="#fff" />
              </View>
            )}
            <View style={[styles.bubble, m.role === 'user' ? styles.bubbleUser : styles.bubbleAi]}>
              <Text style={m.role === 'user' ? styles.textUser : styles.textAi}>{m.text}</Text>
            </View>
          </View>
        ))}

        {isTyping && (
          <View style={[styles.row, styles.rowAi]}>
            <View style={styles.aiAvatar}>
              <MaterialCommunityIcons name="robot-excited" size={18} color="#fff" />
            </View>
            <View style={[styles.bubble, styles.bubbleAi, styles.typingBubble]}>
              <ActivityIndicator animating size="small" color={C.primary} />
              <Text style={[styles.textAi, { marginLeft: 8, fontSize: 12 }]}>ZareeExpert is thinking...</Text>
            </View>
          </View>
        )}
      </ScrollView>

      {/* Input Row */}
      <View style={styles.inputRow}>
        <TextInput
          mode="flat"
          style={styles.textInput}
          value={input}
          onChangeText={setInput}
          placeholder="Ask about crops, pests, fertilizers..."
          placeholderTextColor="#aaa"
          underlineColor="transparent"
          activeUnderlineColor="transparent"
          onSubmitEditing={() => sendMessage()}
          returnKeyType="send"
          multiline
        />
        <TouchableOpacity
          style={[styles.sendBtn, !input.trim() && { opacity: 0.4 }]}
          onPress={() => sendMessage()}
          disabled={!input.trim() || isTyping}
        >
          <MaterialCommunityIcons name="send" size={22} color="#fff" />
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },

  quickBar:        { maxHeight: 48, backgroundColor: '#fff', borderBottomWidth: 1, borderColor: '#eee' },
  quickBarContent: { paddingHorizontal: 12, paddingVertical: 8, gap: 8 },
  quickChip: {
    backgroundColor: '#E8F5E9', paddingHorizontal: 14, paddingVertical: 6,
    borderRadius: 20, borderWidth: 1, borderColor: '#C8E6C9',
  },
  quickChipText: { color: C.dark, fontSize: 12, fontWeight: '600' },

  chatArea: { flex: 1, paddingHorizontal: 12 },

  row:     { flexDirection: 'row', marginVertical: 4, alignItems: 'flex-end' },
  rowUser: { justifyContent: 'flex-end' },
  rowAi:   { justifyContent: 'flex-start' },

  aiAvatar: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: C.primary,
    justifyContent: 'center', alignItems: 'center',
    marginRight: 8,
  },

  bubble:     { maxWidth: '78%', padding: 12, borderRadius: 18 },
  bubbleUser: { backgroundColor: C.primary, borderBottomRightRadius: 4 },
  bubbleAi:   { backgroundColor: '#fff', borderBottomLeftRadius: 4, elevation: 1, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4 },
  typingBubble: { flexDirection: 'row', alignItems: 'center' },

  textUser: { color: '#fff', fontSize: 14, lineHeight: 20 },
  textAi:   { color: '#222', fontSize: 14, lineHeight: 20 },

  inputRow: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#fff', padding: 10,
    borderTopWidth: 1, borderColor: '#eee',
    gap: 8,
  },
  textInput: {
    flex: 1, backgroundColor: '#F5F5F5', borderRadius: 24,
    paddingHorizontal: 4, maxHeight: 100, fontSize: 14,
  },
  sendBtn: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: C.primary,
    justifyContent: 'center', alignItems: 'center',
  },
});
