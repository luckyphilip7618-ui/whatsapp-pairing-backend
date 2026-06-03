const express = require('express');
const pino = require('pino');
const cors = require('cors');
const { default: makeWASocket, useMultiFileAuthState, delay } = require('@whiskeysockets/baileys');

const app = express();
app.use(express.json());
app.use(cors()); // Allows your GitHub Pages site to talk to this API

app.post('/get-code', async (req, res) => {
    let { number } = req.body;
    
    // Clean up the number input
    number = number.replace(/[^0-9]/g, '');
    if (!number) return res.status(400).json({ error: 'Invalid number format.' });

    try {
        // Set up temporary authentication storage
        const { state, saveCreds } = await useMultiFileAuthState(`./session_${number}`);
        
        const sock = makeWASocket({
            auth: state,
            logger: pino({ level: 'silent' }),
            browser: ['Ubuntu', 'Chrome', '20.0.0'] // Mimics a desktop browser
        });

        // Request the pairing code from WhatsApp
        await delay(3000); // Give the socket time to initialize
        const code = await sock.requestPairingCode(number);
        
        // Save credentials if they update
        sock.ev.on('creds.update', saveCreds);

        // Keep the connection alive to wait for the user to input the code on their phone
        sock.ev.on('connection.update', (update) => {
            const { connection } = update;
            if (connection === 'open') {
                console.log(`Successfully linked to ${number}`);
                // Your bot code execution would start right here!
            }
        });

        return res.json({ code: code });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ error: 'Failed to generate pairing code.' });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
