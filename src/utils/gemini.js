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

  const selectedModel = (model || 'gemini-2.5-flash').trim();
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
