export interface ContactInput {
  id: string;
  name: string;
  phone: string;
  email: string;
  message: string;
}
export interface ContactRecord extends ContactInput {
  email_status: 'pending' | 'sent' | 'failed' | 'suppressed';
}
export interface ContactDependencies {
  save: (input: ContactInput) => Promise<ContactRecord>;
  notify: (record: ContactRecord) => Promise<{ sent: boolean }>;
  setEmailStatus: (id: string, status: ContactRecord['email_status']) => Promise<void>;
}

// A persisted support request remains successful even when its email fails.
// Retrying the same request never replaces the original visitor's text.
export async function receiveContact(input: ContactInput, deps: ContactDependencies) {
  const record = await deps.save(input);
  if (['name', 'phone', 'email', 'message'].some(key => record[key] !== input[key])) {
    throw new Error('Submission ID already used. Please reload the page and try again.');
  }
  let status = record.email_status;
  if (status === 'pending' || status === 'failed') {
    try {
      status = (await deps.notify(record)).sent ? 'sent' : 'suppressed';
    } catch {
      status = 'failed';
    }
    // A status-write failure must not erase or misreport the saved message.
    try { await deps.setEmailStatus(record.id, status); } catch { /* persisted already */ }
  }
  return { saved: true, emailSent: status === 'sent' };
}
