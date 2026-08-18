import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';
import * as nodemailer from 'nodemailer';

// Prevent re-initialization
if (admin.apps.length === 0) {
  admin.initializeApp();
}

// Configure the email transporter using environment variables
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: functions.config().gmail.email,
    pass: functions.config().gmail.password
  }
});

// This function triggers when a NEW user is created in Firebase Auth.
export const sendVerificationEmail = functions.auth.user().onCreate(async (user) => {
    const { email, uid, displayName } = user;

    if (!email) {
        console.log(`User ${uid} has no email address. Skipping verification email.`);
        return null;
    }

    try {
        // 1. Generate the email verification link using the Admin SDK
        // This now points to our custom in-app handler page.
        const actionCodeSettings = {
            url: `${process.env.NEXT_PUBLIC_APP_URL || 'https://autozapplus.com.br'}/auth/action`,
        };
        const link = await admin.auth().generateEmailVerificationLink(email, actionCodeSettings);

        // 2. Email options
        const mailOptions = {
            from: 'Autozapplus <noreply@autozapplus.com>',
            to: email,
            subject: '✅ Confirme seu E-mail - Autozapplus',
            html: generateVerificationEmailHTML(displayName || 'Usuário', link),
        };
        
        // 3. Send the custom email
        console.log(`Attempting to send custom verification email to: ${email}`);
        await transporter.sendMail(mailOptions);
        console.log(`Custom verification email sent successfully to: ${email}`);

    } catch (error) {
        console.error(`Failed to send custom verification email to ${email}`, error);
        // Optional: Add retry logic or log to a monitoring service
    }
    
    return null;
});


function generateVerificationEmailHTML(name: string, link: string) {
    return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; border: 1px solid #ddd; border-radius: 8px; overflow: hidden;">
      <div style="background-color: #f8f9fa; padding: 20px; text-align: center;">
        <h2 style="margin: 0; color: #333;">✅ Confirme seu E-mail - Autozapplus</h2>
      </div>
      
      <div style="padding: 20px; text-align: left; line-height: 1.6;">
        <p>Olá, <strong>${name}</strong>,</p>
        
        <p>Obrigado por se registrar! Para garantir a segurança da sua conta, por favor, confirme seu endereço de e-mail clicando no botão abaixo.</p>
        
        <div style="text-align: center; margin: 30px 0;">
          <a href="${link}" 
             style="background: #007cba; color: white; padding: 15px 30px; 
                    text-decoration: none; border-radius: 5px; font-size: 16px; font-weight: bold;">
             CONFIRMAR MEU E-MAIL
          </a>
        </div>
        
        <p style="text-align: center; font-size: 12px; color: #666;">
            Se o botão não funcionar, copie e cole the seguinte link no seu navegador:<br>
            <a href="${link}" style="color: #007cba; word-break: break-all;">${link}</a>
        </p>
      </div>
      
      <div style="background-color: #f8f9fa; padding: 15px; text-align: center; border-top: 1px solid #ddd;">
        <p style="color: #666; font-size: 12px; margin: 0;">
          Se você não criou esta conta, por favor, ignore este email.
        </p>
      </div>
    </div>
  `;
}
