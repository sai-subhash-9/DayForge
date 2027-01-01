import Note from '../models/Note.js';
import { AppError, asyncHandler } from '../utils/AppError.js';
import { sendCreated, sendSuccess } from '../utils/response.js';
import { generateStudyNote, transformStudyNote } from '../services/ai/noteAiService.js';

export const listNotes = asyncHandler(async (req, res) => {
  const { category, search, pinned, favorite } = req.query;
  const filter = { user: req.user._id };

  if (category && category !== 'All') filter.category = category;
  if (pinned === 'true') filter.isPinned = true;
  if (favorite === 'true') filter.isFavorite = true;
  if (search) {
    const regex = new RegExp(String(search).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [{ title: regex }, { content: regex }, { summary: regex }, { tags: regex }, { category: regex }];
  }

  const notes = await Note.find(filter).sort({ isPinned: -1, updatedAt: -1 }).limit(200);
  const categories = await Note.distinct('category', { user: req.user._id });
  return sendSuccess(res, { notes, categories });
});

export const getNote = asyncHandler(async (req, res) => {
  const note = await Note.findOne({ _id: req.params.id, user: req.user._id });
  if (!note) throw new AppError('Note not found', 404, 'NOTE_NOT_FOUND');
  return sendSuccess(res, { note });
});

export const createNote = asyncHandler(async (req, res) => {
  const { title, category = 'General', content = '', summary = '', tags = [], rawSource = '', isPinned = false } = req.body;
  if (!title?.trim()) throw new AppError('Note title is required', 400, 'VALIDATION_ERROR');

  const note = await Note.create({
    user: req.user._id,
    title: title.trim(),
    category: String(category || 'General').trim(),
    content: String(content || ''),
    summary: String(summary || ''),
    tags: Array.isArray(tags) ? tags.map((t) => String(t).trim()).filter(Boolean) : [],
    rawSource: String(rawSource || ''),
    isPinned: Boolean(isPinned),
    style: 'manual',
    aiProviderUsed: 'manual',
  });

  return sendCreated(res, { note }, 'Note created');
});

export const updateNote = asyncHandler(async (req, res) => {
  const allowed = ['title', 'category', 'content', 'summary', 'tags', 'isPinned', 'isFavorite', 'rawSource'];
  const updates = {};
  for (const key of allowed) {
    if (req.body[key] !== undefined) updates[key] = req.body[key];
  }
  const note = await Note.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    updates,
    { new: true, runValidators: true }
  );
  if (!note) throw new AppError('Note not found', 404, 'NOTE_NOT_FOUND');
  return sendSuccess(res, { note }, 'Note updated');
});

export const deleteNote = asyncHandler(async (req, res) => {
  const note = await Note.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!note) throw new AppError('Note not found', 404, 'NOTE_NOT_FOUND');
  return sendSuccess(res, null, 'Note deleted');
});

export const generateNote = asyncHandler(async (req, res) => {
  const { rawSource, title = '', category = 'DSA', style = 'structured' } = req.body;
  if (!rawSource || String(rawSource).trim().length < 20) {
    throw new AppError('Please paste at least 20 characters of study content.', 400, 'VALIDATION_ERROR');
  }

  const generated = await generateStudyNote({
    userId: req.user._id,
    rawSource,
    title,
    category,
    style,
  });

  const note = await Note.create({
    user: req.user._id,
    title: generated.title,
    category: String(category || 'General').trim(),
    tags: generated.tags,
    rawSource: String(rawSource).slice(0, 50000),
    content: generated.content,
    summary: generated.summary,
    style: ['structured', 'cheatsheet', 'code-first', 'flashcards'].includes(style) ? style : 'structured',
    aiProviderUsed: generated.provider,
    aiHistory: [{ instruction: `Generated (${style})`, provider: generated.provider }],
  });

  return sendCreated(res, { note, provider: generated.provider }, 'Study note generated');
});

export const transformNote = asyncHandler(async (req, res) => {
  const { instruction } = req.body;
  if (!instruction || String(instruction).trim().length < 3) {
    throw new AppError('Please enter a follow-up instruction.', 400, 'VALIDATION_ERROR');
  }

  const note = await Note.findOne({ _id: req.params.id, user: req.user._id });
  if (!note) throw new AppError('Note not found', 404, 'NOTE_NOT_FOUND');

  const result = await transformStudyNote({
    userId: req.user._id,
    note,
    instruction: String(instruction).trim(),
  });

  note.content = result.content;
  note.aiProviderUsed = result.provider;
  note.aiHistory.push({ instruction: String(instruction).trim(), provider: result.provider });
  if (note.aiHistory.length > 30) note.aiHistory = note.aiHistory.slice(-30);
  await note.save();

  return sendSuccess(res, { note, provider: result.provider }, 'Note transformed');
});
