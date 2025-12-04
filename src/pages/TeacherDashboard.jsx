import React, { useState, useCallback } from 'react';
import {
  BookOpen,
  Users,
  Clock,
  Plus,
  MoreVertical,
  Search,
  GripVertical,
  Edit,
  Trash2,
  BarChart2,
  TrendingUp,
  Award,
  CheckCircle,
  AlertCircle,
  Calendar,
  FileText,
  Star,
  Target,
  Zap,
  Brain
} from 'lucide-react';
import api from '../services/api';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StatCard } from '../components/ui/StatCard';
import { ProgressBar } from '../components/ui/ProgressBar';
import { useToast } from '../components/ui/Toast';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';

// CreateClassModal Component
function CreateClassModal({ isOpen, onClose, onCreateClass }) {
  const [formData, setFormData] = useState({
    name: '',
    section: '',
    description: '',
    color: 'from-blue-600 to-cyan-500',
    icon: '📚'
  });
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState('');

  const colors = [
    { name: 'Azul', value: 'from-blue-600 to-cyan-500', preview: 'bg-gradient-to-r from-blue-600 to-cyan-500' },
    { name: 'Púrpura', value: 'from-purple-600 to-pink-500', preview: 'bg-gradient-to-r from-purple-600 to-pink-500' },
    { name: 'Verde', value: 'from-emerald-500 to-teal-600', preview: 'bg-gradient-to-r from-emerald-500 to-teal-600' },
    { name: 'Naranja', value: 'from-orange-500 to-red-500', preview: 'bg-gradient-to-r from-orange-500 to-red-500' },
    { name: 'Índigo', value: 'from-indigo-600 to-violet-600', preview: 'bg-gradient-to-r from-indigo-600 to-violet-600' }
  ];

  const icons = ['📚', '🔬', '🎨', '💻', '🌍', '📐', '🎭', '⚛️', '🧪', '🗣️'];

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.name.trim()) {
      setError('El nombre de la clase es obligatorio');
      return;
    }

    setError('');
    setIsCreating(true);

    try {
      await onCreateClass(formData);
      setFormData({ name: '', section: '', description: '', color: 'from-blue-600 to-cyan-500', icon: '📚' });
      onClose();
    } catch (error) {
      setError('Error al crear la clase. Intenta de nuevo.');
    } finally {
      setIsCreating(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-in zoom-in-95 duration-200">
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-indigo-600 text-white p-6 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-2xl font-bold">Crear Nueva Clase</h2>
              <p className="text-blue-100 text-sm mt-1">Configura tu nueva clase en segundos</p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-white/20 rounded-full transition-colors"
              disabled={isCreating}
            >
              <Plus size={24} className="rotate-45" />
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

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Nombre de la Clase *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Ej: Matemáticas 10A"
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              disabled={isCreating}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Sección
            </label>
            <input
              type="text"
              value={formData.section}
              onChange={(e) => setFormData({ ...formData, section: e.target.value })}
              placeholder="Ej: Sección A"
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
              disabled={isCreating}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-2">
              Descripción
            </label>
            <textarea
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Describe brevemente el contenido de la clase..."
              rows={3}
              className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all resize-none"
              disabled={isCreating}
            />
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-3">
              Color del Tema
            </label>
            <div className="grid grid-cols-5 gap-3">
              {colors.map((color) => (
                <button
                  key={color.value}
                  type="button"
                  onClick={() => setFormData({ ...formData, color: color.value })}
                  className={`h-12 rounded-lg ${color.preview} transition-all transform hover:scale-105 ${formData.color === color.value ? 'ring-4 ring-blue-500 ring-offset-2 scale-105' : ''
                    }`}
                  disabled={isCreating}
                  title={color.name}
                />
              ))}
            </div>
          </div>

          <div>
            <label className="block text-sm font-semibold text-slate-700 mb-3">
              Icono
            </label>
            <div className="grid grid-cols-10 gap-2">
              {icons.map((icon) => (
                <button
                  key={icon}
                  type="button"
                  onClick={() => setFormData({ ...formData, icon })}
                  className={`h-12 text-2xl rounded-lg border-2 transition-all transform hover:scale-110 ${formData.icon === icon
                    ? 'border-blue-500 bg-blue-50 scale-110'
                    : 'border-slate-200 hover:border-blue-300'
                    }`}
                  disabled={isCreating}
                >
                  {icon}
                </button>
              ))}
            </div>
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
              className="flex-1 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700"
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
                  Crear Clase
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default function TeacherDashboard({ onClassClick }) {
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [draggedItem, setDraggedItem] = useState(null);
  const [selectedTab, setSelectedTab] = useState('overview');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState({ isOpen: false, classId: null });
  const toast = useToast();

  // Datos de ejemplo épicos para profesores
  const teacherStats = {
    totalStudents: 156,
    activeClasses: 8,
    pendingGrades: 23,
    avgClassPerformance: 87
  };

  const recentActivity = [
    { id: 1, type: 'submission', student: 'María González', class: 'Matemáticas 10A', time: 'Hace 5 min', icon: '📝' },
    { id: 2, type: 'question', student: 'Carlos Ruiz', class: 'Física 11B', time: 'Hace 15 min', icon: '❓' },
    { id: 3, type: 'completed', student: 'Ana Martínez', class: 'Química 9C', time: 'Hace 1 hora', icon: '✅' },
    { id: 4, type: 'late', student: 'Luis Pérez', class: 'Matemáticas 10A', time: 'Hace 2 horas', icon: '⏰' }
  ];

  const upcomingClasses = [
    { id: 1, name: 'Matemáticas 10A', time: 'Hoy 8:00 AM', students: 32, room: 'Aula 201', color: 'from-blue-500 to-cyan-500' },
    { id: 2, name: 'Física 11B', time: 'Hoy 10:30 AM', students: 28, room: 'Lab 3', color: 'from-purple-500 to-pink-500' },
    { id: 3, name: 'Química 9C', time: 'Mañana 9:00 AM', students: 25, room: 'Lab 1', color: 'from-green-500 to-emerald-500' }
  ];

  const topPerformers = [
    { name: 'María González', class: 'Matemáticas 10A', score: 98, trend: 'up', avatar: '👩‍🎓' },
    { name: 'Carlos Ruiz', class: 'Física 11B', score: 96, trend: 'up', avatar: '👨‍🎓' },
    { name: 'Ana Martínez', class: 'Química 9C', score: 94, trend: 'stable', avatar: '👩‍🎓' },
    { name: 'Luis Pérez', class: 'Matemáticas 10A', score: 92, trend: 'up', avatar: '👨‍🎓' }
  ];

  // Cargar clases desde la API
  React.useEffect(() => {
    loadClasses();
  }, []);

  const loadClasses = async () => {
    try {
      const data = await api.classes.getAll();
      setClasses(data);
    } catch (error) {
      console.error('Error al cargar clases:', error);
      toast.error('Error al cargar las clases');
    } finally {
      setLoading(false);
    }
  };

  const handleDragStart = useCallback((e, index) => {
    setDraggedItem(index);
    e.dataTransfer.effectAllowed = 'move';
    e.target.style.opacity = '0.5';
  }, []);

  const handleDragEnd = useCallback((e) => {
    e.target.style.opacity = '1';
    setDraggedItem(null);
  }, []);

  const handleDragOver = useCallback((e, index) => {
    e.preventDefault();
    if (draggedItem === null || draggedItem === index) return;

    // Only update if the index actually changed to prevent excessive re-renders
    setClasses(prevClasses => {
      const newClasses = [...prevClasses];
      const draggedClass = newClasses[draggedItem];
      newClasses.splice(draggedItem, 1);
      newClasses.splice(index, 0, draggedClass);
      return newClasses;
    });
    setDraggedItem(index);
  }, [draggedItem]);

  const handleEditClass = useCallback(async (cls) => {
    const newName = prompt('Nuevo nombre de la clase:', cls.nombre || cls.name);
    if (newName && newName !== (cls.nombre || cls.name)) {
      try {
        await api.classes.update(cls.id, { nombre: newName });
        setClasses(prevClasses => prevClasses.map(c => c.id === cls.id ? { ...c, nombre: newName } : c));
        toast.success('✅ Clase actualizada exitosamente');
      } catch (error) {
        console.error('Error:', error);
        toast.error('Error al actualizar la clase');
      }
    }
  }, [toast]);

  const handleDeleteClass = useCallback(async (classId) => {
    setConfirmDialog({ isOpen: true, classId });
  }, []);

  const confirmDeleteClass = useCallback(async () => {
    try {
      await api.classes.delete(confirmDialog.classId);
      setClasses(prevClasses => prevClasses.filter(c => c.id !== confirmDialog.classId));
      toast.success('✅ Clase eliminada exitosamente');
    } catch (error) {
      console.error('Error:', error);
      toast.error('Error al eliminar la clase');
    }
  }, [confirmDialog.classId, toast]);

  const handleCreateClass = useCallback(async (formData) => {
    try {
      const newClass = await api.classes.create({
        name: formData.name,
        section: formData.section,
        description: formData.description,
        color: formData.color,
        icon: formData.icon
      });
      setClasses(prevClasses => [...prevClasses, newClass]);
      toast.success('✅ Clase creada exitosamente');
    } catch (error) {
      console.error('Error:', error);
      toast.error('Error al crear la clase');
      throw error; // Re-throw to let modal handle it
    }
  }, [toast]);

  if (loading) {
    return <div className="text-center py-12">Cargando clases...</div>;
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      {/* Hero Header */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 rounded-2xl p-6 md:p-8 text-white shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full -ml-12 -mb-12 blur-2xl"></div>

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center text-3xl border-4 border-white/30 backdrop-blur-sm">
              👨‍🏫
            </div>
            <div>
              <h1 className="text-3xl font-bold">Panel Docente</h1>
              <p className="text-indigo-100">Gestiona tus clases y estudiantes de forma eficiente</p>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
              <Users size={24} className="mb-2 text-blue-200" />
              <p className="text-2xl font-bold">{teacherStats.totalStudents}</p>
              <p className="text-xs text-indigo-200">Estudiantes Totales</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
              <BookOpen size={24} className="mb-2 text-purple-200" />
              <p className="text-2xl font-bold">{teacherStats.activeClasses}</p>
              <p className="text-xs text-indigo-200">Clases Activas</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
              <FileText size={24} className="mb-2 text-orange-200" />
              <p className="text-2xl font-bold">{teacherStats.pendingGrades}</p>
              <p className="text-xs text-indigo-200">Por Calificar</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
              <TrendingUp size={24} className="mb-2 text-green-200" />
              <p className="text-2xl font-bold">{teacherStats.avgClassPerformance}%</p>
              <p className="text-xs text-indigo-200">Rendimiento Promedio</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide">
          {[
            { id: 'overview', label: '📊 Resumen', icon: BarChart2 },
            { id: 'classes', label: '🏫 Mis Clases', icon: BookOpen },
            { id: 'activity', label: '🔔 Actividad', icon: Clock }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setSelectedTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 font-medium transition-all whitespace-nowrap rounded-lg ${selectedTab === tab.id
                ? 'text-blue-600 bg-blue-50 shadow-sm'
                : 'text-slate-500 hover:text-slate-700 hover:bg-slate-50'
                }`}
            >
              <tab.icon size={18} />
              {tab.label}
            </button>
          ))}
        </div>
        <div className="flex gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="Buscar clase..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-lg focus:ring-2 focus:ring-blue-500 outline-none shadow-sm"
            />
          </div>
          <Button onClick={() => setShowCreateModal(true)} className="shadow-lg hover:shadow-blue-200/50 transition-all">
            <Plus size={20} className="mr-2" /> Crear Clase
          </Button>
        </div>
      </div>

      {/* Overview Tab */}
      {selectedTab === 'overview' && (
        <div className="space-y-6">
          {/* Upcoming Classes */}
          <div>
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <Calendar className="text-blue-600" />
              Próximas Clases
            </h3>
            <div className="grid gap-4">
              {upcomingClasses.map(cls => (
                <Card key={cls.id} className="p-5 hover:shadow-lg transition-all">
                  <div className="flex items-center gap-4">
                    <div className={`w-16 h-16 bg-gradient-to-br ${cls.color} rounded-xl flex items-center justify-center text-white text-2xl shadow-lg`}>
                      📚
                    </div>
                    <div className="flex-1">
                      <h4 className="font-bold text-lg text-slate-800">{cls.name}</h4>
                      <div className="flex items-center gap-4 text-sm text-slate-600 mt-1">
                        <span className="flex items-center gap-1">
                          <Clock size={14} /> {cls.time}
                        </span>
                        <span className="flex items-center gap-1">
                          <Users size={14} /> {cls.students} estudiantes
                        </span>
                        <span className="flex items-center gap-1">
                          🚪 {cls.room}
                        </span>
                      </div>
                    </div>
                    <Button size="sm" className="bg-gradient-to-r from-blue-600 to-indigo-600">
                      Iniciar Clase
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* Two Column Layout */}
          <div className="grid md:grid-cols-2 gap-6">
            {/* Top Performers */}
            <Card className="p-6">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Star className="text-yellow-500" />
                Mejores Estudiantes
              </h3>
              <div className="space-y-3">
                {topPerformers.map((student, idx) => (
                  <div key={idx} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg hover:bg-slate-100 transition-colors">
                    <div className="text-2xl">{student.avatar}</div>
                    <div className="flex-1">
                      <p className="font-semibold text-slate-800">{student.name}</p>
                      <p className="text-xs text-slate-500">{student.class}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-green-600">{student.score}%</p>
                      <p className="text-xs text-slate-400">
                        {student.trend === 'up' ? '📈' : '➡️'}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>

            {/* Recent Activity */}
            <Card className="p-6">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2">
                <Clock className="text-blue-600" />
                Actividad Reciente
              </h3>
              <div className="space-y-3">
                {recentActivity.map(activity => (
                  <div key={activity.id} className="flex items-start gap-3 p-3 border-l-4 border-blue-200 bg-blue-50/50 rounded-r-lg">
                    <span className="text-2xl">{activity.icon}</span>
                    <div className="flex-1">
                      <p className="font-semibold text-sm text-slate-800">{activity.student}</p>
                      <p className="text-xs text-slate-600">{activity.class}</p>
                      <p className="text-xs text-slate-400 mt-1">{activity.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </div>
      )}

      {/* Classes Tab */}
      {selectedTab === 'classes' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {classes.map((cls, index) => (
            <div
              key={cls.id}
              draggable
              onDragStart={e => handleDragStart(e, index)}
              onDragEnd={handleDragEnd}
              onDragOver={e => handleDragOver(e, index)}
              className={`transition-all duration-300 transform ${draggedItem === index ? 'scale-105 rotate-2 shadow-2xl z-10' : 'hover:-translate-y-2 hover:shadow-2xl'
                }`}
            >
              <Card className="p-0 overflow-hidden h-full flex flex-col border-0 shadow-lg group relative bg-white rounded-2xl">
                {/* Drag Handle */}
                <div className="absolute top-2 left-2 z-20 p-2 bg-black/20 rounded-lg text-white opacity-0 group-hover:opacity-100 cursor-grab active:cursor-grabbing transition-opacity backdrop-blur-sm hover:bg-black/30">
                  <GripVertical size={20} />
                </div>

                {/* Card Header with Gradient */}
                <div
                  className={`h-40 ${cls.color?.includes('gradient') ? cls.color : `bg-gradient-to-br ${cls.color === 'blue' ? 'from-blue-600 to-cyan-500' :
                    cls.color === 'purple' ? 'from-purple-600 to-pink-500' :
                      cls.color === 'green' ? 'from-emerald-500 to-teal-600' :
                        cls.color === 'orange' ? 'from-orange-500 to-red-500' :
                          cls.color?.startsWith('bg-') ? cls.color : 'from-indigo-600 to-violet-600'}`} relative cursor-pointer overflow-hidden`}
                  onClick={() => onClassClick(cls.id)}
                >
                  {/* Decorative Patterns */}
                  <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjAiIGhlaWdodD0iMjAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMjU1LDI1NSwyNTUsMC4xKSIvPjwvc3ZnPg==')] opacity-30"></div>
                  <div className="absolute -bottom-10 -right-10 w-40 h-40 bg-white/10 rounded-full blur-3xl"></div>

                  {/* Content */}
                  <div className="absolute bottom-0 left-0 right-0 p-5 text-white z-10 bg-gradient-to-t from-black/50 to-transparent">
                    <div className="flex justify-between items-end">
                      <div>
                        <div className="text-4xl mb-2 drop-shadow-lg transform group-hover:scale-110 transition-transform duration-300 origin-left">{cls.icon || cls.icono || '📚'}</div>
                        <h2 className="font-bold text-2xl leading-tight drop-shadow-md tracking-tight">{cls.nombre || cls.name}</h2>
                        <p className="text-white/90 text-sm font-medium mt-1 flex items-center gap-1">
                          <span className="bg-white/20 px-2 py-0.5 rounded text-xs backdrop-blur-sm">{cls.section || cls.seccion || 'Sección A'}</span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Options Menu */}
                  <button className="absolute top-2 right-2 p-2 text-white/80 hover:text-white hover:bg-white/20 rounded-full transition-colors z-10 backdrop-blur-sm">
                    <MoreVertical size={20} />
                  </button>

                  {/* Quick View Overlay */}
                  <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px] opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center z-0">
                    <Button className="bg-white text-slate-900 hover:bg-blue-50 transform translate-y-4 group-hover:translate-y-0 transition-all duration-300 shadow-xl font-bold">
                      Entrar a Clase
                    </Button>
                  </div>
                </div>

                {/* Card Body */}
                <div className="p-5 flex-1 flex flex-col justify-between bg-white relative z-10">
                  <div className="space-y-4 mb-4">
                    <div className="flex items-center justify-between text-slate-600 text-sm">
                      <div className="flex items-center gap-2">
                        <Users size={16} className="text-blue-500" />
                        <span className="font-medium">{cls.estudiantes?.length || cls.students?.length || 0} Estudiantes</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock size={16} className="text-orange-500" />
                        <span>Lun 8:00 AM</span>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <div className="flex justify-between text-xs font-semibold text-slate-500 uppercase tracking-wider">
                        <span>Progreso del Curso</span>
                        <span>{cls.progress || 0}%</span>
                      </div>
                      <ProgressBar value={cls.progress || 0} color={cls.color?.includes('green') ? 'bg-green-500' : 'bg-blue-500'} className="h-2" />
                    </div>
                  </div>

                  {/* Footer Actions */}
                  <div className="pt-4 border-t border-slate-100 flex justify-between items-center">
                    <button className="text-xs font-bold text-slate-500 hover:text-blue-600 uppercase tracking-wide transition-colors flex items-center gap-1">
                      <BarChart2 size={14} />
                      Ver Reportes
                    </button>
                    <div className="flex gap-1">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleEditClass(cls); }}
                        className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors"
                        title="Editar"
                      >
                        <Edit size={16} />
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDeleteClass(cls.id); }}
                        className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-full transition-colors"
                        title="Eliminar"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          ))}

          <button
            onClick={() => setShowCreateModal(true)}
            className="h-full min-h-[300px] border-2 border-dashed border-slate-300 rounded-xl flex flex-col items-center justify-center text-slate-400 hover:text-blue-600 hover:border-blue-400 hover:bg-blue-50/50 transition-all group"
          >
            <div className="w-16 h-16 rounded-full bg-slate-100 group-hover:bg-blue-100 flex items-center justify-center mb-4 transition-colors">
              <Plus size={32} />
            </div>
            <span className="font-bold text-lg">Crear Nueva Clase</span>
          </button>
        </div>
      )}

      {/* Activity Tab */}
      {selectedTab === 'activity' && (
        <div className="space-y-4">
          <Card className="p-6">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <AlertCircle className="text-orange-500" />
              Tareas Pendientes de Calificar
            </h3>
            <div className="space-y-3">
              {[
                { student: 'María González', task: 'Tarea de Álgebra', class: 'Matemáticas 10A', submitted: 'Hace 2 horas' },
                { student: 'Carlos Ruiz', task: 'Laboratorio de Física', class: 'Física 11B', submitted: 'Hace 5 horas' },
                { student: 'Ana Martínez', task: 'Reporte de Química', class: 'Química 9C', submitted: 'Hace 1 día' }
              ].map((item, idx) => (
                <div key={idx} className="flex items-center justify-between p-4 bg-orange-50 border border-orange-200 rounded-lg">
                  <div>
                    <p className="font-semibold text-slate-800">{item.student}</p>
                    <p className="text-sm text-slate-600">{item.task} • {item.class}</p>
                    <p className="text-xs text-slate-400 mt-1">{item.submitted}</p>
                  </div>
                  <Button size="sm" className="bg-orange-600 hover:bg-orange-700">
                    Calificar
                  </Button>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
              <CheckCircle className="text-green-500" />
              Actividad Completada Hoy
            </h3>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="bg-green-50 p-4 rounded-lg border border-green-200">
                <p className="text-3xl font-bold text-green-600">12</p>
                <p className="text-sm text-slate-600">Tareas Calificadas</p>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <p className="text-3xl font-bold text-blue-600">3</p>
                <p className="text-sm text-slate-600">Clases Impartidas</p>
              </div>
              <div className="bg-purple-50 p-4 rounded-lg border border-purple-200">
                <p className="text-3xl font-bold text-purple-600">8</p>
                <p className="text-sm text-slate-600">Mensajes Respondidos</p>
              </div>
            </div>
          </Card>
        </div>
      )}

      {/* Create Class Modal */}
      <CreateClassModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreateClass={handleCreateClass}
      />

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        isOpen={confirmDialog.isOpen}
        onClose={() => setConfirmDialog({ isOpen: false, classId: null })}
        onConfirm={confirmDeleteClass}
        title="¿Eliminar clase?"
        message="Esta acción no se puede deshacer. Todos los datos de la clase se perderán permanentemente."
        confirmText="Eliminar"
        cancelText="Cancelar"
        variant="danger"
      />
    </div>
  );
}
