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

const getRagBaseUrl = () => (process.env.RAG_SERVICE_URL || 'http://127.0.0.1:5002').replace(/\/$/, '');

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

// Sign Up Route with Password Strength Check
app.post('/api/auth/signup', async (req, res) => {
  try {
    const { email, password, firstName, lastName, usn } = req.body;

    // Password must be min 8 characters, containing uppercase, lowercase, digit, and special char
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;
    if (!passwordRegex.test(password)) {
      return res.status(400).json({
        error: 'Password must be at least 8 characters long, and contain at least one uppercase letter, one lowercase letter, one number, and one special character.'
      });
    }

    // Call Supabase Admin Auth API to create user with auto-confirmed email
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name: `${firstName} ${lastName}`,
        firstName,
        lastName,
        usn
      }
    });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    if (!data.user) {
      return res.status(400).json({ error: 'Sign up failed' });
    }

    // Insert user row into profiles table directly
    const { error: profileError } = await supabase
      .from('profiles')
      .upsert({
        id: data.user.id,
        full_name: `${firstName} ${lastName}`,
        avatar_url: null
      });

    if (profileError) {
      console.warn("Failed to create profile during signup:", profileError);
    }

    return res.status(201).json({
      message: 'Sign up successful! You can now log in.',
      user: {
        id: data.user.id,
        email: data.user.email,
        firstName,
        lastName,
        usn
      }
    });
  } catch (err) {
    console.error('Signup error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

// Login Route
app.post('/api/auth/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password
    });

    if (error) {
      return res.status(400).json({ error: error.message });
    }

    if (!data.session || !data.user) {
      return res.status(400).json({ error: 'Invalid credentials or login failed' });
    }

    // Get user metadata attributes
    const metadata = data.user.user_metadata || {};
    const firstName = metadata.firstName || metadata.full_name?.split(' ')[0] || 'Student';
    const lastName = metadata.lastName || metadata.full_name?.split(' ')[1] || 'Fox';
    const usn = metadata.usn || '1RUA24CSE0000';

    return res.json({
      token: data.session.access_token,
      user: {
        firstName,
        lastName,
        usn,
        email: data.user.email,
        isLoggedIn: true
      }
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Internal server error' });
  }
});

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

// ========== AUTO CHAT TITLE GENERATION ==========
app.post('/api/chats/:id/generate-title', requireAuth, async (req, res) => {
  try {
    const user_id = req.user.id;
    const { id } = req.params;
    const { message } = req.body;

    if (!message || typeof message !== 'string') {
      return res.status(400).json({ error: 'message is required' });
    }

    const { data: existing, error: e1 } = await supabase
      .from('chats')
      .select('id, user_id, title')
      .eq('id', id)
      .single();
    if (e1) throw e1;
    if (!existing || existing.user_id !== user_id) {
      return res.status(403).json({ error: 'Not authorized' });
    }

    let generatedTitle = message.trim().split(/\s+/).slice(0, 5).join(' ') || 'New Chat';
    try {
      const ragRes = await fetch(`${getRagBaseUrl()}/rag/generate-title`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });
      if (ragRes.ok) {
        const titleData = await ragRes.json();
        if (titleData?.title) {
          generatedTitle = titleData.title;
        }
      }
    } catch (ragErr) {
      console.warn('RAG title generation fallback used:', ragErr.message);
    }

    const { data: updated, error: updateErr } = await supabase
      .from('chats')
      .update({ title: generatedTitle, updated_at: new Date().toISOString() })
      .eq('id', id)
      .select()
      .single();
    if (updateErr) throw updateErr;

    return res.json({ title: updated.title, chat: updated });
  } catch (err) {
    console.error('Generate title error:', err);
    return res.status(500).json({ error: 'Failed to generate chat title' });
  }
});

// ========== MESSAGES ROUTE (ONLY ONCE) ==========
app.post('/api/chats/:id/messages', requireAuth, async (req, res) => {
  const { id: chatId } = req.params;
  const { content } = req.body;
  const mode = await getChatMode(chatId);

  // Fetch recent conversation history before inserting the current message
  let historyTexts = [];
  try {
    const { data: recentMsgs } = await supabase
      .from('messages')
      .select('role, content')
      .eq('chat_id', chatId)
      .order('created_at', { ascending: false })
      .limit(8);
    if (Array.isArray(recentMsgs) && recentMsgs.length > 0) {
      const speaker = mode === 'baby_fox' ? 'Baby Fox' : 'Dr. Fox';
      historyTexts = recentMsgs
        .reverse()
        .map(m => `${m.role === 'user' ? 'Student' : speaker}: ${m.content || ''}`);
    }
  } catch (histErr) {
    console.warn('Failed to fetch recent chat history:', histErr.message);
  }

  // Store user message
  const { error: userMsgError } = await supabase
    .from('messages')
    .insert({ chat_id: chatId, role: 'user', content });
  if (userMsgError) return res.status(500).json({ error: userMsgError.message });

  // Get user-uploaded chunks for this chat (from memory fallback if any)
  const userChunks = tempChunks[chatId] || [];
  const contextTexts = [...historyTexts, ...userChunks.map(chunk => chunk.text)];

  // Call Python RAG service
  let answer = '', sources = [], images = [];
  try {
    const ragUrl = `${getRagBaseUrl()}/rag/generate`;
    const response = await fetch(ragUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        query: content, 
        limit: 10, 
        mode,
        context_texts: contextTexts,
        session_id: chatId
      })
    });
    const data = await response.json();
    answer = data.answer;
    sources = Array.isArray(data.sources) ? data.sources : [];
    images = Array.isArray(data.images) ? data.images : [];
  } catch (err) {
    console.error('RAG service error:', err);
    answer = "I'm having trouble connecting to my knowledge base. Please try again.";
  }

  // Persist image references inside sources JSONB so chat reloads retain inline figures
  const storedSources = [...sources];
  const existingUrls = new Set(storedSources.map(s => s?.url).filter(Boolean));
  for (const img of images) {
    if (img?.url && !existingUrls.has(img.url)) {
      existingUrls.add(img.url);
      storedSources.push({
        type: 'image',
        url: img.url,
        source_name: img.source_name || 'PDF Figure',
        page_num: img.page_num || '',
        caption: img.caption || ''
      });
    }
  }

  // Store assistant message
  const { error: assistantError } = await supabase
    .from('messages')
    .insert({ chat_id: chatId, role: 'assistant', content: answer, sources: storedSources });
  if (assistantError) return res.status(500).json({ error: assistantError.message });

  res.json({ success: true, message: { role: 'assistant', content: answer, sources: storedSources, images } });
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
    let piecesCount = 0;
    let imagesCount = 0;
    let images = [];

    // Prefer Python RAG PyMuPDF extractor (extracts text + embedded figures)
    let ragUploaded = false;
    try {
      const form = new FormData();
      form.append('file', new Blob([buffer], { type: req.file.mimetype || 'application/pdf' }), req.file.originalname);
      const ragUploadRes = await fetch(`${getRagBaseUrl()}/rag/upload?session_id=${encodeURIComponent(id)}`, {
        method: 'POST',
        body: form,
      });
      if (ragUploadRes.ok) {
        const ragData = await ragUploadRes.json();
        if (ragData?.success) {
          ragUploaded = true;
          piecesCount = ragData.chunks_count || 0;
          imagesCount = ragData.images_count || 0;
          images = ragData.images || [];
        }
      }
    } catch (ragErr) {
      console.warn('RAG upload forwarding failed, using pdf-parse fallback:', ragErr.message);
    }

    if (!ragUploaded) {
      const parsed = await pdf(buffer);
      const text = parsed.text || '';
      const pieces = chunkText(text, 400).map((t) => ({ text: t, embedding: null }));
      tempChunks[id] = pieces;
      piecesCount = pieces.length;
    }

    const { data: src, error: e2 } = await supabase
      .from('uploaded_sources')
      .insert([{ chat_id: id, source_type: 'pdf', source_name: req.file.originalname, source_url: null }])
      .select()
      .single();
    if (e2) throw e2;

    return res.status(201).json({ piecesCount, imagesCount, images, source: src });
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