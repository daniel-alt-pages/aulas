import React, { useState } from 'react';
import { X, Plus, Calendar, Lock, Unlock, BookOpen, AlertCircle, Target, Award, Clock as ClockIcon, Users, FileText, Video, Link2, CheckSquare } from 'lucide-react';
import { Button } from './ui/Button';

export default function CreateModuleModal({ isOpen, onClose, onCreateModule }) {
    const [formData, setFormData] = useState({
        title: '',
        description: '',
        unlockAt: '',
        isLocked: false,
        sequenceOrder: 0,
        estimatedDuration: '',
        objectives: '',
        resources: '',
        color: 'from-blue-500 to-indigo-600',
        icon: '📚',
        allowLateSubmissions: true,
        showInCalendar: true,
        notifyStudents: true,
        requiredCompletionPercentage: 100
    });
    const [isCreating, setIsCreating] = useState(false);
    const [error, setError] = useState('');
    const [activeSection, setActiveSection] = useState('basic'); // basic, advanced, settings

    const moduleColors = [
        { name: 'Azul', value: 'from-blue-500 to-indigo-600', preview: 'bg-gradient-to-r from-blue-500 to-indigo-600' },
        { name: 'Púrpura', value: 'from-purple-500 to-pink-600', preview: 'bg-gradient-to-r from-purple-500 to-pink-600' },
        { name: 'Verde', value: 'from-green-500 to-emerald-600', preview: 'bg-gradient-to-r from-green-500 to-emerald-600' },
        { name: 'Naranja', value: 'from-orange-500 to-red-600', preview: 'bg-gradient-to-r from-orange-500 to-red-600' },
        { name: 'Cyan', value: 'from-cyan-500 to-blue-600', preview: 'bg-gradient-to-r from-cyan-500 to-blue-600' },
        { name: 'Rosa', value: 'from-pink-500 to-rose-600', preview: 'bg-gradient-to-r from-pink-500 to-rose-600' }
    ];

    const moduleIcons = [
        { icon: '📚', label: 'Libro' },
        { icon: '🔬', label: 'Ciencia' },
        { icon: '🎨', label: 'Arte' },
        { icon: '💻', label: 'Tecnología' },
        { icon: '🌍', label: 'Geografía' },
        { icon: '📐', label: 'Matemáticas' },
        { icon: '🎭', label: 'Teatro' },
        { icon: '⚛️', label: 'Física' },
        { icon: '🧪', label: 'Química' },
        { icon: '🗣️', label: 'Idiomas' },
        { icon: '🎵', label: 'Música' },
        { icon: '⚽', label: 'Deportes' }
    ];

    const handleSubmit = async (e) => {
        e.preventDefault();

        if (!formData.title.trim()) {
            setError('El título del módulo es obligatorio');
            return;
        }

        setError('');
        setIsCreating(true);

        try {
            await onCreateModule(formData);
            setFormData({
                title: '',
                description: '',
                unlockAt: '',
                isLocked: false,
                sequenceOrder: 0,
                estimatedDuration: '',
                objectives: '',
                resources: '',
                color: 'from-blue-500 to-indigo-600',
                icon: '📚',
                allowLateSubmissions: true,
                showInCalendar: true,
                notifyStudents: true,
                requiredCompletionPercentage: 100
            });
            onClose();
        } catch (error) {
            console.error('Create module error:', error);
            setError('Error al crear el módulo. Intenta de nuevo.');
        } finally {
            setIsCreating(false);
        }
    };

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
                <div className="sticky top-0 bg-gradient-to-r from-indigo-600 to-purple-600 text-white p-6 rounded-t-2xl z-10">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-2xl font-bold">Crear Nuevo Módulo</h2>
                            <p className="text-indigo-100 text-sm mt-1">Organiza y estructura el contenido de tu clase</p>
                        </div>
                        <button
                            onClick={onClose}
                            className="p-2 hover:bg-white/20 rounded-full transition-colors"
                            disabled={isCreating}
                        >
                            <X size={24} />
                        </button>
                    </div>

                    {/* Section Tabs */}
                    <div className="flex gap-2 mt-4">
                        <button
                            type="button"
                            onClick={() => setActiveSection('basic')}
                            className={`px-4 py-2 rounded-lg font-medium transition-all ${activeSection === 'basic'
                                    ? 'bg-white text-indigo-600'
                                    : 'bg-white/20 text-white hover:bg-white/30'
                                }`}
                        >
                            <BookOpen size={16} className="inline mr-2" />
                            Básico
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveSection('advanced')}
                            className={`px-4 py-2 rounded-lg font-medium transition-all ${activeSection === 'advanced'
                                    ? 'bg-white text-indigo-600'
                                    : 'bg-white/20 text-white hover:bg-white/30'
                                }`}
                        >
                            <Target size={16} className="inline mr-2" />
                            Avanzado
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveSection('settings')}
                            className={`px-4 py-2 rounded-lg font-medium transition-all ${activeSection === 'settings'
                                    ? 'bg-white text-indigo-600'
                                    : 'bg-white/20 text-white hover:bg-white/30'
                                }`}
                        >
                            <CheckSquare size={16} className="inline mr-2" />
                            Configuración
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

                    {/* BASIC SECTION */}
                    {activeSection === 'basic' && (
                        <div className="space-y-6">
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">
                                    <BookOpen size={16} className="inline mr-2" />
                                    Título del Módulo *
                                </label>
                                <input
                                    type="text"
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    placeholder="Ej: Unidad 1 - Introducción al Álgebra"
                                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                                    disabled={isCreating}
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">
                                    <FileText size={16} className="inline mr-2" />
                                    Descripción
                                </label>
                                <textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    placeholder="Describe el contenido y los temas que se cubrirán en este módulo..."
                                    rows={4}
                                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-none"
                                    disabled={isCreating}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-3">
                                        Color del Módulo
                                    </label>
                                    <div className="grid grid-cols-3 gap-2">
                                        {moduleColors.map((color) => (
                                            <button
                                                key={color.value}
                                                type="button"
                                                onClick={() => setFormData({ ...formData, color: color.value })}
                                                className={`h-12 rounded-lg ${color.preview} transition-all transform hover:scale-105 ${formData.color === color.value ? 'ring-4 ring-indigo-500 ring-offset-2 scale-105' : ''
                                                    }`}
                                                disabled={isCreating}
                                                title={color.name}
                                            />
                                        ))}
                                    </div>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-3">
                                        Icono del Módulo
                                    </label>
                                    <div className="grid grid-cols-6 gap-2">
                                        {moduleIcons.map((item) => (
                                            <button
                                                key={item.icon}
                                                type="button"
                                                onClick={() => setFormData({ ...formData, icon: item.icon })}
                                                className={`h-12 text-2xl rounded-lg border-2 transition-all transform hover:scale-110 ${formData.icon === item.icon
                                                        ? 'border-indigo-500 bg-indigo-50 scale-110'
                                                        : 'border-slate-200 hover:border-indigo-300'
                                                    }`}
                                                disabled={isCreating}
                                                title={item.label}
                                            >
                                                {item.icon}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* ADVANCED SECTION */}
                    {activeSection === 'advanced' && (
                        <div className="space-y-6">
                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">
                                    <Target size={16} className="inline mr-2" />
                                    Objetivos de Aprendizaje
                                </label>
                                <textarea
                                    value={formData.objectives}
                                    onChange={(e) => setFormData({ ...formData, objectives: e.target.value })}
                                    placeholder="• Comprender los conceptos básicos&#10;• Aplicar las fórmulas correctamente&#10;• Resolver problemas complejos"
                                    rows={4}
                                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-none font-mono text-sm"
                                    disabled={isCreating}
                                />
                                <p className="text-xs text-slate-500 mt-1">Define qué aprenderán los estudiantes en este módulo</p>
                            </div>

                            <div>
                                <label className="block text-sm font-semibold text-slate-700 mb-2">
                                    <Link2 size={16} className="inline mr-2" />
                                    Recursos Adicionales
                                </label>
                                <textarea
                                    value={formData.resources}
                                    onChange={(e) => setFormData({ ...formData, resources: e.target.value })}
                                    placeholder="Enlaces a videos, documentos, sitios web recomendados..."
                                    rows={3}
                                    className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all resize-none"
                                    disabled={isCreating}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        <ClockIcon size={16} className="inline mr-2" />
                                        Duración Estimada
                                    </label>
                                    <select
                                        value={formData.estimatedDuration}
                                        onChange={(e) => setFormData({ ...formData, estimatedDuration: e.target.value })}
                                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                                        disabled={isCreating}
                                    >
                                        <option value="">Seleccionar...</option>
                                        <option value="1-week">1 semana</option>
                                        <option value="2-weeks">2 semanas</option>
                                        <option value="3-weeks">3 semanas</option>
                                        <option value="1-month">1 mes</option>
                                        <option value="custom">Personalizado</option>
                                    </select>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        <Award size={16} className="inline mr-2" />
                                        % Completación Requerido
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        max="100"
                                        value={formData.requiredCompletionPercentage}
                                        onChange={(e) => setFormData({ ...formData, requiredCompletionPercentage: parseInt(e.target.value) || 0 })}
                                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                                        disabled={isCreating}
                                    />
                                    <p className="text-xs text-slate-500 mt-1">Porcentaje mínimo para aprobar el módulo</p>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* SETTINGS SECTION */}
                    {activeSection === 'settings' && (
                        <div className="space-y-6">
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        <Calendar size={16} className="inline mr-2" />
                                        Fecha de Desbloqueo
                                    </label>
                                    <input
                                        type="datetime-local"
                                        value={formData.unlockAt}
                                        onChange={(e) => setFormData({ ...formData, unlockAt: e.target.value })}
                                        className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all"
                                        disabled={isCreating}
                                    />
                                    <p className="text-xs text-slate-500 mt-1">El módulo se desbloqueará automáticamente</p>
                                </div>

                                <div>
                                    <label className="block text-sm font-semibold text-slate-700 mb-2">
                                        Estado Inicial
                                    </label>
                                    <div className="flex gap-3 mt-3">
                                        <button
                                            type="button"
                                            onClick={() => setFormData({ ...formData, isLocked: false })}
                                            className={`flex-1 p-3 rounded-lg border-2 transition-all ${!formData.isLocked
                                                    ? 'border-green-500 bg-green-50 text-green-700'
                                                    : 'border-slate-200 hover:border-green-300'
                                                }`}
                                            disabled={isCreating}
                                        >
                                            <Unlock size={20} className="mx-auto mb-1" />
                                            <span className="text-sm font-medium">Desbloqueado</span>
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => setFormData({ ...formData, isLocked: true })}
                                            className={`flex-1 p-3 rounded-lg border-2 transition-all ${formData.isLocked
                                                    ? 'border-orange-500 bg-orange-50 text-orange-700'
                                                    : 'border-slate-200 hover:border-orange-300'
                                                }`}
                                            disabled={isCreating}
                                        >
                                            <Lock size={20} className="mx-auto mb-1" />
                                            <span className="text-sm font-medium">Bloqueado</span>
                                        </button>
                                    </div>
                                </div>
                            </div>

                            <div className="space-y-3 bg-slate-50 p-4 rounded-lg">
                                <h3 className="font-semibold text-slate-700 mb-3">Opciones Adicionales</h3>

                                <label className="flex items-center gap-3 cursor-pointer group">
                                    <input
                                        type="checkbox"
                                        checked={formData.allowLateSubmissions}
                                        onChange={(e) => setFormData({ ...formData, allowLateSubmissions: e.target.checked })}
                                        className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                        disabled={isCreating}
                                    />
                                    <div>
                                        <span className="font-medium text-slate-700 group-hover:text-indigo-600 transition-colors">
                                            Permitir entregas tardías
                                        </span>
                                        <p className="text-xs text-slate-500">Los estudiantes pueden enviar trabajos después de la fecha límite</p>
                                    </div>
                                </label>

                                <label className="flex items-center gap-3 cursor-pointer group">
                                    <input
                                        type="checkbox"
                                        checked={formData.showInCalendar}
                                        onChange={(e) => setFormData({ ...formData, showInCalendar: e.target.checked })}
                                        className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                        disabled={isCreating}
                                    />
                                    <div>
                                        <span className="font-medium text-slate-700 group-hover:text-indigo-600 transition-colors">
                                            Mostrar en calendario
                                        </span>
                                        <p className="text-xs text-slate-500">El módulo aparecerá en el calendario de la clase</p>
                                    </div>
                                </label>

                                <label className="flex items-center gap-3 cursor-pointer group">
                                    <input
                                        type="checkbox"
                                        checked={formData.notifyStudents}
                                        onChange={(e) => setFormData({ ...formData, notifyStudents: e.target.checked })}
                                        className="w-5 h-5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                                        disabled={isCreating}
                                    />
                                    <div>
                                        <span className="font-medium text-slate-700 group-hover:text-indigo-600 transition-colors">
                                            Notificar a estudiantes
                                        </span>
                                        <p className="text-xs text-slate-500">Enviar notificación cuando el módulo esté disponible</p>
                                    </div>
                                </label>
                            </div>
                        </div>
                    )}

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
                            className="flex-1 bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
                            disabled={isCreating}
                        >
                            {isCreating ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                                    Creando...
                                </>
                            ) : (
                                <>
                                    <Plus size={20} className="mr-2" />
                                    Crear Módulo
                                </>
                            )}
                        </Button>
                    </div>
                </form>
            </div>
        </div>
    );
}
