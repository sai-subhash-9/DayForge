import axios from 'axios';
import AICredential from '../../models/AICredential.js';
import { decryptSecret } from '../../utils/encryption.js';
import { env } from '../../config/env.js';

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
  const cleaned = String(text || '').trim();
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

/**
 * Resolves the best available AI provider in zero-budget priority order:
 * 1. Environment GEMINI_API_KEY (free tier)
 * 2. Environment GROQ_API_KEY (free tier)
 * 3. User's saved AICredential (gemini / groq / xai)
 * 4. Environment XAI_API_KEY
 * 5. null (triggers smart local deterministic formatter fallback)
 */
export const resolveNoteAiProvider = async (userId) => {
  if (process.env.GEMINI_API_KEY) {
    return {
      provider: 'gemini',
      apiKey: process.env.GEMINI_API_KEY,
      model: process.env.GEMINI_MODEL || 'gemini-2.0-flash',
    };
  }
  if (process.env.GROQ_API_KEY) {
    return {
      provider: 'groq',
      apiKey: process.env.GROQ_API_KEY,
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
    };
  }

  try {
    const cred = await AICredential.findOne({ user: userId }).select('+encryptedKey +iv +authTag');
    if (cred?.encryptedKey) {
      const apiKey = decryptSecret({
        encryptedKey: cred.encryptedKey,
        iv: cred.iv,
        authTag: cred.authTag,
      });
      if (apiKey) {
        if (cred.provider === 'gemini') {
          return { provider: 'gemini', apiKey, model: process.env.GEMINI_MODEL || 'gemini-2.0-flash' };
        }
        if (cred.provider === 'groq') {
          return { provider: 'groq', apiKey, model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile' };
        }
        return { provider: 'xai', apiKey, model: env.defaultAiModel || 'grok-3-mini' };
      }
    }
  } catch {
    // ignore decryption or lookup errors and fall back cleanly
  }

  if (process.env.XAI_API_KEY) {
    return { provider: 'xai', apiKey: process.env.XAI_API_KEY, model: env.defaultAiModel || 'grok-3-mini' };
  }

  return null;
};

const callGemini = async ({ apiKey, model, systemPrompt, userPrompt }) => {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const res = await axios.post(
    url,
    {
      systemInstruction: { parts: [{ text: systemPrompt }] },
      contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
      generationConfig: { temperature: 0.35, maxOutputTokens: 4096 },
    },
    { timeout: 45000 }
  );
  const text = res.data?.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('\n').trim();
  if (!text) throw new Error('Empty Gemini response');
  return text;
};

const callGroq = async ({ apiKey, model, systemPrompt, userPrompt }) => {
  const res = await axios.post(
    'https://api.groq.com/openai/v1/chat/completions',
    {
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.35,
      max_tokens: 4096,
    },
    {
      timeout: 45000,
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    }
  );
  const text = res.data?.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Empty Groq response');
  return text;
};

const callXaiChat = async ({ apiKey, model, systemPrompt, userPrompt }) => {
  const res = await axios.post(
    `${env.xaiApiBaseUrl}/chat/completions`,
    {
      model,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt },
      ],
      temperature: 0.35,
      max_tokens: 4096,
    },
    {
      timeout: 45000,
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
    }
  );
  const text = res.data?.choices?.[0]?.message?.content?.trim();
  if (!text) throw new Error('Empty xAI response');
  return text;
};

const invokeLLM = async (config, systemPrompt, userPrompt) => {
  if (config.provider === 'gemini') return callGemini({ ...config, systemPrompt, userPrompt });
  if (config.provider === 'groq') return callGroq({ ...config, systemPrompt, userPrompt });
  return callXaiChat({ ...config, systemPrompt, userPrompt });
};

/**
 * Deterministic local study note synthesizer used when no API key is configured.
 * Guarantees the Notes workflow works with zero budget immediately.
 */
const buildLocalStructuredNote = ({ rawSource, title, category, style }) => {
  const lines = String(rawSource || '')
    .replace(/\r\n/g, '\n')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const sentences = String(rawSource || '')
    .replace(/\n+/g, ' ')
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length > 12);

  const inferredTitle =
    title?.trim() ||
    (lines[0] && lines[0].length <= 80 ? lines[0].replace(/^#+\s*/, '') : `${category || 'Study'} Notes`);

  const summary = sentences.slice(0, 2).join(' ').slice(0, 260) || inferredTitle;

  const stopWords = new Set(['the', 'and', 'for', 'that', 'with', 'this', 'from', 'are', 'was', 'have', 'not', 'but', 'you', 'your', 'can', 'will', 'when', 'which', 'into', 'they', 'their', 'about', 'what', 'each', 'also', 'more', 'than', 'then', 'only']);
  const freq = {};
  for (const word of String(rawSource || '').toLowerCase().match(/[a-z][a-z0-9+#-]{2,}/g) || []) {
    if (!stopWords.has(word)) freq[word] = (freq[word] || 0) + 1;
  }
  const tags = Object.entries(freq)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([w]) => w);

  let content = '';
  if (style === 'flashcards') {
    const cards = sentences.slice(0, 8).map((s, idx) => {
      const topic = s.split(/\s+/).slice(0, 5).join(' ').replace(/[:.,;]+$/, '');
      return `### Q${idx + 1}: Explain "${topic}..."\n**A:** ${s}`;
    });
    content = `# ${inferredTitle}\n\n> Active recall flashcards generated locally. Add a free \`GEMINI_API_KEY\` or \`GROQ_API_KEY\` in environment/Settings for deeper AI synthesis.\n\n${cards.join('\n\n') || '- Paste fuller paragraphs to generate richer flashcards.'}`;
  } else if (style === 'cheatsheet') {
    const bullets = lines.slice(0, 14).map((l) => `- ${l.replace(/^[-*•]\s*/, '')}`).join('\n');
    content = `# ${inferredTitle} — Cheat Sheet\n\n## Quick Summary\n${summary}\n\n## Core Points\n${bullets}\n\n## Revision Checklist\n- [ ] Understand the core concept & intuition\n- [ ] Recall time/space complexity or trade-offs\n- [ ] Practice one example from memory`;
  } else {
    const body = lines
      .map((l) => {
        if (/^#{1,4}\s/.test(l)) return `\n${l}`;
        if (l.endsWith(':') && l.length < 70) return `\n### ${l.slice(0, -1)}`;
        if (/^[-*•]\s/.test(l) || /^\d+[.)]\s/.test(l)) return l;
        return `- ${l}`;
      })
      .join('\n');
    content = `# ${inferredTitle}\n\n## Overview\n${summary}\n\n## Structured Notes\n${body}\n\n## Key Takeaways\n${sentences.slice(0, 4).map((s) => `- ${s}`).join('\n') || '- Review the key concepts above.'}\n\n> *Note: Generated in offline local mode. Connect a free-tier Gemini or Groq API key in backend env (` + '`GEMINI_API_KEY` / `GROQ_API_KEY`' + `) or Settings for full LLM note synthesis.*`;
  }

  return { title: inferredTitle, summary, tags, content, provider: 'local' };
};

export const generateStudyNote = async ({ userId, rawSource, title = '', category = 'General', style = 'structured' }) => {
  const providerConfig = await resolveNoteAiProvider(userId);
  if (!providerConfig) {
    return buildLocalStructuredNote({ rawSource, title, category, style });
  }

  const styleGuide = STYLE_PROMPTS[style] || STYLE_PROMPTS.structured;
  const systemPrompt =
    'You are an expert technical educator and study-note architect. Transform raw pasted study content into crisp, accurate, scannable Markdown study notes. Never invent false facts. Return STRICT JSON only with keys: "title" (string), "summary" (1-2 sentence string), "tags" (array of 3-6 lowercase keywords), "content" (clean Markdown string).';

  const userPrompt = `Category: ${category}\nTitle hint: ${title || 'Auto-detect best title'}\nStyle requirement: ${styleGuide}\n\nRaw study content:\n"""\n${String(rawSource).slice(0, 30000)}\n"""`;

  try {
    const raw = await invokeLLM(providerConfig, systemPrompt, userPrompt);
    const parsed = extractJsonObject(raw);
    if (parsed?.content) {
      return {
        title: String(parsed.title || title || `${category} Notes`).slice(0, 180),
        summary: String(parsed.summary || '').slice(0, 1000),
        tags: Array.isArray(parsed.tags) ? parsed.tags.slice(0, 8).map((t) => String(t).toLowerCase().trim()).filter(Boolean) : [],
        content: String(parsed.content).trim(),
        provider: providerConfig.provider,
      };
    }
    return {
      title: title || `${category} Notes`,
      summary: raw.slice(0, 220).replace(/[#*`]/g, '').trim(),
      tags: [category.toLowerCase()],
      content: raw,
      provider: providerConfig.provider,
    };
  } catch {
    return buildLocalStructuredNote({ rawSource, title, category, style });
  }
};

export const transformStudyNote = async ({ userId, note, instruction }) => {
  const providerConfig = await resolveNoteAiProvider(userId);
  if (!providerConfig) {
    const inst = String(instruction || '').trim();
    const lower = inst.toLowerCase();
    let updated = note.content;
    if (lower.includes('cheat')) {
      updated = `${note.content}\n\n---\n## Quick Cheat Sheet\n- **Core topic:** ${note.title}\n- **Summary:** ${note.summary || 'Review key sections above.'}\n- **Tip:** Connect a free Gemini or Groq API key for deep AI rewriting.`;
    } else if (lower.includes('question') || lower.includes('flashcard') || lower.includes('interview')) {
      updated = `${note.content}\n\n---\n## Active Recall / Interview Questions\n1. What is the core problem **${note.title}** solves?\n2. What are the key trade-offs, edge cases, or constraints?\n3. How would you explain this concept to someone in 60 seconds?`;
    } else if (lower.includes('simpl')) {
      updated = `# ${note.title} (Simplified)\n\n${note.summary || ''}\n\n${note.content}`;
    } else {
      updated = `${note.content}\n\n---\n### Follow-up Note (${inst})\n- *Add a free \`GEMINI_API_KEY\` or \`GROQ_API_KEY\` to automatically rewrite this section with full AI.*`;
    }
    return { content: updated, summary: note.summary, provider: 'local' };
  }

  const systemPrompt =
    'You are an expert study-note editor. Given an existing Markdown study note and a user follow-up instruction, return the updated complete Markdown note only (no JSON wrapper, no preamble, no meta commentary). Preserve accurate facts and improve clarity, structure, and formatting.';

  const userPrompt = `Current note title: ${note.title}\nCategory: ${note.category}\n\nCurrent Markdown content:\n"""\n${note.content.slice(0, 30000)}\n"""\n\nFollow-up instruction:\n${instruction}`;

  const updatedContent = await invokeLLM(providerConfig, systemPrompt, userPrompt);
  return {
    content: updatedContent.trim(),
    summary: note.summary,
    provider: providerConfig.provider,
  };
};
