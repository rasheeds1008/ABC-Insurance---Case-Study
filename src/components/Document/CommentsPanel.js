import React, { useState } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { addComment } from '../../store/slices/documentsSlice';
import { usePermissions } from '../../hooks/usePermissions';
import { PERMISSIONS } from '../../utils/rbac';

// Page-level comments for the active page. Comments are keyed by page number so
// split/merge/delete operations remap them alongside the pages.
export default function CommentsPanel({ activePage }) {
  const dispatch = useDispatch();
  const comments = useSelector((s) => s.documents.comments[activePage] || EMPTY);
  const userName = useSelector((s) => s.auth.name);
  const perms = usePermissions();
  const canComment = perms.can(PERMISSIONS.COMMENT_DOCUMENT);
  const [text, setText] = useState('');

  const submit = (e) => {
    e.preventDefault();
    if (!text.trim()) return;
    dispatch(
      addComment({
        pageNumber: activePage,
        comment: {
          id: `c-${Date.now()}`,
          author: userName,
          text: text.trim(),
          at: new Date().toISOString(),
        },
      })
    );
    setText('');
  };

  return (
    <aside className="comments">
      <h3 className="comments__title">Comments · Page {activePage}</h3>

      <div className="comments__list">
        {comments.length === 0 && <p className="muted">No comments on this page.</p>}
        {comments.map((c) => (
          <div key={c.id} className="comment">
            <div className="comment__head">
              <strong>{c.author}</strong>
              <span className="muted">{new Date(c.at).toLocaleTimeString()}</span>
            </div>
            <p className="comment__body">{c.text}</p>
          </div>
        ))}
      </div>

      {canComment ? (
        <form className="comments__form" onSubmit={submit}>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={`Comment on page ${activePage}…`}
            rows={3}
          />
          <button className="btn btn--primary" type="submit">
            Add comment
          </button>
        </form>
      ) : (
        <p className="muted comments__readonly">You do not have permission to comment.</p>
      )}
    </aside>
  );
}

const EMPTY = [];
