import React, { useState } from 'react';
import { X, Plus, MessageSquare, Tag, AlertCircle, FileText, Users, Pin, Image, Video, BarChart3, Link2, Upload, Smile, Bold, Italic, List } from 'lucide-react';
import { Button } from './ui/Button';

export default function CreateForumThreadModal({ isOpen, onClose, onCreateThread }) {
    const [postType, setPostType] = useState('text'); // text, image, video, poll, link
    const [formData, setFormData] = useState({
        title: '',
        content: '',
        tags: [],
        category: 'general',
        isPinned: false,
        allowReplies: true,
        notifyParticipants: true,
        visibility: 'all',
        // Media
        images: [],
        videoUrl: '',
        linkUrl: '',
        linkPreview: null,
        // Poll
        pollQuestion: '',
        pollOptions: ['', ''],
        pollDuration: '7',
        allowMultipleVotes: false
    });
    const [isCreating, setIsCreating] = useState(false);
    const [error, setError] = useState('');
    const [currentTag, setCurrentTag] = useState('');
    const [imagePreview, setImagePreview] = useState([]);

    const categories = [
        { value: 'general', label: '💬 General', color: 'bg-blue-100 text-blue-700' },
        { value: 'question', label: '❓ Pregunta', color: 'bg-purple-100 text-purple-700' },
        { value: 'announcement', label: '📢 Anuncio', color: 'bg-green-100 text-green-700' },
        { value: 'discussion', label: '🗣️ Discusión', color: 'bg-orange-100 text-orange-700' },
        { value: 'help', label: '🆘 Ayuda', color: 'bg-red-100 text-red-700' },
        { value: 'resource', label: '📚 Recurso', color: 'bg-cyan-100 text-cyan-700' }
    ];

    const suggestedTags = [
        'Tarea', 'Examen', 'Proyecto', 'Duda', 'Material', 'Fecha límite',
        'Importante', 'Opcional', 'Lectura', 'Video', 'Práctica'
    ];

    const handleAddTag = (tag) => {
        if (tag && !formData.tags.includes(tag) && formData.tags.length < 5) {
            setFormData({ ...formData, tags: [...formData.tags, tag] });
            setCurrentTag('');
        }
    };

    const handleRemoveTag = (tagToRemove) => {
        setFormData({ ...formData, tags: formData.tags.filter(t => t !== tagToRemove) });
    };

    const handleImageUpload = (e) => {
        const files = Array.from(e.target.files);
        if (files.length + formData.images.length > 4) {
            setError('Máximo 4 imágenes permitidas');
            return;
        }

        const newImages = [];
        const newPreviews = [];

        files.forEach(file => {
            if (file.size > 5 * 1024 * 1024) {
                setError('Las imágenes deben ser menores a 5MB');
                return;
            }
            newImages.push(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                newPreviews.push(reader.result);
                if (newPreviews.length === files.length) {
                    setImagePreview([...imagePreview, ...newPreviews]);
                }
            };
            reader.readAsDataURL(file);
        });

        setFormData({ ...formData, images: [...formData.images, ...newImages] });
    };

    const handleRemoveImage = (index) => {
        setFormData({
            ...formData,
            images: formData.images.filter((_, i) => i !== index)
        });
        setImagePreview(imagePreview.filter((_, i) => i !== index));
    };

    const handleAddPollOption = () => {
        if (formData.pollOptions.length < 6) {
            setFormData({ ...formData, pollOptions: [...formData.pollOptions, ''] });
        }
    };

    const handleRemovePollOption = (index) => {
        if (formData.pollOptions.length > 2) {
            setFormData({
                ...formData,
                pollOptions: formData.pollOptions.filter((_, i) => i !== index)
            });
        }
    };

    const handlePollOptionChange = (index, value) => {
        const newOptions = [...formData.pollOptions];
        newOptions[index] = value;
        setFormData({ ...formData, pollOptions: newOptions });
    };

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.title.trim() && postType !== 'poll') {
            setError('El título es obligatorio');
            return;
        }

        if (postType === 'poll') {
            if (!formData.pollQuestion.trim()) {
                setError('La pregunta de la encuesta es obligatoria');
                return;
            }
            const validOptions = formData.pollOptions.filter(opt => opt.trim());
            if (validOptions.length < 2) {
                setError('Debes tener al menos 2 opciones válidas');
                return;
            }
        }

        setError('');
        setIsCreating(true);

        try {
            await onCreateThread({
                ...formData,
                postType,
                pollOptions: formData.pollOptions.filter(opt => opt.trim())
            });

            // Reset form
            setFormData({
                title: '',
                content: '',
                tags: [],
                category: 'general',
                isPinned: false,
                allowReplies: true,
                notifyParticipants: true,
                visibility: 'all',
                images: [],
                videoUrl: '',
                linkUrl: '',
                linkPreview: null,
                pollQuestion: '',
                pollOptions: ['', ''],
                pollDuration: '7',
                allowMultipleVotes: false
            });
            setImagePreview([]);
            setPostType('text');
            onClose();
        } catch (error) {
            console.error('Create thread error:', error);
            setError('Error al crear la publicación. Intenta de nuevo.');
        } finally {
            setIsCreating(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
                <div className="sticky top-0 bg-gradient-to-r from-purple-600 to-pink-600 text-white p-6 rounded-t-2xl z-10">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-2xl font-bold">Crear Publicación</h2>
                            <p className="text-purple-100 text-sm mt-1">Comparte contenido con tu clase</p>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-white/20 rounded-full transition-colors"
                            disabled={isCreating}
                        >
                            <X size={24} />
                        </button>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {error && (
                        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center gap-2">
                            <AlertCircle size={20} />
                            <span>{error}</span>
                        </div>
                    )}

                    {/* Post Type Selector */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-3">
                            Tipo de Publicación
                        </label>
                        <div className="grid grid-cols-5 gap-2">
                            <button
                                type="button"
                                onClick={() => setPostType('text')}
                                className={`p-4 rounded-lg border-2 transition-all ${postType === 'text'
                                        ? 'border-purple-500 bg-purple-50 text-purple-700'
                                        : 'border-slate-200 hover:border-purple-300'
                                    }`}
                            >
                                <FileText size={24} className="mx-auto mb-1" />
                                <span className="text-xs font-medium">Texto</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setPostType('image')}
                                className={`p-4 rounded-lg border-2 transition-all ${postType === 'image'
                                        ? 'border-purple-500 bg-purple-50 text-purple-700'
                                        : 'border-slate-200 hover:border-purple-300'
                                    }`}
                            >
                                <Image size={24} className="mx-auto mb-1" />
                                <span className="text-xs font-medium">Imagen</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setPostType('video')}
                                className={`p-4 rounded-lg border-2 transition-all ${postType === 'video'
                                        ? 'border-purple-500 bg-purple-50 text-purple-700'
                                        : 'border-slate-200 hover:border-purple-300'
                                    }`}
                            >
                                <Video size={24} className="mx-auto mb-1" />
                                <span className="text-xs font-medium">Video</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setPostType('poll')}
                                className={`p-4 rounded-lg border-2 transition-all ${postType === 'poll'
                                        ? 'border-purple-500 bg-purple-50 text-purple-700'
                                        : 'border-slate-200 hover:border-purple-300'
                                    }`}
                            >
                                <BarChart3 size={24} className="mx-auto mb-1" />
                                <span className="text-xs font-medium">Encuesta</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setPostType('link')}
                                className={`p-4 rounded-lg border-2 transition-all ${postType === 'link'
                                        ? 'border-purple-500 bg-purple-50 text-purple-700'
                                        : 'border-slate-200 hover:border-purple-300'
                                    }`}
                            >
                                <Link2 size={24} className="mx-auto mb-1" />
                                <span className="text-xs font-medium">Enlace</span>
                            </button>
                        </div>
                    </div>

                    {/* Category Selection */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-3">
                            Categoría
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                            {categories.map((cat) => (
                                <button
                                    key={cat.value}
                                    type="button"
                                    onClick={() => setFormData({ ...formData, category: cat.value })}
                                    className={`p-3 rounded-lg border-2 font-medium transition-all text-sm ${formData.category === cat.value
                                            ? `${cat.color} border-current scale-105`
                                            : 'border-slate-200 hover:border-purple-300 text-slate-600'
                                        }`}
                                    disabled={isCreating}
                                >
                                    {cat.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Title (for non-poll posts) */}
                    {postType !== 'poll' && (
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">
                                Título {postType !== 'image' && '*'}
                            </label>
                            <input
                                type="text"
                                value={formData.title}
                                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                placeholder="Ej: ¿Cómo resolver ecuaciones cuadráticas?"
                                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all text-lg font-medium"
                                disabled={isCreating}
                            />
                        </div>
                    )}

                    {/* Content based on post type */}
                    {postType === 'text' && (
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">
                                Contenido
                            </label>
                            <textarea
                                value={formData.content}
                                onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                                placeholder="Escribe tu mensaje aquí..."
                                rows={6}
                                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all resize-none"
                                disabled={isCreating}
                            />
                        </div>
                    )}

                    {postType === 'image' && (
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">
                                Imágenes (máx. 4)
                            </label>

                            {imagePreview.length > 0 && (
                                <div className="grid grid-cols-2 gap-3 mb-3">
                                    {imagePreview.map((preview, index) => (
                                        <div key={index} className="relative group">
                                            <img
                                                src={preview}
                                                alt={`Preview ${index + 1}`}
                                                className="w-full h-48 object-cover rounded-lg"
                                            />
                                            <button
                                                type="button"
                                                onClick={() => handleRemoveImage(index)}
                                                className="absolute top-2 right-2 p-2 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                                            >
                                                <X size={16} />
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            )}

                            <div className="border-2 border-dashed border-slate-300 rounded-lg p-8 text-center hover:border-purple-400 transition-colors">
                                <Upload size={48} className="mx-auto text-slate-400 mb-3" />
                                <p className="text-slate-600 mb-2">Arrastra imágenes o haz clic para seleccionar</p>
                                <input
                                    type="file"
                                    accept="image/*"
                                    multiple
                                    onChange={handleImageUpload}
                                    className="hidden"
                                    id="image-upload"
                                    disabled={isCreating || formData.images.length >= 4}
                                />
                                <label
                                    htmlFor="image-upload"
                                    className="inline-block px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 cursor-pointer transition-colors"
                                >
                                    Seleccionar Imágenes
                                </label>
                            </div>

                            <div className="mt-3">
                                <label className="block text-sm font-semibold text-slate-700 mb-2">
                                    Descripción (opcional)
                                </label>
                                <textarea
                                    value={formData.content}
                                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                                    placeholder="Añade una descripción a tus imágenes..."
                                    rows={3}
                                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all resize-none"
                                    disabled={isCreating}
                                />
                            </div>
                        </div>
                    )}

                    {postType === 'video' && (
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">
                                URL del Video (YouTube, Vimeo, etc.)
                            </label>
                            <input
                                type="url"
                                value={formData.videoUrl}
                                onChange={(e) => setFormData({ ...formData, videoUrl: e.target.value })}
                                placeholder="https://www.youtube.com/watch?v=..."
                                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                                disabled={isCreating}
                            />
                            <div className="mt-3">
                                <label className="block text-sm font-semibold text-slate-700 mb-2">
                                    Descripción
                                </label>
                                <textarea
                                    value={formData.content}
                                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                                    placeholder="Describe el video..."
                                    rows={3}
                                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all resize-none"
                                    disabled={isCreating}
                                />
                            </div>
                        </div>
                    )}

                    {postType === 'poll' && (
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">
                                    Pregunta de la Encuesta *
                                </label>
                                <input
                                    type="text"
                                    value={formData.pollQuestion}
                                    onChange={(e) => setFormData({ ...formData, pollQuestion: e.target.value })}
                                    placeholder="¿Cuál es tu tema favorito?"
                                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                                    disabled={isCreating}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">
                                    Opciones (mín. 2, máx. 6)
                                </label>
                                <div className="space-y-2">
                                    {formData.pollOptions.map((option, index) => (
                                        <div key={index} className="flex gap-2">
                                            <input
                                                type="text"
                                                value={option}
                                                onChange={(e) => handlePollOptionChange(index, e.target.value)}
                                                placeholder={`Opción ${index + 1}`}
                                                className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                                                disabled={isCreating}
                                            />
                                            {formData.pollOptions.length > 2 && (
                                                <button
                                                    type="button"
                                                    onClick={() => handleRemovePollOption(index)}
                                                    className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                                    disabled={isCreating}
                                                >
                                                    <X size={20} />
                                                </button>
                                            )}
                                        </div>
                                    ))}
                                </div>
                                {formData.pollOptions.length < 6 && (
                                    <button
                                        type="button"
                                        onClick={handleAddPollOption}
                                        className="mt-2 text-purple-600 hover:text-purple-700 font-medium text-sm flex items-center gap-1"
                                        disabled={isCreating}
                                    >
                                        <Plus size={16} /> Agregar opción
                                    </button>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        Duración
                                    </label>
                                    <select
                                        value={formData.pollDuration}
                                        onChange={(e) => setFormData({ ...formData, pollDuration: e.target.value })}
                                        className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                                        disabled={isCreating}
                                    >
                                        <option value="1">1 día</option>
                                        <option value="3">3 días</option>
                                        <option value="7">1 semana</option>
                                        <option value="14">2 semanas</option>
                                        <option value="30">1 mes</option>
                                    </select>
                                </div>

                                <div className="flex items-end">
                                    <label className="flex items-center gap-2 cursor-pointer">
                                        <input
                                            type="checkbox"
                                            checked={formData.allowMultipleVotes}
                                            onChange={(e) => setFormData({ ...formData, allowMultipleVotes: e.target.checked })}
                                            className="w-5 h-5 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                                            disabled={isCreating}
                                        />
                                        <span className="text-sm font-medium text-slate-700">Permitir múltiples votos</span>
                                    </label>
                                </div>
                            </div>
                        </div>
                    )}

                    {postType === 'link' && (
                        <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">
                                URL del Enlace
                            </label>
                            <input
                                type="url"
                                value={formData.linkUrl}
                                onChange={(e) => setFormData({ ...formData, linkUrl: e.target.value })}
                                placeholder="https://ejemplo.com/articulo"
                                className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                                disabled={isCreating}
                            />
                            <div className="mt-3">
                                <label className="block text-sm font-semibold text-slate-700 mb-2">
                                    Comentario
                                </label>
                                <textarea
                                    value={formData.content}
                                    onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                                    placeholder="¿Por qué compartes este enlace?"
                                    rows={3}
                                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all resize-none"
                                    disabled={isCreating}
                                />
                            </div>
                        </div>
                    )}

                    {/* Tags */}
                    <div>
                        <label className="block text-sm font-semibold text-slate-700 mb-2">
                            <Tag size={16} className="inline mr-2" />
                            Etiquetas (máx. 5)
                        </label>

                        {formData.tags.length > 0 && (
                            <div className="flex flex-wrap gap-2 mb-3">
                                {formData.tags.map((tag) => (
                                    <span
                                        key={tag}
                                        className="inline-flex items-center gap-1 px-3 py-1 bg-purple-100 text-purple-700 rounded-full text-sm font-medium"
                                    >
                                        {tag}
                                        <button
                                            type="button"
                                            onClick={() => handleRemoveTag(tag)}
                                            className="hover:text-purple-900"
                                            disabled={isCreating}
                                        >
                                            <X size={14} />
                                        </button>
                                    </span>
                                ))}
                            </div>
                        )}

                        <div className="flex gap-2 mb-3">
                            <input
                                type="text"
                                value={currentTag}
                                onChange={(e) => setCurrentTag(e.target.value)}
                                onKeyPress={(e) => {
                                    if (e.key === 'Enter') {
                                        e.preventDefault();
                                        handleAddTag(currentTag);
                                    }
                                }}
                                placeholder="Escribe una etiqueta..."
                                className="flex-1 px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 outline-none transition-all"
                                disabled={isCreating || formData.tags.length >= 5}
                            />
                            <Button
                                type="button"
                                onClick={() => handleAddTag(currentTag)}
                                disabled={!currentTag || formData.tags.length >= 5 || isCreating}
                                className="bg-purple-600 hover:bg-purple-700"
                            >
                                <Plus size={18} />
                            </Button>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <span className="text-xs text-slate-500 font-medium">Sugerencias:</span>
                            {suggestedTags.filter(tag => !formData.tags.includes(tag)).slice(0, 6).map((tag) => (
                                <button
                                    key={tag}
                                    type="button"
                                    onClick={() => handleAddTag(tag)}
                                    className="px-2 py-1 text-xs bg-slate-100 text-slate-600 rounded hover:bg-purple-100 hover:text-purple-700 transition-colors"
                                    disabled={isCreating || formData.tags.length >= 5}
                                >
                                    + {tag}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Advanced Options */}
                    <div className="space-y-3 bg-slate-50 p-4 rounded-lg">
                        <h3 className="font-semibold text-slate-700 mb-3 flex items-center gap-2">
                            <Users size={16} />
                            Opciones
                        </h3>

                        <label className="flex items-center gap-3 cursor-pointer group">
                            <input
                                type="checkbox"
                                checked={formData.isPinned}
                                onChange={(e) => setFormData({ ...formData, isPinned: e.target.checked })}
                                className="w-5 h-5 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                                disabled={isCreating}
                            />
                            <div className="flex-1">
                                <div className="flex items-center gap-2">
                                    <Pin size={16} className="text-purple-600" />
                                    <span className="font-medium text-slate-700 group-hover:text-purple-600 transition-colors">
                                        Fijar publicación
                                    </span>
                                </div>
                            </div>
                        </label>

                        <label className="flex items-center gap-3 cursor-pointer group">
                            <input
                                type="checkbox"
                                checked={formData.allowReplies}
                                onChange={(e) => setFormData({ ...formData, allowReplies: e.target.checked })}
                                className="w-5 h-5 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                                disabled={isCreating}
                            />
                            <div className="flex-1">
                                <div className="flex items-center gap-2">
                                    <MessageSquare size={16} className="text-green-600" />
                                    <span className="font-medium text-slate-700 group-hover:text-purple-600 transition-colors">
                                        Permitir comentarios
                                    </span>
                                </div>
                            </div>
                        </label>

                        <label className="flex items-center gap-3 cursor-pointer group">
                            <input
                                type="checkbox"
                                checked={formData.notifyParticipants}
                                onChange={(e) => setFormData({ ...formData, notifyParticipants: e.target.checked })}
                                className="w-5 h-5 rounded border-slate-300 text-purple-600 focus:ring-purple-500"
                                disabled={isCreating}
                            />
                            <div className="flex-1">
                                <div className="flex items-center gap-2">
                                    <AlertCircle size={16} className="text-blue-600" />
                                    <span className="font-medium text-slate-700 group-hover:text-purple-600 transition-colors">
                                        Notificar a la clase
                                    </span>
                                </div>
                            </div>
                        </label>
                    </div>

                    <div className="flex gap-3 pt-4 border-t border-slate-200">
                        <Button
                            type="button"
                            onClick={onClose}
                            variant="ghost"
                            className="flex-1"
                            disabled={isCreating}
                        >
                            Cancelar
                        </Button>
                        <Button
                            type="submit"
                            className="flex-1 bg-gradient-to-r from-purple-600 to-pink-600 hover:from-purple-700 hover:to-pink-700"
                            disabled={isCreating}
                        >
                            {isCreating ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                                    Publicando...
                                </>
                            ) : (
                                <>
                                    <Plus size={20} className="mr-2" />
                                    Publicar
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}
