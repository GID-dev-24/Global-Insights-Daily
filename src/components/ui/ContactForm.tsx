'use client';

import { useState } from 'react';
import { CheckIcon } from '@/components/ui/icons';
import type { WpContactPageAcf } from '@/lib/wordpress/types';

interface ContactFormProps {
  config?: WpContactPageAcf;
  editorialEmail?: string;
}

interface FormValues {
  name: string;
  email: string;
  subject: string;
  message: string;
}

interface FormErrors {
  name?: string;
  email?: string;
  subject?: string;
  message?: string;
}

const initialValues: FormValues = {
  name: '',
  email: '',
  subject: '',
  message: '',
};

function validate(values: FormValues, config?: WpContactPageAcf): FormErrors {
  const errors: FormErrors = {};
  if (values.name.trim().length < 2) {
    errors.name =
      config?.name_field?.validation_message ||
      'Please enter your full name (at least 2 characters).';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email =
      config?.email_field?.validation_message ||
      'Please enter a valid email address (for example, name@example.com).';
  }
  if (values.subject.trim().length < 4) {
    errors.subject =
      config?.subject_field?.validation_message ||
      'Please enter a subject (at least 4 characters).';
  }
  if (values.message.trim().length < 15) {
    errors.message =
      config?.message_field?.validation_message ||
      'Please enter a message of at least 15 characters.';
  }
  return errors;
}

export function ContactForm({ config, editorialEmail }: ContactFormProps) {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedPreview, setSubmittedPreview] = useState<FormValues | null>(null);

  const contactEmail = config?.contact_email || editorialEmail || 'insightsdailyglobal@gmail.com';
  const nameLabel = config?.name_field?.label || 'Full Name';
  const namePlaceholder = config?.name_field?.placeholder || 'Jane Doe…';
  const emailLabel = config?.email_field?.label || 'Email Address';
  const emailPlaceholder = config?.email_field?.placeholder || 'reader@example.com…';
  const subjectLabel = config?.subject_field?.label || 'Subject';
  const subjectPlaceholder =
    config?.subject_field?.placeholder || 'Editorial tip, correction, or inquiry…';
  const messageLabel = config?.message_field?.label || 'Message';
  const messagePlaceholder =
    config?.message_field?.placeholder || 'Share your feedback or question with the editorial desk…';
  const submitButtonText = config?.submit_button_text || 'Send Inquiry';
  const successHeading = config?.success_heading || 'Inquiry Submitted';

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validationErrors = validate(values, config);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      const firstField = Object.keys(validationErrors)[0];
      const el = document.getElementById(`contact-${firstField}`);
      el?.focus();
      return;
    }

    setSubmittedPreview(values);
    setValues(initialValues);
  };

  return (
    <div className="space-y-5">
      {submittedPreview ? (
        <div
          role="status"
          aria-live="polite"
          className="border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950"
        >
          <div className="flex items-center gap-2 font-display font-bold">
            <CheckIcon className="h-4 w-4 text-emerald-700" />
            <span>{successHeading}</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-emerald-900">
            Thank you, <strong>{submittedPreview.name}</strong>. Your message regarding &ldquo;{submittedPreview.subject}&rdquo; has been validated. For direct correspondence, you may also write to{' '}
            <a href={`mailto:${contactEmail}`} className="font-semibold underline">
              {contactEmail}
            </a>
            .
          </p>
          <button
            type="button"
            onClick={() => setSubmittedPreview(null)}
            className="mt-3 rounded-[2px] border border-emerald-700 px-3 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            Compose Another Message
          </button>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="contact-name" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
              {nameLabel}
            </label>
            <input
              id="contact-name"
              name="name"
              type="text"
              autoComplete="name"
              value={values.name}
              onChange={(e) => setValues((v) => ({ ...v, name: e.target.value }))}
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'contact-name-error' : undefined}
              placeholder={namePlaceholder}
              className="h-10 w-full rounded-[2px] border border-[var(--border-strong)] bg-white px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)]"
            />
            {errors.name ? (
              <p id="contact-name-error" className="mt-1 text-xs font-medium text-[var(--accent)]">
                {errors.name}
              </p>
            ) : null}
          </div>

          <div>
            <label htmlFor="contact-email" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
              {emailLabel}
            </label>
            <input
              id="contact-email"
              name="email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              value={values.email}
              onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'contact-email-error' : undefined}
              placeholder={emailPlaceholder}
              className="h-10 w-full rounded-[2px] border border-[var(--border-strong)] bg-white px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)]"
            />
            {errors.email ? (
              <p id="contact-email-error" className="mt-1 text-xs font-medium text-[var(--accent)]">
                {errors.email}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <label htmlFor="contact-subject" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
            {subjectLabel}
          </label>
          <input
            id="contact-subject"
            name="subject"
            type="text"
            autoComplete="off"
            value={values.subject}
            onChange={(e) => setValues((v) => ({ ...v, subject: e.target.value }))}
            aria-invalid={Boolean(errors.subject)}
            aria-describedby={errors.subject ? 'contact-subject-error' : undefined}
            placeholder={subjectPlaceholder}
            className="h-10 w-full rounded-[2px] border border-[var(--border-strong)] bg-white px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)]"
          />
          {errors.subject ? (
            <p id="contact-subject-error" className="mt-1 text-xs font-medium text-[var(--accent)]">
              {errors.subject}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="contact-message" className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]">
            {messageLabel}
          </label>
          <textarea
            id="contact-message"
            name="message"
            rows={5}
            value={values.message}
            onChange={(e) => setValues((v) => ({ ...v, message: e.target.value }))}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? 'contact-message-error' : undefined}
            placeholder={messagePlaceholder}
            className="w-full rounded-[2px] border border-[var(--border-strong)] bg-white p-3 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)]"
          />
          {errors.message ? (
            <p id="contact-message-error" className="mt-1 text-xs font-medium text-[var(--accent)]">
              {errors.message}
            </p>
          ) : null}
        </div>

        <button
          type="submit"
          className="rounded-[2px] bg-[var(--accent)] px-6 py-2.5 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)]"
        >
          {submitButtonText}
        </button>
      </form>
    </div>
  );
}
