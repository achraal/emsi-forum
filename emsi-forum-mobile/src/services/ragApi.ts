import AsyncStorage from '@react-native-async-storage/async-storage';

export const RAG_API_URL =
  process.env.EXPO_PUBLIC_RAG_API_URL;

export interface AskRagParams {
  question: string;
  imageBase64?: string | null;
  onChunk: (fullTextSoFar: string) => void;
  onDone: (durationMs: number) => void;
  onError: (message: string, durationMs: number) => void;
}

export function streamRagQuestion({
  question,
  imageBase64,
  onChunk,
  onDone,
  onError,
}: AskRagParams): () => void {
  const xhr = new XMLHttpRequest();
  const startTime = Date.now();
  let aborted = false;

  (async () => {
    try {
      const token = await AsyncStorage.getItem('userToken');
      if (aborted) return;

      xhr.open('POST', `${RAG_API_URL}/ask`, true);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.setRequestHeader('Accept', 'text/plain');
      if (token) {
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      }

      xhr.onprogress = () => {
        if (!aborted && xhr.responseText) {
          onChunk(xhr.responseText);
        }
      };

      xhr.onload = () => {
        if (aborted) return;
        const duration = Date.now() - startTime;
        if (xhr.status >= 200 && xhr.status < 300) {
          onChunk(xhr.responseText || '');
          onDone(duration);
        } else if (xhr.status === 401) {
          onError('Session expirée. Veuillez vous reconnecter.', duration);
        } else {
          onError(`Erreur serveur RAG (${xhr.status})`, duration);
        }
      };

      xhr.onerror = () => {
        if (!aborted) {
          onError(
            'Impossible de joindre le serveur RAG FastAPI.',
            Date.now() - startTime
          );
        }
      };

      const payload: Record<string, string> = { question };
      if (imageBase64) {
        payload.image_base64 = imageBase64;
      }

      xhr.send(JSON.stringify(payload));
    } catch {
      if (!aborted) {
        onError('Erreur interne lors de la requête.', Date.now() - startTime);
      }
    }
  })();

  return () => {
    aborted = true;
    xhr.abort();
  };
}