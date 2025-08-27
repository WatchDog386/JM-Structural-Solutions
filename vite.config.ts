import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Load environment variables
  const env = loadEnv(mode, process.cwd(), '');
  
  // Determine backend URL - prioritize localhost for development
  const backendUrl = env.VITE_BACKEND_URL || 'http://localhost:8000';
  
  return {
    server: {
      host: "::", // Listen on all interfaces
      port: 8081, // Use the port you're actually running on
      strictPort: true, // Exit if port is already in use
      // Proxy configuration
      proxy: {
        '/api': {
          target: backendUrl,
          changeOrigin: true,
          secure: false,
          configure: (proxy, options) => {
            // Proxy event handlers for debugging
            proxy.on('error', (err, req, res) => {
              console.log('Proxy error:', err.message);
            });
            proxy.on('proxyReq', (proxyReq, req, res) => {
              console.log('Proxying request to:', options.target + req.url);
            });
          }
        }
      }
    },
    plugins: [
      react(),
    ].filter(Boolean),
    build: {
      minify: 'esbuild',
      sourcemap: mode !== 'production'
    },
    base: './',
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },
  };
});