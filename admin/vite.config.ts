import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Reads the same public Supabase URL and anon key as the app (mobile/.env), or VITE_ ones from admin/.env.
export default defineConfig({
  plugins: [react()],
  envDir: '../mobile',
  envPrefix: ['VITE_', 'EXPO_PUBLIC_'],
});
