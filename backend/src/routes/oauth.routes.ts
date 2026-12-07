/**
 * OAuth Routes
 * 
 * Routes for secure OAuth token exchange on the backend
 */

import express from 'express';
import { exchangeCodeForTokens } from '../controllers/oauth.controller.js';

const router = express.Router();

// Add logging middleware for OAuth routes
router.use((req, res, next) => {
  console.log(`🔍 [OAuth Routes] ${req.method} ${req.path}`);
  console.log('  Full URL:', req.originalUrl);
  console.log('  Body:', req.body);
  next();
});

/**
 * @swagger
 * /oauth/token:
 *   post:
 *     summary: Exchange the authorization code and open the user session
 *     description: |
 *       Exchanges the OAuth authorization code with the provider (EGI Check-in), using the
 *       confidential client_secret, fetches the user profile server-side and creates the
 *       OCRA session (HTTP-only `session_id` cookie). Provider tokens are never returned.
 *       With `createSession: false` (silent probe) only the profile is returned.
 *     tags:
 *       - OAuth
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - code
 *               - codeVerifier
 *               - redirectUri
 *             properties:
 *               code:
 *                 type: string
 *               codeVerifier:
 *                 type: string
 *               redirectUri:
 *                 type: string
 *               createSession:
 *                 type: boolean
 *                 default: true
 *     responses:
 *       200:
 *         description: Session created (`{ sessionId }`) or, for a probe, `{ userProfile }`
 *       403:
 *         description: User account is disabled
 *       400:
 *         description: Missing required parameters
 *       500:
 *         description: Server error or OAuth provider error
 */
router.post('/token', exchangeCodeForTokens);

export default router;
