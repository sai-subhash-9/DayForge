import { callGeminiAPI } from './geminiClient.js';
import { getActiveDecryptedKey } from './aiService.js';

const STYLE_PROMPTS = {
  structured:
    'Organize into clear Markdown headings, concise bullet points, key definitions, core intuition, and a short Key Takeaways section.',
  cheatsheet:
    'Create a high-density revision cheat sheet using Markdown tables, short bullet lists, time/space complexity where applicable, and quick formulas/rules.',
  'code-first':
    'Prioritize clean, well-commented code examples, step-by-step walkthroughs, edge cases, and complexity analysis in Markdown.',
  flashcards:
    'Transform the material into crisp Q&A flashcards formatted as `### Q: ...` followed by concise `**A:** ...` answers ideal for active recall.',
};

const extractJsonObject = (text) => {
  const cleaned = String(text || '').trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    const start = cleaned.indexOf('{');
    const end = cleaned.lastIndexOf('}');
    if (start !== -1 && end > start) {
      try {
        return JSON.parse(cleaned.slice(start, end + 1));
      } catch {
        return null;
      }
    }
    return null;
  }
};

export const generateStudyNote = async ({ user, rawSource, title = '', category = 'General', style = 'structured' }) => {
  const { apiKey, model } = await getActiveDecryptedKey(user);
  const styleGuide = STYLE_PROMPTS[style] || STYLE_PROMPTS.structured;

  const systemPrompt =
    'You are an expert technical educator and study-note architect. Transform raw pasted study content into crisp, accurate, scannable Markdown study notes. Never invent false facts. Return STRICT JSON only with keys: "title" (string), "summary" (1-2 sentence string), "tags" (array of 3-6 lowercase keywords), "content" (clean Markdown string).';

  const userPrompt = `Category: ${category}\nTitle hint: ${title || 'Auto-detect best title'}\nStyle requirement: ${styleGuide}\n\nRaw study content:\n"""\n${String(rawSource).slice(0, 30000)}\n"""`;

  const result = await callGeminiAPI({
    userId: user._id,
    apiKey,
    feature: 'note_generate',
    model,
    instructions: systemPrompt,
    input: userPrompt,
    jsonMode: true,
    temperature: 0.35,
  });

  const parsed = extractJsonObject(result.text);
  if (parsed?.content) {
    return {
      title: String(parsed.title || title || `${category} Notes`).slice(0, 180),
      summary: String(parsed.summary || '').slice(0, 1000),
      tags: Array.isArray(parsed.tags)
        ? parsed.tags.slice(0, 8).map((t) => String(t).toLowerCase().trim()).filter(Boolean)
        : [],
      content: String(parsed.content).trim(),
      provider: 'gemini',
      model: result.model,
    };
  }

  return {
    title: title || `${category} Notes`,
    summary: result.text.slice(0, 220).replace(/[#*`]/g, '').trim(),
    tags: [category.toLowerCase()],
    content: result.text.trim(),
    provider: 'gemini',
    model: result.model,
  };
};

export const transformStudyNote = async ({ user, note, instruction }) => {
  const { apiKey, model } = await getActiveDecryptedKey(user);

  const systemPrompt =
    'You are an expert study-note editor. Given an existing Markdown study note and a user follow-up instruction, return the updated complete Markdown note only (no JSON wrapper, no preamble, no meta commentary). Preserve accurate facts and improve clarity, structure, and formatting.';

  const userPrompt = `Current note title: ${note.title}\nCategory: ${note.category}\n\nCurrent Markdown content:\n"""\n${note.content.slice(0, 30000)}\n"""\n\nFollow-up instruction:\n${instruction}`;

  const result = await callGeminiAPI({
    userId: user._id,
    apiKey,
    feature: 'note_transform',
    model,
    instructions: systemPrompt,
    input: userPrompt,
    temperature: 0.35,
  });

  return {
    content: result.text.trim(),
    summary: note.summary,
    provider: 'gemini',
    model: result.model,
  };
};
