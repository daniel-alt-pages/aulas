import React, { useState, useEffect } from 'react';
import {
    MessageSquare, Users, BookOpen, Video, Calendar,
    MoreVertical, Send, Award, CheckCircle,
    Clock, ArrowLeft, Plus, GripVertical, Edit2, Settings, Trash2, Sparkles,
    ChevronRight, ChevronLeft, Lock, Unlock, X, UserPlus, Trophy
} from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ProgressBar } from '../components/ui/ProgressBar';
import ClassChat from '../components/ClassChat';
import ClassForum from '../components/ClassForum';
import { GoogleIntegrationService } from '../services/GoogleIntegrationService';
import { FileManager } from '../lib/fileManager';
import { db } from '../lib/db';
import UploadMaterialModal from '../components/UploadMaterialModal';
import ModuleList from '../components/ModuleList';
import QuizManager from '../components/QuizManager';
import Leaderboard from '../components/Leaderboard';
import { useToast } from '../components/ui/Toast';
import CreateModuleModal from '../components/CreateModuleModal';

export default function ClassSpace({ classId, onBack }) {
    const { user } = useAuth();
    const toast = useToast();
    const isTeacher = user?.role === 'teacher' || user?.role === 'admin';
    const [activeTab, setActiveTab] = useState('stream');
    const [loading, setLoading] = useState(true);

    // Data state
    const [classData, setClassData] = useState(null);
    const [modules, setModules] = useState([]);
    const [streamPosts, setStreamPosts] = useState([]);
    const [classMaterials, setClassMaterials] = useState([]);
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [selectedMaterial, setSelectedMaterial] = useState(null);
    const [showSettingsModal, setShowSettingsModal] = useState(false);
    const [showCreatePost, setShowCreatePost] = useState(false);
    const [newPostContent, setNewPostContent] = useState('');
    const [editForm, setEditForm] = useState({ title: '', code: '', description: '', icon: '', color: '' });
    const [showAssignStudents, setShowAssignStudents] = useState(false);
    const [availableStudents, setAvailableStudents] = useState([]);
    const [selectedStudentsToAssign, setSelectedStudentsToAssign] = useState([]);
    const [showAssignModuleModal, setShowAssignModuleModal] = useState(false);
    const [materialToAssign, setMaterialToAssign] = useState(null);
    const [showCreateModuleModal, setShowCreateModuleModal] = useState(false);

    useEffect(() => {
        const fetchClassData = async () => {
            try {
                // Cargar datos de la clase desde API
                const allClasses = await api.courses.getAll();
                const foundClass = allClasses.find(c => c.id === classId);
                setClassData(foundClass);

                if (foundClass) {
                    // Parse settings if string
                    const settings = typeof foundClass.settings === 'string'
                        ? JSON.parse(foundClass.settings || '{}')
                        : foundClass.settings || {};

                    setEditForm({
                        title: foundClass.nombre || foundClass.title || foundClass.name,
                        code: foundClass.code,
                        description: foundClass.description || '',
                        icon: foundClass.icono || foundClass.icon || settings.icon || '📚',
                        color: foundClass.color || settings.color || 'bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600'
                    });
                }

                // Cargar posts del tablón
                try {
                    const postsData = await api.courses.getPosts(classId);
                    setStreamPosts(postsData.posts || []);
                } catch (e) {
                    console.error("Error loading posts", e);
                    toast.error('Error al cargar las publicaciones');
                    // Fallback to local db if API fails (or empty)
                    const posts = db.get('posts').filter(p => p.classId === classId);
                    if (posts.length > 0) setStreamPosts(posts);
                }

                // Cargar materiales de la clase
                try {
                    const materials = await api.materials.getAll(classId);
                    setClassMaterials(materials);
                } catch (e) {
                    console.error("Error loading materials", e);
                    toast.error('Error al cargar los materiales');
                }

                // Cargar módulos
                try {
                    const modulesData = await api.courses.getModules(classId);
                    setModules(modulesData.modules || []);
                } catch (e) {
                    console.error("Error loading modules", e);
                    setModules([]);
                }

                // Cargar estudiantes disponibles para asignar (si es profesor)
                if (isTeacher) {
                    try {
                        const users = await api.users.getAll();
                        setAvailableStudents(users.filter(u => u.role === 'student'));
                    } catch (e) {
                        console.error("Error loading students", e);
                    }
                }
            } catch (error) {
                console.error("Error loading class data", error);
            } finally {
                setLoading(false);
            }
        };
        fetchClassData();
    }, [classId]);

    const handleDeleteMaterial = async (materialId) => {
        if (window.confirm('¿Estás seguro de eliminar este material?')) {
            try {
                await api.materials.delete(materialId);
                setClassMaterials(classMaterials.filter(m => m.id !== materialId));
                toast.success('✅ Material eliminado');
            } catch (error) {
                console.error('Error deleting material:', error);
                toast.error('Error al eliminar el material');
            }
        }
    };

    const handleMaterialUploaded = (newMaterial) => {
        setClassMaterials([newMaterial, ...classMaterials]);
        // If assigned to a module, update modules list
        if (newMaterial.moduleId) {
            const updatedModules = modules.map(m => {
                if (m.id === newMaterial.moduleId) {
                    return { ...m, items: [...(m.items || []), { ...newMaterial, id: Date.now(), title: newMaterial.title, type: newMaterial.type === 'link' ? 'PAGE' : 'PDF' }] }; // Simplified item structure for now
                }
                return m;
            });
            setModules(updatedModules);
            // In a real app, we would also call an API to link the material to the module
            // api.courses.addModuleItem(classId, newMaterial.moduleId, newMaterial.id);
        }
    };







    const handleUpdateClass = async (e) => {
        e.preventDefault();
        try {
            // In a real app, we would call api.courses.update(classId, editForm)
            // For now, we update the local state and db
            const updatedClass = {
                ...classData,
                nombre: editForm.title, // Backend uses 'nombre'
                title: editForm.title,  // Keep for compatibility
                code: editForm.code,
                description: editForm.description,
                icono: editForm.icon,   // Backend uses 'icono'
                color: editForm.color,  // Backend uses 'color'
                settings: {
                    ...classData.settings,
                    icon: editForm.icon,
                    color: editForm.color
                }
            };

            // Update DB
            const allClasses = db.get('classes');
            const index = allClasses.findIndex(c => c.id === parseInt(classId));
            if (index !== -1) {
                allClasses[index] = updatedClass;
                db.save('classes', allClasses);
            }

            // Also try to update via API if available
            try {
                await api.courses.update(classId, updatedClass);
            } catch (err) {
                console.warn('API update failed, falling back to local DB', err);
            }

            setClassData(updatedClass);
            setShowSettingsModal(false);
            toast.success('✅ Clase actualizada correctamente');
        } catch (error) {
            console.error('Error updating class:', error);
            toast.error('Error al actualizar la clase');
        }
    };

    const handleCreateMeet = async () => {
        const meet = await GoogleIntegrationService.meet.createMeeting();
        const content = `📞 He iniciado una videollamada para la clase.\nUnirse aquí: ${meet.url}`;

        try {
            const { post } = await api.courses.createPost(classId, { content });
            setStreamPosts([post, ...streamPosts]);
            window.open(meet.url, '_blank');
        } catch (error) {
            console.error('Error posting meet:', error);
            toast.error('Error al publicar la videollamada');
        }
    };

    const handleCreatePost = async (e) => {
        e.preventDefault();
        if (!newPostContent.trim()) return;

        try {
            const response = await api.courses.createPost(classId, { content: newPostContent });
            if (response && response.post) {
                setStreamPosts([response.post, ...streamPosts]);
                setNewPostContent('');
                setShowCreatePost(false);
            } else {
                console.error('Invalid response from createPost:', response);
                toast.error('No se pudo crear el anuncio (respuesta inválida)');
            }
        } catch (error) {
            console.error('Error creating post:', error);
            toast.error('Error al crear el anuncio');
        }
    };

    const handleCreateModule = async (formData) => {
        try {
            const { module } = await api.courses.createModule(classId, {
                title: formData.title,
                description: formData.description,
                unlockAt: formData.unlockAt || null,
                isLocked: formData.isLocked
            });
            setModules([...modules, module]);
            toast.success('✅ Módulo creado exitosamente');
        } catch (error) {
            console.error('Error creating module:', error);
            toast.error('Error al crear el módulo');
            throw error; // Re-throw to let modal handle it
        }
    };

    const handleAssignStudents = async () => {
        try {
            for (const studentId of selectedStudentsToAssign) {
                await api.enrollment.enroll({ userId: studentId, courseId: classId, role: 'student' });
            }
            alert(`✅ ${selectedStudentsToAssign.length} estudiantes asignados exitosamente`);
            setShowAssignStudents(false);
            setSelectedStudentsToAssign([]);
            // Reload class data to show new students
            // fetchClassData(); // Ideally refactor fetchClassData to be callable here
            window.location.reload(); // Simple reload for now
        } catch (error) {
            alert(`Error: ${error.message}`);
        }
    };

    const handleAssignToModule = (moduleId) => {
        if (!materialToAssign) return;

        const updatedModules = modules.map(m => {
            if (m.id === moduleId) {
                return { ...m, items: [...(m.items || []), { ...materialToAssign, id: Date.now(), title: materialToAssign.title, type: materialToAssign.type === 'link' ? 'PAGE' : 'PDF' }] };
            }
            return m;
        });
        setModules(updatedModules);
        setShowAssignModuleModal(false);
        setMaterialToAssign(null);
        alert('✅ Material asignado al módulo correctamente');
    };

    if (loading) return <div className="h-screen flex items-center justify-center">Cargando clase...</div>;
    if (!classData) return <div className="h-screen flex items-center justify-center">Clase no encontrada</div>;

    return (
        <div className="h-screen flex flex-col bg-gradient-to-br from-slate-50 via-blue-50/30 to-purple-50/20 overflow-hidden">
            {/* Header Futurista con Glassmorphism */}
            <div className="relative h-48 md:h-56 flex-shrink-0 overflow-hidden">
                <div className={`absolute inset-0 ${classData.color || classData.settings?.color || 'bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600'}`}></div>
                <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiNmZmYiIGZpbGwtb3BhY2l0eT0iMC4xIj48cGF0aCBkPSJNMzYgMzRjMC0yLjIxLTEuNzktNC00LTRzLTQgMS43OS00IDQgMS43OSA0IDQgNCA0LTEuNzkgNC00em0wLTEwYzAtMi4yMS0xLjc5LTQtNC00cy00IDEuNzktNCA0IDEuNzkgNCA0IDQgNC0xLjc5IDQtNHoiLz48L2c+PC9nPjwvc3ZnPg==')] opacity-20"></div>
                <div className="absolute inset-0 backdrop-blur-3xl bg-white/10"></div>

                <div className="relative z-10 h-full p-4 md:p-6 flex flex-col justify-between text-white">
                    <div className="flex justify-between items-start">
                        <Button variant="ghost" onClick={onBack} className="text-white hover:bg-white/20 backdrop-blur-sm border border-white/20 text-sm md:text-base">
                            <ArrowLeft size={18} className="mr-2" /> <span className="hidden md:inline">Volver</span>
                        </Button>
                        <div className="flex gap-2">
                            {isTeacher && (
                                <Button onClick={handleCreateMeet} className="bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600 text-white border-none shadow-lg hover:shadow-xl transition-all duration-300 animate-pulse text-xs md:text-sm px-3 md:px-4">
                                    <Video size={16} className="mr-1 md:mr-2" /> <span className="hidden md:inline">Clase en Vivo</span><span className="md:hidden">Live</span>
                                </Button>
                            )}
                            <Button variant="ghost" onClick={() => setShowSettingsModal(true)} className="text-white hover:bg-white/20 backdrop-blur-sm border border-white/20 p-2 md:px-4">
                                <Settings size={20} />
                            </Button>
                        </div>
                    </div>
                    <div className="space-y-1 md:space-y-2">
                        <div className="flex items-center gap-2 md:gap-4">
                            <span className="text-3xl md:text-5xl">{classData.icono || classData.icon || classData.settings?.icon || '📚'}</span>
                            <div>
                                <h1 className="text-2xl md:text-4xl font-black tracking-tight drop-shadow-lg line-clamp-1">{classData.nombre || classData.title || classData.name}</h1>
                                <p className="text-blue-100 text-sm md:text-lg font-medium">{classData.code}</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            {/* Navegación de Pestañas Moderna */}
            <div className="flex-shrink-0 bg-white/80 backdrop-blur-xl border-b border-slate-200/50 shadow-sm sticky top-0 z-40">
                <div className="max-w-7xl mx-auto px-2 md:px-8">
                    <div className="flex gap-1 overflow-x-auto no-scrollbar py-1">
                        {[
                            { id: 'stream', label: 'Tablón', icon: MessageSquare },
                            { id: 'modules', label: 'Trabajo', icon: BookOpen },
                            { id: 'quizzes', label: 'Quizzes', icon: Award },
                            { id: 'forum', label: 'Foro', icon: MessageSquare },
                            { id: 'people', label: 'Personas', icon: Users },
                            { id: 'ranking', label: 'Ranking', icon: Trophy },
                            ...(isTeacher ? [{ id: 'grades', label: 'Notas', icon: Award }] : [])
                        ].map(tab => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center gap-2 px-3 md:px-6 py-3 md:py-4 font-semibold text-xs md:text-sm transition-all duration-300 whitespace-nowrap relative group flex-shrink-0 ${activeTab === tab.id
                                    ? 'text-blue-600'
                                    : 'text-slate-600 hover:text-slate-900'
                                    }`}
                            >
                                <tab.icon size={16} className={activeTab === tab.id ? 'animate-pulse' : ''} />
                                {tab.label}
                                {activeTab === tab.id && (
                                    <div className="absolute bottom-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 to-purple-600 rounded-t-full"></div>
                                )}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Contenido Principal */}
            <div className="flex-1 overflow-y-auto">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

                    {/* STREAM */}
                    {activeTab === 'stream' && (
                        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                            {/* Sidebar */}
                            <div className="lg:col-span-3 space-y-4 order-2 lg:order-1">
                                <Card className="p-5 bg-gradient-to-br from-white to-blue-50/50 border-blue-100 shadow-lg">
                                    <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2">
                                        <Clock size={16} className="text-blue-600" />
                                        Próximas entregas
                                    </h3>
                                    <p className="text-sm text-slate-600 mb-3">No tienes tareas pendientes para esta semana.</p>
                                </Card>
                            </div>

                            {/* Feed */}
                            <div className="lg:col-span-9 space-y-5 order-1 lg:order-2">
                                {!showCreatePost ? (
                                    <Card
                                        className="p-5 flex gap-4 items-center cursor-pointer hover:shadow-xl hover:scale-[1.01] transition-all duration-300 bg-gradient-to-r from-white to-blue-50/30 border-blue-100"
                                        onClick={() => setShowCreatePost(true)}
                                    >
                                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-500 to-purple-500 flex items-center justify-center text-white text-xl font-bold shadow-lg">
                                            {user.name[0]}
                                        </div>
                                        <div className="flex-1 text-slate-500 font-medium hover:text-slate-700 transition-colors">
                                            Anuncia algo a la clase...
                                        </div>
                                    </Card>
                                ) : (
                                    <Card className="p-5 border-blue-200 shadow-lg animate-in fade-in slide-in-from-top-4">
                                        <form onSubmit={handleCreatePost}>
                                            <textarea
                                                value={newPostContent}
                                                onChange={(e) => setNewPostContent(e.target.value)}
                                                placeholder="Escribe tu anuncio aquí..."
                                                className="w-full p-4 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500 outline-none resize-none h-32 text-slate-700"
                                                autoFocus
                                            />
                                            <div className="flex justify-end gap-2 mt-4">
                                                <Button type="button" variant="ghost" onClick={() => setShowCreatePost(false)}>Cancelar</Button>
                                                <Button type="submit" disabled={!newPostContent.trim()}>Publicar</Button>
                                            </div>
                                        </form>
                                    </Card>
                                )}

                                {streamPosts.map(post => (
                                    <Card key={post.id} className={`overflow-hidden hover:shadow-xl transition-all duration-300 ${post.isMeet ? 'border-l-4 border-orange-500 bg-gradient-to-r from-orange-50/50 to-white' : 'bg-white'}`}>
                                        <div className="p-6">
                                            <div className="flex justify-between items-start mb-4">
                                                <div className="flex items-center gap-4">
                                                    <div className={`w-12 h-12 rounded-full flex items-center justify-center text-white font-bold shadow-lg ${post.type === 'system' ? 'bg-gradient-to-br from-blue-500 to-blue-600' : 'bg-gradient-to-br from-purple-500 to-pink-500'}`}>
                                                        {post.type === 'system' ? <BookOpen size={22} /> : post.author[0]}
                                                    </div>
                                                    <div>
                                                        <p className="font-bold text-slate-900">{post.author_name || post.author}</p>
                                                        <p className="text-sm text-slate-500">{post.created_at ? new Date(post.created_at).toLocaleString() : post.date}</p>
                                                    </div>
                                                </div>
                                            </div>
                                            <div className="text-slate-700 leading-relaxed whitespace-pre-wrap">{post.content}</div>
                                        </div>
                                    </Card>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* MODULES (Unified Content) */}
                    {activeTab === 'modules' && (
                        <ModuleList
                            modules={modules}
                            setModules={setModules}
                            isTeacher={isTeacher}
                            onAddModule={() => setShowCreateModuleModal(true)}
                            materials={classMaterials}
                            onUploadMaterial={() => setShowUploadModal(true)}
                        />
                    )}

                    {/* FORUM */}
                    {activeTab === 'forum' && <ClassForum classId={classId} />}

                    {/* PEOPLE */}
                    {activeTab === 'people' && (
                        <div className="space-y-6">
                            {isTeacher && (
                                <div className="flex justify-end">
                                    <Button onClick={() => setShowAssignStudents(true)}>
                                        <UserPlus size={18} className="mr-2" /> Asignar Estudiantes
                                    </Button>
                                </div>
                            )}

                            <Card className="p-6">
                                <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                                    <Users className="text-blue-600" />
                                    Estudiantes ({classData.estudiantes?.length || 0})
                                </h3>
                                <div className="space-y-2">
                                    {classData.estudiantes && classData.estudiantes.length > 0 ? (
                                        classData.estudiantes.map((student, idx) => {
                                            if (!student) return null;
                                            return (
                                                <div key={idx} className="flex items-center justify-between p-3 hover:bg-slate-50 rounded-lg border-b border-slate-100 last:border-0">
                                                    <div className="flex items-center gap-3">
                                                        <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                                                            {student.nombre ? student.nombre[0] : 'E'}
                                                        </div>
                                                        <div>
                                                            <p className="font-semibold text-slate-800">{student.nombre || 'Estudiante sin nombre'}</p>
                                                            <p className="text-sm text-slate-500">{student.email || 'Sin email'}</p>
                                                        </div>
                                                    </div>
                                                    <div className="flex items-center gap-4">
                                                        <div className="text-right mr-4">
                                                            <p className="text-sm font-bold text-green-600">95%</p>
                                                            <p className="text-xs text-slate-400">Promedio</p>
                                                        </div>
                                                        <Button variant="ghost" size="sm">Ver Notas</Button>
                                                    </div>
                                                </div>
                                            );
                                        })
                                    ) : (
                                        <p className="text-slate-500 text-center py-4">No hay estudiantes asignados a esta clase.</p>
                                    )}
                                </div>
                            </Card>
                        </div>
                    )}

                    {/* QUIZZES */}
                    {activeTab === 'quizzes' && (
                        <QuizManager
                            classId={classId}
                            modules={modules}
                            isTeacher={isTeacher}
                            onQuizCreated={() => window.location.reload()}
                        />
                    )}

                    {/* RANKING */}
                    {activeTab === 'ranking' && (
                        <Leaderboard classId={classId} />
                    )}
                </div>
            </div>

            {/* Modal de subida de materiales */}
            {showUploadModal && (
                <UploadMaterialModal
                    classId={classId}
                    modules={modules}
                    onClose={() => setShowUploadModal(false)}
                    onSuccess={handleMaterialUploaded}
                />
            )}

            {/* Modal de Configuración de Clase */}
            {showSettingsModal && (
                <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
                    <Card className="w-full max-w-md p-6 animate-in zoom-in-95">
                        <div className="flex justify-between items-center mb-4">
                            <h3 className="font-bold text-xl">Configuración de la Clase</h3>
                            <button onClick={() => setShowSettingsModal(false)}><X className="text-slate-400" /></button>
                        </div>
                        <form onSubmit={handleUpdateClass} className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">Nombre de la Clase</label>
                                <input
                                    type="text"
                                    value={editForm.title}
                                    onChange={e => setEditForm({ ...editForm, title: e.target.value })}
                                    className="w-full p-2 border rounded"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Código del Curso</label>
                                <input
                                    type="text"
                                    value={editForm.code}
                                    onChange={e => setEditForm({ ...editForm, code: e.target.value })}
                                    className="w-full p-2 border rounded"
                                    required
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Icono (Emoji)</label>
                                <input
                                    type="text"
                                    value={editForm.icon}
                                    onChange={e => setEditForm({ ...editForm, icon: e.target.value })}
                                    className="w-full p-2 border rounded"
                                    maxLength={2}
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium mb-1">Tema de Color</label>
                                <select
                                    value={editForm.color}
                                    onChange={e => setEditForm({ ...editForm, color: e.target.value })}
                                    className="w-full p-2 border rounded"
                                >
                                    <option value="bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600">Galaxia (Azul/Rosa)</option>
                                    <option value="bg-gradient-to-br from-emerald-500 to-teal-700">Naturaleza (Verde)</option>
                                    <option value="bg-gradient-to-br from-orange-500 to-red-600">Atardecer (Naranja/Rojo)</option>
                                    <option value="bg-gradient-to-br from-slate-700 to-slate-900">Oscuro (Gris)</option>
                                </select>
                            </div>
                            <div className="flex justify-end gap-2 mt-6">
                                <Button variant="ghost" type="button" onClick={() => setShowSettingsModal(false)}>Cancelar</Button>
                                <Button type="submit">Guardar Cambios</Button>
                            </div>
                        </form>
                    </Card>
                </div>
            )}
            {/* Modal: Assign Students */}
            {showAssignStudents && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <Card className="w-full max-w-2xl p-6 max-h-[80vh] overflow-y-auto">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-xl font-bold">Asignar Estudiantes</h2>
                            <button onClick={() => { setShowAssignStudents(false); setSelectedStudentsToAssign([]); }}>
                                <X size={24} />
                            </button>
                        </div>
                        <div className="space-y-2 mb-4">
                            {availableStudents.map(student => {
                                const isAlreadyEnrolled = classData.estudiantes?.some(e => e.id === student.id);
                                if (isAlreadyEnrolled) return null;

                                return (
                                    <label
                                        key={student.id}
                                        className="flex items-center p-3 border rounded-lg hover:bg-green-50 cursor-pointer"
                                    >
                                        <input
                                            type="checkbox"
                                            checked={selectedStudentsToAssign.includes(student.id)}
                                            onChange={(e) => {
                                                if (e.target.checked) {
                                                    setSelectedStudentsToAssign([...selectedStudentsToAssign, student.id]);
                                                } else {
                                                    setSelectedStudentsToAssign(selectedStudentsToAssign.filter(id => id !== student.id));
                                                }
                                            }}
                                            className="mr-3"
                                        />
                                        <div className="flex-1">
                                            <p className="font-semibold">{student.name}</p>
                                            <p className="text-sm text-slate-600">{student.email}</p>
                                        </div>
                                    </label>
                                );
                            })}
                        </div>
                        <Button
                            onClick={handleAssignStudents}
                            disabled={selectedStudentsToAssign.length === 0}
                            className="w-full"
                        >
                            Asignar {selectedStudentsToAssign.length} estudiante(s)
                        </Button>
                    </Card>
                </div>
            )}
            {/* Modal: Assign Module */}
            {showAssignModuleModal && (
                <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
                    <Card className="w-full max-w-md p-6">
                        <div className="flex justify-between items-center mb-4">
                            <h2 className="text-xl font-bold">Asignar a Módulo</h2>
                            <button onClick={() => setShowAssignModuleModal(false)}>
                                <X size={24} />
                            </button>
                        </div>
                        <p className="mb-4 text-slate-600">Selecciona el módulo para: <strong>{materialToAssign?.title}</strong></p>
                        <div className="space-y-2">
                            {modules.map(m => (
                                <button
                                    key={m.id}
                                    onClick={() => handleAssignToModule(m.id)}
                                    className="w-full p-3 text-left border rounded-lg hover:bg-blue-50 hover:border-blue-300 transition-all font-medium text-slate-700"
                                >
                                    {m.title}
                                </button>
                            ))}
                            {modules.length === 0 && <p className="text-slate-500 text-center">No hay módulos creados.</p>}
                        </div>
                    </Card>
                </div>
            )}

            {/* Create Module Modal */}
            <CreateModuleModal
                isOpen={showCreateModuleModal}
                onClose={() => setShowCreateModuleModal(false)}
                onCreateModule={handleCreateModule}
            />
        </div>
    );
}
