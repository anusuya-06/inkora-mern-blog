import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  FiAlertCircle,
  FiCalendar,
  FiEdit3,
  FiFileText,
  FiLock,
  FiMail,
  FiShield,
  FiTrash2,
  FiUpload,
  FiUser,
} from 'react-icons/fi';
import Avatar from '../components/Avatar';
import ConfirmDialog from '../components/ConfirmDialog';
import EmptyState from '../components/EmptyState';
import ErrorMessage from '../components/ErrorMessage';
import HomePosts from '../components/HomePosts';
import { PostGridSkeleton } from '../components/Loader';
import { useUser } from '../context/UserContext';
import { useToast } from '../context/ToastContext';
import { getApiError, postApi, uploadApi, userApi } from '../services/api';
import { formatDate, pluralize } from '../utils/format';
import {
  LIMITS,
  validateImageFile,
  validatePasswordChange,
  validateProfileUpdate,
} from '../utils/validation';

const DEFAULT_AVATAR_PATH = '/images/avatars/default.svg';
const POSTS_PAGE_SIZE = 6;

const OWNER_TABS = [
  { key: 'stories', label: 'Stories' },
  { key: 'profile', label: 'Edit profile' },
  { key: 'password', label: 'Password' },
  { key: 'danger', label: 'Delete account' },
];

function ProfileSkeleton() {
  return (
    <div className="container-site py-8 sm:py-12" role="status" aria-label="Loading profile">
      <div className="overflow-hidden rounded-2xl border border-line bg-surface">
        <div className="h-28 animate-pulse bg-line/70 sm:h-36" aria-hidden="true" />
        <div className="px-5 pb-7 sm:px-8">
          <div className="-mt-12 h-24 w-24 animate-pulse rounded-full border-4 border-surface bg-line/70 sm:-mt-14 sm:h-28 sm:w-28" aria-hidden="true" />
          <div className="mt-4 space-y-3" aria-hidden="true">
            <div className="h-8 w-52 animate-pulse rounded bg-line/70" />
            <div className="h-4 w-full max-w-lg animate-pulse rounded bg-line/70" />
            <div className="h-4 w-72 animate-pulse rounded bg-line/70" />
            <div className="flex gap-3 pt-2">
              <div className="h-8 w-32 animate-pulse rounded-full bg-line/70" />
              <div className="h-8 w-40 animate-pulse rounded-full bg-line/70" />
            </div>
          </div>
        </div>
      </div>
      <div className="mt-10">
        <PostGridSkeleton count={3} />
      </div>
    </div>
  );
}

function MetaPill({ icon: Icon, children }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-paper px-3 py-1.5 text-xs font-medium text-ink/80">
      <Icon aria-hidden="true" className="h-3.5 w-3.5 text-accent" />
      {children}
    </span>
  );
}

function ProfileHeader({ profile, isOwner, onEditProfile }) {
  const postCount = profile.postCount ?? 0;
  return (
    <section aria-labelledby="profile-name" className="overflow-hidden rounded-2xl border border-line bg-surface shadow-card">
      <div className="relative h-28 overflow-hidden bg-ink sm:h-36">
        <div aria-hidden="true" className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full border border-white/10" />
        <div aria-hidden="true" className="pointer-events-none absolute right-16 -top-6 h-32 w-32 rounded-full border border-white/10" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-24 right-40 h-48 w-48 rounded-full bg-accent/25" />
        <div aria-hidden="true" className="pointer-events-none absolute -bottom-16 -left-10 h-40 w-40 rounded-full border border-white/[0.07]" />
        <p className="absolute bottom-4 right-5 hidden font-serif text-sm italic text-white/55 sm:block">
          Ideas worth sharing.
        </p>
      </div>

      <div className="px-5 pb-7 sm:px-8 sm:pb-8">
        <div className="-mt-12 flex flex-col gap-4 sm:-mt-14 sm:flex-row sm:items-end sm:justify-between">
          <Avatar
            src={profile.profilePicture}
            name={profile.username}
            size="xl"
            className="border-4 border-surface shadow-card"
          />

          <div className="flex flex-wrap items-center gap-2.5 pb-1">
            {isOwner ? (
              <>
                <button type="button" onClick={onEditProfile} className="btn btn-secondary btn-sm">
                  <FiEdit3 aria-hidden="true" className="h-3.5 w-3.5" />
                  Edit profile
                </button>
                <Link to="/create-post" className="btn btn-primary btn-sm">
                  <FiEdit3 aria-hidden="true" className="h-3.5 w-3.5" />
                  Write a story
                </Link>
              </>
            ) : (
              <MetaPill icon={FiFileText}>
                {postCount} {pluralize(postCount, 'story', 'stories')}
              </MetaPill>
            )}
          </div>
        </div>

        <div className="mt-4">
          <h1
            id="profile-name"
            className="break-words font-display text-[2rem] font-bold leading-tight tracking-[-0.02em] text-ink sm:text-[2.5rem]"
          >
            {profile.username}
          </h1>

          {isOwner && profile.email && (
            <p className="mt-2 inline-flex max-w-full items-center gap-2 text-sm text-muted">
              <FiMail aria-hidden="true" className="h-4 w-4 shrink-0 text-accent" />
              <span className="truncate">{profile.email}</span>
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-accent-hover">
                Only visible to you
              </span>
            </p>
          )}

          <p className="mt-4 max-w-2xl whitespace-pre-line break-words font-serif text-[1.05rem] leading-relaxed text-ink/80">
            {profile.bio || (
              <span className="italic text-muted">
                {isOwner
                  ? 'Your bio is empty. Add a sentence or two about what you write and why.'
                  : `${profile.username} hasn't written a bio yet.`}
              </span>
            )}
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-2.5">
            <MetaPill icon={FiFileText}>
              {postCount} {pluralize(postCount, 'story', 'stories')}
            </MetaPill>
            {profile.createdAt && (
              <MetaPill icon={FiCalendar}>
                Joined {formatDate(profile.createdAt)}
              </MetaPill>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function FieldMessage({ id, children }) {
  return (
    <p id={id} role="alert" className="field-error">
      <FiAlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
      {children}
    </p>
  );
}

function ProfileSettings({ profile, onProfileChange, refreshUser }) {
  const toast = useToast();
  const [form, setForm] = useState({
    username: profile.username || '',
    bio: profile.bio || '',
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const usernameRef = useRef(null);
  const bioRef = useRef(null);

  const [avatarBusy, setAvatarBusy] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const fileInputRef = useRef(null);
  const hasCustomPhoto = Boolean(
    profile.profilePicture && profile.profilePicture !== DEFAULT_AVATAR_PATH,
  );

  const bioLength = form.bio.trim().length;

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
    if (formError) setFormError('');
  };

  const handleAvatarSelected = async (event) => {
    const file = event.target.files && event.target.files[0];
    event.target.value = '';
    if (!file || avatarBusy) return;

    const validation = validateImageFile(file);
    if (validation) {
      setAvatarError(validation);
      return;
    }

    setAvatarError('');
    setAvatarBusy(true);
    try {
      const { data: uploadData } = await uploadApi.uploadImage(file);
      const { data } = await userApi.update(profile._id, {
        profilePicture: uploadData.image.url,
      });
      onProfileChange(data.user);
      refreshUser().catch(() => {});
      toast.success('Profile photo updated.');
    } catch (error) {
      setAvatarError(getApiError(error, 'Unable to update your profile photo. Please try again.').message);
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleRemoveAvatar = async () => {
    if (avatarBusy) return;
    setAvatarError('');
    setAvatarBusy(true);
    try {
      const { data } = await userApi.update(profile._id, { profilePicture: '' });
      onProfileChange(data.user);
      refreshUser().catch(() => {});
      toast.success('Profile photo removed.');
    } catch (error) {
      setAvatarError(getApiError(error, 'Unable to remove your profile photo. Please try again.').message);
    } finally {
      setAvatarBusy(false);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (savingRef.current) return;

    const clientErrors = validateProfileUpdate(form);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setFormError('Please fix the highlighted fields before saving.');
      if (clientErrors.username) usernameRef.current?.focus();
      else if (clientErrors.bio) bioRef.current?.focus();
      return;
    }

    savingRef.current = true;
    setSaving(true);
    setFormError('');
    setErrors({});
    try {
      const { data } = await userApi.update(profile._id, {
        username: form.username.trim(),
        bio: form.bio.trim(),
      });
      onProfileChange(data.user);
      refreshUser().catch(() => {});
      setForm({ username: data.user.username, bio: data.user.bio || '' });
      toast.success('Profile updated successfully.');
    } catch (error) {
      const apiError = getApiError(error, 'Unable to save your profile right now. Please try again.');
      if (Object.keys(apiError.fieldErrors).length > 0) {
        setErrors(apiError.fieldErrors);
        if (apiError.fieldErrors.username) usernameRef.current?.focus();
        else if (apiError.fieldErrors.bio) bioRef.current?.focus();
      }
      setFormError(apiError.message);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="card p-5 sm:p-8">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
          <FiUser aria-hidden="true" className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-display text-2xl font-bold tracking-[-0.01em] text-ink">Profile details</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            This is how readers see you across Inkora — on your stories, comments and profile page.
          </p>
        </div>
      </div>

      {/* Profile photo ---------------------------------------------------- */}
      <div className="mt-7 flex flex-col gap-5 border-t border-line pt-7 sm:flex-row sm:items-center">
        <Avatar
          src={profile.profilePicture}
          name={profile.username}
          size="xl"
          className="border-4 border-surface shadow-card"
        />
        <div className="min-w-0">
          <p className="text-sm font-semibold text-ink">Profile photo</p>
          <p className="mt-1 max-w-md text-[13px] leading-relaxed text-muted">
            JPG, PNG or WebP, up to 5 MB. Square images look best. Changes are saved as soon as the
            upload finishes.
          </p>
          <input
            ref={fileInputRef}
            id="profile-avatar-file"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            tabIndex={-1}
            disabled={avatarBusy}
            onChange={handleAvatarSelected}
          />
          <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              disabled={avatarBusy}
              onClick={() => {
                setAvatarError('');
                fileInputRef.current?.click();
              }}
            >
              {avatarBusy ? (
                <span
                  className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-line border-t-accent"
                  aria-hidden="true"
                />
              ) : (
                <FiUpload aria-hidden="true" className="h-3.5 w-3.5" />
              )}
              {avatarBusy ? 'Uploading…' : hasCustomPhoto ? 'Replace photo' : 'Upload photo'}
            </button>
            {hasCustomPhoto && (
              <button
                type="button"
                className="btn btn-ghost btn-sm text-muted hover:text-danger"
                disabled={avatarBusy}
                onClick={handleRemoveAvatar}
              >
                <FiTrash2 aria-hidden="true" className="h-3.5 w-3.5" />
                Remove photo
              </button>
            )}
          </div>
          {avatarError && <FieldMessage id="avatar-error">{avatarError}</FieldMessage>}
        </div>
      </div>

      {/* Details form ----------------------------------------------------- */}
      <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5 border-t border-line pt-7">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-lg border border-danger/20 bg-danger-soft p-3.5 text-sm text-ink"
          >
            <FiAlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
            <p className="leading-snug">{formError}</p>
          </div>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <div className="flex items-baseline justify-between">
              <label htmlFor="profile-username" className="label">
                Username
              </label>
              <span className="text-xs tabular-nums text-muted">
                {form.username.trim().length}/{LIMITS.usernameMax}
              </span>
            </div>
            <input
              id="profile-username"
              ref={usernameRef}
              type="text"
              name="username"
              autoComplete="username"
              value={form.username}
              maxLength={LIMITS.usernameMax}
              onChange={(event) => updateField('username', event.target.value)}
              aria-invalid={errors.username ? 'true' : undefined}
              aria-describedby={errors.username ? 'profile-username-error' : 'profile-username-hint'}
              className={`input ${errors.username ? 'input-error' : ''}`}
            />
            {errors.username ? (
              <FieldMessage id="profile-username-error">{errors.username}</FieldMessage>
            ) : (
              <p id="profile-username-hint" className="field-hint">
                {LIMITS.usernameMin}–{LIMITS.usernameMax} characters: letters, numbers and underscores.
              </p>
            )}
          </div>

          <div>
            <label htmlFor="profile-email" className="label">
              Email address
            </label>
            <input
              id="profile-email"
              type="email"
              value={profile.email || ''}
              readOnly
              disabled
              aria-describedby="profile-email-hint"
              className="input"
            />
            <p id="profile-email-hint" className="field-hint">
              Private — only you can see it. Used to log in.
            </p>
          </div>
        </div>

        <div>
          <div className="flex items-baseline justify-between">
            <label htmlFor="profile-bio" className="label">
              Bio
            </label>
            <span
              className={`text-xs tabular-nums ${
                bioLength > LIMITS.bioMax ? 'font-semibold text-danger' : 'text-muted'
              }`}
            >
              {bioLength}/{LIMITS.bioMax}
            </span>
          </div>
          <textarea
            id="profile-bio"
            ref={bioRef}
            name="bio"
            rows={4}
            value={form.bio}
            onChange={(event) => updateField('bio', event.target.value)}
            placeholder="What do you write about? What should readers know about you?"
            aria-invalid={errors.bio ? 'true' : undefined}
            aria-describedby={errors.bio ? 'profile-bio-error' : 'profile-bio-hint'}
            className={`input resize-y font-serif text-base leading-relaxed ${errors.bio ? 'input-error' : ''}`}
          />
          {errors.bio ? (
            <FieldMessage id="profile-bio-error">{errors.bio}</FieldMessage>
          ) : (
            <p id="profile-bio-hint" className="field-hint">
              Up to {LIMITS.bioMax} characters. Shown on your profile and beneath your stories.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving && (
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                aria-hidden="true"
              />
            )}
            {saving ? 'Saving…' : 'Save profile'}
          </button>
        </div>
      </form>
    </div>
  );
}

function PasswordSettings({ profileId }) {
  const toast = useToast();
  const [form, setForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const currentRef = useRef(null);
  const nextRef = useRef(null);
  const confirmRef = useRef(null);

  const updateField = (field, value) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => {
      if (!previous[field]) return previous;
      const next = { ...previous };
      delete next[field];
      return next;
    });
    if (formError) setFormError('');
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (savingRef.current) return;

    const clientErrors = validatePasswordChange(form);
    if (Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      setFormError('');
      if (clientErrors.currentPassword) currentRef.current?.focus();
      else if (clientErrors.newPassword) nextRef.current?.focus();
      else if (clientErrors.confirmPassword) confirmRef.current?.focus();
      return;
    }

    savingRef.current = true;
    setSaving(true);
    setFormError('');
    setErrors({});
    try {
      const { data } = await userApi.update(profileId, {
        currentPassword: form.currentPassword,
        newPassword: form.newPassword,
      });
      toast.success(data.message || 'Password updated successfully.');
      setForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      const apiError = getApiError(error, 'Unable to update your password right now. Please try again.');
      if (Object.keys(apiError.fieldErrors).length > 0) {
        setErrors(apiError.fieldErrors);
        if (apiError.fieldErrors.currentPassword) currentRef.current?.focus();
        else if (apiError.fieldErrors.newPassword) nextRef.current?.focus();
      }
      setFormError(apiError.message);
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  return (
    <div className="card max-w-2xl p-5 sm:p-8">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
          <FiLock aria-hidden="true" className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-display text-2xl font-bold tracking-[-0.01em] text-ink">Change password</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Confirm your current password, then choose a new one of at least {LIMITS.passwordMin}{' '}
            characters. Other devices signed in to your account will need to log in again.
          </p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5 border-t border-line pt-7">
        {formError && (
          <div
            role="alert"
            className="flex items-start gap-3 rounded-lg border border-danger/20 bg-danger-soft p-3.5 text-sm text-ink"
          >
            <FiAlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
            <p className="leading-snug">{formError}</p>
          </div>
        )}

        <div>
          <label htmlFor="password-current" className="label">
            Current password
          </label>
          <input
            id="password-current"
            ref={currentRef}
            type="password"
            name="currentPassword"
            autoComplete="current-password"
            value={form.currentPassword}
            onChange={(event) => updateField('currentPassword', event.target.value)}
            aria-invalid={errors.currentPassword ? 'true' : undefined}
            aria-describedby={errors.currentPassword ? 'password-current-error' : undefined}
            className={`input ${errors.currentPassword ? 'input-error' : ''}`}
          />
          {errors.currentPassword && (
            <FieldMessage id="password-current-error">{errors.currentPassword}</FieldMessage>
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="password-new" className="label">
              New password
            </label>
            <input
              id="password-new"
              ref={nextRef}
              type="password"
              name="newPassword"
              autoComplete="new-password"
              value={form.newPassword}
              onChange={(event) => updateField('newPassword', event.target.value)}
              placeholder={`${LIMITS.passwordMin}+ characters`}
              aria-invalid={errors.newPassword ? 'true' : undefined}
              aria-describedby={errors.newPassword ? 'password-new-error' : undefined}
              className={`input ${errors.newPassword ? 'input-error' : ''}`}
            />
            {errors.newPassword && (
              <FieldMessage id="password-new-error">{errors.newPassword}</FieldMessage>
            )}
          </div>

          <div>
            <label htmlFor="password-confirm" className="label">
              Confirm new password
            </label>
            <input
              id="password-confirm"
              ref={confirmRef}
              type="password"
              name="confirmPassword"
              autoComplete="new-password"
              value={form.confirmPassword}
              onChange={(event) => updateField('confirmPassword', event.target.value)}
              aria-invalid={errors.confirmPassword ? 'true' : undefined}
              aria-describedby={errors.confirmPassword ? 'password-confirm-error' : undefined}
              className={`input ${errors.confirmPassword ? 'input-error' : ''}`}
            />
            {errors.confirmPassword && (
              <FieldMessage id="password-confirm-error">{errors.confirmPassword}</FieldMessage>
            )}
          </div>
        </div>

        <div className="flex justify-end pt-1">
          <button type="submit" disabled={saving} className="btn btn-primary">
            {saving && (
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white"
                aria-hidden="true"
              />
            )}
            {saving ? 'Updating…' : 'Update password'}
          </button>
        </div>
      </form>
    </div>
  );
}

function DangerZone({ profile, onDeleted }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [understood, setUnderstood] = useState(false);
  const [error, setError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const postCount = profile.postCount ?? 0;

  const closeDialog = () => {
    if (deleting) return;
    setOpen(false);
    setPassword('');
    setUnderstood(false);
    setError('');
  };

  const handleDelete = async () => {
    if (deleting) return;
    if (!password) {
      setError('Enter your password to confirm account deletion.');
      return;
    }
    if (!understood) {
      setError('Tick the confirmation box to continue.');
      return;
    }
    setDeleting(true);
    setError('');
    try {
      await userApi.remove(profile._id, password);
      onDeleted();
    } catch (failure) {
      const apiError = getApiError(failure, 'Unable to delete your account right now. Please try again.');
      setError(apiError.fieldErrors.password || apiError.message);
      setDeleting(false);
    }
  };

  return (
    <div className="card max-w-2xl border-danger/25 p-5 sm:p-8">
      <div className="flex items-start gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-danger-soft text-danger">
          <FiAlertCircle aria-hidden="true" className="h-5 w-5" />
        </span>
        <div>
          <h2 className="font-display text-2xl font-bold tracking-[-0.01em] text-ink">Delete account</h2>
          <p className="mt-1 text-sm leading-relaxed text-muted">
            Deleting your account is permanent. There is no undo and nothing can be recovered.
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-danger/20 bg-danger-soft/60 p-4 sm:p-5">
        <p className="text-sm font-semibold text-ink">What will be permanently removed</p>
        <ul className="mt-3 space-y-2 text-sm text-ink/80">
          <li className="flex items-start gap-2">
            <FiTrash2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
            Your profile, bio and profile photo
          </li>
          <li className="flex items-start gap-2">
            <FiTrash2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
            All {postCount} of your published {pluralize(postCount, 'story', 'stories')} and their uploaded covers
          </li>
          <li className="flex items-start gap-2">
            <FiTrash2 aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-danger" />
            Comments you have written and every comment left on your stories
          </li>
        </ul>
      </div>

      <button
        type="button"
        onClick={() => setOpen(true)}
        className="btn btn-danger-outline mt-6"
      >
        <FiTrash2 aria-hidden="true" className="h-4 w-4" />
        Delete my account
      </button>

      <ConfirmDialog
        open={open}
        title="Permanently delete your account?"
        description={`We'll remove your profile, ${postCount} ${pluralize(postCount, 'story', 'stories')} and all related comments and images. This cannot be undone.`}
        confirmLabel="Delete account forever"
        cancelLabel="Keep my account"
        loading={deleting}
        confirmDisabled={!password || !understood}
        onConfirm={handleDelete}
        onCancel={closeDialog}
        icon={FiAlertCircle}
      >
        <div className="space-y-4">
          <div>
            <label htmlFor="delete-account-password" className="label">
              Enter your password to confirm
            </label>
            <input
              id="delete-account-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (error) setError('');
              }}
              aria-invalid={error ? 'true' : undefined}
              aria-describedby={error ? 'delete-account-error' : 'delete-account-hint'}
              className={`input ${error ? 'input-error' : ''}`}
            />
            {!error && (
              <p id="delete-account-hint" className="field-hint">
                Your password is checked on the server before anything is deleted.
              </p>
            )}
          </div>

          <label
            htmlFor="delete-account-understood"
            className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-line bg-paper p-3.5 text-sm leading-snug text-ink/85"
          >
            <input
              id="delete-account-understood"
              type="checkbox"
              checked={understood}
              onChange={(event) => {
                setUnderstood(event.target.checked);
                if (error) setError('');
              }}
              className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded border-line accent-[#b42318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            />
            <span>
              I understand that my account, my stories, my comments and uploaded images will be
              permanently deleted.
            </span>
          </label>

          {error && <FieldMessage id="delete-account-error">{error}</FieldMessage>}
        </div>
      </ConfirmDialog>
    </div>
  );
}

function StoriesPanel({ profile, isOwner, postsState, postsLoading, onRetryPosts, onPageChange }) {
  const posts = postsLoading ? [] : postsState.posts;
  const pagination = postsLoading ? null : postsState.pagination;
  const error = postsLoading ? '' : postsState.error;

  const emptyState = isOwner ? (
    <EmptyState
      icon={FiEdit3}
      title="You haven't published a story yet"
      description="Your published stories will appear here. Share the first idea you can't stop thinking about."
      action={
        <Link to="/create-post" className="btn btn-primary">
          <FiEdit3 aria-hidden="true" className="h-4 w-4" />
          Write your first story
        </Link>
      }
    />
  ) : (
    <EmptyState
      icon={FiFileText}
      title={`${profile.username} hasn't published yet`}
      description="When a new story goes live, it will show up here alongside their other writing."
    />
  );

  return (
    <section aria-label="Published stories">
      <div className="mb-6 flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">{isOwner ? 'Your portfolio' : 'Published work'}</p>
          <h2 className="mt-1.5 font-display text-[1.7rem] font-bold tracking-[-0.015em] text-ink sm:text-[2rem]">
            {isOwner ? 'Your stories' : `Stories by ${profile.username}`}
          </h2>
        </div>
      </div>

      {postsLoading ? (
        <PostGridSkeleton count={3} />
      ) : (
        <HomePosts
          posts={posts}
          error={error}
          onRetry={onRetryPosts}
          emptyState={emptyState}
          pagination={pagination}
          onPageChange={onPageChange}
        />
      )}
    </section>
  );
}

function ProfileView({ userId }) {
  const { user: currentUser, refreshUser, setUser } = useUser();
  const toast = useToast();
  const navigate = useNavigate();

  const [reloadKey, setReloadKey] = useState(0);
  const profileKey = `profile|${reloadKey}`;
  const [profileState, setProfileState] = useState({ key: '', profile: null, error: '', status: 0 });

  useEffect(() => {
    let active = true;
    const key = `profile|${reloadKey}`;
    userApi
      .getById(userId)
      .then(({ data }) => {
        if (!active) return;
        setProfileState({ key, profile: data.user, error: '', status: 0 });
      })
      .catch((error) => {
        if (!active) return;
        const apiError = getApiError(error, 'Unable to load this profile right now.');
        setProfileState({ key, profile: null, error: apiError.message, status: apiError.status });
      });
    return () => {
      active = false;
    };
  }, [userId, reloadKey]);

  const profileLoading = profileState.key !== profileKey;
  const profile = profileState.key === profileKey ? profileState.profile : null;
  const profileError = profileState.key === profileKey ? profileState.error : '';
  const profileStatus = profileState.key === profileKey ? profileState.status : 0;

  const isOwner = Boolean(profile && currentUser && currentUser._id === profile._id);

  const [page, setPage] = useState(1);
  const [postsReloadKey, setPostsReloadKey] = useState(0);
  const postsKey = `${page}|${postsReloadKey}`;
  const [postsState, setPostsState] = useState({ key: '', posts: [], pagination: null, error: '' });

  useEffect(() => {
    let active = true;
    const key = `${page}|${postsReloadKey}`;
    postApi
      .listByUser(userId, { page, limit: POSTS_PAGE_SIZE, sort: 'latest' })
      .then(({ data }) => {
        if (!active) return;
        setPostsState({
          key,
          posts: Array.isArray(data.posts) ? data.posts : [],
          pagination: data.pagination || null,
          error: '',
        });
      })
      .catch((error) => {
        if (!active) return;
        setPostsState({
          key,
          posts: [],
          pagination: null,
          error: getApiError(error, 'Unable to load these stories right now.').message,
        });
      });
    return () => {
      active = false;
    };
  }, [userId, page, postsReloadKey]);

  const postsLoading = postsState.key !== postsKey;

  const [activeTab, setActiveTab] = useState('stories');
  const [settingsEpoch, setSettingsEpoch] = useState(0);
  const tabListRef = useRef(null);

  const handleProfileChange = (updated) => {
    setProfileState((previous) => {
      if (!previous.profile) return previous;
      return {
        ...previous,
        profile: { ...previous.profile, ...updated, isOwner: true },
      };
    });
    // Story cards embed the author's username and photo, so refresh them when those change.
    if (
      profile
      && (updated.username !== profile.username || updated.profilePicture !== profile.profilePicture)
    ) {
      setPostsReloadKey((value) => value + 1);
    }
  };

  const handleDeleted = () => {
    setUser(null);
    toast.info('Your account and all of its content have been permanently deleted.');
    navigate('/', { replace: true });
  };

  const handleTabKeys = (event) => {
    const keys = ['ArrowRight', 'ArrowLeft', 'Home', 'End'];
    if (!keys.includes(event.key)) return;
    const tabs = Array.from(tabListRef.current?.querySelectorAll('[role="tab"]') || []);
    const currentIndex = tabs.indexOf(document.activeElement);
    if (currentIndex === -1) return;
    event.preventDefault();
    let nextIndex = currentIndex;
    if (event.key === 'ArrowRight') nextIndex = (currentIndex + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') nextIndex = (currentIndex - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = tabs.length - 1;
    const nextTab = tabs[nextIndex];
    nextTab.focus();
    const nextKey = nextTab.dataset.tabKey;
    if (nextKey) {
      setActiveTab(nextKey);
      if (nextKey === 'profile') setSettingsEpoch((value) => value + 1);
    }
  };

  const selectTab = (key) => {
    setActiveTab(key);
    if (key === 'profile') setSettingsEpoch((value) => value + 1);
  };

  if (profileLoading) {
    return <ProfileSkeleton />;
  }

  if (!profile) {
    const missing = profileStatus === 404 || profileStatus === 400;
    return (
      <div className="container-site py-16 sm:py-24">
        <div className="mx-auto max-w-xl">
          {missing ? (
            <EmptyState
              icon={FiUser}
              title="We couldn't find that profile"
              description="This account may have been deleted, or the link might be incorrect."
              action={
                <Link to="/" className="btn btn-primary">
                  Back to home
                </Link>
              }
            />
          ) : (
            <ErrorMessage
              title="We couldn't load this profile"
              message={profileError}
              onRetry={() => setReloadKey((value) => value + 1)}
            />
          )}
        </div>
      </div>
    );
  }

  const tabs = isOwner ? OWNER_TABS : [];

  return (
    <div className="container-site py-8 sm:py-12">
      <div className="animate-fade-up">
        <ProfileHeader
          profile={profile}
          isOwner={isOwner}
          onEditProfile={() => selectTab('profile')}
        />

        {isOwner && (
          <div className="mt-7 border-b border-line">
            <div
              ref={tabListRef}
              role="tablist"
              aria-label="Profile sections"
              onKeyDown={handleTabKeys}
              className="no-scrollbar -mb-px flex gap-1 overflow-x-auto"
            >
              {tabs.map((tab) => {
                const selected = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    id={`profile-tab-${tab.key}`}
                    data-tab-key={tab.key}
                    aria-selected={selected}
                    aria-controls={`profile-panel-${tab.key}`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => selectTab(tab.key)}
                    className={`inline-flex shrink-0 items-center gap-2 whitespace-nowrap border-b-2 px-4 py-3 text-sm font-semibold transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent ${
                      selected
                        ? 'border-accent text-ink'
                        : 'border-transparent text-muted hover:border-ink/20 hover:text-ink'
                    }`}
                  >
                    {tab.key === 'stories' && <FiFileText aria-hidden="true" className="h-4 w-4" />}
                    {tab.key === 'profile' && <FiUser aria-hidden="true" className="h-4 w-4" />}
                    {tab.key === 'password' && <FiLock aria-hidden="true" className="h-4 w-4" />}
                    {tab.key === 'danger' && <FiShield aria-hidden="true" className="h-4 w-4" />}
                    {tab.label}
                    {tab.key === 'stories' && (
                      <span className="rounded-full bg-sand px-2 py-0.5 text-[11px] font-semibold tabular-nums text-ink/70">
                        {profile.postCount ?? 0}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div
          id={`profile-panel-${isOwner ? activeTab : 'stories'}`}
          role={isOwner ? 'tabpanel' : undefined}
          aria-labelledby={isOwner ? `profile-tab-${activeTab}` : undefined}
          className="mt-8 sm:mt-10"
        >
          {(!isOwner || activeTab === 'stories') && (
            <StoriesPanel
              profile={profile}
              isOwner={isOwner}
              postsState={postsState}
              postsLoading={postsLoading}
              onRetryPosts={() => setPostsReloadKey((value) => value + 1)}
              onPageChange={(nextPage) => setPage(nextPage)}
            />
          )}

          {isOwner && activeTab === 'profile' && (
            <ProfileSettings
              key={`settings-${settingsEpoch}`}
              profile={profile}
              onProfileChange={handleProfileChange}
              refreshUser={refreshUser}
            />
          )}

          {isOwner && activeTab === 'password' && <PasswordSettings profileId={profile._id} />}

          {isOwner && activeTab === 'danger' && (
            <DangerZone profile={profile} onDeleted={handleDeleted} />
          )}
        </div>
      </div>
    </div>
  );
}

export default function Profile() {
  const { id } = useParams();
  return <ProfileView key={id} userId={id} />;
}
