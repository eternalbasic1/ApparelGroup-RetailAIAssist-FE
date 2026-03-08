/**
 * api.js
 * Frontend API client for the Retail AI Assistant backend.
 */

const BASE_URL = 'http://localhost:8000';

/**
 * Send a chat message to the backend and receive AI response.
 * @param {string} message - The user's question
 * @returns {Promise<{answer: string, intent: string, data: object, alerts: string[]}>}
 */
export async function sendMessage(message) {
  const response = await fetch(`${BASE_URL}/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    throw new Error(err.detail || `Server error: ${response.status}`);
  }

  return response.json();
}

/**
 * Fetch the executive dashboard summary.
 * @returns {Promise<object>}
 */
export async function getDashboard() {
  const response = await fetch(`${BASE_URL}/dashboard`);
  if (!response.ok) throw new Error('Failed to load dashboard');
  return response.json();
}

/**
 * Get suggested questions.
 * @returns {Promise<{suggestions: string[]}>}
 */
export async function getSuggestions() {
  const response = await fetch(`${BASE_URL}/suggestions`);
  if (!response.ok) return { suggestions: [] };
  return response.json();
}

/**
 * Check backend + Ollama health status.
 * @returns {Promise<object>}
 */
export async function getHealth() {
  const response = await fetch(`${BASE_URL}/health`);
  if (!response.ok) throw new Error('Backend unreachable');
  return response.json();
}
