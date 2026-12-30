import ttsHandler from './api/tts.js'
import pronunciationHandler from './api/pronunciation.js'

export default {
  plugins: [
    {
      name: 'local-api',
      configureServer(server) {
        server.middlewares.use('/api/tts', (req, res) => {
          ttsHandler(req, res)
        })
        server.middlewares.use('/api/pronunciation', (req, res) => {
          pronunciationHandler(req, res)
        })
      },
    },
  ],
}
