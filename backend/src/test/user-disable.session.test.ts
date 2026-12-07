import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createUserSession, getValidSession } from '../../db.js';
import { createApp } from '../app.js';
import {
  cleanupTestDB,
  createTestSession,
  createTestUser,
  setupTestDB,
  teardownTestDB,
} from './helpers.js';

describe.sequential('User session handling', () => {
  beforeAll(async () => {
    await setupTestDB();
  });

  afterAll(async () => {
    await teardownTestDB();
  });

  beforeEach(async () => {
    await cleanupTestDB();
  });

  it('returns the ECHOES actor URI on both session endpoints once EGI provides the claim', async () => {
    const app = createApp();
    const profile = { sub: 'oidc-subject', email: 'actor@test.com' };
    const tokens = { access_token: 'token', token_type: 'Bearer', expires_in: 3600 };
    const initialSessionId = await createUserSession(profile, tokens);

    const initial = await request(app).get(`/api/sessions/${initialSessionId}`).expect(200);
    expect(initial.body.user.actorUri).toBeNull();

    const sessionId = await createUserSession({ ...profile, voperson_id: 'actor@egi.eu' }, tokens);
    const current = await request(app).get('/api/sessions/current')
      .set('Authorization', `Bearer ${sessionId}`).expect(200);
    expect(current.body.user.actorUri).toBe('https://user.echoes-eccch.eu/actor@egi.eu');

    const laterSessionId = await createUserSession(profile, tokens);
    const later = await request(app).get(`/api/sessions/${laterSessionId}`).expect(200);
    expect(later.body.user.actorUri).toBe(current.body.user.actorUri);
  });

  it('rejects session creation for a disabled user', async () => {
    const user = await createTestUser({
      sub: 'disabled-login-sub',
      email: 'disabled-login@test.com',
      isActive: false,
      disabledAt: new Date(),
      disableReason: 'Disabled for test',
    });

    await expect(createUserSession({
      sub: user.sub,
      email: user.email,
      name: user.name,
      username: user.username,
      given_name: user.given_name,
      family_name: user.family_name,
    } as any, {
      access_token: 'token',
      refresh_token: 'refresh',
      id_token: 'id-token',
      expires_in: 3600,
    } as any)).rejects.toThrow('User account is disabled');
  });

  it('treats existing sessions for a disabled user as invalid', async () => {
    const user = await createTestUser({
      sub: 'disabled-session-sub',
      email: 'disabled-session@test.com',
    });
    const session = await createTestSession(user.id);

    const prisma = await import('../../db.js').then((module) => module.getPrismaClient());
    await prisma.user.update({
      where: { id: user.id },
      data: {
        isActive: false,
        disabledAt: new Date(),
        disableReason: 'Disabled after session creation',
      },
    });

    await expect(getValidSession(session.id)).resolves.toBeNull();
  });
});
