import { useRef, useState } from 'react';
import { Github, Linkedin, Mail, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { trackPortfolioEvent } from '@/lib/analytics';

const ENQUIRY_OPTIONS = [
  'Employment opportunity',
  'Consulting & implementation',
  'Technical collaboration',
  'General enquiry',
];

export function ContactSection() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [enquiryType, setEnquiryType] = useState('');
  const [brief, setBrief] = useState('');
  const [errors, setErrors] = useState<{ name?: string; email?: string; brief?: string }>({});
  const [status, setStatus] = useState<{ kind: 'idle' | 'submitting' | 'success' | 'error'; message?: string }>({
    kind: 'idle',
  });
  const formStartedRef = useRef(false);
  const leadTrackedRef = useRef(false);

  const handleFormFocus = () => {
    if (!formStartedRef.current) {
      formStartedRef.current = true;
      trackPortfolioEvent('contact_form_start', {
        event_category: 'engagement',
        event_label: 'contact_form_started',
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const nextErrors: { name?: string; email?: string; brief?: string } = {};
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!name.trim()) nextErrors.name = 'Please enter your name.';
    if (!emailPattern.test(email.trim())) nextErrors.email = 'Please enter a valid email address.';
    if (brief.trim().length < 10) {
      nextErrors.brief = 'Please share a brief summary (at least 10 characters).';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      setStatus({ kind: 'error', message: 'Please review the highlighted fields and try again.' });
      return;
    }

    setStatus({ kind: 'submitting', message: 'Sending your message...' });
    leadTrackedRef.current = false;

    try {
      const payload = new FormData();
      payload.append('_subject', 'New Portfolio Enquiry - Ishraq Ahmad');
      payload.append('name', name.trim());
      payload.append('email', email.trim());
      if (enquiryType) payload.append('enquiry_type', enquiryType);
      payload.append('brief', brief.trim());

      const response = await fetch('https://formspree.io/f/xvkgrbyk', {
        method: 'POST',
        body: payload,
        headers: { Accept: 'application/json' },
      });

      const body = await response.json().catch(() => null);
      const isConfirmed = response.ok && Boolean(body && body.ok === true);
      if (!isConfirmed) {
        const msg =
          Array.isArray(body?.errors) && body.errors.length > 0
            ? body.errors.map((err: { message?: string }) => err.message || 'Submission error').join(', ')
            : 'Unable to send your message right now.';
        throw new Error(msg);
      }

      if (!leadTrackedRef.current) {
        leadTrackedRef.current = true;
        trackPortfolioEvent('generate_lead', {
          event_category: 'conversion',
          event_label: 'contact_form_submit',
          form_id: 'contactForm',
          form_destination: 'formspree',
          enquiry_type: enquiryType || 'unspecified',
          value: 1,
          currency: 'USD',
        });
      }

      setStatus({
        kind: 'success',
        message: 'Thank you for getting in touch. I will respond within 24 hours.',
      });
      setName('');
      setEmail('');
      setEnquiryType('');
      setBrief('');
      formStartedRef.current = false;
    } catch {
      setStatus({
        kind: 'error',
        message: 'Unable to send your message right now. Please try again or email ishraq_ahmad@outlook.com directly.',
      });
    }
  };

  return (
    <section id="contact" className="border-b border-[var(--border-subtle)] py-14 sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6">
        <div className="text-center">
          <p className="mb-2 font-[var(--font-mono)] text-xs font-medium uppercase tracking-widest text-[var(--accent-bright)]">
            Contact
          </p>
          <h2 className="font-[var(--font-display)] text-3xl font-medium tracking-tight text-[var(--text-primary)] sm:text-4xl">
            Let&apos;s discuss what we can build or improve.
          </h2>
          <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-[var(--text-secondary)]">
            I&apos;m open to opportunities where I can contribute to AI implementation, business automation,
            technology development and operational improvements, whether as part of an internal team or through external
            collaboration.
          </p>
        </div>

        <div className="mt-8 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 sm:p-8">
          <form
            id="contactForm"
            action="https://formspree.io/f/xvkgrbyk"
            method="POST"
            onSubmit={handleSubmit}
            onFocus={handleFormFocus}
            noValidate
            className="space-y-5"
          >
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="contactName"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Your Name <span className="text-[var(--accent-bright)]">*</span>
                </label>
                <Input
                  id="contactName"
                  name="name"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Alex Morgan"
                  required
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? 'nameError' : undefined}
                />
                {errors.name && (
                  <p id="nameError" className="text-xs text-[var(--status-error-text)]">
                    {errors.name}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="contactEmail"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Email <span className="text-[var(--accent-bright)]">*</span>
                </label>
                <Input
                  id="contactEmail"
                  name="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="alex@company.com"
                  required
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? 'emailError' : undefined}
                />
                {errors.email && (
                  <p id="emailError" className="text-xs text-[var(--status-error-text)]">
                    {errors.email}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="contactEnquiryType"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
              >
                Enquiry Type <span className="font-normal text-[var(--text-muted)]">(Optional)</span>
              </label>
              <select
                id="contactEnquiryType"
                name="enquiry_type"
                value={enquiryType}
                onChange={(e) => setEnquiryType(e.target.value)}
                className="flex h-10 w-full rounded-md border border-[var(--border-bold)] bg-[var(--bg-primary)] px-3.5 py-2 text-sm text-[var(--text-primary)] focus-visible:border-[var(--accent-bright)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bright)]"
              >
                <option value="">Select if helpful (not required)</option>
                {ENQUIRY_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="contactBrief"
                className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
              >
                Opportunity or Operational Context <span className="text-[var(--accent-bright)]">*</span>
              </label>
              <textarea
                id="contactBrief"
                name="brief"
                rows={4}
                value={brief}
                onChange={(e) => setBrief(e.target.value)}
                placeholder="Share the role, operational challenge, or project context you would like to discuss..."
                required
                aria-invalid={Boolean(errors.brief)}
                aria-describedby={errors.brief ? 'briefError' : undefined}
                className="flex min-h-28 w-full rounded-md border border-[var(--border-bold)] bg-[var(--bg-primary)] px-3.5 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus-visible:border-[var(--accent-bright)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-bright)]"
              />
              {errors.brief && (
                <p id="briefError" className="text-xs text-[var(--status-error-text)]">
                  {errors.brief}
                </p>
              )}
            </div>

            <Button type="submit" size="lg" className="w-full sm:w-auto" disabled={status.kind === 'submitting'}>
              <Send className="h-4 w-4" aria-hidden="true" />
              <span>{status.kind === 'submitting' ? 'Sending...' : 'Send Message'}</span>
            </Button>

            <div
              id="formStatus"
              role="status"
              aria-live="polite"
              className={
                status.kind === 'success'
                  ? 'rounded-md border border-emerald-500/40 bg-[var(--status-success-bg)] px-4 py-3 text-sm text-[var(--status-success-text)]'
                  : status.kind === 'error'
                    ? 'rounded-md border border-rose-500/40 bg-[var(--status-error-bg)] px-4 py-3 text-sm text-[var(--status-error-text)]'
                    : 'sr-only'
              }
            >
              {status.message || ''}
            </div>
          </form>

          <div className="mt-6 flex flex-col items-start justify-between gap-4 border-t border-[var(--border-subtle)] pt-5 sm:flex-row sm:items-center">
            <span className="text-xs font-medium text-[var(--text-muted)]">Or connect directly via:</span>
            <div className="flex flex-wrap gap-2.5">
              <Button variant="outline" size="sm" asChild>
                <a
                  href="https://www.linkedin.com/in/ishraqahmad/"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Linkedin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>LinkedIn</span>
                </a>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <a href="https://github.com/KarlMagus/" target="_blank" rel="noopener noreferrer">
                  <Github className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>GitHub</span>
                </a>
              </Button>
              <Button variant="outline" size="sm" asChild>
                <a href="mailto:ishraq_ahmad@outlook.com">
                  <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Email</span>
                </a>
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
