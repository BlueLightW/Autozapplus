
'use server';

import { verifyRecaptchaToken } from '@/lib/recaptcha-server';

const DOWNLOAD_URL = 'https://firebasestorage.googleapis.com/v0/b/autozapplus-d186c.firebasestorage.app/o/InstalarAutozapplus%2FAutozapplus_instalar.zip?alt=media&token=5a8969af-4bfa-44c1-8ef4-0b168ab38a64';

export async function getVerifiedDownloadUrl(
  recaptchaToken: string
): Promise<{ success: boolean; url?: string; error?: string }> {
  
  const recaptchaResult = await verifyRecaptchaToken(recaptchaToken, 'DOWNLOAD');
  if (!recaptchaResult.success) {
    console.error("reCAPTCHA verification failed for download:", recaptchaResult.error);
    return { success: false, error: 'Falha na verificação de segurança. Por favor, tente novamente.' };
  }

  console.log(`reCAPTCHA verification successful for download. Score: ${recaptchaResult.score}. Providing URL.`);
  return { success: true, url: DOWNLOAD_URL };
}
