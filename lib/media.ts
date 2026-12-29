import { Platform } from 'react-native';
import { isSupabaseConfigured, supabase } from '@/lib/supabase';

export async function pickAndUploadImage(
  folder: 'portfolio' | 'verification' | 'orders' | 'chat' | 'avatars'
): Promise<string | null> {
  if (Platform.OS !== 'web' || typeof document === 'undefined') {
    return null;
  }

  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) {
        resolve(null);
        return;
      }

      if (isSupabaseConfigured && supabase) {
        try {
          const ext = file.name.split('.').pop() || 'jpg';
          const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
          const { error } = await supabase.storage
            .from('service-go-media')
            .upload(path, file, { upsert: true, contentType: file.type || 'image/jpeg' });
          if (!error) {
            const { data } = supabase.storage.from('service-go-media').getPublicUrl(path);
            if (data?.publicUrl) {
              resolve(data.publicUrl);
              return;
            }
          }
        } catch {
          // Fall back to local data URL if storage upload fails
        }
      }

      const reader = new FileReader();
      reader.onload = () => {
        resolve(typeof reader.result === 'string' ? reader.result : null);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(file);
    };
    input.click();
  });
}

