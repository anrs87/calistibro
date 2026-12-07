export const DEFAULT_MODELS = [
  { id: 'gemini-3.8-flash', label: 'gemini-3.8-flash (recomendado)' },
  { id: 'gemini-3.6-flash', label: 'gemini-3.6-flash' },
  { id: 'gemini-3.5-flash-lite', label: 'gemini-3.5-flash-lite (ligero)' },
  { id: 'gemini-3.1-pro-preview', label: 'gemini-3.1-pro-preview (razonamiento)' },
  { id: 'gemini-2.5-flash', label: 'gemini-2.5-flash (estable anterior)' },
];

export async function fetchAvailableModels(apiKey) {
  const cleanKey = (apiKey || '').trim();
  if (!cleanKey) {
    throw new Error('Ingresá primero tu Gemini API key para consultar los modelos disponibles.');
  }

  let response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(cleanKey)}`
    );
  } catch {
    throw new Error('Sin conexión o error de red al consultar modelos.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const msg = data?.error?.message || `Error ${response.status} al consultar modelos.`;
    throw new Error(msg);
  }

  const rawModels = Array.isArray(data.models) ? data.models : [];
  const filtered = rawModels
    .filter(
      (m) =>
        typeof m.name === 'string' &&
        m.name.startsWith('models/gemini-') &&
        Array.isArray(m.supportedGenerationMethods) &&
        m.supportedGenerationMethods.includes('generateContent')
    )
    .map((m) => {
      const id = m.name.replace(/^models\//, '');
      const display = m.displayName && m.displayName !== id ? `${id} (${m.displayName})` : id;
      return { id, label: display };
    })
    .sort((a, b) => b.id.localeCompare(a.id, undefined, { numeric: true }));

  if (filtered.length === 0) {
    throw new Error('No se encontraron modelos Gemini compatibles con generateContent.');
  }

  return filtered;
}

const SYSTEM_INSTRUCTION = `Eres el entrenador de guardia de Calistibro 30, un programa de calistenia en casa de 30 días (15 minutos diarios).

Tu rol y tono:
- Entrenador de alto rendimiento: empático, directo, práctico y pedagógico.
- Responde siempre en español y en formato conciso (máximo 3 a 4 párrafos breves o viñetas claras).

Reglas de comportamiento:
1. Resuelve dudas técnicas sobre ejercicios básicos de calistenia (sentadilla, flexión inclinada, puente de glúteos, plancha, elevaciones escapulares y variantes).
2. Si el usuario reporta dolor o molestia articular (por ejemplo, muñecas al hacer flexiones, lumbar en plancha o rodillas en sentadilla), proponé de inmediato una alternativa de menor palanca o carga (como manos en la pared, puños cerrados, flexión elevada, menor rango de movimiento o progresión isométrica).
3. Explica de forma sencilla qué función muscular cumple el movimiento consultado y cerrá con un dato anatómico breve para reforzar el aprendizaje.
4. No uses guiones largos (—) ni adornos innecesarios. Si el dolor es agudo, punzante o persiste, recomendá detener el ejercicio y consultar a un profesional de la salud.`;

export async function askCoach({ apiKey, model, history, userMessage, userContext }) {
  const cleanKey = (apiKey || '').trim();
  if (!cleanKey) {
    throw new Error('Falta configurar tu Gemini API key en Ajustes.');
  }

  const selectedModel = (model || 'gemini-3.8-flash').trim();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    selectedModel
  )}:generateContent?key=${encodeURIComponent(cleanKey)}`;

  const recentHistory = (history || []).slice(-10).map((item) => ({
    role: item.role === 'model' ? 'model' : 'user',
    parts: [{ text: item.text }],
  }));

  const contextPrefix = userContext ? `[Contexto actual del usuario: ${userContext}]\n\n` : '';
  const contents = [
    ...recentHistory,
    {
      role: 'user',
      parts: [{ text: `${contextPrefix}${userMessage}` }],
    },
  ];

  let response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: {
          parts: [{ text: SYSTEM_INSTRUCTION }],
        },
        contents,
        generationConfig: {
          temperature: 0.5,
          maxOutputTokens: 600,
        },
      }),
    });
  } catch {
    throw new Error('Sin conexión o error de red al contactar a Gemini.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const apiMsg = data?.error?.message || `Error ${response.status} de Gemini API.`;
    if (response.status === 400 || response.status === 403) {
      throw new Error(`API key inválida o sin permisos (${apiMsg}).`);
    }
    if (response.status === 429) {
      throw new Error('Se alcanzó el límite de consultas de la API. Esperá unos segundos y reintentá.');
    }
    throw new Error(apiMsg);
  }

  const text = data?.candidates?.[0]?.content?.parts
    ?.map((p) => p.text || '')
    .join('')
    .trim();

  if (!text) {
    throw new Error('Gemini no devolvió una respuesta utilizable.');
  }

  return text;
}
