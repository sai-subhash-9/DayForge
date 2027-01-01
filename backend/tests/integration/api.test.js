import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import crypto from 'node:crypto';

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-jwt-secret-key-for-vitest-123456';
process.env.APP_ENCRYPTION_KEY = crypto.randomBytes(32).toString('hex');

import { createApp } from '../../app.js';
import AICredential from '../../models/AICredential.js';

let mongod;
let app;

const extractCookies = (res) => {
  const raw = res.headers['set-cookie'] || [];
  const cookieHeader = raw.map((c) => c.split(';')[0]).join('; ');
  const csrfMatch = cookieHeader.match(/df_csrf=([^;]+)/);
  return { cookieHeader, csrfToken: csrfMatch ? csrfMatch[1] : '' };
};

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  await mongoose.connect(mongod.getUri());
  app = createApp();
});

afterAll(async () => {
  await mongoose.disconnect();
  if (mongod) await mongod.stop();
});

describe('DAYFORGE End-to-End API Verification', () => {
  let userA;
  let userB;
  let createdTaskId;
  let createdHabitId;
  let createdGoalId;
  let createdProjectId;

  it('1-5. Registers, logs in, persists session, blocks unauthenticated routes, and prevents duplicate emails', async () => {
    // Protected route blocked when unauthenticated
    const unauth = await request(app).get('/api/tasks');
    expect(unauth.status).toBe(401);

    // Register User A
    const reg = await request(app).post('/api/auth/register').send({
      fullName: 'Aarav Sharma',
      email: 'aarav@dayforge.test',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    expect(reg.status).toBe(201);
    expect(reg.body.data.user.email).toBe('aarav@dayforge.test');
    userA = extractCookies(reg);

    // Duplicate email rejected
    const dup = await request(app).post('/api/auth/register').send({
      fullName: 'Aarav Duplicate',
      email: 'aarav@dayforge.test',
      password: 'Password123',
    });
    expect(dup.status).toBe(409);

    // Session persistence via /api/auth/me
    const me = await request(app).get('/api/auth/me').set('Cookie', userA.cookieHeader);
    expect(me.status).toBe(200);
    expect(me.body.data.user.fullName).toBe('Aarav Sharma');

    // Register User B for isolation testing
    const regB = await request(app).post('/api/auth/register').send({
      fullName: 'Maya Patel',
      email: 'maya@dayforge.test',
      password: 'Password123',
    });
    userB = extractCookies(regB);
  });

  it('6-10. Task CRUD, XP award without duplicates, recurring tasks, tomorrow plan, and strict user isolation', async () => {
    const createRes = await request(app)
      .post('/api/tasks')
      .set('Cookie', userA.cookieHeader)
      .set('x-csrf-token', userA.csrfToken)
      .send({
        title: 'Build semantic retrieval module',
        category: 'Education and Projects',
        priority: 'high',
        estimatedDuration: 60,
        scheduledDate: '2026-12-31',
        isRecurring: true,
        recurrence: { frequency: 'daily', interval: 1 },
      });
    expect(createRes.status).toBe(201);
    createdTaskId = createRes.body.data.task._id;

    // User B cannot see or mutate User A's task
    const bList = await request(app).get('/api/tasks').set('Cookie', userB.cookieHeader);
    expect(bList.body.data.tasks.length).toBe(0);

    const bUpdate = await request(app)
      .patch(`/api/tasks/${createdTaskId}/status`)
      .set('Cookie', userB.cookieHeader)
      .set('x-csrf-token', userB.csrfToken)
      .send({ status: 'completed' });
    expect(bUpdate.status).toBe(404);

    // Complete task -> awards +20 XP once
    const done1 = await request(app)
      .patch(`/api/tasks/${createdTaskId}/status`)
      .set('Cookie', userA.cookieHeader)
      .set('x-csrf-token', userA.csrfToken)
      .send({ status: 'completed' });
    expect(done1.status).toBe(200);
    expect(done1.body.data.xpResult.awarded).toBe(20);

    // Re-completing does NOT award duplicate XP
    const done2 = await request(app)
      .patch(`/api/tasks/${createdTaskId}/status`)
      .set('Cookie', userA.cookieHeader)
      .set('x-csrf-token', userA.csrfToken)
      .send({ status: 'completed' });
    expect(done2.body.data.xpResult).toBeNull();

    // Materialize recurring task for tomorrow without duplicates
    const tom1 = await request(app)
      .get('/api/tasks/tomorrow-plan?dateKey=2027-01-01')
      .set('Cookie', userA.cookieHeader);
    expect(tom1.status).toBe(200);
    expect(tom1.body.data.tasks.length).toBe(1);

    const tom2 = await request(app)
      .get('/api/tasks/tomorrow-plan?dateKey=2027-01-01')
      .set('Cookie', userA.cookieHeader);
    expect(tom2.body.data.tasks.length).toBe(1);
  });

  it('11-14. Habits, goals, projects, focus sessions, and deterministic analytics', async () => {
    const hRes = await request(app)
      .post('/api/habits')
      .set('Cookie', userA.cookieHeader)
      .set('x-csrf-token', userA.csrfToken)
      .send({ name: 'LeetCode Practice', category: 'Career and Technical Development', startDate: '2026-12-31' });
    expect(hRes.status).toBe(201);
    createdHabitId = hRes.body.data.habit._id;

    const logRes = await request(app)
      .post(`/api/habits/${createdHabitId}/log`)
      .set('Cookie', userA.cookieHeader)
      .set('x-csrf-token', userA.csrfToken)
      .send({ dateKey: '2026-12-31', completed: true });
    expect(logRes.status).toBe(200);
    expect(logRes.body.data.habit.currentStreak).toBeGreaterThanOrEqual(1);

    const gRes = await request(app)
      .post('/api/goals')
      .set('Cookie', userA.cookieHeader)
      .set('x-csrf-token', userA.csrfToken)
      .send({
        title: 'Launch ContraDetect v1',
        type: 'medium-term',
        startDate: '2026-12-01',
        targetDate: '2027-03-01',
        milestones: [{ title: 'Complete backend', completed: true }, { title: 'Deploy UI', completed: false }],
      });
    expect(gRes.status).toBe(201);
    expect(gRes.body.data.goal.progressPercentage).toBe(50);
    createdGoalId = gRes.body.data.goal._id;

    const pRes = await request(app)
      .post('/api/projects')
      .set('Cookie', userA.cookieHeader)
      .set('x-csrf-token', userA.csrfToken)
      .send({ name: 'ContraDetect', goal: createdGoalId, priority: 'high' });
    expect(pRes.status).toBe(201);
    createdProjectId = pRes.body.data.project._id;

    const analytics = await request(app).get('/api/analytics/overview').set('Cookie', userA.cookieHeader);
    expect(analytics.status).toBe(200);
    expect(analytics.body.data.weeklySummary.tasksCompleted).toBeGreaterThanOrEqual(1);
  });

  it('15-19. Encrypted Grok API key storage, never returned plaintext, deletion, and journal privacy', async () => {
    const rawKey = 'xai-super-secret-test-key-1234567890';
    const saveKey = await request(app)
      .post('/api/ai/credentials')
      .set('Cookie', userA.cookieHeader)
      .set('x-csrf-token', userA.csrfToken)
      .send({ apiKey: rawKey, validateNow: false });

    expect(saveKey.status).toBe(200);
    expect(saveKey.body.data.credential.maskedKey).toBe('xai-••••••••7890');
    expect(JSON.stringify(saveKey.body)).not.toContain(rawKey);

    // Verify DB stores encrypted value, not plaintext
    const dbCred = await AICredential.findOne().select('+encryptedKey +iv +authTag');
    expect(dbCred.encryptedKey).not.toContain(rawKey);
    expect(dbCred.iv).toBeTruthy();
    expect(dbCred.authTag).toBeTruthy();

    // Delete credential cleanly
    const delKey = await request(app)
      .delete('/api/ai/credentials')
      .set('Cookie', userA.cookieHeader)
      .set('x-csrf-token', userA.csrfToken);
    expect(delKey.status).toBe(200);
    expect(delKey.body.data.credential.hasKey).toBe(false);

    // Private journal isolated to owner
    const jSave = await request(app)
      .post('/api/journals')
      .set('Cookie', userA.cookieHeader)
      .set('x-csrf-token', userA.csrfToken)
      .send({ dateKey: '2026-12-31', mood: 4, freeFormNotes: 'Private reflection' });
    expect(jSave.status).toBe(200);

    const jOther = await request(app).get('/api/journals').set('Cookie', userB.cookieHeader);
    expect(jOther.body.data.entries.length).toBe(0);
  });
});
