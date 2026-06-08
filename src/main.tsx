import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import { AuthProvider } from './hooks/useAuth';
import './index.css';

// Global localStorage QuotaExceededError protection and auto-remediation layer
(function patchLocalStorage() {
  if (typeof window === 'undefined' || !window.localStorage) return;
  const originalSetItem = window.localStorage.setItem;
  window.localStorage.setItem = function (key: string, value: string) {
    try {
      originalSetItem.call(window.localStorage, key, value);
    } catch (e: any) {
      const isQuotaError = 
        e instanceof DOMException && (
          e.name === 'QuotaExceededError' ||
          e.name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
          e.code === 22 ||
          e.code === 1014
        ) || e?.message?.includes('exceeded the quota');
        
      if (isQuotaError) {
        console.warn(`[SafeStorage] localStorage quota exceeded for key "${key}". Initiating safety clean-up...`);
        try {
          const keysToRemove: string[] = [];
          for (let i = 0; i < window.localStorage.length; i++) {
            const k = window.localStorage.key(i);
            if (k) {
              // Target non-essential heavy cache keys
              if (
                k === 'voice_star_client_room_cache' ||
                k.startsWith('room_detail_') ||
                k.startsWith('last_room_join_xp_date_') ||
                k.startsWith('voice_activity_') ||
                k.startsWith('voice_mission_')
              ) {
                keysToRemove.push(k);
              }
            }
          }
          keysToRemove.forEach(k => {
            try {
              window.localStorage.removeItem(k);
            } catch (err) {}
          });

          // Retry the write
          try {
            originalSetItem.call(window.localStorage, key, value);
            console.log(`[SafeStorage] Auto-remediation succeeded. Key "${key}" stored safely.`);
            return;
          } catch (retryErr) {
            console.error(`[SafeStorage] Retry failed for "${key}". Optimizing large properties...`);
            
            // If retry fails, inspect if payload has a massive photoURL property and strip it
            if (typeof value === 'string' && value.length > 50000) {
              try {
                const parsed = JSON.parse(value);
                if (parsed && typeof parsed === 'object') {
                  let optimized = false;
                  if (parsed.photoURL && parsed.photoURL.startsWith('data:image')) {
                    parsed.photoURL = ''; // strip massive base64 image URL to make fill possible
                    optimized = true;
                  }
                  if (parsed.image && parsed.image.startsWith('data:image')) {
                    parsed.image = '';
                    optimized = true;
                  }
                  if (optimized) {
                    const optimizedValue = JSON.stringify(parsed);
                    originalSetItem.call(window.localStorage, key, optimizedValue);
                    console.log(`[SafeStorage] Successfully saved optimized payload for key: "${key}"`);
                    return;
                  }
                }
              } catch (parseErr) {
                console.error("[SafeStorage] Payload optimization parsing failed:", parseErr);
              }
            }
            // If all mitigation attempts fail, swallow the error or log to prevent app crash
            console.error(`[SafeStorage] Critical: Quota completely exhausted. Dropping setItem for key "${key}" to prevent app crash.`);
          }
        } catch (cleanErr) {
          console.error("[SafeStorage] Cache clearing/mitigation failed:", cleanErr);
        }
      } else {
        // Not a quota error, rethrow the original error
        throw e;
      }
    }
  };
})();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AuthProvider>
      <App />
    </AuthProvider>
  </StrictMode>,
);
