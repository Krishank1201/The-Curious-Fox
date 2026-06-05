console.log('Loading .env...');
require('dotenv').config();
console.log('SUPABASE_URL from env:', process.env.SUPABASE_URL);
console.log('SUPABASE_SERVICE_ROLE_KEY exists:', !!process.env.SUPABASE_SERVICE_ROLE_KEY);
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const pdf = require('pdf-parse');
const { supabase } = require('./db');
const { requireAuth } = require('./auth');

const app = express();
app.use(cors());
app.use(express.json());

// Temporary in-memory chunk store for Phase 2
const tempChunks = {};

// Multer setup (memory storage, 10MB limit)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

// Helpers
function chunkText(text, maxLen = 400) {
  const sentences = text
    .replace(/\r\n/g, ' ')
    .split(/(?<=[.!?])\s+/);
  const chunks = [];
  let current = '';
  for (const s of sentences) {
    if ((current + ' ' + s).trim().length > maxLen) {
      if (current.trim()) chunks.push(current.trim());
      if (s.length > maxLen) {
        for (let i = 0; i < s.length; i += maxLen) {
          chunks.push(s.slice(i, i + maxLen).trim());
        }
        current = '';
      } else {
        current = s;
      }
    } else {
      current = (current + ' ' + s).trim();
    }
  }
  if (current.trim()) chunks.push(current.trim());
  return chunks;
}

// ========== HELPER FUNCTION (DEFINED ONCE) ==========
const getChatMode = async (chatId) => {
  const { data, error } = await supabase
    .from('chats')
    .select('mode')
    .eq('id', chatId)
    .single();
  return data?.mode || 'dr_fox';
};

// ========== ROUTES ==========

app.post('/api/chats', requireAuth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { data, error } = await supabase
      .from('chats')
      .insert({ user_id, title: 'New Chat', mode: 'dr_fox' })
      .select()
      .single();
    if (error) throw error;
    return res.status(201).json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to create chat' });
  }
});

app.get('/api/chats', requireAuth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { data, error } = await supabase
      .from('chats')
      .select('*')
      .eq('user_id', user_id)
      .order('updated_at', { ascending: false });
    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to list chats' });
  }
});

app.put('/api/chats/:id', requireAuth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { id } = req.params;
    const { title, mode } = req.body;

    const { data: existing, error: e1 } = await supabase
      .from('chats')
      .select('*')
      .eq('id', id)
      .single();
    if (e1) throw e1;
    if (!existing || existing.user_id !== user_id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const updates = {};
    if (typeof title === 'string') updates.title = title;
    if (typeof mode === 'string') updates.mode = mode;

    const { data, error } = await supabase
      .from('chats')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to update chat' });
  }
});

app.delete('/api/chats/:id', requireAuth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { id } = req.params;

    const { data: existing, error: e1 } = await supabase
      .from('chats')
      .select('*')
      .eq('id', id)
      .single();
    if (e1) throw e1;
    if (!existing || existing.user_id !== user_id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    const { error } = await supabase.from('chats').delete().eq('id', id);
    if (error) throw error;
    delete tempChunks[id];
    return res.status(204).send();
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to delete chat' });
  }
});

app.get('/api/chats/:id/messages', requireAuth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { id } = req.params;

    const { data: chat, error: e1 } = await supabase
      .from('chats')
      .select('*')
      .eq('id', id)
      .single();
    if (e1) throw e1;
    if (!chat || chat.user_id !== user_id) return res.status(403).json({ error: 'Not authorized' });

    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('chat_id', id)
      .order('created_at', { ascending: true });
    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch messages' });
  }
});

app.get('/api/chats/:id/sources', requireAuth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { id } = req.params;
    // Verify chat ownership
    const { data: chat, error: e1 } = await supabase
      .from('chats')
      .select('*')
      .eq('id', id)
      .single();
    if (e1) throw e1;
    if (!chat || chat.user_id !== user_id) return res.status(403).json({ error: 'Not authorized' });

    const { data, error } = await supabase
      .from('uploaded_sources')
      .select('*')
      .eq('chat_id', id)
      .order('created_at', { ascending: false });
    if (error) throw error;
    return res.json(data);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to fetch sources' });
  }
});

// ========== MESSAGES ROUTE (ONLY ONCE) ==========
app.post('/api/chats/:id/messages', requireAuth, async (req, res) => {
  const { id: chatId } = req.params;
  const { content } = req.body;
  const userId = req.user.id;

  // Store user message
  const { error: userMsgError } = await supabase
    .from('messages')
    .insert({ chat_id: chatId, role: 'user', content });
  if (userMsgError) return res.status(500).json({ error: userMsgError.message });

  // Get user-uploaded chunks for this chat (from memory)
  const userChunks = tempChunks[chatId] || [];
  const contextTexts = userChunks.map(chunk => chunk.text);

  // Call Python RAG service
  let answer = '', sources = [];
  try {
    const response = await fetch('http://localhost:8000/rag/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        query: content, 
        limit: 10, 
        mode: await getChatMode(chatId),
        context_texts: contextTexts      // <-- ADDED: pass user chunks
      })
    });
    const data = await response.json();
    answer = data.answer;
    sources = data.sources;
  } catch (err) {
    console.error('RAG service error:', err);
    answer = "I'm having trouble connecting to my knowledge base. Please try again.";
  }

  // Store assistant message
  const { error: assistantError } = await supabase
    .from('messages')
    .insert({ chat_id: chatId, role: 'assistant', content: answer, sources });
  if (assistantError) return res.status(500).json({ error: assistantError.message });

  res.json({ success: true, message: { role: 'assistant', content: answer, sources } });
});

app.post('/api/chats/:id/upload', requireAuth, upload.single('file'), async (req, res) => {
  try {
    const user_id = req.user.id;
    const { id } = req.params;
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });

    const { data: chat, error: e1 } = await supabase
      .from('chats')
      .select('*')
      .eq('id', id)
      .single();
    if (e1) throw e1;
    if (!chat || chat.user_id !== user_id) return res.status(403).json({ error: 'Not authorized' });

    const buffer = req.file.buffer;
    const parsed = await pdf(buffer);
    const text = parsed.text || '';
    const pieces = chunkText(text, 400).map((t) => ({ text: t, embedding: null }));
    tempChunks[id] = pieces;

    const { data: src, error: e2 } = await supabase
      .from('uploaded_sources')
      .insert([{ chat_id: id, source_type: 'pdf', source_name: req.file.originalname, source_url: null }])
      .select()
      .single();
    if (e2) throw e2;

    return res.status(201).json({ piecesCount: pieces.length, source: src });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: 'Failed to process upload' });
  }
});

// Health
app.get('/health', (req, res) => res.send({ ok: true }));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));

module.exports = { app, tempChunks };