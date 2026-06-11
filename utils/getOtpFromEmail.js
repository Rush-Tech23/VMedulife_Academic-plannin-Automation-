const imaps = require('imap-simple');
const { simpleParser } = require('mailparser');
require('dotenv').config();

async function getOtp(startTime, retries = 10, delay = 5000) {
  const config = {
    imap: {
      user: process.env.EMAIL_USER,
      password: process.env.EMAIL_PASS,
      host: 'imap.zoho.com',
      port: 993,
      tls: true,
      authTimeout: 10000,
    },
  };

  for (let i = 0; i < retries; i++) {
    let connection;

    try {
      console.log(`Attempt ${i + 1}: Connecting to email...`);

      connection = await imaps.connect(config);
      await connection.openBox('INBOX');

      // ⏳ small delay for OTP arrival (first attempt)
      if (i === 0) {
        await new Promise(res => setTimeout(res, 4000));
      }

      let messages = await connection.search(['ALL'], {
        bodies: [''],
        markSeen: false,
      });

      // ✅ filter only emails AFTER login trigger
      messages = messages.filter(msg => {
        const emailDate = new Date(msg.attributes.date);
        return emailDate > startTime;
      });

      console.log('Filtered emails:', messages.length);

      if (messages.length > 0) {
        // ✅ sort newest first
        messages.sort(
          (a, b) =>
            new Date(b.attributes.date) - new Date(a.attributes.date)
        );

        const latest = messages[0];
        const all = latest.parts.find(p => p.which === '');

        const parsed = await simpleParser(all.body);
        const text = parsed.text || '';

        console.log('Checking latest email...');

        // skip non-OTP emails
        if (!text.toLowerCase().includes('otp')) {
          console.log('Not an OTP email, skipping...');
          continue;
        }

        console.log('OTP email found');

        let otpMatch = text.match(/OTP.*?\n\s*(\d{6})/i);

        if (!otpMatch) {
          otpMatch = text.match(/\b\d{6}\b/);
        }

        if (otpMatch) {
          const otp = otpMatch[1] || otpMatch[0];
          console.log('OTP received:', otp);
          return otp;
        }
      }
    } catch (error) {
      console.log(`Attempt ${i + 1} failed:`, error.message);
    } finally {
      if (connection) {
        await connection.end();
      }
    }

   if (i === 0) {
  await new Promise(res => setTimeout(res, 1000));
}
  }

  throw new Error('OTP not found after multiple retries');
}

module.exports = { getOtp };