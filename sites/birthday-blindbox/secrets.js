/*
 * deploy-static-a: inert optional-secrets stub.
 *
 * birthday-blindbox loads secrets.js optionally (with an onerror fallback), because
 * the encrypted edition generates this file via tools/encrypt.mjs. This public copy
 * runs the default plaintext config (BB_CONFIG.secret.enabled === false), so there
 * is no encrypted payload to ship. This no-op file simply keeps the optional
 * <script src="secrets.js"> request from returning 404.
 */
