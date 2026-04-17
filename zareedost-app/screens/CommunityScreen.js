import React, { useEffect, useState } from 'react';
import { StyleSheet, View, FlatList, TouchableOpacity, Modal, KeyboardAvoidingView, Platform } from 'react-native';
import { Text, TextInput, ActivityIndicator } from 'react-native-paper';
import { supabase } from '../lib/supabase';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';

const CROP_COLORS = ['#1B5E20','#2E7D32','#388E3C','#43A047','#E65100','#BF360C','#4A148C','#0D47A1'];

function getColor(str) {
  let h = 0;
  for (let i = 0; i < str?.length; i++) h = str.charCodeAt(i) + ((h << 5) - h);
  return CROP_COLORS[Math.abs(h) % CROP_COLORS.length];
}

function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 60)   return 'just now';
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400)return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function CommunityScreen() {
  const [posts, setPosts]             = useState([]);
  const [loading, setLoading]         = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [submitting, setSubmitting]   = useState(false);
  const [cropType, setCropType]       = useState('');
  const [question, setQuestion]       = useState('');

  useEffect(() => { fetchPosts(); }, []);

  async function fetchPosts() {
    setLoading(true);
    const { data } = await supabase.from('community_posts').select('*').order('created_at', { ascending: false });
    if (data) setPosts(data);
    setLoading(false);
  }

  async function handleAddPost() {
    if (!cropType.trim() || !question.trim()) return alert('Please fill all fields');
    setSubmitting(true);

    // Get the current logged-in user's ID
    const { data: { user } } = await supabase.auth.getUser();

    const { error } = await supabase
      .from('community_posts')
      .insert([{
        crop_type: cropType.trim(),
        question:  question.trim(),
        user_id:   user.id,   // Tag post with the farmer's auth ID
      }]);

    setSubmitting(false);
    if (error) {
      console.error('Post Error:', error.message);
      alert('Could not post: ' + error.message);
    } else {
      setModalVisible(false);
      setCropType('');
      setQuestion('');
      fetchPosts();
    }
  }


  const renderPost = ({ item, index }) => {
    const color = getColor(item.crop_type);
    return (
      <View style={styles.postCard}>
        <View style={styles.postLeft}>
          <View style={[styles.avatar, { backgroundColor: color }]}>
            <Text style={styles.avatarText}>{item.crop_type?.[0]?.toUpperCase() || '?'}</Text>
          </View>
          <View style={styles.avatarLine} />
        </View>
        <View style={styles.postBody}>
          <View style={styles.postHeader}>
            <View style={[styles.cropBadge, { backgroundColor: color + '22', borderColor: color + '55' }]}>
              <MaterialCommunityIcons name="sprout" size={11} color={color} />
              <Text style={[styles.cropBadgeText, { color }]}> {item.crop_type}</Text>
            </View>
            <Text style={styles.postTime}>{timeAgo(item.created_at)}</Text>
          </View>
          <Text style={styles.postQuestion}>{item.question}</Text>
          <TouchableOpacity style={styles.replyBtn}>
            <MaterialCommunityIcons name="reply-outline" size={14} color="#888" />
            <Text style={styles.replyText}> Reply</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      {/* Header strip */}
      <View style={styles.headerStrip}>
        <MaterialCommunityIcons name="forum-outline" size={18} color="#fff" />
        <Text style={styles.headerText}> Farmer Community Feed</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator animating color="#2E7D32" size="large" />
          <Text style={styles.loadingText}>Loading posts...</Text>
        </View>
      ) : posts.length === 0 ? (
        <View style={styles.center}>
          <MaterialCommunityIcons name="chat-question-outline" size={60} color="#ccc" />
          <Text style={styles.emptyText}>No posts yet.</Text>
          <Text style={styles.emptySub}>Be the first to ask the community!</Text>
        </View>
      ) : (
        <FlatList
          data={posts}
          renderItem={renderPost}
          keyExtractor={item => item.id.toString()}
          onRefresh={fetchPosts}
          refreshing={loading}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        />
      )}

      {/* FAB */}
      <TouchableOpacity style={styles.fab} onPress={() => setModalVisible(true)}>
        <MaterialCommunityIcons name="plus" size={26} color="#fff" />
      </TouchableOpacity>

      {/* Add Post Modal */}
      <Modal visible={modalVisible} transparent animationType="slide" onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={styles.modalTitle}>Ask the Community</Text>
            <Text style={styles.modalSub}>Share your crop issue with thousands of farmers</Text>

            <TextInput
              label="Crop Name (e.g. Wheat, Rice)"
              value={cropType}
              onChangeText={setCropType}
              mode="outlined"
              outlineColor="#ddd"
              activeOutlineColor="#2E7D32"
              style={styles.input}
              left={<TextInput.Icon icon="sprout" color="#2E7D32" />}
            />
            <TextInput
              label="Describe your issue..."
              value={question}
              onChangeText={setQuestion}
              multiline
              numberOfLines={4}
              mode="outlined"
              outlineColor="#ddd"
              activeOutlineColor="#2E7D32"
              style={[styles.input, { minHeight: 100 }]}
              left={<TextInput.Icon icon="help-circle-outline" color="#2E7D32" />}
            />

            <View style={styles.modalActions}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setModalVisible(false)}>
                <Text style={styles.cancelText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.submitBtn} onPress={handleAddPost} disabled={submitting}>
                {submitting
                  ? <ActivityIndicator animating color="#fff" size="small" />
                  : <><MaterialCommunityIcons name="send" size={16} color="#fff" /><Text style={styles.submitText}> Post Issue</Text></>
                }
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container:    { flex: 1, backgroundColor: '#F9FAF9' },
  headerStrip:  { backgroundColor: '#1B5E20', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  headerText:   { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  center:       { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  loadingText:  { color: '#888', marginTop: 12 },
  emptyText:    { fontSize: 18, fontWeight: 'bold', color: '#555', marginTop: 16 },
  emptySub:     { color: '#aaa', marginTop: 6 },

  postCard: { flexDirection: 'row', marginBottom: 16 },
  postLeft: { alignItems: 'center', marginRight: 12, width: 40 },
  avatar:   { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  avatarText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  avatarLine: { flex: 1, width: 2, backgroundColor: '#eee', marginTop: 6 },

  postBody:   { flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 14, elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6 },
  postHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  cropBadge:  { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20, borderWidth: 1 },
  cropBadgeText: { fontSize: 12, fontWeight: '700' },
  postTime:   { fontSize: 11, color: '#aaa' },
  postQuestion: { fontSize: 14, color: '#333', lineHeight: 21, marginBottom: 10 },
  replyBtn:   { flexDirection: 'row', alignItems: 'center' },
  replyText:  { fontSize: 12, color: '#888' },

  fab: {
    position: 'absolute', bottom: 24, right: 20,
    width: 56, height: 56, borderRadius: 28,
    backgroundColor: '#2E7D32',
    justifyContent: 'center', alignItems: 'center',
    elevation: 8, shadowColor: '#2E7D32', shadowOpacity: 0.4, shadowRadius: 12,
  },

  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  modalSheet:   { backgroundColor: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 24, paddingBottom: 36 },
  modalHandle:  { width: 40, height: 4, backgroundColor: '#ddd', borderRadius: 2, alignSelf: 'center', marginBottom: 20 },
  modalTitle:   { fontSize: 20, fontWeight: 'bold', color: '#111', marginBottom: 4 },
  modalSub:     { color: '#888', fontSize: 13, marginBottom: 20 },
  input:        { backgroundColor: '#fff', marginBottom: 12 },
  modalActions: { flexDirection: 'row', gap: 12, marginTop: 8 },
  cancelBtn:    { flex: 1, padding: 14, borderRadius: 14, borderWidth: 1, borderColor: '#ddd', alignItems: 'center' },
  cancelText:   { color: '#555', fontWeight: '600' },
  submitBtn:    { flex: 2, backgroundColor: '#2E7D32', padding: 14, borderRadius: 14, flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  submitText:   { color: '#fff', fontWeight: 'bold', fontSize: 15 },
});
