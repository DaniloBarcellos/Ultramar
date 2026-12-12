import { useEffect, useState } from 'react';
import {
  commentOnPost24,
  createArtistPost24,
  fetchArtistPost24,
  reactToPost24,
  reactToPost24Comment,
  type ApiPost24Comment,
  type ApiPost24Data,
} from '../services/api';

export type Post24Comment = ApiPost24Comment;
export type Post24Data = ApiPost24Data;

interface Post24ScreenProps {
  artistId: string;
  viewerUserId: string;
  viewerUserName: string;
  isArtistOwner: boolean;
  isDarkTheme: boolean;
  onBack: () => void;
}

const MAX_TITLE_LENGTH = 25;
const MAX_BODY_LENGTH = 400;
const MAX_COMMENT_LENGTH = 300;

export function Post24Screen({
  artistId,
  viewerUserId,
  viewerUserName,
  isArtistOwner,
  isDarkTheme,
  onBack,
}: Post24ScreenProps) {
  const [post, setPost] = useState<Post24Data | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const [draftTitle, setDraftTitle] = useState<string>('');
  const [draftBody, setDraftBody] = useState<string>('');
  const [isPublishConfirmOpen, setIsPublishConfirmOpen] =
    useState<boolean>(false);

  const [draftComment, setDraftComment] = useState<string>('');
  const [isReportConfirmOpen, setIsReportConfirmOpen] =
    useState<boolean>(false);
  const [isPostReported, setIsPostReported] = useState<boolean>(false);

  useEffect(() => {
    let active = true;
    setIsLoading(true);

    fetchArtistPost24(artistId, viewerUserId)
      .then((data) => {
        if (active) setPost(data);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [artistId, viewerUserId]);

  const hasUserCommented = Boolean(
    post?.comments.some((comment) => comment.authorId === viewerUserId)
  );

  const handleOpenPublishModal = (): void => {
    if (!draftTitle.trim() || !draftBody.trim()) return;
    setIsPublishConfirmOpen(true);
  };

  const handleConfirmPublish = async (): Promise<void> => {
    if (isSubmitting) return;
    setIsSubmitting(true);

    try {
      const created = await createArtistPost24(
        artistId,
        draftTitle.trim().slice(0, MAX_TITLE_LENGTH),
        draftBody.trim().slice(0, MAX_BODY_LENGTH)
      );
      setPost(created);
      setIsPublishConfirmOpen(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTogglePostReaction = async (
    reaction: 'like' | 'dislike'
  ): Promise<void> => {
    if (!post || isSubmitting) return;
    setIsSubmitting(true);

    try {
      const updated = await reactToPost24(
        post.postId,
        artistId,
        viewerUserId,
        reaction
      );
      setPost(updated);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSendComment = async (): Promise<void> => {
    if (!post || hasUserCommented || isSubmitting) return;
    const trimmed = draftComment.trim();
    if (!trimmed) return;

    setIsSubmitting(true);
    try {
      const updated = await commentOnPost24(
        post.postId,
        artistId,
        viewerUserId,
        viewerUserName,
        trimmed
      );
      setPost(updated);
      setDraftComment('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleCommentReaction = async (
    commentId: string,
    reaction: 'like' | 'dislike'
  ): Promise<void> => {
    if (!post || isSubmitting) return;
    setIsSubmitting(true);

    try {
      const updated = await reactToPost24Comment(
        post.postId,
        commentId,
        artistId,
        viewerUserId,
        reaction
      );
      setPost(updated);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const modalSurfaceClass = isDarkTheme
    ? 'bg-[#222226] text-[#E9E8FF] border-[#E9E8FF]/15'
    : 'bg-[#FFFFFF] text-[#1A1A1A] border-[#1A1A1A]/15';

  const boxBorderClass = isDarkTheme
    ? 'border-[#E9E8FF]/40 bg-[#222226]'
    : 'border-[#1A1A1A]/40 bg-[#FFFFFF]';

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Voltar"
            className="w-9 h-9 rounded-full border border-[#467DD1] text-[#467DD1] flex items-center justify-center cursor-pointer"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <h1 className="text-lg font-bold text-[#4273B8]">Post 24h</h1>
        </div>
        <p className="text-xs opacity-70">Carregando Post 24h...</p>
      </div>
    );
  }

  if (!post && !isArtistOwner) {
    return (
      <div className="flex-1 flex flex-col gap-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Voltar"
            className="w-9 h-9 rounded-full border border-[#467DD1] text-[#467DD1] flex items-center justify-center cursor-pointer"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <h1 className="text-lg font-bold text-[#4273B8]">Post 24h</h1>
        </div>

        <p className="text-xs opacity-75">
          Este artista ainda não publicou nenhum Post 24h no momento.
        </p>
      </div>
    );
  }

  return (
    <div className="relative flex-1 flex flex-col gap-4 pb-4">
      <div className="flex items-center">
        <button
          type="button"
          onClick={onBack}
          aria-label="Voltar"
          className="w-9 h-9 rounded-full border border-[#467DD1] text-[#467DD1] flex items-center justify-center hover:bg-[#467DD1]/15 transition-colors cursor-pointer"
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
          >
            <polyline points="15 18 9 12 15 6" />
          </svg>
        </button>
      </div>

      {!post && isArtistOwner ? (
        <div className="flex flex-col gap-3">
          <div className="space-y-1">
            <input
              type="text"
              maxLength={MAX_TITLE_LENGTH}
              value={draftTitle}
              onChange={(event) =>
                setDraftTitle(event.target.value.slice(0, MAX_TITLE_LENGTH))
              }
              placeholder="Título"
              aria-label="Título do post"
              className={`w-full px-3 py-2 rounded-xl border text-base font-bold text-[#4273B8] focus:outline-none focus:border-[#467DD1] ${boxBorderClass}`}
            />
            <div className="text-right text-[10px] text-[#4273B8]/75">
              {draftTitle.length}/{MAX_TITLE_LENGTH}
            </div>
          </div>

          <div className="space-y-1">
            <textarea
              rows={6}
              maxLength={MAX_BODY_LENGTH}
              value={draftBody}
              onChange={(event) =>
                setDraftBody(event.target.value.slice(0, MAX_BODY_LENGTH))
              }
              placeholder="Espaço de texto simples para ler (até 400 caracteres)"
              aria-label="Texto do post"
              className={`w-full p-4 rounded-3xl border text-xs leading-relaxed resize-none focus:outline-none focus:border-[#467DD1] ${boxBorderClass}`}
            />
            <div className="text-right text-[10px] text-[#4273B8]/75">
              {draftBody.length}/{MAX_BODY_LENGTH}
            </div>
          </div>

          <button
            type="button"
            onClick={handleOpenPublishModal}
            disabled={!draftTitle.trim() || !draftBody.trim() || isSubmitting}
            className="w-full py-2.5 px-4 rounded-xl bg-[#4273B8] hover:bg-[#36619E] disabled:opacity-40 text-[#E9E8FF] text-xs font-semibold transition-all cursor-pointer"
          >
            Enviar
          </button>
        </div>
      ) : (
        post && (
          <>
            <div className="space-y-1.5">
              <h1 className="text-xl font-bold text-[#4273B8] px-1">
                {post.title}
              </h1>

              <div
                className={`relative w-full min-h-[180px] p-4 pb-12 rounded-3xl border flex flex-col justify-between ${boxBorderClass}`}
              >
                <p className="text-xs leading-relaxed whitespace-pre-wrap break-words text-center my-auto">
                  {post.body}
                </p>

                <div className="absolute bottom-3 left-3 flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void handleTogglePostReaction('like')}
                    aria-label="Curtir post"
                    aria-pressed={post.userReaction === 'like'}
                    className={`px-2.5 py-1 rounded-full border text-xs flex items-center gap-1 bg-transparent text-[#FB923C] transition-all cursor-pointer ${
                      post.userReaction === 'like'
                        ? 'border-[#FB923C] border-2 font-bold'
                        : 'border-[#FB923C]/70 hover:border-[#FB923C]'
                    }`}
                  >
                    <span>👍</span>
                    <span className="text-[11px]">{post.likes}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleTogglePostReaction('dislike')}
                    aria-label="Não curtir post"
                    aria-pressed={post.userReaction === 'dislike'}
                    className={`px-2.5 py-1 rounded-full border text-xs flex items-center gap-1 bg-transparent text-[#FB923C] transition-all cursor-pointer ${
                      post.userReaction === 'dislike'
                        ? 'border-[#FB923C] border-2 font-bold'
                        : 'border-[#FB923C]/70 hover:border-[#FB923C]'
                    }`}
                  >
                    <span>👎</span>
                    <span className="text-[11px]">{post.dislikes}</span>
                  </button>
                </div>

                {!isArtistOwner && (
                  <button
                    type="button"
                    onClick={() => setIsReportConfirmOpen(true)}
                    aria-label="Denunciar post"
                    className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-[#B91C1C] hover:bg-[#991B1B] text-[#E9E8FF] flex items-center justify-center transition-colors cursor-pointer shadow-sm"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth={2}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="w-4 h-4"
                    >
                      <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                      <line x1="4" y1="22" x2="4" y2="15" />
                    </svg>
                  </button>
                )}
              </div>

              <div className="flex items-center justify-between px-1">
                {isPostReported ? (
                  <span className="text-[11px] font-medium text-[#EF4444]">
                    Post denunciado
                  </span>
                ) : (
                  <span />
                )}
                <span className="text-[11px] text-[#4273B8]">
                  {post.createdAtLabel}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                value={draftComment}
                maxLength={MAX_COMMENT_LENGTH}
                disabled={hasUserCommented || isSubmitting}
                onChange={(event) =>
                  setDraftComment(event.target.value.slice(0, MAX_COMMENT_LENGTH))
                }
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    void handleSendComment();
                  }
                }}
                placeholder={
                  hasUserCommented
                    ? 'Você já enviou seu comentário'
                    : 'espaço para escrever'
                }
                aria-label="Escrever comentário"
                className="flex-1 bg-transparent border-b border-[#467DD1] py-1.5 px-1 text-xs text-[#4273B8] placeholder-[#4273B8]/70 focus:outline-none disabled:opacity-50"
              />

              <button
                type="button"
                onClick={() => void handleSendComment()}
                disabled={
                  hasUserCommented || !draftComment.trim() || isSubmitting
                }
                aria-label="Enviar comentário"
                className="w-8 h-8 rounded-full border border-[#467DD1] text-[#467DD1] hover:bg-[#467DD1] hover:text-[#E9E8FF] disabled:opacity-40 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              >
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="w-3.5 h-3.5"
                >
                  <polyline points="9 18 15 12 9 6" />
                </svg>
              </button>
            </div>

            <div className="flex flex-col gap-3 pt-2">
              {isArtistOwner && (
                <div className="flex items-center justify-between px-1">
                  <span className="text-xs font-semibold text-[#4273B8]">
                    Comentários ({post.comments.length})
                  </span>
                </div>
              )}

              {post.comments.length === 0 ? (
                <p className="text-[11px] opacity-60 px-1">
                  Nenhum comentário ainda.
                </p>
              ) : (
                post.comments.map((comment) => (
                  <div key={comment.id} className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full border border-[#467DD1] bg-[#A7E8BD] text-[#1A1A1A] font-bold text-xs flex items-center justify-center shrink-0">
                      {comment.authorName.charAt(0).toUpperCase()}
                    </div>

                    <div className="flex-1 min-w-0 flex flex-col">
                      <span className="text-xs font-bold text-[#4273B8]">
                        {comment.authorName}
                      </span>
                      <p className="text-xs text-[#4273B8]/90 break-words mt-0.5">
                        {comment.text}
                      </p>

                      <div className="flex items-center gap-3 mt-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            void handleToggleCommentReaction(comment.id, 'like')
                          }
                          className="flex items-center gap-1 text-[11px] text-[#4273B8] cursor-pointer"
                        >
                          <span
                            className={`w-5 h-5 rounded-full border bg-transparent text-[9px] flex items-center justify-center ${
                              comment.userReaction === 'like'
                                ? 'border-[#FB923C] border-2'
                                : 'border-[#FB923C]/70'
                            }`}
                          >
                            👍
                          </span>
                          <span>{comment.likes}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            void handleToggleCommentReaction(
                              comment.id,
                              'dislike'
                            )
                          }
                          className="flex items-center gap-1 text-[11px] text-[#4273B8] cursor-pointer"
                        >
                          <span
                            className={`w-5 h-5 rounded-full border bg-transparent text-[9px] flex items-center justify-center ${
                              comment.userReaction === 'dislike'
                                ? 'border-[#FB923C] border-2'
                                : 'border-[#FB923C]/70'
                            }`}
                          >
                            👎
                          </span>
                          <span>{comment.dislikes}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </>
        )
      )}

      {isPublishConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="absolute inset-0 z-40 bg-black/70 flex items-center justify-center p-5"
        >
          <div
            className={`w-full rounded-3xl border p-6 shadow-2xl flex flex-col items-center text-center gap-4 ${modalSurfaceClass}`}
          >
            <h2 className="text-base font-bold text-[#4273B8]">
              Publicar Post 24h
            </h2>
            <p className="text-xs leading-relaxed opacity-85">
              Após enviado, o título e o texto não poderão ser editados e o
              post ficará disponível por 24 horas. Deseja confirmar?
            </p>
            <div className="w-full flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setIsPublishConfirmOpen(false)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-[#8E8E93]/40 text-xs font-medium cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => void handleConfirmPublish()}
                disabled={isSubmitting}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#4273B8] text-[#E9E8FF] text-xs font-semibold cursor-pointer"
              >
                {isSubmitting ? 'Publicando...' : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {isReportConfirmOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="absolute inset-0 z-40 bg-black/70 flex items-center justify-center p-5"
        >
          <div
            className={`w-full rounded-3xl border p-6 shadow-2xl flex flex-col items-center text-center gap-4 ${modalSurfaceClass}`}
          >
            <h2 className="text-base font-bold text-[#E53935]">
              Denunciar Post
            </h2>
            <p className="text-xs leading-relaxed opacity-85">
              Deseja confirmar a denúncia deste Post 24h?
            </p>
            <div className="w-full flex items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => setIsReportConfirmOpen(false)}
                className="flex-1 py-2.5 px-4 rounded-xl border border-[#8E8E93]/40 text-xs font-medium cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPostReported(true);
                  setIsReportConfirmOpen(false);
                }}
                className="flex-1 py-2.5 px-4 rounded-xl bg-[#B91C1C] text-[#E9E8FF] text-xs font-semibold cursor-pointer"
              >
                Confirmar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}