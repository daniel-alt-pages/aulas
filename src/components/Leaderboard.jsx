import React, { useState, useEffect } from 'react';
import { Card } from './ui/Card';
import { Trophy, Medal, Award } from 'lucide-react';
import api from '../services/api';

export default function Leaderboard({ classId }) {
    const [ranking, setRanking] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchRanking = async () => {
            try {
                const data = await api.courses.getRanking(classId);
                if (data.success) {
                    setRanking(data.ranking);
                }
            } catch (error) {
                console.error('Error loading ranking:', error);
            } finally {
                setLoading(false);
            }
        };

        fetchRanking();
    }, [classId]);

    if (loading) return <div className="text-center py-8">Cargando ranking...</div>;

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-center gap-3 mb-6">
                <Trophy className="text-yellow-500" size={32} />
                <h2 className="text-2xl font-bold text-slate-800">Tabla de Clasificación</h2>
            </div>

            <div className="grid gap-4">
                {ranking.length === 0 ? (
                    <p className="text-center text-slate-500 py-8">Aún no hay puntuaciones registradas.</p>
                ) : (
                    ranking.map((student, index) => (
                        <Card key={student.id} className={`p-4 flex items-center gap-4 ${index === 0 ? 'bg-yellow-50 border-yellow-200' : 'bg-white'}`}>
                            <div className={`w-12 h-12 rounded-full flex items-center justify-center font-bold text-xl
                                ${index === 0 ? 'bg-yellow-100 text-yellow-600' :
                                    index === 1 ? 'bg-slate-100 text-slate-600' :
                                        index === 2 ? 'bg-orange-100 text-orange-600' : 'bg-blue-50 text-blue-600'}
                            `}>
                                {index + 1}
                            </div>

                            <div className="flex-1">
                                <h3 className="font-bold text-slate-800">{student.name}</h3>
                                <p className="text-sm text-slate-500">{student.email}</p>
                            </div>

                            <div className="text-right">
                                <p className="text-2xl font-bold text-blue-600">{student.total_score || 0}</p>
                                <p className="text-xs text-slate-400 uppercase font-bold">Puntos</p>
                            </div>

                            {index === 0 && <Trophy className="text-yellow-500" />}
                            {index === 1 && <Medal className="text-slate-400" />}
                            {index === 2 && <Award className="text-orange-500" />}
                        </Card>
                    ))
                )}
            </div>
        </div>
    );
}
