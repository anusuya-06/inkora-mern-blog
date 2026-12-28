import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FiAlertCircle, FiEdit2, FiMessageCircle, FiSend, FiTrash2 } from 'react-icons/fi';
import { commentApi, getApiError } from '../services/api';
import { useUser } from '../context/UserContext';
import { useToast } from '../context/ToastContext';
import { formatDate, formatRelativeTime, pluralize } from '../utils/format';
import { LIMITS, validateComment } from '../utils/validation';
import Avatar from './Avatar';
import ConfirmDialog from './ConfirmDialog';
import ErrorMessage from './ErrorMessage';

function CommentSkeleton() {
  return (
    <div className="flex gap-3.5 py-5" aria-hidden="true">
      <div className="h-9 w-9 shrink-0 animate-pulse rounded-full bg-line/70" />
      <div className="flex-1 space-y-2.5">
        <div className="h-3 w-36 animate-pulse rounded bg-line/70" />
        <div className="h-3.5 w-full animate-pulse rounded bg-line/70" />
        <div className="h-3.5 w-3/4 animate-pulse rounded bg-line/70" />
      </div>
    </div>
  );
}

function CommentItem({
  comment,
  isPostAuthor,
  currentUser,
  postAuthorId,
  isEditing,
  editText,
  editError,
  savingEdit,
  onEditTextChange,
  onStartEdit,
  onCancelEdit,
  onSaveEdit,
  onRequestDelete,
}) {
  const author = comment.userId || {};
  const authorId = author._id;
  const isOwn = Boolean(currentUser && authorId && currentUser._id === authorId);
  const canDelete = Boolean(currentUser && (isOwn || (postAuthorId && currentUser._id === postAuthorId)));
  const wasEdited =
    comment.updatedAt &&
    comment.createdAt &&
    new Date(comment.updatedAt).getTime() - new Date(comment.createdAt).getTime() > 1000;

  return (
    <li className="py-6 first:pt-2" data-testid="comment-item">
      <div className="flex gap-3.5">
        <Link
          to={authorId ? `/profile/${authorId}` : '/'}
          className="mt-0.5 shrink-0 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
          aria-label={`View ${author.username || 'reader'}'s profile`}
        >
          <Avatar src={author.profilePicture} name={author.username || 'Reader'} size="md" />
        </Link>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <Link
              to={authorId ? `/profile/${authorId}` : '/'}
              className="text-sm font-semibold text-ink transition hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              {author.username || 'Reader'}
            </Link>
            {isPostAuthor && (
              <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.1em] text-accent-hover">
                Author
              </span>
            )}
            <span className="text-xs text-muted">
              <time dateTime={comment.createdAt} title={formatDate(comment.createdAt)}>
                {formatRelativeTime(comment.createdAt)}
              </time>
              {wasEdited && <span className="ml-1.5 text-muted/80">(edited)</span>}
            </span>
          </div>

          {isEditing ? (
            <div className="mt-3">
              <label htmlFor={`edit-comment-${comment._id}`} className="sr-only">
                Edit comment
              </label>
              <textarea
                id={`edit-comment-${comment._id}`}
                value={editText}
                onChange={(event) => onEditTextChange(event.target.value)}
                rows={3}
                maxLength={LIMITS.commentMax}
                aria-invalid={editError ? 'true' : undefined}
                aria-describedby={editError ? `edit-comment-error-${comment._id}` : undefined}
                className={`input resize-y font-serif text-base leading-relaxed ${editError ? 'input-error' : ''}`}
              />
              {editError && (
                <p id={`edit-comment-error-${comment._id}`} role="alert" className="field-error">
                  <FiAlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                  {editError}
                </p>
              )}
              <div className="mt-3 flex items-center gap-2">
                <button type="button" onClick={onSaveEdit} disabled={savingEdit} className="btn btn-primary btn-sm">
                  {savingEdit ? 'Saving…' : 'Save changes'}
                </button>
                <button type="button" onClick={onCancelEdit} disabled={savingEdit} className="btn btn-ghost btn-sm">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              <p className="mt-1.5 whitespace-pre-line break-words font-serif text-[1.02rem] leading-relaxed text-ink/90">
                {comment.comment}
              </p>
              {(isOwn || canDelete) && (
                <div className="mt-2 flex items-center gap-1">
                  {isOwn && (
                    <button
                      type="button"
                      onClick={onStartEdit}
                      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted transition hover:bg-sand hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <FiEdit2 aria-hidden="true" className="h-3.5 w-3.5" />
                      Edit
                    </button>
                  )}
                  {canDelete && (
                    <button
                      type="button"
                      onClick={onRequestDelete}
                      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-medium text-muted transition hover:bg-danger-soft hover:text-danger focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                    >
                      <FiTrash2 aria-hidden="true" className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </li>
  );
}

/**
 * Full comments panel for an article: list, create form, inline editing and
 * confirmed deletion. Comment authors can edit their own comments; comment
 * authors and the story's author can delete comments.
 */
export default function Comment({ postId, postAuthorId, initialCount = 0, onCountChange }) {
  const { user } = useUser();
  const toast = useToast();
  const location = useLocation();

  const [reloadKey, setReloadKey] = useState(0);
  const requestKey = `${postId}|${reloadKey}`;
  const [result, setResult] = useState({ key: '', comments: [], error: '' });

  const [text, setText] = useState('');
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const commentInputRef = useRef(null);

  const [editingId, setEditingId] = useState(null);
  const [editText, setEditText] = useState('');
  const [editError, setEditError] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleteError, setDeleteError] = useState('');
  const [deleting, setDeleting] = useState(false);

  const countChangeRef = useRef(onCountChange);
  useEffect(() => {
    countChangeRef.current = onCountChange;
  });

  useEffect(() => {
    let active = true;
    const key = `${postId}|${reloadKey}`;
    commentApi
      .listByPost(postId)
      .then(({ data }) => {
        if (!active) return;
        const list = Array.isArray(data.comments) ? data.comments : [];
        setResult({ key, comments: list, error: '' });
        countChangeRef.current?.(typeof data.total === 'number' ? data.total : list.length);
      })
      .catch((error) => {
        if (!active) return;
        setResult({
          key,
          comments: [],
          error: getApiError(error, 'Unable to load comments right now.').message,
        });
      });
    return () => {
      active = false;
    };
  }, [postId, reloadKey]);

  const loading = result.key !== requestKey;
  const comments = result.key === requestKey ? result.comments : [];
  const loadError = result.key === requestKey ? result.error : '';

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (submittingRef.current) return;
    const validation = validateComment(text);
    if (validation) {
      setFormError(validation);
      commentInputRef.current?.focus();
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setFormError('');
    try {
      const { data } = await commentApi.create({ comment: text.trim(), postId });
      let nextCount = comments.length + 1;
      setResult((previous) => {
        if (previous.key !== requestKey) {
          nextCount = 1;
          return { key: requestKey, comments: [data.comment], error: '' };
        }
        nextCount = previous.comments.length + 1;
        return { ...previous, comments: [data.comment, ...previous.comments] };
      });
      setText('');
      toast.success('Comment posted.');
      countChangeRef.current?.(nextCount);
    } catch (error) {
      const apiError = getApiError(error, 'Unable to post your comment.');
      setFormError(apiError.fieldErrors.comment || apiError.message);
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const startEditing = (comment) => {
    setEditingId(comment._id);
    setEditText(comment.comment);
    setEditError('');
  };

  const cancelEditing = () => {
    setEditingId(null);
    setEditText('');
    setEditError('');
  };

  const handleSaveEdit = async (commentId) => {
    if (savingEdit) return;
    const validation = validateComment(editText);
    if (validation) {
      setEditError(validation);
      return;
    }
    setSavingEdit(true);
    setEditError('');
    try {
      const { data } = await commentApi.update(commentId, editText.trim());
      setResult((previous) =>
        previous.key === requestKey
          ? { ...previous, comments: previous.comments.map((item) => (item._id === commentId ? data.comment : item)) }
          : previous,
      );
      cancelEditing();
      toast.success('Comment updated.');
    } catch (error) {
      const apiError = getApiError(error, 'Unable to update your comment.');
      setEditError(apiError.fieldErrors.comment || apiError.message);
    } finally {
      setSavingEdit(false);
    }
  };

  const requestDelete = (comment) => {
    setDeleteError('');
    setDeleteTarget(comment);
  };

  const confirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    setDeleteError('');
    try {
      await commentApi.remove(deleteTarget._id);
      let nextCount = Math.max(0, comments.length - 1);
      setResult((previous) => {
        if (previous.key !== requestKey) return previous;
        const remaining = previous.comments.filter((item) => item._id !== deleteTarget._id);
        nextCount = remaining.length;
        return { ...previous, comments: remaining };
      });
      if (editingId === deleteTarget._id) cancelEditing();
      countChangeRef.current?.(nextCount);
      setDeleteTarget(null);
      toast.success('Comment deleted.');
    } catch (error) {
      setDeleteError(getApiError(error, 'Unable to delete this comment.').message);
    } finally {
      setDeleting(false);
    }
  };

  const count = loading ? initialCount : comments.length;

  return (
    <section aria-labelledby="comments-heading">
      <div className="flex items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Discussion</p>
          <h2
            id="comments-heading"
            className="mt-2 font-display text-[1.8rem] font-bold tracking-[-0.01em] text-ink sm:text-[2rem]"
          >
            Comments
          </h2>
        </div>
        <span
          data-testid="comment-count"
          className="shrink-0 rounded-full border border-line bg-surface px-3 py-1 text-xs font-semibold text-muted"
        >
          {count} {pluralize(count, 'comment')}
        </span>
      </div>

      {user ? (
        <form onSubmit={handleSubmit} noValidate className="mt-6 rounded-xl border border-line bg-surface p-5 sm:p-6">
          <div className="flex items-start gap-3.5">
            <Avatar src={user.profilePicture} name={user.username} size="md" className="mt-6 hidden sm:inline-flex" />
            <div className="min-w-0 flex-1">
              <label htmlFor="comment-text" className="block text-sm font-semibold text-ink">
                Add to the conversation
              </label>
              <p className="mt-0.5 text-[13px] text-muted">
                Signed in as {user.username}. Be generous and specific.
              </p>
              <textarea
                id="comment-text"
                ref={commentInputRef}
                value={text}
                onChange={(event) => {
                  setText(event.target.value);
                  if (formError) setFormError('');
                }}
                rows={4}
                maxLength={LIMITS.commentMax}
                placeholder="Share a thought, a question or a counterpoint…"
                aria-invalid={formError ? 'true' : undefined}
                aria-describedby={formError ? 'comment-error' : 'comment-counter'}
                className={`input mt-3 resize-y font-serif text-base leading-relaxed ${formError ? 'input-error' : ''}`}
              />
              <div className="mt-2.5 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-h-[20px]">
                  {formError ? (
                    <p id="comment-error" role="alert" className="field-error mt-0">
                      <FiAlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      {formError}
                    </p>
                  ) : (
                    <p id="comment-counter" className="text-xs text-muted">
                      {text.trim().length}/{LIMITS.commentMax} characters
                    </p>
                  )}
                </div>
                <button type="submit" disabled={submitting} className="btn btn-primary btn-sm self-end sm:self-auto">
                  <FiSend aria-hidden="true" className="h-3.5 w-3.5" />
                  {submitting ? 'Posting…' : 'Post comment'}
                </button>
              </div>
            </div>
          </div>
        </form>
      ) : (
        <div className="mt-6 flex flex-col items-start gap-4 rounded-xl border border-line bg-surface p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div>
            <p className="font-display text-xl font-bold text-ink">Have something to add?</p>
            <p className="mt-1 text-sm text-muted">Log in or create an account to join the discussion.</p>
          </div>
          <div className="flex shrink-0 gap-2.5">
            <Link to="/login" state={{ from: location }} className="btn btn-secondary btn-sm">
              Log in
            </Link>
            <Link to="/register" state={{ from: location }} className="btn btn-primary btn-sm">
              Create account
            </Link>
          </div>
        </div>
      )}

      <div className="mt-4">
        {loading && (
          <div role="status" aria-label="Loading comments" className="divide-y divide-line rounded-xl border border-line bg-surface px-5 py-2 sm:px-6">
            <CommentSkeleton />
            <CommentSkeleton />
            <CommentSkeleton />
          </div>
        )}

        {!loading && loadError && (
          <ErrorMessage
            title="Comments couldn't be loaded"
            message={loadError}
            onRetry={() => setReloadKey((value) => value + 1)}
          />
        )}

        {!loading && !loadError && comments.length === 0 && (
          <div className="flex flex-col items-center rounded-xl border border-dashed border-line bg-surface px-6 py-10 text-center">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-accent-soft text-accent">
              <FiMessageCircle aria-hidden="true" className="h-5 w-5" />
            </span>
            <p className="mt-3 font-display text-xl font-bold text-ink">No comments yet</p>
            <p className="mt-1 text-sm text-muted">
              {user ? 'Be the first to share what this story made you think about.' : 'Log in to start the conversation.'}
            </p>
          </div>
        )}

        {!loading && !loadError && comments.length > 0 && (
          <ul className="divide-y divide-line rounded-xl border border-line bg-surface px-5 sm:px-6">
            {comments.map((comment) => (
              <CommentItem
                key={comment._id}
                comment={comment}
                currentUser={user}
                postAuthorId={postAuthorId}
                isPostAuthor={Boolean(postAuthorId && comment.userId?._id === postAuthorId)}
                isEditing={editingId === comment._id}
                editText={editText}
                editError={editError}
                savingEdit={savingEdit}
                onEditTextChange={(value) => {
                  setEditText(value);
                  if (editError) setEditError('');
                }}
                onStartEdit={() => startEditing(comment)}
                onCancelEdit={cancelEditing}
                onSaveEdit={() => handleSaveEdit(comment._id)}
                onRequestDelete={() => requestDelete(comment)}
              />
            ))}
          </ul>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete this comment?"
        description={
          deleteTarget && deleteTarget.userId?._id !== user?._id
            ? 'As the author of this story you can remove this comment from the discussion. This cannot be undone.'
            : 'This comment will be permanently removed from the conversation. This cannot be undone.'
        }
        confirmLabel="Delete comment"
        loading={deleting}
        confirmDisabled={false}
        onConfirm={confirmDelete}
        onCancel={() => {
          if (!deleting) {
            setDeleteTarget(null);
            setDeleteError('');
          }
        }}
      >
        {deleteTarget && (
          <div className="rounded-lg bg-paper p-3.5 text-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-muted">
              {deleteTarget.userId?.username || 'Reader'} wrote
            </p>
            <p className="mt-1.5 line-clamp-3 font-serif leading-relaxed text-ink/80">{deleteTarget.comment}</p>
            {deleteError && (
              <p role="alert" className="field-error">
                <FiAlertCircle aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                {deleteError}
              </p>
            )}
          </div>
        )}
      </ConfirmDialog>
    </section>
  );
}
