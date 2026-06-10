import React, { useEffect, useState } from 'react';
import {
  StyleSheet, View, FlatList, TouchableOpacity,
  Modal, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Text, TextInput, ActivityIndicator } from 'react-native-paper';
import { supabase } from '../lib/supabase';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import { useLanguage } from '../context/LanguageContext';

const CROP_COLORS = ['#1B5E20','#2E7D32','#388E3C','#43A047','#E65100','#BF360C','#4A148C','#0D47A1'];

function getColor(str) {
  let h = 0;
  for (let i = 0; i < str?.length; i++) h = str.charCodeAt(i) + ((h << 5) - h);
  return CROP_COLORS[Math.abs(h) % CROP_COLORS.length];
}

function timeAgo(dateStr) {
  const diff = (Date.now() - new Date(dateStr)) / 1000;
  if (diff < 60)    return 'just now';
  if (diff < 3600)  return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export default function CommunityScreen() {
  const { t, isRTL } = useLanguage();
  const [posts, setPosts]               = useState([]);
  const [loading, setLoading]           = useState(true);

  // New post modal
  const [postModal, setPostModal]       = useState(false);
  const [submitting, setSubmitting]     = useState(false);
  const [cropType, setCropType]         = useState('');
  const [question, setQuestion]         = useState('');

  // Reply modal
  const [replyModal, setReplyModal]     = useState(false);
  const [activePost, setActivePost]     = useState(null);
  const [replies, setReplies]           = useState([]);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [replyText, setReplyText]       = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  useEffect(() => { fetchPosts(); }, []);

  async function fetchPosts() {
    setLoading(true);
    const { data } = await supabase
      .from('community_posts')
      .select('*')
      .order('created_at', { ascending: false });
    if (data) setPosts(data);
    setLoading(false);
  }

  async function handleAddPost() {
    if (!cropType.trim() || !question.trim()) return alert('Please fill all fields');
    setSubmitting(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { error } = await supabase
      .from('community_posts')
      .insert([{ crop_type: cropType.trim(), question: question.trim(), user_id: user.id }]);
    setSubmitting(false);
    if (error) {
      alert('Could not post: ' + error.message);
    } else {
      setPostModal(false);
      setCropType('');
      setQuestion('');
      fetchPosts();
    }
  }

  async function openReplies(post) {
    setActivePost(post);
    setReplyText('');
    setReplyModal(true);
    setLoadingReplies(true);
    const { data, error } = await supabase
      .from('community_replies')
      .select('*')
      .eq('post_id', post.id)
      .order('created_at', { ascending: true });
    if (data) setReplies(data);
    if (error) console.error('Fetch replies error:', error.message);
    setLoadingReplies(false);
  }

  async function handleSendReply() {
    if (!replyText.trim()) return;
    setSendingReply(true);
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase
      .from('community_replies')
      .insert([{
        post_id: activePost.id,
        reply:   replyText.trim(),
        user_id: user.id,
      }])
      .select()
      .single();
    setSendingReply(false);
    if (error) {
      alert('Could not send reply: ' + error.message);
    } else {
      setReplies(prev => [...prev, data]);
      setReplyText('');
    }
  }

  const renderPost = ({ item }) => {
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
          <View style={[styles.postHeader, isRTL && { flexDirection: 'row-reverse' }]}>
            <View style={[styles.cropBadge, { backgroundColor: color + '22', borderColor: color + '55' }, isRTL && { flexDirection: 'row-reverse' }]}>
              <MaterialCommunityIcons name="sprout" size={11} color={color} />
              <Text style={[styles.cropBadgeText, { color }, isRTL ? { marginRight: 4 } : { marginLeft: 4 }]}>{item.crop_type}</Text>
            </View>
            <Text style={styles.postTime}>{timeAgo(item.created_at)}</Text>
          </View>
          <Text style={[styles.postQuestion, isRTL && { textAlign: 'right', fontFamily: undefined }]}>{item.question}</Text>

          <TouchableOpacity style={[styles.replyBtn, isRTL && { flexDirection: 'row-reverse', alignSelf: 'flex-end' }]} onPress={() => openReplies(item)}>
            <MaterialCommunityIcons name={isRTL ? "reply-outline" : "reply-outline"} size={15} color="#2E7D32" style={isRTL ? { transform: [{ scaleX: -1 }] } : {}} />
            <Text style={[styles.replyText, isRTL ? { marginRight: 4 } : { marginLeft: 4 }]}>{t('reply')}</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderReply = ({ item }) => (
    <View style={[styles.replyItem, isRTL && { flexDirection: 'row-reverse' }]}>
      <View style={[styles.replyAvatar, isRTL ? { marginLeft: 10, marginRight: 0 } : { marginRight: 10 }]}>
        <MaterialCommunityIcons name="account" size={16} color="#fff" />
      </View>
      <View style={styles.replyBubble}>
        <Text style={[styles.replyContent, isRTL && { textAlign: 'right', fontFamily: undefined }]}>{item.reply}</Text>
        <Text style={[styles.replyTime, isRTL && { textAlign: 'right' }]}>{timeAgo(item.created_at)}</Text>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={[styles.headerStrip, isRTL && { flexDirection: 'row-reverse' }]}>
        <MaterialCommunityIcons name="forum-outline" size={18} color="#fff" />
        <Text style={[styles.headerText, isRTL ? { marginRight: 8 } : { marginLeft: 8 }]}>{t('farmerFeed')}</Text>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator animating color="#2E7D32" size="large" />
          <Text style={styles.loadingText}>{t('loading')}</Text>
        </View>
      ) : posts.length === 0 ? (
        <View style={styles.center}>
          <MaterialCommunityIcons name="chat-question-outline" size={60} color="#ccc" />
          <Text style={styles.emptyText}>{t('noPosts')}</Text>
          <Text style={styles.emptySub}>{t('firstToPost')}</Text>
        </View>
      ) : (
        <FlatList
          data={posts}
          renderItem={renderPost}
          keyExtractor={item => String(item.id)}
          onRefresh={fetchPosts}
          refreshing={loading}
          contentContainerStyle={{ padding: 16, paddingBottom: 100 }}
        />
      )}

      <TouchableOpacity style={styles.fab} onPress={() => setPostModal(true)}>
        <MaterialCommunityIcons name="plus" size={26} color="#fff" />
      </TouchableOpacity>

      {/* ── New Post Modal ── */}
      <Modal visible={postModal} transparent animationType="slide" onRequestClose={() => setPostModal(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <Text style={[styles.modalTitle, isRTL && { textAlign: 'right', fontFamily: undefined }]}>{t('askCommunity')}</Text>
            <Text style={[styles.modalSub, isRTL && { textAlign: 'right', fontFamily: undefined }]}>{t('shareCropIssue')}</Text>

            <TextInput
              label={t('cropNameLabel')}
              value={cropType}
              onChangeText={setCropType}
              mode="outlined"
              outlineColor="#ddd"
              activeOutlineColor="#2E7D32"
              style={[styles.input, isRTL && { textAlign: 'right' }]}
              left={!isRTL ? <TextInput.Icon icon="sprout" color="#2E7D32" /> : null}
              right={isRTL ? <TextInput.Icon icon="sprout" color="#2E7D32" /> : null}
            />
            <TextInput
              label={t('describeIssue')}
              value={question}
              onChangeText={setQuestion}
              multiline
              numberOfLines={4}
              mode="outlined"
              outlineColor="#ddd"
              activeOutlineColor="#2E7D32"
              style={[styles.input, { minHeight: 100 }, isRTL && { textAlign: 'right' }]}
              left={!isRTL ? <TextInput.Icon icon="help-circle-outline" color="#2E7D32" /> : null}
              right={isRTL ? <TextInput.Icon icon="help-circle-outline" color="#2E7D32" /> : null}
            />

            <View style={[styles.modalActions, isRTL && { flexDirection: 'row-reverse' }]}>
              <TouchableOpacity style={styles.cancelBtn} onPress={() => setPostModal(false)}>
                <Text style={styles.cancelText}>{t('cancel')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.submitBtn, isRTL && { flexDirection: 'row-reverse' }]} onPress={handleAddPost} disabled={submitting}>
                {submitting
                  ? <ActivityIndicator animating color="#fff" size="small" />
                  : <><MaterialCommunityIcons name={isRTL ? "send" : "send"} size={16} color="#fff" style={isRTL ? { transform: [{ scaleX: -1 }] } : {}} /><Text style={[styles.submitText, isRTL ? { marginRight: 6 } : { marginLeft: 6 }]}>{t('postIssue')}</Text></>
                }
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── Reply Modal ── */}
      <Modal visible={replyModal} transparent animationType="slide" onRequestClose={() => setReplyModal(false)}>
        <KeyboardAvoidingView style={styles.modalOverlay} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <View style={[styles.modalSheet, { paddingBottom: Platform.OS === 'ios' ? 40 : 24, maxHeight: '85%' }]}>
            <View style={styles.modalHandle} />

            {activePost && (
              <View style={styles.replyPostSummary}>
                <View style={[styles.summaryBadge, { backgroundColor: getColor(activePost.crop_type) }, isRTL && { alignSelf: 'flex-end' }]}>
                  <Text style={styles.summaryBadgeText}>{activePost.crop_type}</Text>
                </View>
                <Text style={[styles.summaryQuestion, isRTL && { textAlign: 'right', fontFamily: undefined }]} numberOfLines={2}>{activePost.question}</Text>
              </View>
            )}

            <Text style={[styles.replyModalTitle, isRTL && { textAlign: 'right' }]}>
              <MaterialCommunityIcons name="comment-multiple-outline" size={16} color="#2E7D32" /> {t('replies')}
            </Text>

            {loadingReplies ? (
              <View style={styles.replyLoading}>
                <ActivityIndicator animating color="#2E7D32" />
              </View>
            ) : replies.length === 0 ? (
              <View style={styles.replyLoading}>
                <MaterialCommunityIcons name="comment-off-outline" size={36} color="#ddd" />
                <Text style={[styles.noRepliesText, isRTL && { textAlign: 'right', fontFamily: undefined }]}>{t('noReplies')}</Text>
              </View>
            ) : (
              <FlatList
                data={replies}
                renderItem={renderReply}
                keyExtractor={item => String(item.id)}
                style={{ maxHeight: 280 }}
                contentContainerStyle={{ paddingVertical: 8 }}
              />
            )}

            <View style={[styles.replyInputRow, isRTL && { flexDirection: 'row-reverse' }]}>
              <TextInput
                placeholder={t('writeReply')}
                value={replyText}
                onChangeText={setReplyText}
                mode="outlined"
                outlineColor="#ddd"
                activeOutlineColor="#2E7D32"
                style={[styles.replyInput, isRTL && { textAlign: 'right' }]}
                dense
              />
              <TouchableOpacity
                style={[styles.sendBtn, (!replyText.trim() || sendingReply) && styles.sendBtnDisabled]}
                onPress={handleSendReply}
                disabled={!replyText.trim() || sendingReply}
              >
                {sendingReply
                  ? <ActivityIndicator animating color="#fff" size="small" />
                  : <MaterialCommunityIcons name="send" size={20} color="#fff" style={isRTL ? { transform: [{ scaleX: -1 }] } : {}} />
                }
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={styles.closeReplyBtn} onPress={() => setReplyModal(false)}>
              <Text style={styles.closeReplyText}>{t('close')}</Text>
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container:   { flex: 1, backgroundColor: '#F9FAF9' },
  headerStrip: { backgroundColor: '#1B5E20', flexDirection: 'row', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  headerText:  { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  center:      { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 30 },
  loadingText: { color: '#888', marginTop: 12 },
  emptyText:   { fontSize: 18, fontWeight: 'bold', color: '#555', marginTop: 16 },
  emptySub:    { color: '#aaa', marginTop: 6 },

  postCard:     { flexDirection: 'row', marginBottom: 16 },
  postLeft:     { alignItems: 'center', marginRight: 12, width: 40 },
  avatar:       { width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center' },
  avatarText:   { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  avatarLine:   { flex: 1, width: 2, backgroundColor: '#eee', marginTop: 6 },
  postBody:     { flex: 1, backgroundColor: '#fff', borderRadius: 16, padding: 14, elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 6 },
  postHeader:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 },
  cropBadge:    { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20, borderWidth: 1 },
  cropBadgeText:{ fontSize: 12, fontWeight: '700' },
  postTime:     { fontSize: 11, color: '#aaa' },
  postQuestion: { fontSize: 14, color: '#333', lineHeight: 21, marginBottom: 10 },

  replyBtn:  { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-start', backgroundColor: '#E8F5E9', paddingHorizontal: 12, paddingVertical: 5, borderRadius: 20 },
  replyText: { fontSize: 12, color: '#2E7D32', fontWeight: '600' },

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

  replyPostSummary: { backgroundColor: '#F1F8E9', borderRadius: 12, padding: 12, marginBottom: 16 },
  summaryBadge:     { alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 3, borderRadius: 20, marginBottom: 6 },
  summaryBadgeText: { color: '#fff', fontSize: 11, fontWeight: '700' },
  summaryQuestion:  { fontSize: 13, color: '#444', lineHeight: 19 },
  replyModalTitle:  { fontSize: 15, fontWeight: '700', color: '#333', marginBottom: 10 },

  replyLoading:  { alignItems: 'center', paddingVertical: 24, gap: 8 },
  noRepliesText: { color: '#bbb', fontSize: 13, marginTop: 8 },

  replyItem:   { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  replyAvatar: { width: 30, height: 30, borderRadius: 15, backgroundColor: '#2E7D32', justifyContent: 'center', alignItems: 'center', marginTop: 2 },
  replyBubble: { flex: 1, backgroundColor: '#F5F5F5', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 8 },
  replyContent:{ fontSize: 13, color: '#333', lineHeight: 19 },
  replyTime:   { fontSize: 10, color: '#aaa', marginTop: 4 },

  replyInputRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 14 },
  replyInput:    { flex: 1, backgroundColor: '#fff' },
  sendBtn:       { width: 44, height: 44, borderRadius: 22, backgroundColor: '#2E7D32', justifyContent: 'center', alignItems: 'center' },
  sendBtnDisabled: { backgroundColor: '#A5D6A7' },

  closeReplyBtn: { alignItems: 'center', marginTop: 14 },
  closeReplyText:{ color: '#888', fontSize: 14 },
});
