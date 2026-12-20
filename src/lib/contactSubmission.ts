export interface ContactSubmission {
  id: string;
  name: string;
  phone: string;
  email: string;
  message: string;
}

export async function sendContactSubmission(input: ContactSubmission, request = fetch) {
  const response = await request(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/submit-contact`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY },
    body: JSON.stringify(input),
    signal: AbortSignal.timeout(20000),
  });
  const data = await response.json();
  if (!response.ok || data.saved !== true) {
    throw new Error('Your message could not be confirmed. Your text is still here; please retry or contact us on WhatsApp.');
  }
  return { emailSent: data.emailSent === true };
}
