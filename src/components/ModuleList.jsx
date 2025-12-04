import React, { useState } from 'react';
import {
    DndContext,
    closestCorners,
    KeyboardSensor,
    PointerSensor,
    useSensor,
    useSensors,
    DragOverlay,
    defaultDropAnimationSideEffects,
    useDroppable
} from '@dnd-kit/core';
import {
    arrayMove,
    SortableContext,
    sortableKeyboardCoordinates,
    verticalListSortingStrategy,
    useSortable
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import api from '../services/api';
import { GripVertical, CheckCircle, Lock, Video, Award, BookOpen, ChevronRight, Plus, FileText, Link as LinkIcon, MoreVertical, Edit2, Trash2 } from 'lucide-react';

// ... Components ...
const getIconForType = (type) => {
    switch (type) {
        case 'PDF': return FileText;
        case 'VIDEO': return Video;
        case 'QUIZ': return Award;
        case 'PAGE': return BookOpen;
        case 'LINK': return LinkIcon;
        default: return FileText;
    }
};

function DroppableModule({ module, children }) {
    const { setNodeRef } = useDroppable({
        id: module.id,
        data: { type: 'module', module }
    });

    return (
        <div ref={setNodeRef} className="bg-slate-50/50 rounded-lg p-2 min-h-[100px]">
            {children}
        </div>
    );
}

function SortableItem({ id, item, isTeacher }) {
    const {
        attributes,
        listeners,
        setNodeRef,
        transform,
        transition,
        isDragging
    } = useSortable({ id });

    const style = {
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.5 : 1,
    };

    return (
        <div ref={setNodeRef} style={style} {...attributes} {...listeners} className="mb-2">
            <ItemCard item={item} isTeacher={isTeacher} />
        </div>
    );
}

function ItemCard({ item, isTeacher, isOverlay }) {
    const Icon = getIconForType(item.type);

    return (
        <div className={`flex items-center gap-3 p-3 bg-white border border-slate-200 rounded-lg shadow-sm ${isOverlay ? 'cursor-grabbing shadow-xl scale-105 rotate-2' : 'hover:shadow-md'} transition-all`}>
            {isTeacher && (
                <div className="cursor-grab active:cursor-grabbing text-slate-300 hover:text-slate-500">
                    <GripVertical size={16} />
                </div>
            )}
            <div className={`p-2 rounded-lg ${item.type === 'QUIZ' ? 'bg-purple-100 text-purple-600' :
                    item.type === 'VIDEO' ? 'bg-red-100 text-red-600' :
                        'bg-blue-100 text-blue-600'
                }`}>
                <Icon size={20} />
            </div>
            <div className="flex-1">
                <h4 className="font-medium text-slate-800">{item.title}</h4>
                <p className="text-xs text-slate-500 uppercase">{item.type}</p>
            </div>
            {isTeacher && !isOverlay && (
                <div className="flex gap-1">
                    <button className="p-1 text-slate-400 hover:text-blue-600 rounded">
                        <Edit2 size={16} />
                    </button>
                    <button className="p-1 text-slate-400 hover:text-red-600 rounded">
                        <Trash2 size={16} />
                    </button>
                </div>
            )}
            {!isTeacher && item.type === 'QUIZ' && (
                <Button size="sm" variant="outline" className="text-xs">
                    Comenzar
                </Button>
            )}
        </div>
    );
}

// --- Main Component ---

export default function ModuleList({ modules, setModules, isTeacher, onAddModule, materials = [], onUploadMaterial }) {
    const [activeId, setActiveId] = useState(null);
    const [activeDragItem, setActiveDragItem] = useState(null);
    const [showMaterialsTray, setShowMaterialsTray] = useState(true);

    const sensors = useSensors(
        useSensor(PointerSensor),
        useSensor(KeyboardSensor, {
            coordinateGetter: sortableKeyboardCoordinates,
        })
    );

    const handleDragStart = (event) => {
        const { active } = event;
        setActiveId(active.id);

        if (active.data.current?.type === 'material') {
            setActiveDragItem(active.data.current.material);
        } else {
            // Find the item in modules
            for (const module of modules) {
                const item = module.items.find(i => i.id === active.id);
                if (item) {
                    setActiveDragItem(item);
                    break;
                }
            }
        }
    };

    const handleDragOver = (event) => {
        const { active, over } = event;
        if (!over) return;

        const activeId = active.id;
        const overId = over.id;

        // Find containers
        const activeContainer = findContainer(activeId);
        const overContainer = findContainer(overId) || (modules.find(m => m.id === overId) ? overId : null);

        if (!activeContainer || !overContainer || activeContainer === overContainer) {
            return;
        }

        // Move logic would go here for real-time visual updates if needed
        // For now we rely on dnd-kit's default behavior or implement arrayMove if we want live reordering across containers
    };

    const handleDragEnd = (event) => {
        const { active, over } = event;
        setActiveId(null);
        setActiveDragItem(null);

        if (!over) return;

        const activeId = active.id;
        const overId = over.id;

        // Handle drop from tray
        if (active.data.current?.type === 'material') {
            const material = active.data.current.material;
            // Find which module we dropped onto
            const overModuleId = findContainer(overId) || (modules.find(m => m.id === overId) ? overId : null);

            if (overModuleId) {
                // Add material to module
                const newItem = {
                    ...material,
                    id: Date.now(), // New ID for the instance
                    type: material.type === 'link' ? 'PAGE' : 'PDF' // Map types if needed
                };

                setModules(prev => prev.map(m => {
                    if (m.id === overModuleId) {
                        return { ...m, items: [...m.items, newItem] };
                    }
                    return m;
                }));

                // In a real app, call API to add item to module
                // api.courses.addModuleItem(classId, overModuleId, newItem);
            }
            return;
        }

        // Handle reordering
        const activeContainer = findContainer(activeId);
        const overContainer = findContainer(overId) || (modules.find(m => m.id === overId) ? overId : null);

        if (activeContainer && overContainer) {
            if (activeContainer === overContainer) {
                // Reorder within same module
                const moduleIndex = modules.findIndex(m => m.id === activeContainer);
                const module = modules[moduleIndex];

                const oldIndex = module.items.findIndex(i => i.id === activeId);
                const newIndex = module.items.findIndex(i => i.id === overId);

                if (oldIndex !== newIndex) {
                    const newItems = arrayMove(module.items, oldIndex, newIndex);
                    setModules(prev => {
                        const newModules = [...prev];
                        newModules[moduleIndex] = { ...module, items: newItems };
                        return newModules;
                    });
                    // Call API to update order
                }
            } else {
                // Move between modules
                // Implement if needed
            }
        }
    };

    const findContainer = (id) => {
        if (modules.find(m => m.id === id)) return id;

        for (const module of modules) {
            if (module.items.find(i => i.id === id)) {
                return module.id;
            }
        }
        return null;
    };

    const dropAnimation = {
        sideEffects: defaultDropAnimationSideEffects({
            styles: {
                active: {
                    opacity: '0.5',
                },
            },
        }),
    };

    const handleEditModule = async (moduleId, currentTitle) => {
        const newTitle = prompt('Nuevo nombre del módulo:', currentTitle);
        if (newTitle && newTitle !== currentTitle) {
            try {
                await api.courses.updateModule(moduleId, { title: newTitle });
                setModules(prev => prev.map(m => m.id === moduleId ? { ...m, title: newTitle } : m));
            } catch (error) {
                console.error('Error updating module:', error);
                alert('Error al actualizar el módulo');
            }
        }
    };

    const handleDeleteModule = async (moduleId) => {
        if (window.confirm('¿Estás seguro de eliminar este módulo? Se eliminarán todos los items contenidos.')) {
            try {
                await api.courses.deleteModule(moduleId);
                setModules(prev => prev.filter(m => m.id !== moduleId));
            } catch (error) {
                console.error('Error deleting module:', error);
                alert('Error al eliminar el módulo');
            }
        }
    };

    // ... dropAnimation ...

    return (
        <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
        >
            <div className="flex gap-8 items-start">
                {/* Main Modules List */}
                <div className="flex-1 space-y-8">
                    {isTeacher && (
                        <button
                            onClick={onAddModule}
                            className="w-full py-4 border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 hover:bg-blue-50 hover:border-blue-400 text-slate-500 hover:text-blue-600 transition-all flex items-center justify-center gap-2 font-medium"
                        >
                            <Plus size={20} />
                            Crear Nuevo Módulo
                        </button>
                    )}

                    {modules.map((module) => (
                        <div key={module.id} className="space-y-4">
                            {/* Module Header */}
                            <div className="flex items-center justify-between border-b-2 border-blue-600 pb-2 px-1">
                                <h3 className="text-2xl font-normal text-blue-600">
                                    {module.title}
                                </h3>
                                <div className="flex items-center gap-2">
                                    {module.unlock_at && (
                                        <span className="text-sm text-slate-500 flex items-center gap-1 bg-slate-100 px-2 py-1 rounded">
                                            <Lock size={14} /> {new Date(module.unlock_at).toLocaleDateString()}
                                        </span>
                                    )}
                                    {isTeacher && (
                                        <>
                                            <button onClick={() => handleEditModule(module.id, module.title)} className="p-1 text-slate-400 hover:text-blue-600 rounded transition-colors" title="Editar nombre">
                                                <Edit2 size={18} />
                                            </button>
                                            <button onClick={() => handleDeleteModule(module.id)} className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors" title="Eliminar módulo">
                                                <Trash2 size={18} />
                                            </button>
                                        </>
                                    )}
                                </div>
                            </div>

                            <DroppableModule module={module}>
                                <SortableContext
                                    id={module.id}
                                    items={module.items.map(i => i.id)}
                                    strategy={verticalListSortingStrategy}
                                >
                                    <div className="min-h-[60px] bg-white">
                                        {module.items.map((item) => (
                                            <SortableItem key={item.id} id={item.id} item={item} isTeacher={isTeacher} />
                                        ))}
                                        {module.items.length === 0 && (
                                            <div className="text-center py-8 text-slate-400 text-sm italic">
                                                Arrastra materiales aquí
                                            </div>
                                        )}
                                    </div>
                                </SortableContext>
                            </DroppableModule>
                        </div>
                    ))}
                </div>

                {/* Materials Tray (Floating/Sticky) */}
                {isTeacher && showMaterialsTray && (
                    <div className="w-80 shrink-0 sticky top-24">
                        <div className="bg-white rounded-xl shadow-lg border border-slate-200 overflow-hidden">
                            <div className="p-4 bg-slate-50 border-b border-slate-200 flex justify-between items-center">
                                <h3 className="font-semibold text-slate-700 flex items-center gap-2">
                                    <BookOpen size={18} className="text-blue-600" />
                                    Materiales
                                </h3>
                                <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded-full font-bold">
                                    {materials.length}
                                </span>
                            </div>

                            <div className="p-4">
                                <Button onClick={onUploadMaterial} className="w-full bg-blue-600 hover:bg-blue-700 text-white shadow-sm mb-4">
                                    <Plus size={18} className="mr-2" /> Nuevo Material
                                </Button>

                                <div className="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
                                    {materials.map(material => (
                                        <DraggableTrayItem key={material.id} material={material} />
                                    ))}
                                    {materials.length === 0 && (
                                        <div className="text-center py-8 text-slate-400 text-sm border border-dashed border-slate-200 rounded-lg">
                                            No hay materiales
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            <DragOverlay dropAnimation={dropAnimation}>
                {activeDragItem ? (
                    <ItemCard item={activeDragItem} isTeacher={isTeacher} isOverlay />
                ) : null}
            </DragOverlay>
        </DndContext>
    );
}

import { useDraggable } from '@dnd-kit/core';

function DraggableTrayItem({ material }) {
    const { attributes, listeners, setNodeRef, transform } = useDraggable({
        id: `tray-${material.id}`,
        data: {
            type: 'material',
            material: material
        }
    });

    const style = transform ? {
        transform: `translate3d(${transform.x}px, ${transform.y}px, 0)`,
    } : undefined;

    const Icon = getIconForType(material.type);

    return (
        <div ref={setNodeRef} style={style} {...listeners} {...attributes} className="cursor-grab active:cursor-grabbing touch-none">
            <div className="p-3 bg-white border border-slate-200 rounded-lg hover:shadow-md hover:border-blue-300 transition-all flex items-center gap-3 group">
                <div className="p-2 bg-slate-100 rounded-full text-slate-500 group-hover:bg-blue-100 group-hover:text-blue-600 transition-colors">
                    <Icon size={16} />
                </div>
                <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-700 truncate group-hover:text-blue-700 transition-colors">{material.title}</p>
                    <p className="text-[10px] text-slate-400 uppercase">{material.type}</p>
                </div>
            </div>
        </div>
    );
}
