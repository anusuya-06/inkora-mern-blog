import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiAlertCircle, FiCheck, FiRefreshCw, FiSend, FiTrash2, FiUpload } from 'react-icons/fi';
import { fallbackToDefaultCover, getApiError, resolveImageUrl, uploadApi } from '../services/api';
import { useToast } from '../context/ToastContext';
import { getReadingTime, getWordCount } from '../utils/format';
import { CATEGORIES, LIMITS, validateImageFile, validatePost } from '../utils/validation';

const EMPTY_VALUES = { title: '', desc: '', categories: [], photo: '' };

/**
 * Shared create/edit story form: title, cover uploader with preview, topic
 * picker, long-form writing area, live counters, validation and duplicate
 * submit protection. Input is always preserved when validation fails.
 */
export default function PostForm({
  mode = 'create',
  initialValues,
  onSubmit,
  cancelTo = '/',
  submitLabel,
  cancelLabel = 'Cancel',
}) {
  const toast = useToast();
  const [values, setValues] = useState(() => ({ ...EMPTY_VALUES, ...(initialValues || {}) }));
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState('');

  const fileInputRef = useRef(null);
  const titleRef = useRef(null);
  const descRef = useRef(null);
  const categoryGroupRef = useRef(null);

  const isEdit = mode === 'edit';
  const titleLength = values.title.trim().length;
  const wordCount = getWordCount(values.desc);
  const charCount = values.desc.length;
  const readingTime = getReadingTime(values.desc);
  const atCategoryLimit = values.categories.length >= LIMITS.categoriesMax;

  const clearFieldError = (field) => {
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
    if (formError) setFormError('');
  };

  const setField = (field, value) => {
    setValues((previous) => ({ ...previous, [field]: value }));
    clearFieldError(field);
  };

  const toggleCategory = (category) => {
    setValues((previous) => {
      const selected = previous.categories.includes(category);
      if (selected) {
        return { ...previous, categories: previous.categories.filter((item) => item !== category) };
      }
      if (previous.categories.length >= LIMITS.categoriesMax) return previous;
      return { ...previous, categories: [...previous.categories, category] };
    });
    clearFieldError('categories');
  };

  const handleFileChange = async (event) => {
    const file = event.target.files && event.target.files[0];
    // Reset the input so picking the same file again still triggers onChange.
    event.target.value = '';
    if (!file) return;

    const validation = validateImageFile(file);
    if (validation) {
      setUploadError(validation);
      return;
    }

    setUploadError('');
    setUploading(true);
    setUploadProgress(0);
    try {
      const { data } = await uploadApi.uploadImage(file, (progress) => setUploadProgress(progress));
      setValues((previous) => ({ ...previous, photo: data.image.url }));
      clearFieldError('photo');
      toast.success('Cover image uploaded.');
    } catch (error) {
      setUploadError(getApiError(error, 'Unable to upload that image. Please try again.').message);
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleRemoveCover = () => {
    setField('photo', '');
    setUploadError('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const focusFirstError = (fieldErrors) => {
    if (fieldErrors.title) titleRef.current?.focus();
    else if (fieldErrors.categories) categoryGroupRef.current?.focus();
    else if (fieldErrors.desc) descRef.current?.focus();
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current || uploading) return;

    const clientErrors = validatePost(values);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setFormError('Please fix the highlighted fields before publishing your story.');
      focusFirstError(clientErrors);
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    setFormError('');
    setErrors({});

    try {
      await onSubmit({
        title: values.title.trim().replace(/\s+/g, ' '),
        desc: values.desc.replace(/\r\n/g, '\n').trim(),
        categories: values.categories,
        photo: values.photo || '',
      });
      // Success: the parent navigates away and this component unmounts.
      // `submitting` intentionally stays true so the button cannot be pressed twice.
    } catch (error) {
      const apiError = getApiError(error, 'Unable to save your story. Please try again.');
      const serverFieldErrors = apiError.fieldErrors || {};
      if (Object.keys(serverFieldErrors).length > 0) {
        setErrors(serverFieldErrors);
        focusFirstError(serverFieldErrors);
      }
      setFormError(serverFieldErrors.form || apiError.message);
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6 sm:space-y-8">
      {formError && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-danger/20 bg-danger-soft p-4 text-sm text-ink"
        >
          <FiAlertCircle aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-danger" />
          <div>
            <p className="font-semibold">Your story isn&apos;t ready yet</p>
            <p className="mt-0.5 leading-relaxed text-ink/75">{formError}</p>
          </div>
        </div>
      )}

      {/* Title ------------------------------------------------------------ */}
      <section className="card p-5 sm:p-7">
        <div className="flex items-baseline justify-between gap-4">
          <label htmlFor="post-title" className="label mb-0">
            Title
          </label>
          <span
            className={`text-xs tabular-nums ${
              titleLength > LIMITS.titleMax ? 'font-semibold text-danger' : 'text-muted'
            }`}
          >
            {titleLength}/{LIMITS.titleMax}
          </span>
        </div>
        <input
          id="post-title"
          ref={titleRef}
          type="text"
          name="title"
          value={values.title}
          onChange={(event) => setField('title', event.target.value)}
          maxLength={LIMITS.titleMax}
          placeholder="A clear, specific title that earns attention"
          autoComplete="off"
          aria-invalid={errors.title ? 'true' : undefined}
          aria-describedby={errors.title ? 'post-title-error' : 'post-title-hint'}
          className={`input mt-2.5 font-display text-xl font-bold leading-snug tracking-[-0.01em] sm:text-2xl ${
            errors.title ? 'input-error' : ''
          }`}
        />
        {errors.title ? (
          <p id="post-title-error" role="alert" className="field-error">
            <FiAlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {errors.title}
          </p>
        ) : (
          <p id="post-title-hint" className="field-hint">
            Between {LIMITS.titleMin} and {LIMITS.titleMax} characters. Short, concrete titles travel furthest.
          </p>
        )}
      </section>

      {/* Cover image ------------------------------------------------------ */}
      <section className="card p-5 sm:p-7">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/75">Cover image</h2>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
              JPG, PNG or WebP, up to 5 MB. A 16:9 image looks best. Without one, Inkora uses its default cover.
            </p>
          </div>
        </div>

        <div className="relative mt-4 overflow-hidden rounded-lg border border-line bg-paper">
          <div className="relative aspect-[16/9] w-full bg-sand sm:aspect-[2.35/1]">
            <img
              src={resolveImageUrl(values.photo)}
              alt={values.photo ? 'Selected cover preview' : 'Inkora default cover preview'}
              onError={fallbackToDefaultCover}
              className="h-full w-full object-cover"
            />
            {!values.photo && (
              <span className="absolute left-3 top-3 rounded-full bg-ink/85 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-white">
                Default cover
              </span>
            )}
          </div>
        </div>

        <input
          ref={fileInputRef}
          id="cover-file"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          tabIndex={-1}
          onChange={handleFileChange}
          disabled={uploading}
        />

        {uploading && (
          <div className="mt-4" role="status" aria-live="polite">
            <div className="flex items-center justify-between text-xs font-medium text-muted">
              <span>Uploading cover…</span>
              <span className="tabular-nums">{uploadProgress}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-line">
              <div
                className="h-full rounded-full bg-accent transition-[width] duration-200"
                style={{ width: `${Math.max(8, uploadProgress)}%` }}
              />
            </div>
          </div>
        )}

        {uploadError && (
          <p role="alert" className="field-error">
            <FiAlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {uploadError}
          </p>
        )}

        {errors.photo && !uploadError && (
          <p role="alert" className="field-error">
            <FiAlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {errors.photo}
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => {
              setUploadError('');
              fileInputRef.current?.click();
            }}
            disabled={uploading || submitting}
          >
            {uploading ? (
              <span
                className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-line border-t-accent"
                aria-hidden="true"
              />
            ) : values.photo ? (
              <FiRefreshCw aria-hidden="true" className="h-3.5 w-3.5" />
            ) : (
              <FiUpload aria-hidden="true" className="h-3.5 w-3.5" />
            )}
            {uploading ? 'Uploading…' : values.photo ? 'Replace cover' : 'Upload cover'}
          </button>
          {values.photo && !uploading && (
            <button
              type="button"
              className="btn btn-ghost btn-sm text-muted hover:text-danger"
              onClick={handleRemoveCover}
              disabled={submitting}
            >
              <FiTrash2 aria-hidden="true" className="h-3.5 w-3.5" />
              Remove
            </button>
          )}
          <span className="text-xs text-muted">Uploaded images are stored on the server and validated by content type.</span>
        </div>
      </section>

      {/* Categories ------------------------------------------------------- */}
      <section className="card p-5 sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="post-categories-label" className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/75">
            Topics
          </h2>
          <span className="text-xs text-muted">
            {values.categories.length} of {LIMITS.categoriesMax} selected
          </span>
        </div>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
          Choose up to {LIMITS.categoriesMax} topics so the right readers can find your story.
        </p>

        <div
          id="post-categories"
          ref={categoryGroupRef}
          role="group"
          aria-labelledby="post-categories-label"
          aria-describedby={errors.categories ? 'post-categories-error' : 'post-categories-hint'}
          tabIndex={-1}
          className="mt-4 flex flex-wrap gap-2 outline-none"
        >
          {CATEGORIES.map((category) => {
            const selected = values.categories.includes(category);
            const disabled = !selected && atCategoryLimit;
            return (
              <button
                key={category}
                type="button"
                aria-pressed={selected}
                disabled={disabled || submitting}
                onClick={() => toggleCategory(category)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-surface disabled:cursor-not-allowed disabled:opacity-40 ${
                  selected
                    ? 'border-accent bg-accent text-white'
                    : 'border-line bg-surface text-ink/80 hover:border-ink/30 hover:text-ink'
                }`}
              >
                {selected && <FiCheck aria-hidden="true" className="h-3.5 w-3.5" />}
                {category}
              </button>
            );
          })}
        </div>

        {errors.categories && (
          <p id="post-categories-error" role="alert" className="field-error">
            <FiAlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {errors.categories}
          </p>
        )}
        <p id="post-categories-hint" className="field-hint">
          {atCategoryLimit
            ? 'You have reached the limit of five topics. Remove one to choose another.'
            : 'Selected topics appear on story cards and power the topic filters on the home page.'}
        </p>
      </section>

      {/* Story body ------------------------------------------------------- */}
      <section className="card p-5 sm:p-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <label htmlFor="post-desc" className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/75">
            Story
          </label>
          <span className="text-xs tabular-nums text-muted">
            {wordCount.toLocaleString('en-US')} {wordCount === 1 ? 'word' : 'words'} · {readingTime} min read
          </span>
        </div>
        <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
          Open with a paragraph that sets the scene. Use{' '}
          <code className="rounded bg-sand px-1.5 py-0.5 text-[12px] text-ink">## </code> for section headings,{' '}
          <code className="rounded bg-sand px-1.5 py-0.5 text-[12px] text-ink">&gt; </code> for a pull quote and{' '}
          <code className="rounded bg-sand px-1.5 py-0.5 text-[12px] text-ink">- </code> for lists.
        </p>

        <textarea
          id="post-desc"
          ref={descRef}
          name="desc"
          value={values.desc}
          onChange={(event) => setField('desc', event.target.value)}
          rows={16}
          maxLength={LIMITS.descMax}
          placeholder="Write your story here…"
          aria-invalid={errors.desc ? 'true' : undefined}
          aria-describedby={errors.desc ? 'post-desc-error' : 'post-desc-hint'}
          className={`input mt-3 min-h-[360px] resize-y font-serif text-[1.05rem] leading-[1.85] sm:min-h-[440px] ${
            errors.desc ? 'input-error' : ''
          }`}
        />

        {errors.desc && (
          <p id="post-desc-error" role="alert" className="field-error">
            <FiAlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
            {errors.desc}
          </p>
        )}

        <div id="post-desc-hint" className="mt-2.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-muted">
          <span className="tabular-nums">
            {charCount.toLocaleString('en-US')} / {LIMITS.descMax.toLocaleString('en-US')} characters
          </span>
          <span>At least {LIMITS.descMin} characters · plain text with simple markdown</span>
        </div>
      </section>

      {/* Actions ---------------------------------------------------------- */}
      <div className="flex flex-col-reverse gap-4 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <p className="max-w-md text-xs leading-relaxed text-muted">
          {isEdit
            ? 'Your changes go live as soon as you save. The original publish date is kept.'
            : 'Publishing shares your story with the Inkora community straight away. You can edit or delete it at any time.'}
        </p>
        <div className="flex items-center justify-end gap-2.5">
          <Link to={cancelTo} className="btn btn-secondary">
            {cancelLabel}
          </Link>
          <button
            type="submit"
            disabled={submitting || uploading}
            aria-busy={submitting ? 'true' : undefined}
            className="btn btn-primary btn-lg min-w-[160px]"
          >
            {submitting ? (
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                aria-hidden="true"
              />
            ) : (
              <FiSend aria-hidden="true" className="h-4 w-4" />
            )}
            {submitting
              ? isEdit
                ? 'Saving…'
                : 'Publishing…'
              : submitLabel || (isEdit ? 'Save changes' : 'Publish story')}
          </button>
        </div>
      </div>
    </form>
  );
}
