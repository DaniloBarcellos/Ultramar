// Checagens baratas feitas antes de qualquer consulta ao banco.
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
// Formato antigo (comment-<data>-<n>) continua aceito para comentários já salvos.
const COMMENT_ID = /^(?:comment-\d{1,15}-\d{1,4}|[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12})$/i;

export const MAX_COMMENT_LENGTH = 300;
export const MAX_AUTHOR_NAME_LENGTH = 30;

export const isUuid = (value: unknown): value is string =>
  typeof value === 'string' && UUID.test(value);

export const isCommentId = (value: unknown): value is string =>
  typeof value === 'string' && COMMENT_ID.test(value);

export const isReaction = (value: unknown): value is 'like' | 'dislike' =>
  value === 'like' || value === 'dislike';
