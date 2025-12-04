import React, { useState } from 'react';
import {
    ThumbsUp, Heart, Laugh, Frown, Star, MessageCircle, Share2,
    MoreVertical, Pin, Trash2, Edit2, Image, Video, BarChart3,
    Send, ChevronDown, ChevronUp, Clock, Eye
} from 'lucide-react';
import { Button } from './ui/Button';
import { useAuth } from '../context/AuthContext';

const REACTIONS = [
    { type: 'like', icon: ThumbsUp, label: 'Me gusta', color: 'text-blue-600', bgColor: 'bg-blue-100' },
    { type: 'love', icon: Heart, label: 'Me encanta', color: 'text-red-600', bgColor: 'bg-red-100' },
    { type: 'laugh', icon: Laugh, label: 'Gracioso', color: 'text-yellow-600', bgColor: 'bg-yellow-100' },
    { type: 'sad', icon: Frown, label: 'Triste', color: 'text-gray-600', bgColor: 'bg-gray-100' },
    { type: 'star', icon: Star, label: 'Excelente', color: 'text-purple-600', bgColor: 'bg-purple-100' }
];

function Comment({ comment, onReply, onReact, level = 0 }) {
    const { user } = useAuth();
    const [showReplyBox, setShowReplyBox] = useState(false);
    const [replyText, setReplyText] = useState('');
    const [showReplies, setShowReplies] = useState(true);
    const [showReactions, setShowReactions] = useState(false);

    const handleSubmitReply = (e) => {
        e.preventDefault();
        if (replyText.trim()) {
            onReply(comment.id, replyText);
            setReplyText('');
            setShowReplyBox(false);
        }
    };

    const userReaction = comment.reactions?.find(r => r.userId === user?.id);
    const reactionCounts = comment.reactions?.reduce((acc, r) => {
        acc[r.type] = (acc[r.type] || 0) + 1;
        return acc;
    }, {});

    const marginLeft = level > 0 ? `${Math.min(level * 40, 120)}px` : '0';

    return (
        <div style={{ marginLeft }} className="mb-3">
            <div className="flex gap-3">
                <div className="flex-shrink-0">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-sm">
                        {comment.author?.charAt(0) || '?'}
                    </div>
                </div>

                <div className="flex-1 min-w-0">
                    <div className="bg-slate-100 rounded-2xl px-4 py-2 inline-block max-w-full">
                        <p className="font-semibold text-sm text-slate-900">{comment.author}</p>
                        <p className="text-slate-700 text-sm whitespace-pre-wrap break-words">{comment.content}</p>
                    </div>

                    {/* Reaction Summary */}
                    {reactionCounts && Object.keys(reactionCounts).length > 0 && (
                        <div className="flex items-center gap-1 mt-1 ml-3">
                            {Object.entries(reactionCounts).map(([type, count]) => {
                                const reaction = REACTIONS.find(r => r.type === type);
                                if (!reaction) return null;
                                const Icon = reaction.icon;
                                return (
                                    <span key={type} className="flex items-center gap-1 text-xs text-slate-500">
                                        <Icon size={12} className={reaction.color} />
                                        <span>{count}</span>
                                    </span>
                                );
                            })}
                        </div>
                    )}

                    {/* Action Buttons */}
                    <div className="flex items-center gap-4 mt-1 ml-3">
                        <div className="relative">
                            <button
                                onMouseEnter={() => setShowReactions(true)}
                                onMouseLeave={() => setShowReactions(false)}
                                className={`text-xs font-semibold transition-colors ${userReaction ? 'text-blue-600' : 'text-slate-500 hover:text-blue-600'
                                    }`}
                            >
                                {userReaction ? REACTIONS.find(r => r.type === userReaction.type)?.label : 'Reaccionar'}
                            </button>

                            {/* Reactions Popup */}
                            {showReactions && (
                                <div
                                    className="absolute bottom-full left-0 mb-2 bg-white rounded-full shadow-lg border border-slate-200 px-2 py-1 flex gap-1 z-10"
                                    onMouseEnter={() => setShowReactions(true)}
                                    onMouseLeave={() => setShowReactions(false)}
                                >
                                    {REACTIONS.map((reaction) => {
                                        const Icon = reaction.icon;
                                        return (
                                            <button
                                                key={reaction.type}
                                                onClick={() => onReact(comment.id, reaction.type)}
                                                className={`p-2 rounded-full hover:scale-125 transition-transform ${reaction.bgColor}`}
                                                title={reaction.label}
                                            >
                                                <Icon size={16} className={reaction.color} />
                                            </button>
                                        );
                                    })}
                                </div>
                            )}
                        </div>

                        <button
                            onClick={() => setShowReplyBox(!showReplyBox)}
                            className="text-xs font-semibold text-slate-500 hover:text-purple-600 transition-colors"
                        >
                            Responder
                        </button>

                        <span className="text-xs text-slate-400">
                            {new Date(comment.created_at || Date.now()).toLocaleDateString('es-ES', {
                                day: 'numeric',
                                month: 'short',
                                hour: '2-digit',
                                minute: '2-digit'
                            })}
                        </span>
                    </div>

                    {/* Reply Box */}
                    {showReplyBox && (
                        <form onSubmit={handleSubmitReply} className="mt-3 flex gap-2">
                            <div className="w-6 h-6 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white font-bold text-xs flex-shrink-0">
                                {user?.name?.charAt(0) || '?'}
                            </div>
                            <div className="flex-1 flex gap-2">
                                <input
                                    type="text"
                                    value={replyText}
                                    onChange={(e) => setReplyText(e.target.value)}
                                    placeholder="Escribe una respuesta..."
                                    className="flex-1 px-4 py-2 bg-slate-100 rounded-full focus:outline-none focus:ring-2 focus:ring-purple-500 text-sm"
                                    autoFocus
                                />
                                <button
                                    type="submit"
                                    disabled={!replyText.trim()}
                                    className="p-2 bg-purple-600 text-white rounded-full hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                                >
                                    <Send size={16} />
                                </button>
                            </div>
                        </form>
                    )}

                    {/* Nested Replies */}
                    {comment.replies && comment.replies.length > 0 && (
                        <div className="mt-3">
                            {level < 3 && (
                                <button
                                    onClick={() => setShowReplies(!showReplies)}
                                    className="text-xs font-semibold text-purple-600 hover:text-purple-700 flex items-center gap-1 mb-2"
                                >
                                    {showReplies ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                                    {comment.replies.length} {comment.replies.length === 1 ? 'respuesta' : 'respuestas'}
                                </button>
                            )}

                            {showReplies && comment.replies.map((reply) => (
                                <Comment
                                    key={reply.id}
                                    comment={reply}
                                    onReply={onReply}
                                    onReact={onReact}
                                    level={level + 1}
                                />
                            ))}
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default function ForumPost({ post, onReact, onComment, onShare, onDelete, onEdit }) {
    const { user } = useAuth();
    const [showComments, setShowComments] = useState(false);
    const [commentText, setCommentText] = useState('');
    const [showReactions, setShowReactions] = useState(false);
    const [showMenu, setShowMenu] = useState(false);

    const isAuthor = user?.id === post.author_id;
    const userReaction = post.reactions?.find(r => r.userId === user?.id);

    const reactionCounts = post.reactions?.reduce((acc, r) => {
        acc[r.type] = (acc[r.type] || 0) + 1;
        return acc;
    }, {});

    const totalReactions = Object.values(reactionCounts || {}).reduce((a, b) => a + b, 0);

    const handleSubmitComment = (e) => {
        e.preventDefault();
        if (commentText.trim()) {
            onComment(post.id, commentText);
            setCommentText('');
        }
    };

    const handleReactToComment = (commentId, reactionType) => {
        // Handle comment reaction
        console.log('React to comment:', commentId, reactionType);
    };

    const handleReplyToComment = (commentId, replyText) => {
        // Handle reply to comment
        console.log('Reply to comment:', commentId, replyText);
    };

    const getCategoryIcon = () => {
        switch (post.category) {
            case 'question': return '❓';
            case 'announcement': return '📢';
            case 'discussion': return '🗣️';
            case 'help': return '🆘';
            case 'resource': return '📚';
            default: return '💬';
        }
    };

    return (
        <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden hover:shadow-md transition-shadow">
            {/* Header */}
            <div className="p-4 border-b border-slate-100">
                <div className="flex items-start justify-between">
                    <div className="flex gap-3 flex-1">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
                            {post.author?.charAt(0) || '?'}
                        </div>
                        <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="font-bold text-slate-900">{post.author}</h3>
                                <span className="text-xs px-2 py-1 bg-purple-100 text-purple-700 rounded-full font-medium">
                                    {getCategoryIcon()} {post.category}
                                </span>
                                {post.isPinned && (
                                    <span className="text-xs px-2 py-1 bg-blue-100 text-blue-700 rounded-full font-medium flex items-center gap-1">
                                        <Pin size={12} /> Fijado
                                    </span>
                                )}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-slate-500 mt-1">
                                <Clock size={12} />
                                <span>
                                    {new Date(post.created_at || Date.now()).toLocaleDateString('es-ES', {
                                        day: 'numeric',
                                        month: 'long',
                                        year: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit'
                                    })}
                                </span>
                                {post.visibility !== 'all' && (
                                    <>
                                        <span>•</span>
                                        <Eye size={12} />
                                        <span className="capitalize">{post.visibility}</span>
                                    </>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Menu */}
                    <div className="relative">
                        <button
                            onClick={() => setShowMenu(!showMenu)}
                            className="p-2 hover:bg-slate-100 rounded-full transition-colors"
                        >
                            <MoreVertical size={20} className="text-slate-400" />
                        </button>

                        {showMenu && (
                            <div className="absolute right-0 top-full mt-1 bg-white rounded-lg shadow-lg border border-slate-200 py-1 z-10 min-w-[150px]">
                                {isAuthor && (
                                    <>
                                        <button
                                            onClick={() => {
                                                onEdit(post);
                                                setShowMenu(false);
                                            }}
                                            className="w-full px-4 py-2 text-left hover:bg-slate-50 flex items-center gap-2 text-sm"
                                        >
                                            <Edit2 size={16} />
                                            Editar
                                        </button>
                                        <button
                                            onClick={() => {
                                                onDelete(post.id);
                                                setShowMenu(false);
                                            }}
                                            className="w-full px-4 py-2 text-left hover:bg-red-50 flex items-center gap-2 text-sm text-red-600"
                                        >
                                            <Trash2 size={16} />
                                            Eliminar
                                        </button>
                                    </>
                                )}
                                <button
                                    onClick={() => {
                                        onShare(post);
                                        setShowMenu(false);
                                    }}
                                    className="w-full px-4 py-2 text-left hover:bg-slate-50 flex items-center gap-2 text-sm"
                                >
                                    <Share2 size={16} />
                                    Compartir
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* Content */}
            <div className="p-4">
                {post.title && (
                    <h2 className="text-xl font-bold text-slate-900 mb-3">{post.title}</h2>
                )}

                {post.content && (
                    <p className="text-slate-700 whitespace-pre-wrap mb-3">{post.content}</p>
                )}

                {/* Tags */}
                {post.tags && post.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                        {post.tags.map((tag, index) => (
                            <span
                                key={index}
                                className="px-3 py-1 bg-slate-100 text-slate-600 rounded-full text-xs font-medium"
                            >
                                #{tag}
                            </span>
                        ))}
                    </div>
                )}

                {/* Media Content */}
                {post.postType === 'image' && post.images && post.images.length > 0 && (
                    <div className={`grid gap-2 mb-3 ${post.images.length === 1 ? 'grid-cols-1' :
                            post.images.length === 2 ? 'grid-cols-2' :
                                post.images.length === 3 ? 'grid-cols-3' :
                                    'grid-cols-2'
                        }`}>
                        {post.images.map((img, index) => (
                            <img
                                key={index}
                                src={img}
                                alt={`Post image ${index + 1}`}
                                className="w-full h-64 object-cover rounded-lg"
                            />
                        ))}
                    </div>
                )}

                {post.postType === 'video' && post.videoUrl && (
                    <div className="mb-3 rounded-lg overflow-hidden bg-slate-900">
                        <iframe
                            src={post.videoUrl}
                            className="w-full aspect-video"
                            allowFullScreen
                            title="Video post"
                        />
                    </div>
                )}

                {post.postType === 'poll' && post.pollOptions && (
                    <div className="mb-3 bg-slate-50 rounded-lg p-4">
                        <h3 className="font-bold text-slate-900 mb-3 flex items-center gap-2">
                            <BarChart3 size={20} className="text-purple-600" />
                            {post.pollQuestion || post.title}
                        </h3>
                        <div className="space-y-2">
                            {post.pollOptions.map((option, index) => {
                                const votes = post.pollVotes?.[index] || 0;
                                const totalVotes = Object.values(post.pollVotes || {}).reduce((a, b) => a + b, 0);
                                const percentage = totalVotes > 0 ? Math.round((votes / totalVotes) * 100) : 0;

                                return (
                                    <button
                                        key={index}
                                        className="w-full text-left p-3 bg-white rounded-lg border-2 border-slate-200 hover:border-purple-400 transition-colors relative overflow-hidden"
                                    >
                                        <div
                                            className="absolute inset-0 bg-purple-100 transition-all"
                                            style={{ width: `${percentage}%` }}
                                        />
                                        <div className="relative flex items-center justify-between">
                                            <span className="font-medium text-slate-900">{option}</span>
                                            <span className="text-sm font-bold text-purple-600">{percentage}%</span>
                                        </div>
                                    </button>
                                );
                            })}
                        </div>
                        <p className="text-xs text-slate-500 mt-3">
                            {Object.values(post.pollVotes || {}).reduce((a, b) => a + b, 0)} votos •
                            Termina en {post.pollDuration} días
                        </p>
                    </div>
                )}

                {post.postType === 'link' && post.linkUrl && (
                    <a
                        href={post.linkUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block mb-3 p-4 bg-slate-50 rounded-lg border border-slate-200 hover:border-purple-400 transition-colors"
                    >
                        <div className="flex items-center gap-3">
                            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center flex-shrink-0">
                                <Image size={24} className="text-purple-600" />
                            </div>
                            <div className="flex-1 min-w-0">
                                <p className="font-semibold text-slate-900 truncate">{post.title}</p>
                                <p className="text-sm text-slate-500 truncate">{post.linkUrl}</p>
                            </div>
                        </div>
                    </a>
                )}
            </div>

            {/* Reactions & Stats */}
            {(totalReactions > 0 || post.comments?.length > 0) && (
                <div className="px-4 py-2 border-t border-slate-100 flex items-center justify-between text-sm text-slate-500">
                    <div className="flex items-center gap-2">
                        {totalReactions > 0 && (
                            <div className="flex items-center gap-1">
                                {Object.keys(reactionCounts || {}).slice(0, 3).map((type) => {
                                    const reaction = REACTIONS.find(r => r.type === type);
                                    if (!reaction) return null;
                                    const Icon = reaction.icon;
                                    return (
                                        <div key={type} className={`w-5 h-5 ${reaction.bgColor} rounded-full flex items-center justify-center`}>
                                            <Icon size={12} className={reaction.color} />
                                        </div>
                                    );
                                })}
                                <span className="ml-1">{totalReactions}</span>
                            </div>
                        )}
                    </div>
                    <div className="flex items-center gap-4">
                        {post.comments && post.comments.length > 0 && (
                            <button
                                onClick={() => setShowComments(!showComments)}
                                className="hover:underline"
                            >
                                {post.comments.length} {post.comments.length === 1 ? 'comentario' : 'comentarios'}
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* Action Buttons */}
            <div className="px-4 py-2 border-t border-slate-100 flex items-center justify-around">
                <div className="relative flex-1">
                    <button
                        onMouseEnter={() => setShowReactions(true)}
                        onMouseLeave={() => setShowReactions(false)}
                        className={`w-full py-2 px-4 rounded-lg font-semibold transition-colors flex items-center justify-center gap-2 ${userReaction
                                ? `${REACTIONS.find(r => r.type === userReaction.type)?.color} bg-opacity-10`
                                : 'text-slate-600 hover:bg-slate-100'
                            }`}
                    >
                        {userReaction ? (
                            <>
                                {React.createElement(REACTIONS.find(r => r.type === userReaction.type)?.icon, { size: 20 })}
                                {REACTIONS.find(r => r.type === userReaction.type)?.label}
                            </>
                        ) : (
                            <>
                                <ThumbsUp size={20} />
                                Reaccionar
                            </>
                        )}
                    </button>

                    {/* Reactions Popup */}
                    {showReactions && (
                        <div
                            className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 bg-white rounded-full shadow-xl border border-slate-200 px-3 py-2 flex gap-2 z-10"
                            onMouseEnter={() => setShowReactions(true)}
                            onMouseLeave={() => setShowReactions(false)}
                        >
                            {REACTIONS.map((reaction) => {
                                const Icon = reaction.icon;
                                return (
                                    <button
                                        key={reaction.type}
                                        onClick={() => onReact(post.id, reaction.type)}
                                        className={`p-2 rounded-full hover:scale-125 transition-transform ${reaction.bgColor}`}
                                        title={reaction.label}
                                    >
                                        <Icon size={20} className={reaction.color} />
                                    </button>
                                );
                            })}
                        </div>
                    )}
                </div>

                <button
                    onClick={() => setShowComments(!showComments)}
                    className="flex-1 py-2 px-4 rounded-lg text-slate-600 hover:bg-slate-100 font-semibold transition-colors flex items-center justify-center gap-2"
                >
                    <MessageCircle size={20} />
                    Comentar
                </button>

                <button
                    onClick={() => onShare(post)}
                    className="flex-1 py-2 px-4 rounded-lg text-slate-600 hover:bg-slate-100 font-semibold transition-colors flex items-center justify-center gap-2"
                >
                    <Share2 size={20} />
                    Compartir
                </button>
            </div>

            {/* Comments Section */}
            {showComments && (
                <div className="border-t border-slate-100 bg-slate-50">
                    {/* Comment Input */}
                    <form onSubmit={handleSubmitComment} className="p-4 flex gap-3">
                        <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                            {user?.name?.charAt(0) || '?'}
                        </div>
                        <div className="flex-1 flex gap-2">
                            <input
                                type="text"
                                value={commentText}
                                onChange={(e) => setCommentText(e.target.value)}
                                placeholder="Escribe un comentario..."
                                className="flex-1 px-4 py-2 bg-white border border-slate-200 rounded-full focus:outline-none focus:ring-2 focus:ring-purple-500"
                            />
                            <button
                                type="submit"
                                disabled={!commentText.trim()}
                                className="p-2 bg-purple-600 text-white rounded-full hover:bg-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                            >
                                <Send size={20} />
                            </button>
                        </div>
                    </form>

                    {/* Comments List */}
                    {post.comments && post.comments.length > 0 && (
                        <div className="px-4 pb-4 space-y-3">
                            {post.comments.map((comment) => (
                                <Comment
                                    key={comment.id}
                                    comment={comment}
                                    onReply={handleReplyToComment}
                                    onReact={handleReactToComment}
                                    level={0}
                                />
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
