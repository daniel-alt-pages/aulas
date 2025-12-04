import React, { useState } from 'react';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Plus, CheckCircle, XCircle, Clock, Award, ChevronRight } from 'lucide-react';
import api from '../services/api';

export default function QuizManager({ classId, modules, isTeacher, onQuizCreated }) {
    const [view, setView] = useState('list'); // list, create, solve
    const [selectedQuiz, setSelectedQuiz] = useState(null);
    const [quizForm, setQuizForm] = useState({
        title: '',
        moduleId: '',
        questions: [{ text: '', options: ['', '', '', ''], correctAnswer: 0 }]
    });
    const [answers, setAnswers] = useState({});
    const [score, setScore] = useState(null);

    // Extract quizzes from modules
    const quizzes = modules.flatMap(m =>
        (m.items || []).filter(i => i.type === 'QUIZ').map(i => ({ ...i, moduleName: m.title }))
    );

    const handleAddQuestion = () => {
        setQuizForm({
            ...quizForm,
            questions: [...quizForm.questions, { text: '', options: ['', '', '', ''], correctAnswer: 0 }]
        });
    };

    const handleQuestionChange = (index, field, value) => {
        const newQuestions = [...quizForm.questions];
        newQuestions[index][field] = value;
        setQuizForm({ ...quizForm, questions: newQuestions });
    };

    const handleOptionChange = (qIndex, oIndex, value) => {
        const newQuestions = [...quizForm.questions];
        newQuestions[qIndex].options[oIndex] = value;
        setQuizForm({ ...quizForm, questions: newQuestions });
    };

    const handleCreateQuiz = async () => {
        try {
            await api.quizzes.create(classId, quizForm);
            alert('Cuestionario creado exitosamente');
            setView('list');
            setQuizForm({ title: '', moduleId: '', questions: [{ text: '', options: ['', '', '', ''], correctAnswer: 0 }] });
            if (onQuizCreated) onQuizCreated();
        } catch (error) {
            console.error(error);
            alert('Error al crear el cuestionario');
        }
    };

    const handleSubmitQuiz = async () => {
        if (!selectedQuiz) return;

        const metadata = typeof selectedQuiz.metadata === 'string' ? JSON.parse(selectedQuiz.metadata) : selectedQuiz.metadata;
        const questions = metadata.questions || [];

        let correctCount = 0;
        questions.forEach((q, idx) => {
            if (answers[idx] === q.correctAnswer) correctCount++;
        });

        const finalScore = (correctCount / questions.length) * 100;
        setScore(finalScore);

        try {
            await api.quizzes.submit(selectedQuiz.id, { score: finalScore });
            alert(`Cuestionario enviado. Tu calificación: ${finalScore.toFixed(1)}%`);
        } catch (error) {
            console.error(error);
            alert('Error al guardar la calificación');
        }
    };



    if (view === 'create') {
        return (
            <div className="max-w-3xl mx-auto space-y-6">
                <div className="flex justify-between items-center">
                    <h2 className="text-2xl font-bold">Crear Nuevo Cuestionario</h2>
                    <Button variant="ghost" onClick={() => setView('list')}>Cancelar</Button>
                </div>

                <Card className="p-6 space-y-4">
                    <div>
                        <label className="block text-sm font-medium mb-1">Título</label>
                        <input
                            className="w-full p-2 border rounded"
                            value={quizForm.title}
                            onChange={e => setQuizForm({ ...quizForm, title: e.target.value })}
                            placeholder="Ej. Examen Parcial de Matemáticas"
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium mb-1">Módulo</label>
                        <select
                            className="w-full p-2 border rounded"
                            value={quizForm.moduleId}
                            onChange={e => setQuizForm({ ...quizForm, moduleId: e.target.value })}
                        >
                            <option value="">Seleccionar Módulo...</option>
                            {modules.map(m => <option key={m.id} value={m.id}>{m.title}</option>)}
                        </select>
                    </div>
                </Card>

                <div className="space-y-4">
                    {quizForm.questions.map((q, qIdx) => (
                        <Card key={qIdx} className="p-6 relative">
                            <h3 className="font-bold mb-4">Pregunta {qIdx + 1}</h3>
                            <input
                                className="w-full p-2 border rounded mb-4"
                                value={q.text}
                                onChange={e => handleQuestionChange(qIdx, 'text', e.target.value)}
                                placeholder="Escribe la pregunta..."
                            />
                            <div className="space-y-2">
                                {q.options.map((opt, oIdx) => (
                                    <div key={oIdx} className="flex items-center gap-2">
                                        <input
                                            type="radio"
                                            name={`correct-${qIdx}`}
                                            checked={q.correctAnswer === oIdx}
                                            onChange={() => handleQuestionChange(qIdx, 'correctAnswer', oIdx)}
                                        />
                                        <input
                                            className="flex-1 p-2 border rounded"
                                            value={opt}
                                            onChange={e => handleOptionChange(qIdx, oIdx, e.target.value)}
                                            placeholder={`Opción ${oIdx + 1}`}
                                        />
                                    </div>
                                ))}
                            </div>
                        </Card>
                    ))}
                    <Button onClick={handleAddQuestion} variant="outline" className="w-full">+ Agregar Pregunta</Button>
                </div>

                <div className="flex justify-end pt-4">
                    <Button onClick={handleCreateQuiz} size="lg">Guardar Cuestionario</Button>
                </div>
            </div>
        );
    }

    if (view === 'solve' && selectedQuiz) {
        const metadata = typeof selectedQuiz.metadata === 'string' ? JSON.parse(selectedQuiz.metadata) : selectedQuiz.metadata;
        const questions = metadata.questions || [];

        return (
            <div className="max-w-3xl mx-auto space-y-6">
                <div className="flex justify-between items-center">
                    <h2 className="text-2xl font-bold">{selectedQuiz.title}</h2>
                    <Button variant="ghost" onClick={() => { setView('list'); setScore(null); setAnswers({}); }}>Volver</Button>
                </div>

                {score !== null ? (
                    <Card className="p-8 text-center space-y-4">
                        <Award size={64} className={`mx-auto ${score >= 60 ? 'text-green-500' : 'text-red-500'}`} />
                        <h3 className="text-3xl font-bold">{score.toFixed(1)}%</h3>
                        <p className="text-slate-500">
                            {score >= 60 ? '¡Felicitaciones! Has aprobado.' : 'Sigue estudiando e inténtalo de nuevo.'}
                        </p>
                        <Button onClick={() => { setView('list'); setScore(null); setAnswers({}); }}>Continuar</Button>
                    </Card>
                ) : (
                    <div className="space-y-6">
                        {questions.map((q, qIdx) => (
                            <Card key={qIdx} className="p-6">
                                <h3 className="font-bold text-lg mb-4">{qIdx + 1}. {q.text}</h3>
                                <div className="space-y-2">
                                    {q.options.map((opt, oIdx) => (
                                        <label key={oIdx} className={`flex items-center p-3 border rounded-lg cursor-pointer hover:bg-slate-50 ${answers[qIdx] === oIdx ? 'border-blue-500 bg-blue-50' : ''}`}>
                                            <input
                                                type="radio"
                                                name={`q-${qIdx}`}
                                                className="mr-3"
                                                checked={answers[qIdx] === oIdx}
                                                onChange={() => setAnswers({ ...answers, [qIdx]: oIdx })}
                                            />
                                            {opt}
                                        </label>
                                    ))}
                                </div>
                            </Card>
                        ))}
                        <div className="flex justify-end pt-4">
                            <Button onClick={handleSubmitQuiz} size="lg" disabled={Object.keys(answers).length < questions.length}>
                                Enviar Respuestas
                            </Button>
                        </div>
                    </div>
                )}
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <h2 className="text-2xl font-bold text-slate-800 flex items-center gap-2">
                    <Award className="text-blue-600" /> Cuestionarios Asignados
                </h2>
                {isTeacher && (
                    <Button onClick={() => setView('create')}>
                        <Plus size={18} className="mr-2" /> Crear Cuestionario
                    </Button>
                )}
            </div>

            <div className="grid gap-4">
                {quizzes.length === 0 ? (
                    <div className="text-center py-12 bg-slate-50 rounded-lg border border-dashed border-slate-300">
                        <Award size={48} className="mx-auto mb-2 opacity-50 text-slate-400" />
                        <p className="text-slate-500">No hay cuestionarios asignados aún.</p>
                    </div>
                ) : (
                    quizzes.map(quiz => (
                        <Card key={quiz.id} className="p-5 hover:shadow-md transition-shadow">
                            <div className="flex justify-between items-center">
                                <div>
                                    <h3 className="font-bold text-lg text-slate-800">{quiz.title}</h3>
                                    <p className="text-sm text-slate-500">Módulo: {quiz.moduleName}</p>
                                    <div className="flex items-center gap-4 mt-2 text-xs text-slate-400">
                                        <span className="flex items-center gap-1"><Clock size={12} /> 20 min</span>
                                        <span className="flex items-center gap-1"><Award size={12} /> 100 pts</span>
                                    </div>
                                </div>
                                <Button onClick={() => { setSelectedQuiz(quiz); setView('solve'); }}>
                                    {isTeacher ? 'Vista Previa' : 'Resolver'} <ChevronRight size={16} className="ml-2" />
                                </Button>
                            </div>
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
}
