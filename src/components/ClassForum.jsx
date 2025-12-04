import React, { useState, useEffect } from 'react';
import { MessageSquare, Plus, Filter, Search, TrendingUp } from 'lucide-react';
import { Button } from './ui/Button';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { useToast } from './ui/Toast';
import CreateForumThreadModal from './CreateForumThreadModal';
import ForumPost from './ForumPost';

export default function ClassForum({ classId }) {
    const { user } = useAuth();
    const toast = useToast();
    const [posts, setPosts] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [filterCategory, setFilterCategory] = useState('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [sortBy, setSortBy] = useState('recent'); // recent, popular, trending

    const categories = [
        { value: 'all', label: 'Todas' },
        { value: 'general', label: '💬 General' },
        { value: 'question', label: '❓ Preguntas' },
        { value: 'announcement', label: '📢 Anuncios' },
        { value: 'discussion', label: '🗣️ Discusiones' },
        { value: 'help', label: '🆘 Ayuda' },
        { value: 'resource', label: '📚 Recursos' }
    ];

    useEffect(() => {
        loadPosts();
    }, [classId]);

    const loadPosts = async () => {
        try {
            const data = await api.forum.getThreads(classId);
            setPosts(data.threads || []);
        } catch (error) {
            console.error('Error loading posts:', error);
            toast.error('Error al cargar las publicaciones del foro');
        } finally {
            setLoading(false);
        }
    };

    const handleCreatePost = async (formData) => {
        try {
            const postData = {
                title: formData.title,
                content: formData.content,
                tags: formData.tags,
                category: formData.category,
                isPinned: formData.isPinned,
                allowReplies: formData.allowReplies,
                visibility: formData.visibility,
                postType: formData.postType,
                // Media fields
                images: formData.images,
                videoUrl: formData.videoUrl,
                linkUrl: formData.linkUrl,
                // Poll fields
                pollQuestion: formData.pollQuestion,
                pollOptions: formData.pollOptions,
                pollDuration: formData.pollDuration,
                allowMultipleVotes: formData.allowMultipleVotes
            };

            const response = await api.forum.createThread(classId, postData);
            setPosts([response.thread, ...posts]);
            toast.success('✅ Publicación creada exitosamente');
        } catch (error) {
            console.error('Error creating post:', error);
            toast.error('Error al crear la publicación');
            throw error;
        }
    };

    const handleReact = async (postId, reactionType) => {
        try {
            await api.forum.reactToThread(postId, reactionType);

            // Update local state
            setPosts(posts.map(post => {
                if (post.id === postId) {
                    const reactions = post.reactions || [];
                    const existingReaction = reactions.find(r => r.userId === user.id);

                    if (existingReaction) {
                        // Update existing reaction
                        return {
                            ...post,
                            reactions: reactions.map(r =>
                                r.userId === user.id ? { ...r, type: reactionType } : r
                            )
                        };
                    } else {
                        // Add new reaction
                        return {
                            ...post,
                            reactions: [...reactions, { userId: user.id, type: reactionType }]
                        };
                    }
                }
                return post;
            }));

            toast.success('Reacción agregada');
        } catch (error) {
            console.error('Error reacting:', error);
            toast.error('Error al reaccionar');
        }
    };

    const handleComment = async (postId, commentText) => {
        try {
            const response = await api.forum.reply(postId, commentText);

            // Update local state
            setPosts(posts.map(post => {
                if (post.id === postId) {
                    return {
                        ...post,
                        comments: [...(post.comments || []), response.comment]
                    };
                }
                return post;
            }));

            toast.success('✅ Comentario publicado');
        } catch (error) {
            console.error('Error commenting:', error);
            toast.error('Error al publicar el comentario');
        }
    };

    const handleShare = (post) => {
        // Copy link to clipboard
        const url = `${window.location.origin}/class/${classId}/forum/${post.id}`;
        navigator.clipboard.writeText(url);
        toast.success('📋 Enlace copiado al portapapeles');
    };

    const handleDelete = async (postId) => {
        if (window.confirm('¿Estás seguro de eliminar esta publicación?')) {
            try {
                await api.forum.deleteThread(postId);
                setPosts(posts.filter(p => p.id !== postId));
                toast.success('✅ Publicación eliminada');
            } catch (error) {
                console.error('Error deleting:', error);
                toast.error('Error al eliminar la publicación');
            }
        }
    };

    const handleEdit = (post) => {
        // TODO: Implement edit modal
        toast.info('Función de edición próximamente');
    };

    const filteredPosts = posts
        .filter(post => {
            // Filter by category
            if (filterCategory !== 'all' && post.category !== filterCategory) {
                return false;
            }

            // Filter by search query
            if (searchQuery) {
                const query = searchQuery.toLowerCase();
                return (
                    post.title?.toLowerCase().includes(query) ||
                    post.content?.toLowerCase().includes(query) ||
                    post.tags?.some(tag => tag.toLowerCase().includes(query))
                );
            }

            return true;
        })
        .sort((a, b) => {
            if (sortBy === 'recent') {
                return new Date(b.created_at) - new Date(a.created_at);
            } else if (sortBy === 'popular') {
                const aReactions = (a.reactions?.length || 0) + (a.comments?.length || 0);
                const bReactions = (b.reactions?.length || 0) + (b.comments?.length || 0);
                return bReactions - aReactions;
            }
            return 0;
        });

    // Separate pinned and regular posts
    const pinnedPosts = filteredPosts.filter(p => p.isPinned);
    const regularPosts = filteredPosts.filter(p => !p.isPinned);

    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-purple-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                    <p className="text-slate-600">Cargando foro...</p>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            {/* Header */}
            <div className="bg-gradient-to-r from-purple-600 to-pink-600 rounded-2xl p-6 text-white shadow-xl">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
                    <div>
                        <h2 className="text-2xl md:text-3xl font-bold flex items-center gap-3">
                            <MessageSquare size={32} className="text-purple-200" />
                            Foro de la Clase
                        </h2>
                        <p className="text-purple-100 mt-1 text-sm md:text-base">
                            Comparte, discute y colabora con tu clase
                        </p>
                    </div>
                    <button
                        onClick={() => setShowCreateModal(true)}
                        className="bg-white text-purple-600 hover:bg-purple-50 px-6 py-3 rounded-xl font-bold shadow-lg transition-all transform hover:scale-105 flex items-center justify-center gap-2 group"
                    >
                        <div className="bg-purple-100 p-1 rounded-full group-hover:bg-purple-200 transition-colors">
                            <Plus size={20} className="text-purple-600" />
                        </div>
                        <span>Nueva Publicación</span>
                    </button>
                </div>

                {/* Search and Filters */}
                <div className="flex flex-col md:flex-row gap-3">
                    <div className="flex-1 relative">
                        <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-purple-300" size={20} />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Buscar publicaciones..."
                            className="w-full pl-10 pr-4 py-2 bg-white/20 backdrop-blur-sm border border-white/30 rounded-lg text-white placeholder-purple-200 focus:outline-none focus:ring-2 focus:ring-white/50"
                        />
                    </div>

                    <select
                        value={filterCategory}
                        onChange={(e) => setFilterCategory(e.target.value)}
                        className="px-4 py-2 bg-white/20 backdrop-blur-sm border border-white/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white/50"
                    >
                        {categories.map(cat => (
                            <option key={cat.value} value={cat.value} className="text-slate-900">
                                {cat.label}
                            </option>
                        ))}
                    </select>

                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="px-4 py-2 bg-white/20 backdrop-blur-sm border border-white/30 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-white/50"
                    >
                        <option value="recent" className="text-slate-900">Más recientes</option>
                        <option value="popular" className="text-slate-900">Más populares</option>
                    </select>
                </div>
            </div>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-4">
                <div className="bg-white rounded-xl p-4 border border-slate-200">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                            <MessageSquare className="text-purple-600" size={24} />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-slate-900">{posts.length}</p>
                            <p className="text-sm text-slate-500">Publicaciones</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-xl p-4 border border-slate-200">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                            <TrendingUp className="text-blue-600" size={24} />
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-slate-900">
                                {posts.reduce((acc, p) => acc + (p.comments?.length || 0), 0)}
                            </p>
                            <p className="text-sm text-slate-500">Comentarios</p>
                        </div>
                    </div>
                </div>
                <div className="bg-white rounded-xl p-4 border border-slate-200">
                    <div className="flex items-center gap-3">
                        <div className="w-12 h-12 bg-pink-100 rounded-lg flex items-center justify-center">
                            <span className="text-2xl">❤️</span>
                        </div>
                        <div>
                            <p className="text-2xl font-bold text-slate-900">
                                {posts.reduce((acc, p) => acc + (p.reactions?.length || 0), 0)}
                            </p>
                            <p className="text-sm text-slate-500">Reacciones</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Posts List */}
            <div className="space-y-4">
                {/* Pinned Posts */}
                {pinnedPosts.length > 0 && (
                    <div className="space-y-4">
                        {pinnedPosts.map(post => (
                            <ForumPost
                                key={post.id}
                                post={post}
                                onReact={handleReact}
                                onComment={handleComment}
                                onShare={handleShare}
                                onDelete={handleDelete}
                                onEdit={handleEdit}
                            />
                        ))}
                    </div>
                )}

                {/* Regular Posts */}
                {regularPosts.length > 0 ? (
                    <div className="space-y-4">
                        {regularPosts.map(post => (
                            <ForumPost
                                key={post.id}
                                post={post}
                                onReact={handleReact}
                                onComment={handleComment}
                                onShare={handleShare}
                                onDelete={handleDelete}
                                onEdit={handleEdit}
                            />
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-12 bg-white rounded-xl border border-slate-200">
                        <MessageSquare size={64} className="mx-auto text-slate-300 mb-4" />
                        <h3 className="text-xl font-bold text-slate-900 mb-2">
                            {searchQuery || filterCategory !== 'all'
                                ? 'No se encontraron publicaciones'
                                : 'No hay publicaciones aún'}
                        </h3>
                        <p className="text-slate-500 mb-4">
                            {searchQuery || filterCategory !== 'all'
                                ? 'Intenta con otros filtros de búsqueda'
                                : 'Sé el primero en compartir algo con la clase'}
                        </p>
                        {!searchQuery && filterCategory === 'all' && (
                            <Button onClick={() => setShowCreateModal(true)}>
                                <Plus size={20} className="mr-2" />
                                Crear Primera Publicación
                            </Button>
                        )}
                    </div>
                )}
            </div>

            {/* Create Post Modal */}
            <CreateForumThreadModal
                isOpen={showCreateModal}
                onClose={() => setShowCreateModal(false)}
                onCreateThread={handleCreatePost}
            />
        </div>
    );
}
