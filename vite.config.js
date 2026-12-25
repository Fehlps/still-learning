import ttsHandler from './api/tts.js'

export default {
  plugins: [
    {
      name: 'local-tts-api',
      configureServer(server) {
        server.middlewares.use('/api/tts', (req, res) => {
          ttsHandler(req, res)
        })
      },
    },
  ],
}
