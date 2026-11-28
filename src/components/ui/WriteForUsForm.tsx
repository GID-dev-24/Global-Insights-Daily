'use client';

import { useRef, useState } from 'react';
import { CheckIcon } from '@/components/ui/icons';

interface CategoryOption {
  slug: string;
  name: string;
}

interface WriteForUsFormProps {
  categories: CategoryOption[];
  demoNotice: string;
  attachmentNote: string;
  agreementLabel: string;
}

interface FormValues {
  fullName: string;
  email: string;
  websiteUrl: string;
  articleTitle: string;
  categorySlug: string;
  summary: string;
  authorBio: string;
  agreed: boolean;
}

interface FormErrors {
  fullName?: string;
  email?: string;
  websiteUrl?: string;
  articleTitle?: string;
  categorySlug?: string;
  summary?: string;
  authorBio?: string;
  attachment?: string;
  agreed?: string;
}

interface SubmittedReceipt {
  fullName: string;
  email: string;
  articleTitle: string;
  categoryName: string;
  attachmentName: string | null;
}

const initialValues: FormValues = {
  fullName: '',
  email: '',
  websiteUrl: '',
  articleTitle: '',
  categorySlug: '',
  summary: '',
  authorBio: '',
  agreed: false,
};

const MAX_ATTACHMENT_BYTES = 10 * 1024 * 1024;
const ALLOWED_EXTENSIONS = ['.pdf', '.docx'];

function isValidOptionalUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function validateAttachment(file: File | null): string | undefined {
  if (!file) return undefined;
  const lower = file.name.toLowerCase();
  const hasValidExt = ALLOWED_EXTENSIONS.some((ext) => lower.endsWith(ext));
  if (!hasValidExt) {
    return 'Please upload a PDF (.pdf) or Word document (.docx) file.';
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return 'Attachment must be 10 MB or smaller.';
  }
  return undefined;
}

export function WriteForUsForm({
  categories,
  demoNotice,
  attachmentNote,
  agreementLabel,
}: WriteForUsFormProps) {
  const [values, setValues] = useState<FormValues>(initialValues);
  const [attachment, setAttachment] = useState<File | null>(null);
  const [errors, setErrors] = useState<FormErrors>({});
  const [receipt, setReceipt] = useState<SubmittedReceipt | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const validateAll = (): FormErrors => {
    const next: FormErrors = {};
    if (values.fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name (at least 2 characters).';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      next.email = 'Please enter a valid email address (for example, writer@example.com).';
    }
    if (!isValidOptionalUrl(values.websiteUrl)) {
      next.websiteUrl = 'Please enter a valid URL starting with https:// or http://, or leave blank.';
    }
    if (values.articleTitle.trim().length < 8) {
      next.articleTitle = 'Please provide a descriptive article title (at least 8 characters).';
    }
    if (!values.categorySlug) {
      next.categorySlug = 'Please choose an editorial section for your article.';
    }
    if (values.summary.trim().length < 30) {
      next.summary = 'Please write an article summary or pitch of at least 30 characters.';
    }
    if (values.authorBio.trim().length < 20) {
      next.authorBio = 'Please include a short author biography (at least 20 characters).';
    }
    const fileError = validateAttachment(attachment);
    if (fileError) {
      next.attachment = fileError;
    }
    if (!values.agreed) {
      next.agreed = 'Please confirm that you agree to our submission guidelines.';
    }
    return next;
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    setAttachment(file);
    const err = validateAttachment(file);
    setErrors((prev) => ({ ...prev, attachment: err }));
  };

  const clearAttachment = () => {
    setAttachment(null);
    setErrors((prev) => ({ ...prev, attachment: undefined }));
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const validationErrors = validateAll();
    setErrors(validationErrors);

    const errorKeys = Object.keys(validationErrors) as Array<keyof FormErrors>;
    if (errorKeys.length > 0) {
      const firstIdMap: Record<keyof FormErrors, string> = {
        fullName: 'wf-fullName',
        email: 'wf-email',
        websiteUrl: 'wf-websiteUrl',
        articleTitle: 'wf-articleTitle',
        categorySlug: 'wf-categorySlug',
        summary: 'wf-summary',
        authorBio: 'wf-authorBio',
        attachment: 'wf-attachment',
        agreed: 'wf-agreed',
      };
      document.getElementById(firstIdMap[errorKeys[0]])?.focus();
      return;
    }

    const selectedCategory =
      categories.find((c) => c.slug === values.categorySlug)?.name ?? values.categorySlug;

    setReceipt({
      fullName: values.fullName.trim(),
      email: values.email.trim(),
      articleTitle: values.articleTitle.trim(),
      categoryName: selectedCategory,
      attachmentName: attachment ? attachment.name : null,
    });
    setValues(initialValues);
    clearAttachment();
  };

  return (
    <div className="space-y-5">
      <div className="border-l-4 border-[var(--accent)] bg-[var(--accent-soft)] p-3.5 text-xs leading-relaxed text-[var(--ink-primary)]">
        <strong>Demo Submission Notice:</strong> {demoNotice}
      </div>

      {receipt ? (
        <div
          role="status"
          aria-live="polite"
          className="border border-emerald-300 bg-emerald-50 p-4 text-sm text-emerald-950"
        >
          <div className="flex items-center gap-2 font-display font-bold">
            <CheckIcon className="h-4 w-4 shrink-0 text-emerald-700" />
            <span>Demo Submission Validated (No Data Transmitted)</span>
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-emerald-900">
            Thank you, <strong>{receipt.fullName}</strong> ({receipt.email}). Your pitch &ldquo;
            {receipt.articleTitle}&rdquo; for the <strong>{receipt.categoryName}</strong> section
            {receipt.attachmentName ? ` with attachment "${receipt.attachmentName}"` : ''} passed
            validation in demonstration mode. No email was sent and no file was uploaded to a server.
          </p>
          <button
            type="button"
            onClick={() => setReceipt(null)}
            className="mt-3 rounded-[2px] border border-emerald-700 px-3 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100"
          >
            Submit Another Demo Pitch
          </button>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="wf-fullName"
              className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]"
            >
              Full Name <span className="text-[var(--accent)]">*</span>
            </label>
            <input
              id="wf-fullName"
              name="fullName"
              type="text"
              autoComplete="name"
              value={values.fullName}
              onChange={(e) => setValues((v) => ({ ...v, fullName: e.target.value }))}
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? 'wf-fullName-error' : undefined}
              placeholder="Jordan Ellis…"
              className="h-10 w-full rounded-[2px] border border-[var(--border-strong)] bg-white px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)]"
            />
            {errors.fullName ? (
              <p id="wf-fullName-error" className="mt-1 text-xs font-medium text-[var(--accent)]">
                {errors.fullName}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="wf-email"
              className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]"
            >
              Email Address <span className="text-[var(--accent)]">*</span>
            </label>
            <input
              id="wf-email"
              name="email"
              type="email"
              autoComplete="email"
              spellCheck={false}
              value={values.email}
              onChange={(e) => setValues((v) => ({ ...v, email: e.target.value }))}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? 'wf-email-error' : undefined}
              placeholder="writer@example.com…"
              className="h-10 w-full rounded-[2px] border border-[var(--border-strong)] bg-white px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)]"
            />
            {errors.email ? (
              <p id="wf-email-error" className="mt-1 text-xs font-medium text-[var(--accent)]">
                {errors.email}
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="wf-websiteUrl"
              className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]"
            >
              Website or Portfolio URL <span className="text-[var(--ink-muted)] font-normal">(Optional)</span>
            </label>
            <input
              id="wf-websiteUrl"
              name="websiteUrl"
              type="url"
              autoComplete="url"
              spellCheck={false}
              value={values.websiteUrl}
              onChange={(e) => setValues((v) => ({ ...v, websiteUrl: e.target.value }))}
              aria-invalid={Boolean(errors.websiteUrl)}
              aria-describedby={errors.websiteUrl ? 'wf-websiteUrl-error' : undefined}
              placeholder="https://portfolio.example.com…"
              className="h-10 w-full rounded-[2px] border border-[var(--border-strong)] bg-white px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)]"
            />
            {errors.websiteUrl ? (
              <p id="wf-websiteUrl-error" className="mt-1 text-xs font-medium text-[var(--accent)]">
                {errors.websiteUrl}
              </p>
            ) : null}
          </div>

          <div>
            <label
              htmlFor="wf-categorySlug"
              className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]"
            >
              Category <span className="text-[var(--accent)]">*</span>
            </label>
            <select
              id="wf-categorySlug"
              name="categorySlug"
              value={values.categorySlug}
              onChange={(e) => setValues((v) => ({ ...v, categorySlug: e.target.value }))}
              aria-invalid={Boolean(errors.categorySlug)}
              aria-describedby={errors.categorySlug ? 'wf-categorySlug-error' : undefined}
              className="h-10 w-full rounded-[2px] border border-[var(--border-strong)] bg-white px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)]"
            >
              <option value="">Select an editorial section…</option>
              {categories.map((cat) => (
                <option key={cat.slug} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
            {errors.categorySlug ? (
              <p id="wf-categorySlug-error" className="mt-1 text-xs font-medium text-[var(--accent)]">
                {errors.categorySlug}
              </p>
            ) : null}
          </div>
        </div>

        <div>
          <label
            htmlFor="wf-articleTitle"
            className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]"
          >
            Article Title <span className="text-[var(--accent)]">*</span>
          </label>
          <input
            id="wf-articleTitle"
            name="articleTitle"
            type="text"
            autoComplete="off"
            value={values.articleTitle}
            onChange={(e) => setValues((v) => ({ ...v, articleTitle: e.target.value }))}
            aria-invalid={Boolean(errors.articleTitle)}
            aria-describedby={errors.articleTitle ? 'wf-articleTitle-error' : undefined}
            placeholder="Proposed headline for your article…"
            className="h-10 w-full rounded-[2px] border border-[var(--border-strong)] bg-white px-3 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)]"
          />
          {errors.articleTitle ? (
            <p id="wf-articleTitle-error" className="mt-1 text-xs font-medium text-[var(--accent)]">
              {errors.articleTitle}
            </p>
          ) : null}
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label
              htmlFor="wf-summary"
              className="block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]"
            >
              Article Summary or Pitch <span className="text-[var(--accent)]">*</span>
            </label>
            <span className="text-[11px] text-[var(--ink-muted)] tabular-nums">
              {values.summary.trim().length} chars
            </span>
          </div>
          <textarea
            id="wf-summary"
            name="summary"
            rows={4}
            value={values.summary}
            onChange={(e) => setValues((v) => ({ ...v, summary: e.target.value }))}
            aria-invalid={Boolean(errors.summary)}
            aria-describedby={errors.summary ? 'wf-summary-error' : undefined}
            placeholder="Outline your core thesis, key sources, and why it matters to readers…"
            className="w-full rounded-[2px] border border-[var(--border-strong)] bg-white p-3 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)]"
          />
          {errors.summary ? (
            <p id="wf-summary-error" className="mt-1 text-xs font-medium text-[var(--accent)]">
              {errors.summary}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="wf-authorBio"
            className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]"
          >
            Author Biography <span className="text-[var(--accent)]">*</span>
          </label>
          <textarea
            id="wf-authorBio"
            name="authorBio"
            rows={3}
            value={values.authorBio}
            onChange={(e) => setValues((v) => ({ ...v, authorBio: e.target.value }))}
            aria-invalid={Boolean(errors.authorBio)}
            aria-describedby={errors.authorBio ? 'wf-authorBio-error' : undefined}
            placeholder="Brief 2–3 sentence bio highlighting your background and beat expertise…"
            className="w-full rounded-[2px] border border-[var(--border-strong)] bg-white p-3 text-sm text-[var(--ink-primary)] focus:border-[var(--accent)]"
          />
          {errors.authorBio ? (
            <p id="wf-authorBio-error" className="mt-1 text-xs font-medium text-[var(--accent)]">
              {errors.authorBio}
            </p>
          ) : null}
        </div>

        <div>
          <label
            htmlFor="wf-attachment"
            className="mb-1 block text-xs font-bold uppercase tracking-wider text-[var(--ink-primary)]"
          >
            Article Attachment <span className="text-[var(--ink-muted)] font-normal">(Optional — PDF or DOCX)</span>
          </label>
          <div className="flex flex-wrap items-center gap-3 border border-[var(--border-strong)] bg-[var(--bg-subtle)] p-3">
            <input
              ref={fileInputRef}
              id="wf-attachment"
              name="attachment"
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleFileChange}
              aria-invalid={Boolean(errors.attachment)}
              aria-describedby={errors.attachment ? 'wf-attachment-error' : 'wf-attachment-help'}
              className="block w-full max-w-sm text-xs text-[var(--ink-secondary)] file:mr-3 file:rounded-[2px] file:border-0 file:bg-[var(--bg-dark)] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[var(--accent)]"
            />
            {attachment ? (
              <button
                type="button"
                onClick={clearAttachment}
                className="rounded-[2px] border border-[var(--border-strong)] bg-white px-2.5 py-1 text-xs font-semibold text-[var(--ink-secondary)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              >
                Remove ({attachment.name})
              </button>
            ) : null}
          </div>
          <p id="wf-attachment-help" className="mt-1 text-[11px] text-[var(--ink-muted)]">
            {attachmentNote}
          </p>
          {errors.attachment ? (
            <p id="wf-attachment-error" className="mt-1 text-xs font-medium text-[var(--accent)]">
              {errors.attachment}
            </p>
          ) : null}
        </div>

        <div className="border-t border-[var(--border-hairline)] pt-4">
          <label
            htmlFor="wf-agreed"
            className="flex cursor-pointer items-start gap-2.5 text-xs leading-relaxed text-[var(--ink-secondary)]"
          >
            <input
              id="wf-agreed"
              name="agreed"
              type="checkbox"
              checked={values.agreed}
              onChange={(e) => setValues((v) => ({ ...v, agreed: e.target.checked }))}
              aria-invalid={Boolean(errors.agreed)}
              aria-describedby={errors.agreed ? 'wf-agreed-error' : undefined}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--accent)]"
            />
            <span>
              {agreementLabel} <span className="text-[var(--accent)]">*</span>
            </span>
          </label>
          {errors.agreed ? (
            <p id="wf-agreed-error" className="mt-1.5 text-xs font-medium text-[var(--accent)]">
              {errors.agreed}
            </p>
          ) : null}
        </div>

        <div className="pt-2">
          <button
            type="submit"
            className="rounded-[2px] bg-[var(--accent)] px-6 py-3 text-xs font-bold uppercase tracking-wider text-white transition-colors hover:bg-[var(--accent-hover)]"
          >
            Submit Article Pitch
          </button>
        </div>
      </form>
    </div>
  );
}
